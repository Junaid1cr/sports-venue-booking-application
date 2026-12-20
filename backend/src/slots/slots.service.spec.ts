import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { VenuesService } from '../venues/venues.service';
import { istInstant, SlotsService } from './slots.service';

describe('istInstant', () => {
  it('reads a date + "HH:mm" as IST and returns the UTC instant', () => {
    // 08:00 IST == 02:30 UTC.
    expect(istInstant('2026-12-19', '08:00').toISOString()).toBe(
      '2026-12-19T02:30:00.000Z',
    );
  });
});

describe('SlotsService', () => {
  let service: SlotsService;
  let prisma: {
    slot: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      createMany: jest.Mock;
      delete: jest.Mock;
    };
  };
  let venues: { findOne: jest.Mock };

  beforeEach(() => {
    prisma = {
      slot: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        createMany: jest.fn().mockResolvedValue({ count: 0 }),
        delete: jest.fn().mockResolvedValue({}),
      },
    };
    venues = { findOne: jest.fn().mockResolvedValue({ id: 'v1' }) };
    service = new SlotsService(
      prisma as unknown as PrismaService,
      venues as unknown as VenuesService,
    );
  });

  it('checks the venue exists and queries slots within the IST day', async () => {
    await service.findByVenueAndDate('v1', '2026-12-20');

    const start = istInstant('2026-12-20', '00:00');
    const end = new Date(start.getTime() + 24 * 60 * 60_000);
    expect(venues.findOne).toHaveBeenCalledWith('v1');
    expect(prisma.slot.findMany).toHaveBeenCalledWith({
      where: { venueId: 'v1', startTime: { gte: start, lt: end } },
      orderBy: { startTime: 'asc' },
    });
  });

  it('propagates a 404 for an unknown venue', async () => {
    venues.findOne.mockRejectedValue(new NotFoundException());
    await expect(
      service.findByVenueAndDate('missing', '2026-12-20'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns distinct available IST days as YYYY-MM-DD strings', async () => {
    // 02:30 UTC == 08:00 IST, so both instants fall on their UTC calendar day.
    prisma.slot.findMany.mockResolvedValue([
      { startTime: new Date('2026-12-19T02:30:00.000Z') },
      { startTime: new Date('2026-12-19T03:30:00.000Z') },
      { startTime: new Date('2026-12-20T02:30:00.000Z') },
    ]);

    const dates = await service.availableDates('v1');

    expect(dates).toEqual(['2026-12-19', '2026-12-20']);
    expect(prisma.slot.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          venueId: 'v1',
          status: SlotStatus.AVAILABLE,
        }),
      }),
    );
  });

  it('creates slots for a date (skipping duplicates)', async () => {
    await service.createForDate('v1', '2999-12-25', [
      { startTime: '10:00', endTime: '11:00' },
    ]);
    expect(prisma.slot.createMany).toHaveBeenCalledWith(
      expect.objectContaining({ skipDuplicates: true }),
    );
  });

  it('refuses to create a slot in the past', async () => {
    await expect(
      service.createForDate('v1', '2000-01-01', [
        { startTime: '10:00', endTime: '11:00' },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.slot.createMany).not.toHaveBeenCalled();
  });

  it('refuses a slot whose end is not after its start', async () => {
    await expect(
      service.createForDate('v1', '2999-12-25', [
        { startTime: '11:00', endTime: '10:00' },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.slot.createMany).not.toHaveBeenCalled();
  });

  it('refuses a slot that overlaps an existing one', async () => {
    prisma.slot.findMany.mockResolvedValue([
      {
        startTime: istInstant('2999-12-25', '09:00'),
        endTime: istInstant('2999-12-25', '10:00'),
      },
    ]);
    await expect(
      service.createForDate('v1', '2999-12-25', [
        { startTime: '09:30', endTime: '10:30' },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.slot.createMany).not.toHaveBeenCalled();
  });

  it('refuses a batch whose slots overlap each other', async () => {
    await expect(
      service.createForDate('v1', '2999-12-25', [
        { startTime: '09:00', endTime: '10:00' },
        { startTime: '09:30', endTime: '10:30' },
      ]),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.slot.createMany).not.toHaveBeenCalled();
  });

  it('deletes an available slot', async () => {
    prisma.slot.findUnique.mockResolvedValue({
      id: 's1',
      status: SlotStatus.AVAILABLE,
    });
    await expect(service.deleteSlot('s1')).resolves.toEqual({ id: 's1' });
    expect(prisma.slot.delete).toHaveBeenCalledWith({ where: { id: 's1' } });
  });

  it('refuses to delete a booked slot', async () => {
    prisma.slot.findUnique.mockResolvedValue({
      id: 's1',
      status: SlotStatus.BOOKED,
    });
    await expect(service.deleteSlot('s1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.slot.delete).not.toHaveBeenCalled();
  });
});
