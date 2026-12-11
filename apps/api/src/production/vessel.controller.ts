import { Body, ConflictException, Controller, Delete, NotFoundException, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { DataSource, In } from "typeorm";
import { Type } from "class-transformer";
import { IsArray, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString, MaxLength, ValidateNested } from "class-validator";
import { TenantRole } from "@breww/shared";
import { AuthGuard } from "../common/guards/auth.guard";
import { Roles } from "../common/decorators/roles.decorator";
import { Tenant } from "../common/decorators/tenant.decorator";
import { Batch, Vessel } from "./recipe.entity";

class SubVesselDto {
  @IsString() @IsNotEmpty() @MaxLength(80) name!: string;
  @IsNumber() @IsPositive() capacity!: number;
}

class UpdateVesselDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(255) name?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => SubVesselDto) subVessels?: SubVesselDto[];
}

class CreateVesselDto {
  @IsString() @IsNotEmpty() @MaxLength(255) name!: string;
  @IsString() @IsNotEmpty() type!: string;
  @IsNumber() @IsPositive() capacity!: number;
  @IsString() @IsNotEmpty() capacityUnit!: string;
}

@Controller("production/vessels")
@UseGuards(AuthGuard)
export class VesselController {
  constructor(private dataSource: DataSource) {}

  @Post()
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async create(@Body() dto: CreateVesselDto, @Tenant() tenantId: string) {
    const vessel = this.dataSource.getRepository(Vessel).create({
      ...dto,
      tenantId,
      status: "available" as Vessel["status"],
      subVessels: [],
      location: {},
    } as any);
    return this.dataSource.getRepository(Vessel).save(vessel);
  }

  private async find(id: string, tenantId: string) {
    const vessel = await this.dataSource.getRepository(Vessel).findOne({ where: { id, tenantId } });
    if (!vessel) throw new NotFoundException("Cuve introuvable");
    return vessel;
  }

  @Patch(":id")
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async update(@Param("id", ParseUUIDPipe) id: string, @Tenant() tenantId: string, @Body() dto: UpdateVesselDto) {
    const vessel = await this.find(id, tenantId);
    return this.dataSource.getRepository(Vessel).save(Object.assign(vessel, dto));
  }

  @Delete(":id")
  @Roles(TenantRole.OWNER)
  async remove(@Param("id", ParseUUIDPipe) id: string, @Tenant() tenantId: string) {
    const vessel = await this.find(id, tenantId);
    const used = await this.dataSource.getRepository(Batch).count({ where: { tenantId, vesselId: id, status: In(["planned", "brewing", "fermenting"]) } });
    if (used) throw new ConflictException("Un brassin utilise cet équipement");
    await this.dataSource.getRepository(Vessel).remove(vessel);
    return { ok: true };
  }
}
