import { Injectable } from "@nestjs/common";

export interface ChannelFigures { revenue: number; cost: number }

@Injectable()
export class ProfitabilityService {
  calculateProfitPerUnit(revenue: number, cost: number, unitsSold: number): number {
    return unitsSold > 0 ? (revenue - cost) / unitsSold : 0;
  }

  calculateBreakEvenQuantity(fixedCosts: number, variableCostPerUnit: number, pricePerUnit: number): number {
    const margin = pricePerUnit - variableCostPerUnit;
    return margin > 0 ? Math.ceil(fixedCosts / margin) : Infinity;
  }

  calculateMarginByChannel(channelData: Map<string, ChannelFigures>) {
    const result = new Map<string, ChannelFigures & { profit: number; marginPercent: number }>();
    for (const [channel, d] of channelData.entries()) {
      const profit = d.revenue - d.cost;
      result.set(channel, { ...d, profit, marginPercent: d.revenue > 0 ? (profit / d.revenue) * 100 : 0 });
    }
    return result;
  }

  calculateMetrics(
    productId: string,
    productName: string,
    periodStart: Date,
    periodEnd: Date,
    revenues: Map<string, number>,
    costs: Map<string, number>,
  ) {
    const revenue = revenues.get(productId) ?? 0;
    const cost = costs.get(productId) ?? 0;
    const profit = revenue - cost;
    return {
      productId, productName, periodStart, periodEnd, revenue, cost, profit,
      marginPercent: revenue > 0 ? (profit / revenue) * 100 : 0,
    };
  }
}
