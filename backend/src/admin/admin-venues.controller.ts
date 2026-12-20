import {
  Body,
  Controller,
  Delete,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import {
  CreateVenueData,
  UpdateVenueData,
  VenuesService,
} from '../venues/venues.service';
import { CreateVenueDto } from './dto/create-venue.dto';
import { UpdateVenueDto } from './dto/update-venue.dto';

// Venue hours are stored as MySQL TIME; Prisma takes a Date whose UTC
// time-of-day is the value (the 1970 date part is ignored).
function hhmmToTime(hhmm: string): Date {
  return new Date(`1970-01-01T${hhmm}:00.000Z`);
}

@Controller('admin/venues')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminVenuesController {
  constructor(private readonly venues: VenuesService) {}

  @Post()
  create(@Body() dto: CreateVenueDto) {
    const { openTime, closeTime, ...rest } = dto;
    const data: CreateVenueData = {
      ...rest,
      openTime: hhmmToTime(openTime ?? '06:00'),
      closeTime: hhmmToTime(closeTime ?? '22:00'),
    };
    return this.venues.create(data);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateVenueDto) {
    const { openTime, closeTime, ...rest } = dto;
    const data: UpdateVenueData = {
      ...rest,
      ...(openTime !== undefined && { openTime: hhmmToTime(openTime) }),
      ...(closeTime !== undefined && { closeTime: hhmmToTime(closeTime) }),
    };
    return this.venues.update(id, data);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.venues.remove(id);
  }
}
