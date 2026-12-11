import { IsString, IsNumber, IsOptional, IsIn } from "class-validator";

export class CreateReadingDto {
  @IsIn(["density", "ph", "temperature", "pressure", "adjonctions", "dry_hop", "diacetyle"])
    type: "density" | "ph" | "temperature" | "pressure" | "adjonctions" | "dry_hop" | "diacetyle" = "density";

  @IsNumber()
    value: number = 0;

  @IsString()
    unit: string = "";

  @IsString()
    takenBy: string = "";

  @IsString()
  @IsOptional()
    notes?: string | null = null;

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