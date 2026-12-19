import { NotFoundException } from '@nestjs/common';
import { SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VenuesService } from '../venues/venues.service';
import { parseDateOnly, SlotsService } from './slots.service';

describe('parseDateOnly', () => {
  it('parses YYYY-MM-DD as UTC midnight', () => {
    const d = parseDateOnly('2026-12-19');
    expect(d.toISOString()).toBe('2026-12-19T00:00:00.000Z');
  });
});

describe('SlotsService', () => {
  let service: SlotsService;
  let prisma: { slot: { findMany: jest.Mock } };
  let venues: { findOne: jest.Mock };

  beforeEach(() => {
    prisma = { slot: { findMany: jest.fn().mockResolvedValue([]) } };
    venues = { findOne: jest.fn().mockResolvedValue({ id: 'v1' }) };
    service = new SlotsService(
      prisma as unknown as PrismaService,
      venues as unknown as VenuesService,
    );
  });

  it('checks the venue exists and queries slots for the given date', async () => {
    await service.findByVenueAndDate('v1', '2026-12-20');

    expect(venues.findOne).toHaveBeenCalledWith('v1');
    expect(prisma.slot.findMany).toHaveBeenCalledWith({
      where: { venueId: 'v1', date: parseDateOnly('2026-12-20') },
      orderBy: { startTime: 'asc' },
    });
  });

  it('propagates a 404 for an unknown venue', async () => {
    venues.findOne.mockRejectedValue(new NotFoundException());
    await expect(
      service.findByVenueAndDate('missing', '2026-12-20'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns distinct available dates as YYYY-MM-DD strings', async () => {
    prisma.slot.findMany.mockResolvedValue([
      { date: new Date('2026-12-19T00:00:00.000Z') },
      { date: new Date('2026-12-20T00:00:00.000Z') },
    ]);

    const dates = await service.availableDates('v1');

    expect(dates).toEqual(['2026-12-19', '2026-12-20']);
    expect(prisma.slot.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          venueId: 'v1',
          status: SlotStatus.AVAILABLE,
        }),
        distinct: ['date'],
      }),
    );
  });
});
