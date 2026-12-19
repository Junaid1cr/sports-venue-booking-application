import { Module } from '@nestjs/common';
import { BookingsModule } from '../bookings/bookings.module';
import { SlotsModule } from '../slots/slots.module';
import { VenuesModule } from '../venues/venues.module';
import { AdminBookingsController } from './admin-bookings.controller';
import { AdminSlotsController } from './admin-slots.controller';
import { AdminVenuesController } from './admin-venues.controller';

@Module({
  imports: [VenuesModule, SlotsModule, BookingsModule],
  controllers: [
    AdminVenuesController,
    AdminSlotsController,
    AdminBookingsController,
  ],
})
export class AdminModule {}
