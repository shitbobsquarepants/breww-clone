import { Param } from "@nestjs/common";
import { Controller, Get, Post, Body, Query } from '@nestjs/common';
import { IntelligenceService } from './intelligence.service';

@Controller('intelligence/report')
export class ReportController {
  constructor(private readonly intelligenceService: IntelligenceService) {}

  @Get('product/:productId')
  async getProductReport(
    @Param('productId') productId: string,
    @Query('productName') productName: string,
    @Query('periodStart') periodStart: string,
    @Query('periodEnd') periodEnd: string,
  ) {
    const startDate = periodStart ? new Date(periodStart) : new Date();
    const endDate = periodEnd ? new Date(periodEnd) : new Date();
    return this.intelligenceService.generateProductReport(
      productId,
      productName || 'Unknown Product',
      startDate,
      endDate,
    );
  }

  @Post()
  async generateSalesReport(
    @Body() body: { tenantId: string; periodStart: string; periodEnd: string },
  ) {
    const { tenantId, periodStart, periodEnd } = body;
    const startDate = periodStart ? new Date(periodStart) : new Date();
    const endDate = periodEnd ? new Date(periodEnd) : new Date();
    return this.intelligenceService.generateSalesReport(tenantId, startDate, endDate);
  }

  @Post('container-utilization')
  async generateContainerUtilizationReport(
    @Body() body: { tenantId: string; periodStart: string; periodEnd: string },
  ) {
    const { tenantId, periodStart, periodEnd } = body;
    const startDate = periodStart ? new Date(periodStart) : new Date();
    const endDate = periodEnd ? new Date(periodEnd) : new Date();
    return this.intelligenceService.generateContainerUtilizationReport(
      tenantId,
      startDate,
      endDate,
    );
  }

  @Post('predictive-insights')
  async getPredictiveInsights(
    @Body() body: { tenantId: string },
  ) {
    const { tenantId } = body;
    return this.intelligenceService.getPredictiveInsights(tenantId);
  }
}