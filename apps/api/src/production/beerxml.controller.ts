import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UseGuards,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { BeerXMLService } from './beerxml.service';
import { Recipe } from './recipe.entity';
import { AuthGuard } from '../common/guards/auth.guard';
import { BadRequestException } from '@nestjs/common';
import { Tenant } from '../common/decorators/tenant.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { TenantRole } from '@breww/shared';

@Controller('beerxml')
@UseGuards(AuthGuard)
export class BeerXMLController {
  constructor(private beerXMLService: BeerXMLService) {}

  @Get('recipes/:id')
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async getRecipe(@Param('id') id: string, @Tenant() tenantId: string) {
    return this.beerXMLService.getRecipeById(id, tenantId);
  }

  @Post('recipes/export/:id')
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async exportRecipe(@Param('id') id: string, @Tenant() tenantId: string) {
    const beerXML = await this.beerXMLService.exportRecipe(id, tenantId);
    return { beerXML, downloadedAt: new Date().toISOString() };
  }

  @Post('recipes/import')
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async importRecipe(
    @Body() beerXMLData: any,
    @Tenant() tenantId: string,
    @Body('createdBy') createdBy: string,
  ) {
    // Validate BeerXML first
    const validation = this.beerXMLService.validateBeerXML(beerXMLData);
    if (!validation.valid) {
      throw new BadRequestException(
        `Erreurs de validation BeerXML: ${validation.errors.join(', ')}`,
      );
    }

    // Check if recipe with same slug exists
    const slug = beerXMLData.recipe.slug;
    const existing = await this.beerXMLService.findRecipeBySlug(slug, tenantId);
    if (existing) {
      throw new BadRequestException(
        `Une recette avec le slug "${slug}" existe déjà. Impossible d'écraser sans confirmation.`,
      );
    }

    const result = await this.beerXMLService.importRecipe(
      beerXMLData,
      createdBy,
      tenantId,
    );

    return {
      ...result,
      message: 'Import BeerXML réussi - nouvelle recette créée',
    };
  }

  @Post('recipes/import/preview')
  @Roles(TenantRole.OWNER, TenantRole.BREWER)
  async importPreview(@Body() beerXMLData: any, @Tenant() tenantId: string) {
    const validation = this.beerXMLService.validateBeerXML(beerXMLData);
    if (!validation.valid) {
      return { valid: false, errors: validation.errors };
    }

    // Preview: show what would be imported without actually creating
    const recipeData = beerXMLData.recipe;
    const ingredients = recipeData.ingredients?.map((ing: any) => ({
      materialName: ing.materialName || 'Unknown',
      quantity: ing.quantity,
      unit: ing.unit,
    }));

    return {
      valid: true,
      preview: {
        name: recipeData.name,
        slug: recipeData.slug,
        description: recipeData.description,
        version: recipeData.version,
        ingredientCount: recipeData.ingredients?.length || 0,
        ingredients,
      },
    };
  }
}