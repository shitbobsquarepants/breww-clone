import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BatchCost, StockValuationSnapshot } from './batch-cost.entity';
import { Batch } from '../production/recipe.entity';
import { StockBatch, StockItem } from '../inventory/inventory.entity';
import { FinanceController } from './finance.controller';
import { BatchCostService } from './batch-cost.service';
import { TaxEngineService } from './tax-engine.service';
import { DutyEngineService } from './duty-engine.service';
import { ProfitabilityService } from './profitability.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([BatchCost, StockValuationSnapshot, Batch, StockBatch, StockItem]),
  ],
  providers: [BatchCostService, TaxEngineService, DutyEngineService, ProfitabilityService],
  controllers: [FinanceController],
  exports: [BatchCostService, TaxEngineService, DutyEngineService, ProfitabilityService],
})
export class FinanceModule {}
