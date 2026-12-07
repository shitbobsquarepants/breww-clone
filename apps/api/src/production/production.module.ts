import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Recipe, RecipeVersion, Batch, Vessel } from './recipe.entity';
import { ProductionService } from './production.service';
import { BeerXMLService } from './beerxml.service';
import { BeerXMLController } from './beerxml.controller';
import { ProductionController } from './production.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Recipe, RecipeVersion, Batch, Vessel])],
  providers: [ProductionService, BeerXMLService],
  controllers: [BeerXMLController, ProductionController],
  exports: [ProductionService, BeerXMLService],
})
export class ProductionModule {}