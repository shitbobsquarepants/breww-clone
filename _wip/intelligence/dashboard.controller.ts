import { Controller, Get, Query } from '@nestjs/common';
import { IntelligenceService } from './intelligence.service';

@Controller('intelligence/dashboard')
export class DashboardController {
  constructor(private readonly intelligenceService: IntelligenceService) {}

  @Get()
  async getDashboard(
    @Query('tenantId') tenantId: string,
    @Query('periodStart') periodStart: string,
    @Query('periodEnd') periodEnd: string,
  ) {
    const startDate = periodStart ? new Date(periodStart) : new Date();
    const endDate = periodEnd ? new Date(periodEnd) : new Date();
    return this.intelligenceService.generateDashboard(tenantId, startDate, endDate);
  }

  @Get('brewwql')
  async evaluateBrewwQL(@Query('query') query: string, @Query('records') records: string) {
    const recordArray = records ? JSON.parse(records) : [];
    return this.intelligenceService.evaluateBrewwQL(query, recordArray);
  }
}