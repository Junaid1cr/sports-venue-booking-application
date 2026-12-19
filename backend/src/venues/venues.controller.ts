import { Controller, Get, Param, Query } from '@nestjs/common';
import { QueryVenuesDto } from './dto/query-venues.dto';
import { VenuesService } from './venues.service';

/** Public venue discovery endpoints — no authentication required. */
@Controller('venues')
export class VenuesController {
  constructor(private readonly venues: VenuesService) {}

  @Get()
  findAll(@Query() query: QueryVenuesDto) {
    return this.venues.findAll(query);
  }

  @Get('filters')
  filters() {
    return this.venues.filterOptions();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.venues.findOne(id);
  }
}
