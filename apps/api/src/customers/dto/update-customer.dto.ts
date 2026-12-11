import { IsString, IsOptional, IsBoolean } from "class-validator";

export class UpdateCustomerDto {
  @IsString()
  @IsOptional()
    name?: string = "";

  @IsString()
  @IsOptional()
    email?: string = "";

  @IsString()
  @IsOptional()
    phone?: string = "";

  @IsBoolean()
  @IsOptional()
    isMotherCompany?: boolean = false;
}
