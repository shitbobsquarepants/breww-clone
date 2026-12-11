import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { StockItem, StockBatch, StockMovement, Supplier, StockLocation, InventoryReceipt } from "./inventory.entity";
import { InventoryService } from "./inventory.service";
import { InventoryController } from "./inventory.controller";

@Module({
  imports: [TypeOrmModule.forFeature([StockItem, StockBatch, StockMovement, Supplier, StockLocation, InventoryReceipt])],
  providers: [InventoryService],
  controllers: [InventoryController],
  exports: [InventoryService],
})
export class InventoryModule {}
