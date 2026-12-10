import {
  Controller,
  Post,
  Get,
  Put,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ProductionService } from './production.service';
import { AuthGuard } from '../common/guards/auth.guard';
import { Tenant, CurrentUser } from '../common/decorators/tenant.decorator';
import { VolumeAdjustmentDto } from './dto/volume-adjustment.dto';
import { ScheduleBatchDto } from './dto/schedule-batch.dto';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantRole } from '@breww/shared';
import { CreateRecipeDto } from './dto/create-recipe.dto';
import { CreateBatchDto } from './dto/create-batch.dto';
import { CreateReadingDto } from './dto/create-reading.dto';

@Controller('production')
@UseGuards(AuthGuard)
export class ProductionController {
  constructor(private productionService: ProductionService) {}

  // --- Recipes ---
  @Post('recipes')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async createRecipe(@Tenant() tenantId: string, @Body() data: CreateRecipeDto) {
    return this.productionService.createRecipe(tenantId, data);
  }

  @Get('recipes')
  async getRecipes(@Tenant() tenantId: string) {
    return this.productionService.getRecipes(tenantId);
  }

  @Get('recipes/:id')
  async getRecipe(@Param('id') id: string, @Tenant() tenantId: string) {
    return this.productionService.getRecipe(id, tenantId);
  }

  @Post('recipes/:id/draft')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async saveRecipeDraft(
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @Body('draft') draft?: unknown,
  ) {
    return this.productionService.saveRecipeDraft(tenantId, id, draft ?? null);
  }

  @Post('recipes/:id/versions')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async createVersion(
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @Body() data: any,
    @Body('createdBy') createdBy: string,
  ) {
    return this.productionService.createRecipeVersion(tenantId, id, data, createdBy);
  }

  @Patch('recipes/:id/details')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async updateRecipeDetails(@Param('id') id: string, @Tenant() tenantId: string, @Body() data: any) {
    return this.productionService.updateRecipeDetails(tenantId, id, data);
  }

  @Get('settings/:kind')
  async getSetting(@Tenant() tenantId: string, @Param('kind') kind: string) {
    return this.productionService.getSetting(tenantId, kind);
  }

  @Put('settings/:kind')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async putSetting(@Tenant() tenantId: string, @Param('kind') kind: string, @Body('data') data: unknown) {
    return this.productionService.putSetting(tenantId, kind, data);
  }

  @Post('recipes/bulk-swap')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async bulkSwap(@Tenant() tenantId: string, @Body('from') from: string, @Body('to') to: string) {
    return this.productionService.bulkSwapIngredient(tenantId, from, to);
  }

  // --- Batches ---
  @Post('batches')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async createBatch(@Tenant() tenantId: string, @Body() data: CreateBatchDto) {
    return this.productionService.createBatch(tenantId, data);
  }

  @Get('batches')
  async getBatches(
    @Tenant() tenantId: string,
    @Query('status') status?: string,
  ) {
    return this.productionService.getBatches(tenantId, status);
  }

  @Get('batches/:id')
  async getBatch(@Param('id') id: string, @Tenant() tenantId: string) {
    return this.productionService.getBatch(id, tenantId);
  }

  @Post('batches/:id/actions/volume-adjustment')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async adjustVolume(@Param('id') id: string, @Tenant() tenantId: string, @CurrentUser() user: any, @Body() dto: VolumeAdjustmentDto) {
    return this.productionService.adjustVolume(id, tenantId, dto, user.userId);
  }

  @Post('batches/:id/schedule')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async scheduleBatch(@Param('id') id: string, @Tenant() tenantId: string, @Body() dto: ScheduleBatchDto) {
    return this.productionService.scheduleBatch(id, tenantId, dto.plannedStartAt);
  }

  @Get('batches/:id/events')
  async getBatchEvents(@Param('id') id: string, @Tenant() tenantId: string) {
    return this.productionService.getBatchEvents(id, tenantId);
  }

  @Post('batches/:id/start')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async startBatch(@CurrentUser() user: any, @Param('id') id: string, @Tenant() tenantId: string) {
    return this.productionService.startBatch(id, tenantId, user.userId);
  }

  @Post('batches/:id/brew-sheet')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async updateBrewSheet(
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @CurrentUser() user: any,
    @Body() patch: Record<string, unknown>,
  ) {
    return this.productionService.updateBrewSheet(id, tenantId, patch ?? {}, user?.userId ?? null);
  }

  @Post('batches/:id/ferment')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async fermentBatch(@CurrentUser() user: any, 
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @Body('vesselId') vesselId?: string,
  ) {
    return this.productionService.fermentBatch(id, tenantId, vesselId, user.userId);
  }

  @Post('batches/:id/readings')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  @UsePipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }))
  async addReading(@CurrentUser() user: any, 
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @Body() reading: CreateReadingDto,
  ) {
    return this.productionService.addReading(id, tenantId, reading, user.userId);
  }

  @Post('batches/:id/transfer')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async transferBatch(@CurrentUser() user: any, 
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @Body('vesselId') vesselId: string,
  ) {
    return this.productionService.transferBatch(id, tenantId, { vesselId }, user.userId);
  }

  @Post('batches/:id/package')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async packageBatch(@CurrentUser() user: any, 
    @Param('id') id: string,
    @Tenant() tenantId: string,
    @Body() data: { actualVolume?: number },
  ) {
    return this.productionService.packageBatch(id, tenantId, data, user.userId);
  }

  @Get('alertes')
  async getAlertes(@Tenant() tenantId: string) {
    return this.productionService.getAlertes(tenantId);
  }

  @Post('vessels/:id/status')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async setVesselStatus(
    @Param('id') vesselId: string,
    @Tenant() tenantId: string,
    @Body('status') status: 'cleaning' | 'maintenance' | 'available',
  ) {
    return this.productionService.setVesselStatus(tenantId, vesselId, status);
  }

  // --- Vessels ---
  @Get('vessels')
  async getVessels(@Tenant() tenantId: string, @Query('date') date?: string) {
    return this.productionService.getVessels(tenantId);
  }

  @Post('vessels')
  @Roles(TenantRole.BREWER, TenantRole.OWNER)
  async createVessel(@Tenant() tenantId: string, @Body() data: any) {
    return this.productionService.createVessel(tenantId, data);
  }
}