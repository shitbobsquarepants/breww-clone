import { PlanController } from "./plan.controller";
import { CleaningController } from "./cleaning.controller";
import { VesselController } from "./vessel.controller";
import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Recipe, RecipeVersion, Batch, Vessel } from "./recipe.entity";
import { BatchEvent } from "./batch-event.entity";
import { RecipeSetting } from "./recipe-setting.entity";
import { InventoryModule } from "../inventory/inventory.module";
import { ProductionService } from "./production.service";
import { BeerXMLService } from "./beerxml.service";
import { BeerXMLController } from "./beerxml.controller";
import { ProductionController } from "./production.controller";

@Module({
  imports: [
    InventoryModule,
    TypeOrmModule.forFeature([Recipe, RecipeVersion, RecipeSetting, BatchEvent, Batch, Vessel]),
  ],
  providers: [ProductionService, BeerXMLService],
  controllers: [BeerXMLController, ProductionController, PlanController, CleaningController, VesselController],
  exports: [ProductionService, BeerXMLService],
})
export class ProductionModule {}
