import { IsString, IsOptional, IsEnum, IsUUID, IsNumber } from "class-validator";

export class CreateBatchDto {
  @IsString()
    name: string = "";

  @IsUUID()
    recipeId: string = "";

  @IsEnum(["planned", "brewing", "fermenting", "packaging", "packaged", "archived"])
  @IsOptional()
    status?: "planned" | "brewing" | "fermenting" | "packaging" | "packaged" | "archived";

  @IsNumber()
  @IsOptional()
    plannedVolume?: number | null;

  @IsString()
  @IsOptional()
    plannedVolumeUnit?: string | null;
}
