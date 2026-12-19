import { Controller, Get, Param, Query } from '@nestjs/common';
import { SlotQueryDto } from './dto/slot-query.dto';
import { SlotsService } from './slots.service';

/** Public slot availability for a venue — no authentication required. */
@Controller('venues/:venueId/slots')
export class SlotsController {
  constructor(private readonly slots: SlotsService) {}

  /** Upcoming dates that still have availability (for the date picker). */
  @Get('dates')
  dates(@Param('venueId') venueId: string) {
    return this.slots.availableDates(venueId);
  }

  /** Slots for a specific day: /venues/:id/slots?date=YYYY-MM-DD */
  @Get()
  byDate(@Param('venueId') venueId: string, @Query() query: SlotQueryDto) {
    return this.slots.findByVenueAndDate(venueId, query.date);
  }
}
