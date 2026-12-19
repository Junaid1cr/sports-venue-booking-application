import { Controller, Get, Param, Query } from '@nestjs/common';
import { SlotQueryDto } from './dto/slot-query.dto';
import { SlotsService } from './slots.service';

@Controller('venues/:venueId/slots')
export class SlotsController {
  constructor(private readonly slots: SlotsService) {}

  @Get('dates')
  dates(@Param('venueId') venueId: string) {
    return this.slots.availableDates(venueId);
  }

  @Get()
  byDate(@Param('venueId') venueId: string, @Query() query: SlotQueryDto) {
    return this.slots.findByVenueAndDate(venueId, query.date);
  }
}
