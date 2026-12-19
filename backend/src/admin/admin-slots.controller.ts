import {
  Body,
  Controller,
  Delete,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { SlotsService } from '../slots/slots.service';
import { CreateSlotsDto } from './dto/create-slots.dto';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminSlotsController {
  constructor(private readonly slots: SlotsService) {}

  @Post('venues/:venueId/slots')
  create(@Param('venueId') venueId: string, @Body() dto: CreateSlotsDto) {
    return this.slots.createForDate(venueId, dto.date, dto.slots);
  }

  @Delete('slots/:id')
  remove(@Param('id') id: string) {
    return this.slots.deleteSlot(id);
  }
}
