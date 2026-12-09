import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Query,
} from '@nestjs/common';
import { ContainerService } from './container.service';
import { AuthGuard } from '../common/guards/auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Tenant } from '../common/decorators/tenant.decorator';
import { TenantRole } from '@breww/shared';
import { Container } from './container.entity';

@Controller('containers')
@UseGuards(AuthGuard)
export class ContainerController {
  constructor(private containerService: ContainerService) {}

  @Get()
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async findAll(
    @Tenant() tenantId: string,
    @Query('status') status?: string,
  ) {
    return this.containerService.findAll(tenantId, status);
  }

  @Get(':id')
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async findOne(
    @Param('id') id: string,
    @Tenant() tenantId: string,
  ) {
    return this.containerService.findOne(id, tenantId);
  }

  @Post()
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async create(
    @Tenant() tenantId: string,
    @Body() data: {
      name: string;
      type: 'keg' | 'cask' | 'keg-standard' | 'cask-standard' | 'custom';
      capacity: number;
      capacityUnit: string;
    },
  ) {
    return this.containerService.create(tenantId, data);
  }

  @Post(':id/scan')
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async scan(
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @Body() body: { notes?: string },
  ) {
    return this.containerService.scanContainer(id, tenantId, body.notes);
  }

  @Post(':id/status')
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async changeStatus(
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @Body() body: { status: string },
  ) {
    return this.containerService.changeStatus(id, tenantId, body.status);
  }
}