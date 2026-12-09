import {
  Controller,
  Post,
  Body,
  Get,
  Param,
  UseGuards,
  Query,
  Patch,
  Delete,
  ParseUUIDPipe,
  BadRequestException,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { CustomersService } from './customers.service';
import { AuthGuard } from '../common/guards/auth.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Tenant } from '../common/decorators/tenant.decorator';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { Customer } from './customer.entity';
import { TenantRole } from '@breww/shared';

@Controller('customers')
@UseGuards(AuthGuard)
export class CustomersController {
  constructor(private customersService: CustomersService) {}

  @Post()
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async create(
    @Tenant() tenantId: string,
    @Body() data: CreateCustomerDto,
  ) {
    return this.customersService.create({
      tenantId,
      ...data,
    });
  }

  @Get()
  async findAll(
    @Tenant() tenantId: string,
    @Query('includeInactive') includeInactive: string = 'false',
  ) {
    return this.customersService.findByTenant(tenantId, includeInactive === 'true');
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @Tenant() tenantId: string,
  ) {
    return this.customersService.findOne(id, tenantId);
  }

  @Patch(':id')
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Tenant() tenantId: string,
    @Body() data: UpdateCustomerDto,
  ) {
    return this.customersService.update(id, tenantId, data);
  }

  @Delete(':id')
  @Roles(TenantRole.OWNER)
  async softDelete(
    @Param('id', ParseUUIDPipe) id: string,
    @Tenant() tenantId: string,
  ) {
    return this.customersService.softDelete(id, tenantId);
  }
}