import { Type } from "class-transformer";
import { IsArray, IsDateString, IsIn, IsNumber, IsOptional, IsPositive, IsString, IsUUID, MaxLength, ValidateNested } from "class-validator";

export class StockUseDto {
  @IsUUID() stockItemId!: string;
  @IsNumber() @IsPositive() quantity!: number;
}

export class VolumeAdjustmentDto {
  @IsIn(["add", "reduce"]) adjustmentType!: "add" | "reduce";
  @IsNumber() @IsPositive() amount!: number;
  @IsOptional() @IsString() @MaxLength(300) reason?: string;
  @IsOptional() @IsDateString() doneAt?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => StockUseDto) stockItems?: StockUseDto[];
}
