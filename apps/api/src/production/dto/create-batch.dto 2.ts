import { IsString, IsOptional, IsEnum } from "class-validator";

export class CreateBatchDto {
  @IsString()
    name: string = "";

  @IsString()
    slug: string = "";

  @IsEnum(["planned", "brewing", "fermenting", "packaging", "packaged", "archived"])
  @IsOptional()
    status?: "planned" | "brewing" | "fermenting" | "packaging" | "packaged" | "archived";
}
