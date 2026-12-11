import { IsString, IsNumber, IsOptional } from "class-validator";

export class CreateReadingDto {
  @IsString()
    type: "density" | "ph" | "temperature" | "pressure" | "adjonctions" | "dry_hop" | "diacetyle" = "density";

  @IsNumber()
    value: number = 0;

  @IsString()
    unit: string = "";

  @IsString()
    takenBy: string = "";

  @IsString()
    notes: string | null = null;

  @IsString()
  @IsOptional()
    pressure?: string = "";

  @IsString()
  @IsOptional()
    adjonctions?: string = "";

  @IsString()
  @IsOptional()
    dry_hop?: string = "";

  @IsString()
  @IsOptional()
    diacetyle?: string = "";
}