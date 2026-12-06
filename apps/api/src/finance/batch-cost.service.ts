import { Injectable, Logger } from '@nestjs/common';

export interface LotCost {
  lotId: string;
  totalCost: number;
  totalQuantity: number;
  producedAt: Date;
}

@Injectable()
export class BatchCostService {
  private readonly logger = new Logger(BatchCostService.name);
  private lots: Map<string, LotCost> = new Map();

  recordLot(
    lotId: string,
    totalCost: number,
    totalQuantity: number,
    producedAt: Date = new Date(),
  ): void {
    this.lots.set(lotId, {
      lotId,
      totalCost,
      totalQuantity,
      producedAt,
    });
    this.logger.debug(`Lot ${lotId} recorded: cost=${totalCost}, quantity=${totalQuantity}`);
  }

  calculateCostPerUnit(lotId: string): number | null {
    const lot = this.lots.get(lotId);
    if (!lot) {
      this.logger.warn(`Lot ${lotId} not found`);
      return null;
    }
    if (lot.totalQuantity === 0) {
      this.logger.warn(`Lot ${lotId} has zero quantity`);
      return 0;
    }
    const costPerUnit = lot.totalCost / lot.totalQuantity;
    this.logger.debug(`Cost per unit for lot ${lotId}: ${costPerUnit}`);
    return costPerUnit;
  }

  calculateOverallAverage(): number {
    let totalCost = 0;
    let totalQuantity = 0;

    for (const lot of this.lots.values()) {
      totalCost += lot.totalCost;
      totalQuantity += lot.totalQuantity;
    }

    if (totalQuantity === 0) {
      return 0;
    }

    const averageCost = totalCost / totalQuantity;
    this.logger.debug(`Overall average cost: ${averageCost} (from ${this.lots.size} lots)`);
    return averageCost;
  }

  getCostPerUnit(lotId: string): number {
    const cost = this.calculateCostPerUnit(lotId);
    if (cost !== null && cost > 0) {
      return cost;
    }
    return this.calculateOverallAverage();
  }

  getAllLots(): Map<string, LotCost> {
    return this.lots;
  }

  getTotalCost(): number {
    return this.calculateOverallAverage() * this.getTotalQuantity();
  }

  getTotalQuantity(): number {
    let total = 0;
    for (const lot of this.lots.values()) {
      total += lot.totalQuantity;
    }
    return total;
  }
}