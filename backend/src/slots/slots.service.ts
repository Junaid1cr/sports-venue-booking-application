import { Injectable } from '@nestjs/common';
import { SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VenuesService } from '../venues/venues.service';

/** Parse a YYYY-MM-DD string into a UTC-midnight Date (matches @db.Date columns). */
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

@Injectable()
export class SlotsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly venues: VenuesService,
  ) {}

  /** All slots for a venue on a given day, ordered by start time (any status). */
  async findByVenueAndDate(venueId: string, date: string) {
    // Throws 404 if the venue does not exist.
    await this.venues.findOne(venueId);

    return this.prisma.slot.findMany({
      where: { venueId, date: parseDateOnly(date) },
      orderBy: { startTime: 'asc' },
    });
  }

  /** Upcoming dates (today onward) that still have at least one available slot. */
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

    // Return plain YYYY-MM-DD strings.
    return rows.map((r) => r.date.toISOString().slice(0, 10));
  }
}
