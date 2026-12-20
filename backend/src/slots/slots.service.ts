import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VenuesService } from '../venues/venues.service';

// Slot "HH:mm" inputs are IST wall-clock; IST is a fixed UTC+5:30 with no DST.
const IST_OFFSET_MINUTES = 330;

/** The absolute instant for a calendar day (YYYY-MM-DD) + "HH:mm", read as IST. */
export function istInstant(dateYmd: string, hhmm: string): Date {
  const [y, m, d] = dateYmd.split('-').map(Number);
  const [hh, mm] = hhmm.split(':').map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh, mm) - IST_OFFSET_MINUTES * 60_000);
}

/** UTC instants bounding an IST calendar day, as a half-open [start, end). */
function istDayBounds(dateYmd: string): { start: Date; end: Date } {
  const start = istInstant(dateYmd, '00:00');
  return { start, end: new Date(start.getTime() + 24 * 60 * 60_000) };
}

/** The IST calendar day (YYYY-MM-DD) an instant falls in. */
function istDay(instant: Date): string {
  return new Date(instant.getTime() + IST_OFFSET_MINUTES * 60_000)
    .toISOString()
    .slice(0, 10);
}

/** Two [start, end) instant ranges overlap when each begins before the other ends. */
function overlaps(
  a: { startTime: Date; endTime: Date },
  b: { startTime: Date; endTime: Date },
): boolean {
  return (
    a.startTime.getTime() < b.endTime.getTime() &&
    b.startTime.getTime() < a.endTime.getTime()
  );
}

@Injectable()
export class SlotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly venues: VenuesService,
  ) {}

  async findByVenueAndDate(venueId: string, date: string) {
    await this.venues.findOne(venueId);

    const { start, end } = istDayBounds(date);
    return this.prisma.slot.findMany({
      where: { venueId, startTime: { gte: start, lt: end } },
      orderBy: { startTime: 'asc' },
    });
  }

  async availableDates(venueId: string): Promise<string[]> {
    await this.venues.findOne(venueId);

    const todayStart = istDayBounds(istDay(new Date())).start;
    const rows = await this.prisma.slot.findMany({
      where: {
        venueId,
        status: SlotStatus.AVAILABLE,
        startTime: { gte: todayStart },
      },
      select: { startTime: true },
      orderBy: { startTime: 'asc' },
    });

    return [...new Set(rows.map((r) => istDay(r.startTime)))];
  }

  async createForDate(
    venueId: string,
    date: string,
    times: { startTime: string; endTime: string }[],
  ) {
    await this.venues.findOne(venueId);
    const now = new Date();

    // Resolve each "HH:mm" pair to absolute instants and validate it.
    const built = times.map((t) => ({
      label: `${t.startTime}–${t.endTime}`,
      startLabel: t.startTime,
      startTime: istInstant(date, t.startTime),
      endTime: istInstant(date, t.endTime),
    }));

    for (const b of built) {
      if (b.endTime.getTime() <= b.startTime.getTime()) {
        throw new BadRequestException(
          `End time must be after start time (${b.label})`,
        );
      }
      if (b.startTime.getTime() <= now.getTime()) {
        throw new BadRequestException(
          `Cannot create a slot in the past (${date} ${b.startLabel})`,
        );
      }
    }

    // Reject overlaps within the submitted batch.
    const sorted = [...built].sort(
      (a, b) => a.startTime.getTime() - b.startTime.getTime(),
    );
    for (let i = 1; i < sorted.length; i++) {
      if (overlaps(sorted[i - 1], sorted[i])) {
        throw new BadRequestException(
          `Slots overlap: ${sorted[i - 1].label} and ${sorted[i].label}`,
        );
      }
    }

    // Reject overlaps with slots that already exist on this IST day.
    const { start, end } = istDayBounds(date);
    const existing = await this.prisma.slot.findMany({
      where: { venueId, startTime: { gte: start, lt: end } },
      select: { startTime: true, endTime: true },
    });
    for (const b of built) {
      if (existing.some((e) => overlaps(b, e))) {
        throw new BadRequestException(`Slot ${b.label} overlaps an existing slot`);
      }
    }

    await this.prisma.slot.createMany({
      data: built.map((b) => ({
        venueId,
        startTime: b.startTime,
        endTime: b.endTime,
      })),
      skipDuplicates: true,
    });

    return this.prisma.slot.findMany({
      where: { venueId, startTime: { gte: start, lt: end } },
      orderBy: { startTime: 'asc' },
    });
  }

  async deleteSlot(id: string) {
    const slot = await this.prisma.slot.findUnique({ where: { id } });
    if (!slot) {
      throw new NotFoundException('Slot not found');
    }
    if (slot.status === SlotStatus.BOOKED) {
      throw new ConflictException('Cannot delete a booked slot');
    }
    await this.prisma.slot.delete({ where: { id } });
    return { id };
  }
}
