import { IsString, IsOptional, IsBoolean, IsUUID } from "class-validator";

export class CreateCustomerDto {
  @IsString()
    name: string = "";

  @IsString()
  @IsOptional()
    email?: string = "";

  @IsString()
  @IsOptional()
    phone?: string = "";

  @IsBoolean()
  @IsOptional()
    isMotherCompany?: boolean = false;

  @IsUUID()
  @IsOptional()
    parentCustomerId?: string;
}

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