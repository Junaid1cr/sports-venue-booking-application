import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  Matches,
  ValidateNested,
} from 'class-validator';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export class SlotTimeDto {
  @Matches(HHMM, { message: 'startTime must be HH:mm' })
  startTime!: string;

  @Matches(HHMM, { message: 'endTime must be HH:mm' })
  endTime!: string;
}

export class CreateSlotsDto {
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'date must be YYYY-MM-DD' })
  date!: string;

  @ValidateNested({ each: true })
  @Type(() => SlotTimeDto)
  @ArrayMinSize(1)
  @ArrayMaxSize(48)
  slots!: SlotTimeDto[];
}
