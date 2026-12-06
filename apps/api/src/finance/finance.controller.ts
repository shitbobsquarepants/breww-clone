import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseInterceptors,
  ClassSerializerInterceptor,
} from '@nestjs/common';
import { BatchCostService } from './batch-cost.service';
import { TaxEngineService } from './tax-engine.service';
import { DutyEngineService } from './duty-engine.service';
import { ProfitabilityService } from './profitability.service';

@Controller('finance')
@UseInterceptors(ClassSerializerInterceptor)
export class FinanceController {
  constructor(
    private readonly batchCostService: BatchCostService,
    private readonly taxEngineService: TaxEngineService,
    private readonly dutyEngineService: DutyEngineService,
    private readonly profitabilityService: ProfitabilityService,
  ) {}

  @Get('batch-cost/:lotId')
  getCostPerUnit(@Param('lotId') lotId: string) {
    const cost = this.batchCostService.getCostPerUnit(lotId);
    return { lotId, costPerUnit: cost, calculatedAt: new Date() };
  }

  @Post('batch-cost')
  recordLot(@Body() body: { lotId: string; totalCost: number; totalQuantity: number }) {
    const { lotId, totalCost, totalQuantity } = body;
    this.batchCostService.recordLot(lotId, totalCost, totalQuantity);
    return { message: 'Lot recorded successfully', lotId, totalCost, totalQuantity };
  }

  @Get('batch-cost')
  getAllLots() {
    const lots = this.batchCostService.getAllLots();
    const summary = lots.size ? this.batchCostService.calculateOverallAverage() : 0;
    return { lotCount: lots.size, overallAverageCost: summary, lots: Array.from(lots.values()).map(lot => ({
      lotId: lot.lotId,
      totalCost: lot.totalCost,
      totalQuantity: lot.totalQuantity,
      costPerUnit: this.batchCostService.calculateCostPerUnit(lot.lotId),
    })) };
  }

  @Get('tax-rates/french')
  getFrenchTaxRates(@Query('category') category?: 'standard' | 'reduced' | 'super-reduced' | 'zero') {
    const rates = this.taxEngineService.getFrenchVatRates();
    const result = category ? (rates.get(category) || { message: 'Rate not found' }) : Array.from(rates.values());
    return { jurisdiction: 'France', category, rates: result };
  }

  @Get('tax-rates/calculate')
  calculateVat(
    @Query('amount') amount: number,
    @Query('countryCode') countryCode: string,
    @Query('category') category?: 'standard' | 'reduced' | 'super-reduced' | 'zero',
  ) {
    const vatAmount = this.taxEngineService.calculateVatAmount(Number(amount), countryCode, category);
    const totalWithVat = this.taxEngineService.calculateTotalWithVat(Number(amount), countryCode, category);
    return { amount, countryCode, category: category || 'standard', vatAmount, totalWithVat };
  }

  @Get('duty-rates/:jurisdiction')
  getDutyRates(@Param('jurisdiction') jurisdiction: string, @Query('category') category?: 'alcohol' | 'consumption') {
    const rate = this.dutyEngineService.getDutyRate(jurisdiction, "standard", category);
    return { jurisdiction, category: category || 'consumption', dutyRate: rate || { message: 'Rate not found' } };
  }

  @Post('duty/calculate')
  calculateDuty(
    @Body() body: { hectoliters: number; alcoholByVolume: number; jurisdiction: string; category?: 'alcohol' | 'consumption' },
  ) {
    const { hectoliters, alcoholByVolume, jurisdiction, category } = body;
    const dutyAmount = this.dutyEngineService.calculateDutyAmount(hectoliters, alcoholByVolume, jurisdiction, category);
    return { hectoliters, alcoholByVolume, jurisdiction, category: category || 'consumption', dutyAmount };
  }

  @Get('profitability/:productId')
  getProfitability(
    @Param('productId') productId: string,
    @Query('productName') productName?: string,
    @Query('periodStart') periodStart?: string,
    @Query('periodEnd') periodEnd?: string,
  ) {
    const startDate = periodStart ? new Date(periodStart) : new Date();
    const endDate = periodEnd ? new Date(periodEnd) : new Date();
    const metrics = this.profitabilityService.calculateMetrics(productId, productName || 'Unknown Product', startDate, endDate, new Map(), new Map());
    return { productId, productName: metrics.productName, period: { start: startDate, end: endDate }, metrics };
  }

  @Post('profitability/by-channel')
  getMarginByChannel(@Body() body: { channelData: Record<string, { revenue: number; cost: number }> }) {
    const margins = this.profitabilityService.calculateMarginByChannel(new Map(Object.entries(body.channelData)));
    return { channelMargins: Array.from(margins.entries()).map(([channel, data]) => ({ channel, ...data })) };
  }

  @Post('profitability/profit-per-unit')
  getProfitPerUnit(@Body() body: { revenue: number; cost: number; unitsSold: number }) {
    const { revenue, cost, unitsSold } = body;
    const profitPerUnit = this.profitabilityService.calculateProfitPerUnit(revenue, cost, unitsSold);
    return { revenue, cost, unitsSold, profitPerUnit };
  }

  @Post('profitability/break-even')
  getBreakEvenQuantity(
    @Body() body: { fixedCosts: number; variableCostPerUnit: number; pricePerUnit: number },
  ) {
    const { fixedCosts, variableCostPerUnit, pricePerUnit } = body;
    const breakEven = this.profitabilityService.calculateBreakEvenQuantity(fixedCosts, variableCostPerUnit, pricePerUnit);
    return {
      fixedCosts,
      variableCostPerUnit,
      pricePerUnit,
      breakEvenQuantity: isFinite(breakEven) ? breakEven : 0,
      willNeverBreakEven: !isFinite(breakEven),
    };
  }
}
