import { IsString, IsOptional, IsEnum, IsArray, IsObject } from "class-validator";

export class CreateRecipeDto {
  @IsString()
    name: string = "";

  @IsString()
    slug: string = "";

  @IsString()
  @IsOptional()
    description?: string | null;

  @IsEnum(["draft", "active", "obsolete", "archived"])
  @IsOptional()
    status?: "draft" | "active" | "obsolete" | "archived";

  @IsArray()
  @IsOptional()
    ingredients?: any[];

  @IsArray()
  @IsOptional()
    steps?: any[];

  @IsObject()
  @IsOptional()
    specifications?: Record<string, unknown>;
}
