import { BadRequestException, Body, ConflictException, Controller, Get, Param, ParseUUIDPipe, Post, Query, UseGuards } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { IsDateString, IsIn, IsNumber, IsOptional, IsPositive, IsUUID } from 'class-validator';
import { TenantRole } from '@breww/shared';
import { AuthGuard } from '../common/guards/auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Tenant, CurrentUser } from '../common/decorators/tenant.decorator';
import { ProductionService } from './production.service';
import { ProductionPlan } from './plan.entity';

class CreatePlanDto {
  @IsIn(['transfer', 'packaging']) kind!: 'transfer' | 'packaging';
  @IsUUID() batchId!: string;
  @IsOptional() @IsUUID() vesselId?: string;
  @IsDateString() plannedAt!: string;
  @IsOptional() @IsNumber() @IsPositive() volume?: number;
}

@Controller('production/plans')
@UseGuards(AuthGuard)
export class PlanController {
  constructor(private dataSource: DataSource, private production: ProductionService) {}

  private get repo() { return this.dataSource.getRepository(ProductionPlan); }

  @Get()
  list(@Tenant() tenantId: string, @Query('kind') kind: 'transfer' | 'packaging') {
    return this.repo.find({ where: { tenantId, kind }, order: { plannedAt: 'ASC' } });
  }

  @Post()
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async create(@Tenant() tenantId: string, @Body() dto: CreatePlanDto) {
    if (dto.kind === 'transfer' && !dto.vesselId) throw new BadRequestException('Cuve de destination requise');
    await this.production.getBatch(dto.batchId, tenantId);
    return this.repo.save(this.repo.create({ ...dto, plannedAt: new Date(dto.plannedAt), tenantId }));
  }

  @Post(':id/approve')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async approve(@Param('id', ParseUUIDPipe) id: string, @Tenant() tenantId: string) {
    const res = await this.repo.update({ id, tenantId, status: 'planned' }, { approved: true });
    if (!res.affected) throw new ConflictException('Planification introuvable ou déjà terminée');
    return { ok: true };
  }

  @Post(':id/complete')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async complete(@Param('id', ParseUUIDPipe) id: string, @Tenant() tenantId: string, @CurrentUser() user: any) {
    // Réservation conditionnelle : un double clic n'exécute l'opération qu'une fois
    const claim = await this.repo.update({ id, tenantId, status: 'planned', approved: true }, { status: 'processing' });
    if (!claim.affected) throw new ConflictException('Approbation manquante ou opération déjà traitée');
    const plan = await this.repo.findOneByOrFail({ id, tenantId });
    try {
      if (plan.kind === 'transfer') {
        await this.production.transferBatch(plan.batchId, tenantId, { vesselId: plan.vesselId! }, user.userId);
      } else {
        await this.production.packageBatch(plan.batchId, tenantId, { actualVolume: plan.volume ?? undefined }, user.userId);
      }
    } catch (e) {
      await this.repo.update({ id, tenantId }, { status: 'planned' });
      throw e;
    }
    await this.repo.update({ id, tenantId }, { status: 'done' });
    return { ok: true };
  }
}
