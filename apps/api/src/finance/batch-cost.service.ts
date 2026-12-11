import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BatchCost, StockValuationSnapshot } from './batch-cost.entity';
import { Batch } from '../production/recipe.entity';
import { StockBatch, StockItem } from '../inventory/inventory.entity';

/** Fonctions pures réutilisables (et testées) : coût unitaire et moyenne pondérée. */
export const computeCostPerUnit = (totalCost: number, quantity: number): number | null =>
  quantity > 0 ? Math.round((totalCost / quantity) * 10000) / 10000 : null;

export const computeWeightedAverage = (lines: Array<{ totalCost: number; totalQuantity: number }>): number => {
  const cost = lines.reduce((s, l) => s + l.totalCost, 0);
  const qty = lines.reduce((s, l) => s + l.totalQuantity, 0);
  return qty > 0 ? Math.round((cost / qty) * 10000) / 10000 : 0;
};

@Injectable()
export class BatchCostService {
  constructor(
    @InjectRepository(BatchCost) private costs: Repository<BatchCost>,
    @InjectRepository(StockValuationSnapshot) private snapshots: Repository<StockValuationSnapshot>,
    @InjectRepository(Batch) private batches: Repository<Batch>,
    @InjectRepository(StockBatch) private stockBatches: Repository<StockBatch>,
    @InjectRepository(StockItem) private stockItems: Repository<StockItem>,
  ) {}

  /** Recalcule le coût d'un brassin depuis brewSheet.consumed (allocations FIFO réelles du stock). */
  async computeForBatch(tenantId: string, batchId: string): Promise<BatchCost> {
    const batch = await this.batches.findOne({ where: { id: batchId, tenantId } });
    if (!batch) throw new NotFoundException('Batch not found');
    const consumed: Record<string, any> = (batch.brewSheet as any)?.consumed ?? {};
    const breakdown: BatchCost['breakdown'] = [];
    let total = 0;
    for (const c of Object.values(consumed)) {
      if (!c?.stockItemId) continue;
      const item = await this.stockItems.findOne({ where: { id: c.stockItemId, tenantId } });
      const name: string = item?.name ?? c.name ?? 'Ingrédient';
      let cost = 0;
      const allocations: Array<{ batchId: string; qty: number }> = Array.isArray(c.allocations) ? c.allocations : [];
      for (const a of allocations) {
        const lot = await this.stockBatches.findOne({ where: { id: a.batchId } });
        cost += Number(lot?.costPerUnit ?? 0) * Number(a.qty ?? 0);
      }
      if (!allocations.length) cost = Number(c.quantity ?? 0) * Number(item?.costPerUnit ?? 0);
      cost = Math.round(cost * 100) / 100;
      total += cost;
      breakdown.push({ stockItemId: c.stockItemId, name, quantity: Number(c.quantity ?? 0), unit: c.unit ?? item?.unit ?? '', cost });
    }
    total = Math.round(total * 100) / 100;
    const planned = batch.plannedVolume != null ? Number(batch.plannedVolume) : null;
    const unit = batch.plannedVolumeUnit ?? 'hL';
    const plannedHl = planned != null ? planned * (unit === 'hL' ? 1 : 100) : null;
    const costPerHl = plannedHl && plannedHl > 0 ? Math.round((total / plannedHl) * 10000) / 10000 : null;
    let row = await this.costs.findOne({ where: { batchId, tenantId } });
    if (!row) {
      row = this.costs.create({ tenantId, batchId });
    }
    row.breakdown = breakdown;
    row.ingredientsCost = Math.round(breakdown.reduce((s, b) => s + b.cost, 0) * 100) / 100;
    row.dutyCost = 0; // accise : tranche 3
    row.totalCost = total;
    row.plannedVolume = planned;
    row.volumeUnit = unit;
    row.costPerHl = costPerHl;
    row.computedAt = new Date();
    return this.costs.save(row);
  }

  listCosts(tenantId: string) {
    return this.costs.find({ where: { tenantId }, order: { computedAt: 'DESC' } });
  }

  async getCost(tenantId: string, batchId: string) {
    const row = await this.costs.findOne({ where: { batchId, tenantId } });
    if (!row) throw new NotFoundException("Batch cost not found — lance un calcul d'abord");
    return row;
  }

  /** Instantané de la valeur du stock : somme des lots vivants × coût unitaire réel. */
  async createValuationSnapshot(tenantId: string): Promise<StockValuationSnapshot> {
    const lots = await this.stockBatches.find({ where: { tenantId } });
    const live = lots.filter((l) => Number(l.quantity) > 0);
    const items: StockValuationSnapshot['items'] = [];
    for (const l of live) {
      const item = await this.stockItems.findOne({ where: { id: l.stockItemId, tenantId } });
      const value = Math.round(Number(l.quantity) * Number(l.costPerUnit) * 100) / 100;
      items.push({ stockItemId: l.stockItemId, name: item?.name ?? 'Inconnu', quantity: Number(l.quantity), unit: item?.unit ?? '', value });
    }
    const totalValue = Math.round(items.reduce((s, i) => s + i.value, 0) * 100) / 100;
    return this.snapshots.save(this.snapshots.create({ tenantId, items, totalValue, takenAt: new Date() }));
  }

  listSnapshots(tenantId: string) {
    return this.snapshots.find({ where: { tenantId }, order: { takenAt: 'DESC' }, take: 24 });
  }
}
