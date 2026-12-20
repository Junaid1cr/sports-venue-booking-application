import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VenuesService } from '../venues/venues.service';

// Slot HH:MM times are IST wall-clock; IST is a fixed UTC+5:30 with no DST.
const IST_OFFSET_MINUTES = 330;

export function parseDateOnly(input: string): Date {
  const [y, m, d] = input.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function todayUtc(): Date {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
}

/** Absolute instant a slot starts, reading its HH:MM as IST. */
function slotStartInstant(date: Date, startTime: string): Date {
  const [hh, mm] = startTime.split(':').map(Number);
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate(), hh, mm) -
      IST_OFFSET_MINUTES * 60_000,
  );
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** Two [start, end) ranges overlap when each begins before the other ends. */
function overlaps(
  a: { startTime: string; endTime: string },
  b: { startTime: string; endTime: string },
): boolean {
  return (
    toMinutes(a.startTime) < toMinutes(b.endTime) &&
    toMinutes(b.startTime) < toMinutes(a.endTime)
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

    return this.prisma.slot.findMany({
      where: { venueId, date: parseDateOnly(date) },
      orderBy: { startTime: 'asc' },
    });
  }

  async availableDates(venueId: string): Promise<string[]> {
    await this.venues.findOne(venueId);

    const rows = await this.prisma.slot.findMany({
      where: {
        venueId,
        status: SlotStatus.AVAILABLE,
        date: { gte: todayUtc() },
      },
      select: { date: true },
      distinct: ['date'],
      orderBy: { date: 'asc' },
    });

    return rows.map((r) => r.date.toISOString().slice(0, 10));
  }

  async createForDate(
    venueId: string,
    date: string,
    times: { startTime: string; endTime: string }[],
  ) {
    await this.venues.findOne(venueId);
    const parsed = parseDateOnly(date);
    const now = new Date();

    // Validate each slot: end after start, and not already in the past (IST).
    for (const t of times) {
      if (toMinutes(t.endTime) <= toMinutes(t.startTime)) {
        throw new BadRequestException(
          `End time must be after start time (${t.startTime}–${t.endTime})`,
        );
      }
      if (slotStartInstant(parsed, t.startTime) <= now) {
        throw new BadRequestException(
          `Cannot create a slot in the past (${date} ${t.startTime})`,
        );
      }
    }

    // Reject overlaps within the submitted batch.
    const sorted = [...times].sort(
      (a, b) => toMinutes(a.startTime) - toMinutes(b.startTime),
    );
    for (let i = 1; i < sorted.length; i++) {
      if (overlaps(sorted[i - 1], sorted[i])) {
        throw new BadRequestException(
          `Slots overlap: ${sorted[i - 1].startTime}–${sorted[i - 1].endTime} and ${sorted[i].startTime}–${sorted[i].endTime}`,
        );
      }
    }

    // Reject overlaps with slots that already exist on this date.
    const existing = await this.prisma.slot.findMany({
      where: { venueId, date: parsed },
      select: { startTime: true, endTime: true },
    });
    for (const t of times) {
      const clash = existing.find((e) => overlaps(t, e));
      if (clash) {
        throw new BadRequestException(
          `Slot ${t.startTime}–${t.endTime} overlaps an existing slot (${clash.startTime}–${clash.endTime})`,
        );
      }
    }

    await this.prisma.slot.createMany({
      data: times.map((t) => ({
        venueId,
        date: parsed,
        startTime: t.startTime,
        endTime: t.endTime,
      })),
      skipDuplicates: true,
    });

    return this.prisma.slot.findMany({
      where: { venueId, date: parsed },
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
