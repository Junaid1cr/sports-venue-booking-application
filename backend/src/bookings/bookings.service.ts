import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const WITH_VENUE = { slot: { include: { venue: true } } } as const;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async listAll(page = 1, limit = 20) {
    const [items, total] = await Promise.all([
      this.prisma.booking.findMany({
        include: {
          user: { select: { id: true, name: true, email: true } },
          slot: { include: { venue: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.booking.count(),
    ]);
    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  listMine(userId: string) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: WITH_VENUE,
      orderBy: { slot: { startTime: 'asc' } },
    });
  }

  async create(userId: string, slotId: string) {
    const now = new Date();
    return this.prisma.$transaction(async (tx) => {
      // Atomic claim: flips AVAILABLE -> BOOKED under a row lock, so concurrent
      // requests serialise and exactly one wins. startTime > now also refuses a
      // slot that has already started.
      const claim = await tx.slot.updateMany({
        where: { id: slotId, status: SlotStatus.AVAILABLE, startTime: { gt: now } },
        data: { status: SlotStatus.BOOKED },
      });

      if (claim.count === 0) {
        // Nothing claimed — pay for a lookup only now, to pick the reason.
        const slot = await tx.slot.findUnique({
          where: { id: slotId },
          select: { id: true, status: true, startTime: true },
        });
        if (!slot) {
          throw new NotFoundException('Slot not found');
        }
        if (
          slot.status === SlotStatus.AVAILABLE &&
          slot.startTime.getTime() <= now.getTime()
        ) {
          throw new BadRequestException('This slot has already started');
        }
        throw new ConflictException('This slot is no longer available');
      }

      return tx.booking.create({
        data: { slotId, userId, status: BookingStatus.CONFIRMED },
        include: WITH_VENUE,
      });
    });
  }

  async cancel(userId: string, bookingId: string, isAdmin = false) {
    return this.prisma.$transaction(async (tx) => {
      const booking = await tx.booking.findUnique({
        where: { id: bookingId },
        include: { slot: true },
      });
      if (!booking) {
        throw new NotFoundException('Booking not found');
      }
      if (booking.userId !== userId && !isAdmin) {
        throw new ForbiddenException('Not your booking');
      }
      if (booking.status === BookingStatus.CANCELLED) {
        throw new BadRequestException('Booking is already cancelled');
      }
      if (booking.slot.startTime.getTime() < Date.now()) {
        throw new BadRequestException('Cannot cancel a past booking');
      }

      await tx.booking.update({
        where: { id: bookingId },
        data: { status: BookingStatus.CANCELLED },
      });
      await tx.slot.updateMany({
        where: { id: booking.slotId, status: SlotStatus.BOOKED },
        data: { status: SlotStatus.AVAILABLE },
      });

      return tx.booking.findUnique({
        where: { id: bookingId },
        include: WITH_VENUE,
      });
    });
  }
}
