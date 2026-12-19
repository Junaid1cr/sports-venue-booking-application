import { ConflictException, NotFoundException } from '@nestjs/common';
import { BookingStatus, SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let tx: {
    slot: { findUnique: jest.Mock; updateMany: jest.Mock };
    booking: { create: jest.Mock };
  };
  let prisma: { $transaction: jest.Mock };

  beforeEach(() => {
    tx = {
      slot: { findUnique: jest.fn(), updateMany: jest.fn() },
      booking: { create: jest.fn() },
    };
    prisma = {
      // Run the callback with our fake transaction client.
      $transaction: jest.fn((cb) => cb(tx)),
    };
    service = new BookingsService(prisma as unknown as PrismaService);
  });

  it('claims an available slot and creates the booking', async () => {
    tx.slot.findUnique.mockResolvedValue({ id: 's1', status: 'AVAILABLE' });
    tx.slot.updateMany.mockResolvedValue({ count: 1 });
    tx.booking.create.mockResolvedValue({ id: 'b1' });

    const result = await service.create('u1', 's1');

    // The claim is the conditional, lock-taking update.
    expect(tx.slot.updateMany).toHaveBeenCalledWith({
      where: { id: 's1', status: SlotStatus.AVAILABLE },
      data: { status: SlotStatus.BOOKED },
    });
    expect(tx.booking.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { slotId: 's1', userId: 'u1', status: BookingStatus.CONFIRMED },
      }),
    );
    expect(result).toEqual({ id: 'b1' });
  });

  it('rejects with 409 when the slot is no longer available (lost race)', async () => {
    tx.slot.findUnique.mockResolvedValue({ id: 's1', status: 'BOOKED' });
    tx.slot.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.create('u1', 's1')).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('rejects with 404 when the slot does not exist', async () => {
    tx.slot.findUnique.mockResolvedValue(null);

    await expect(service.create('u1', 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(tx.slot.updateMany).not.toHaveBeenCalled();
  });
});
