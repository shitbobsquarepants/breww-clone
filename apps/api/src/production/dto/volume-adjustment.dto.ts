import { IsIn, IsNotEmpty, IsNumber, IsPositive, IsString, MaxLength } from 'class-validator';

export class VolumeAdjustmentDto {
  @IsIn(['add', 'reduce']) adjustmentType!: 'add' | 'reduce';
  @IsNumber() @IsPositive() amount!: number;
  @IsString() @IsNotEmpty() @MaxLength(300) reason!: string;
}
