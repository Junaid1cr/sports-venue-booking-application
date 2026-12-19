import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VenuesService } from '../venues/venues.service';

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
