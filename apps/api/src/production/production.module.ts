import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Recipe, RecipeVersion, Batch, Vessel } from './recipe.entity';
import { RecipeStep } from './recipe/recipe-step.entity';
import { RecipeAction } from './recipe/recipe-action.entity';
import { ProductionService } from './production.service';
import { BeerXMLService } from './beerxml.service';
import { BeerXMLController } from './beerxml.controller';
import { ProductionController } from './production.controller';
import { RecipeService } from './recipe/recipe.service';
import { RecipeController } from './recipe/recipe.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Recipe, RecipeVersion, RecipeStep, RecipeAction, Batch, Vessel]),
  ],
  providers: [ProductionService, BeerXMLService, RecipeService],
  controllers: [BeerXMLController, ProductionController, RecipeController],
  exports: [ProductionService, BeerXMLService],
})
export class ProductionModule {}
