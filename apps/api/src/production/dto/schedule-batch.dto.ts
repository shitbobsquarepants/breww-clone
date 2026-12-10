import { IsDateString } from 'class-validator';

export class ScheduleBatchDto {
  @IsDateString() plannedStartAt!: string;
}
