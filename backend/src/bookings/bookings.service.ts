import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, SlotStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  
  async create(userId: string, slotId: string) {
    return this.prisma.$transaction(async (tx) => {
      const slot = await tx.slot.findUnique({ where: { id: slotId } });
      if (!slot) {
        throw new NotFoundException('Slot not found');
      }

      const claim = await tx.slot.updateMany({
        where: { id: slotId, status: SlotStatus.AVAILABLE },
        data: { status: SlotStatus.BOOKED },
      });

      if (claim.count === 0) {
        throw new ConflictException('This slot is no longer available');
      }

      return tx.booking.create({
        data: { slotId, userId, status: BookingStatus.CONFIRMED },
        include: { slot: { include: { venue: true } } },
      });
    });
  }
}
