import { IsString, IsOptional, IsEnum, IsArray } from "class-validator";

export class CreateRecipeDto {
  @IsString()
    name: string = "";

  @IsString()
    slug: string = "";

  @IsEnum(["draft", "active", "obsolete", "archived"])
  @IsOptional()
    status?: "draft" | "active" | "obsolete" | "archived";

  @IsArray()
    ingredients?: any[];

  @IsArray()
    steps?: any[];
}