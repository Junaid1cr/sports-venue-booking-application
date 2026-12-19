import { Matches } from 'class-validator';

export class SlotQueryDto {
  /** The day to list slots for, as YYYY-MM-DD. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/, {
    message: 'date must be in YYYY-MM-DD format',
  })
  date!: string;
}
