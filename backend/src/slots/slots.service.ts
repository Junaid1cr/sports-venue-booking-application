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
    const past = times.find((t) => slotStartInstant(parsed, t.startTime) <= now);
    if (past) {
      throw new BadRequestException(
        `Cannot create a slot in the past (${date} ${past.startTime})`,
      );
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
