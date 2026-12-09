import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Recipe, RecipeVersion, Batch, Vessel } from './recipe.entity';
import { RecipeSetting } from './recipe-setting.entity';
import { InventoryModule } from '../inventory/inventory.module';
import { ProductionService } from './production.service';
import { ProductionController } from './production.controller';

@Module({
<<<<<<< Updated upstream
  imports: [
    InventoryModule,
    TypeOrmModule.forFeature([Recipe, RecipeVersion, RecipeSetting, Batch, Vessel]),
  ],
  providers: [ProductionService, BeerXMLService],
  controllers: [BeerXMLController, ProductionController],
  exports: [ProductionService, BeerXMLService],
=======
  imports: [TypeOrmModule.forFeature([Recipe, RecipeVersion, Batch, Vessel])],
  providers: [ProductionService],
  controllers: [ProductionController],
  exports: [ProductionService],
>>>>>>> Stashed changes
})
export class ProductionModule {}
