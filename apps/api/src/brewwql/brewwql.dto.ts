import { IsString, IsOptional } from "class-validator";

export class BrewwqlQueryDto {
  @IsString()
    resource: "recipes" | "batches" | "containers" | "customers" = "recipes";

  @IsOptional()
    filters?: Record<string, unknown>;

  @IsOptional()
    sort?: Record<string, unknown>;

  @IsOptional()
    pagination?: { page?: number; limit?: number };
}