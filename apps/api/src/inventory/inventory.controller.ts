import { Controller, Get, Post, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { InventoryService } from './inventory.service';
import { AuthGuard } from '../common/guards/auth.guard';
import { Tenant, CurrentUser } from '../common/decorators/tenant.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantRole } from '@breww/shared';

@Controller('inventory')
@UseGuards(AuthGuard)
export class InventoryController {
  constructor(private s: InventoryService) {}

  @Get('stock-items') items(@Tenant() t: string) { return this.s.listItems(t); }
  @Get('stock-items/:id') item(@Tenant() t: string, @Param('id') id: string) { return this.s.getItem(t, id); }
  @Post('stock-items') @Roles(TenantRole.BREWER, TenantRole.OWNER)
  createItem(@Tenant() t: string, @Body() d: any) { return this.s.createItem(t, d); }
  @Patch('stock-items/:id') @Roles(TenantRole.BREWER, TenantRole.OWNER)
  updateItem(@Tenant() t: string, @Param('id') id: string, @Body() d: any) { return this.s.updateItem(t, id, d); }
  @Post('stock-items/:id/adjust') @Roles(TenantRole.BREWER, TenantRole.OWNER)
  adjust(@Tenant() t: string, @CurrentUser() u: any, @Param('id') id: string, @Body() d: any) { return this.s.adjust(t, id, d, u?.userId ?? null); }

  @Get('suppliers') suppliers(@Tenant() t: string) { return this.s.listSuppliers(t); }
  @Post('suppliers') @Roles(TenantRole.BREWER, TenantRole.OWNER)
  createSupplier(@Tenant() t: string, @Body() d: any) { return this.s.createSupplier(t, d); }
  @Patch('suppliers/:id') @Roles(TenantRole.BREWER, TenantRole.OWNER)
  updateSupplier(@Tenant() t: string, @Param('id') id: string, @Body() d: any) { return this.s.updateSupplier(t, id, d); }

  @Get('locations') locations(@Tenant() t: string) { return this.s.listLocations(t); }
  @Post('locations') @Roles(TenantRole.BREWER, TenantRole.OWNER)
  createLocation(@Tenant() t: string, @Body() d: any) { return this.s.createLocation(t, d); }

  @Get('receipts') receipts(@Tenant() t: string) { return this.s.listReceipts(t); }
  @Post('receipts') @Roles(TenantRole.BREWER, TenantRole.OWNER)
  createReceipt(@Tenant() t: string, @CurrentUser() u: any, @Body() d: any) { return this.s.createReceipt(t, d, u?.userId ?? null); }
}
