import { Module } from '@nestjs/common';
import { IntelligenceService } from './intelligence.service';
import { DashboardController } from './dashboard.controller';
import { ReportController } from './report.controller';

@Module({
  providers: [IntelligenceService],
  controllers: [DashboardController, ReportController],
  exports: [IntelligenceService],
})
export class IntelligenceModule {}
