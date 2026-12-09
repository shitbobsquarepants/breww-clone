import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UseGuards,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { TenantsService } from './tenants.service';
import { Tenant } from './tenant.entity';
import { Roles } from '../common/decorators/roles.decorator';
import { AllowAnon } from '../common/decorators/roles.decorator';
import { TenantRole } from '@breww/shared';

@Controller('tenants')
export class TenantsController {
  constructor(private tenantsService: TenantsService) {}

  @Post()
  @AllowAnon()
  async create(@Body() body: { name: string; ownerEmail: string; ownerPassword: string }) {
    return this.tenantsService.createTenant(body);
  }

  @Get()
  @Roles(TenantRole.OWNER)
  async findAll(): Promise<Tenant[]> {
    return this.tenantsService.findAll();
  }

  @Get(':id')
  @Roles(TenantRole.OWNER)
  async findOne(@Param('id') id: string) {
    return this.tenantsService.findOne(id);
  }
}