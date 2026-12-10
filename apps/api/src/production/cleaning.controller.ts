import { Body, Controller, Get, NotFoundException, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IsInt, IsNotEmpty, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { TenantRole } from '@breww/shared';
import { AuthGuard } from '../common/guards/auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Tenant, CurrentUser } from '../common/decorators/tenant.decorator';
import { CleaningProcess } from './cleaning.entity';
import { Vessel } from './recipe.entity';

class CreateProcessDto {
  @IsString() @IsNotEmpty() @MaxLength(120) name!: string;
  @IsUUID() vesselId!: string;
  @IsInt() @Min(1) @Max(730) everyDays!: number;
  @IsOptional() @IsString() @MaxLength(4000) instructions?: string;
}

class RecordDto {
  @IsOptional() @IsString() @MaxLength(2000) notes?: string;
}

@Controller('production/cleaning')
@UseGuards(AuthGuard)
export class CleaningController {
  constructor(private dataSource: DataSource) {}

  @Get()
  list(@Tenant() tenantId: string) {
    return this.dataSource.getRepository(CleaningProcess).find({ where: { tenantId }, order: { nextDueAt: 'ASC' } });
  }

  @Post()
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async create(@Tenant() tenantId: string, @Body() dto: CreateProcessDto) {
    const vessel = await this.dataSource.getRepository(Vessel).findOne({ where: { id: dto.vesselId, tenantId } });
    if (!vessel) throw new NotFoundException('Cuve introuvable');
    const repo = this.dataSource.getRepository(CleaningProcess);
    return repo.save(repo.create({ ...dto, tenantId, nextDueAt: new Date(), records: [] }));
  }

  @Post(':id/records')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  record(@Param('id', ParseUUIDPipe) id: string, @Tenant() tenantId: string, @CurrentUser() user: any, @Body() dto: RecordDto) {
    return this.dataSource.transaction(async (em) => {
      const process = await em.findOne(CleaningProcess, { where: { id, tenantId }, lock: { mode: 'pessimistic_write' } });
      if (!process) throw new NotFoundException('Processus introuvable');
      const now = new Date();
      process.records = [{ at: now.toISOString(), by: user.email ?? user.userId, notes: dto.notes ?? '' }, ...process.records];
      process.nextDueAt = new Date(now.getTime() + process.everyDays * 86400000);
      return em.save(process);
    });
  }
}
