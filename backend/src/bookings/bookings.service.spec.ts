import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

describe('BookingsService', () => {
  let service: BookingsService;
  let tx: {
    slot: { findUnique: jest.Mock; updateMany: jest.Mock };
    booking: { create: jest.Mock; findUnique: jest.Mock; update: jest.Mock };
  };
  let prisma: { $transaction: jest.Mock };

  beforeEach(() => {
    tx = {
      slot: { findUnique: jest.fn(), updateMany: jest.fn() },
      booking: {
        create: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
      },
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

    // The claim is the conditional, lock-taking update (the where also carries
    // a dynamic past-time bound, so match it loosely).
    expect(tx.slot.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          id: 's1',
          status: SlotStatus.AVAILABLE,
        }),
        data: { status: SlotStatus.BOOKED },
      }),
    );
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
    // Claim matches nothing, then the existence lookup finds no slot.
    tx.slot.updateMany.mockResolvedValue({ count: 0 });
    tx.slot.findUnique.mockResolvedValue(null);

    await expect(service.create('u1', 'missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  it('rejects with 400 when the slot is still available but already past', async () => {
    // Claim matches nothing (the past-time bound excluded it); the slot is
    // present and AVAILABLE, so the reason is a passed start time, not a race.
    tx.slot.updateMany.mockResolvedValue({ count: 0 });
    tx.slot.findUnique.mockResolvedValue({
      id: 's1',
      status: SlotStatus.AVAILABLE,
      date: new Date(Date.UTC(2000, 0, 1)),
      startTime: '10:00',
    });

    await expect(service.create('u1', 's1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(tx.booking.create).not.toHaveBeenCalled();
  });

  describe('cancel', () => {
    const future = new Date(Date.UTC(2999, 0, 1));
    const past = new Date(Date.UTC(2000, 0, 1));

    function booking(overrides = {}) {
      return {
        id: 'b1',
        userId: 'u1',
        slotId: 's1',
        status: BookingStatus.CONFIRMED,
        slot: { id: 's1', date: future, startTime: '10:00' },
        ...overrides,
      };
    }

    beforeEach(() => {
      tx.booking.update = jest.fn().mockResolvedValue({});
      tx.booking.findUnique = jest.fn();
    });

    it('cancels an upcoming booking and frees the slot', async () => {
      tx.booking.findUnique
        .mockResolvedValueOnce(booking())
        .mockResolvedValueOnce({ id: 'b1', status: BookingStatus.CANCELLED });
      tx.slot.updateMany.mockResolvedValue({ count: 1 });

      await service.cancel('u1', 'b1', false);

      expect(tx.booking.update).toHaveBeenCalledWith({
        where: { id: 'b1' },
        data: { status: BookingStatus.CANCELLED },
      });
      expect(tx.slot.updateMany).toHaveBeenCalledWith({
        where: { id: 's1', status: SlotStatus.BOOKED },
        data: { status: SlotStatus.AVAILABLE },
      });
    });

    it('forbids cancelling another user’s booking', async () => {
      tx.booking.findUnique.mockResolvedValueOnce(booking({ userId: 'other' }));
      await expect(service.cancel('u1', 'b1', false)).rejects.toBeInstanceOf(
        ForbiddenException,
      );
    });

    it('lets an admin cancel another user’s booking', async () => {
      tx.booking.findUnique
        .mockResolvedValueOnce(booking({ userId: 'other' }))
        .mockResolvedValueOnce({ id: 'b1' });
      tx.slot.updateMany.mockResolvedValue({ count: 1 });
      await expect(service.cancel('admin', 'b1', true)).resolves.toBeDefined();
    });

    it('rejects cancelling a past booking', async () => {
      tx.booking.findUnique.mockResolvedValueOnce(
        booking({ slot: { id: 's1', date: past, startTime: '10:00' } }),
      );
      await expect(service.cancel('u1', 'b1', false)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('rejects cancelling an already-cancelled booking', async () => {
      tx.booking.findUnique.mockResolvedValueOnce(
        booking({ status: BookingStatus.CANCELLED }),
      );
      await expect(service.cancel('u1', 'b1', false)).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });
  });
});
