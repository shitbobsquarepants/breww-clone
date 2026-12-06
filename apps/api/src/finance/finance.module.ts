import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { BatchCostService } from './batch-cost.service';
import { TaxEngineService } from './tax-engine.service';
import { DutyEngineService } from './duty-engine.service';
import { ProfitabilityService } from './profitability.service';

@Module({
  providers: [BatchCostService, TaxEngineService, DutyEngineService, ProfitabilityService],
  controllers: [FinanceController],
  exports: [BatchCostService, TaxEngineService, DutyEngineService, ProfitabilityService],
})
export class FinanceModule {}
