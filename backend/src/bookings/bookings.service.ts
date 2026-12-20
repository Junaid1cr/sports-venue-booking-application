import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Slot, SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

const WITH_VENUE = { slot: { include: { venue: true } } } as const;

// Slot HH:MM times are IST wall-clock; IST is a fixed UTC+5:30 with no DST.
const IST_OFFSET_MINUTES = 330;

function slotStart(slot: Pick<Slot, 'date' | 'startTime'>): Date {
  const [hh, mm] = slot.startTime.split(':').map(Number);
  const d = slot.date;
  return new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hh, mm) -
      IST_OFFSET_MINUTES * 60_000,
  );
}

// "Now" expressed in IST wall-clock, as the stored columns are: the calendar
// day at UTC midnight (as slots are stored) and a zero-padded HH:MM. Padded
// 24h times sort lexicographically, so startTime can be compared as a string.
function istNowParts(): { today: Date; hhmm: string } {
  const istNow = new Date(Date.now() + IST_OFFSET_MINUTES * 60_000);
  return {
    today: new Date(
      Date.UTC(
        istNow.getUTCFullYear(),
        istNow.getUTCMonth(),
        istNow.getUTCDate(),
      ),
    ),
    hhmm: `${String(istNow.getUTCHours()).padStart(2, '0')}:${String(
      istNow.getUTCMinutes(),
    ).padStart(2, '0')}`,
  };
}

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
      orderBy: [{ slot: { date: 'asc' } }, { slot: { startTime: 'asc' } }],
    });
  }

  
  async create(userId: string, slotId: string) {
    const now = istNowParts();
    return this.prisma.$transaction(async (tx) => {
      // Atomic claim: flips AVAILABLE -> BOOKED under a row lock, so concurrent
      // requests serialise and exactly one wins. The date/startTime bound also
      // refuses a slot whose start time has already passed (IST).
      const claim = await tx.slot.updateMany({
        where: {
          id: slotId,
          status: SlotStatus.AVAILABLE,
          OR: [
            { date: { gt: now.today } },
            { date: now.today, startTime: { gt: now.hhmm } },
          ],
        },
        data: { status: SlotStatus.BOOKED },
      });

      if (claim.count === 0) {
        // Nothing claimed — pay for a lookup only now, to pick the reason.
        const slot = await tx.slot.findUnique({
          where: { id: slotId },
          select: { id: true, status: true, date: true, startTime: true },
        });
        if (!slot) {
          throw new NotFoundException('Slot not found');
        }
        if (slot.status === SlotStatus.AVAILABLE && slotStart(slot) <= new Date()) {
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
      if (slotStart(booking.slot) < new Date()) {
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
