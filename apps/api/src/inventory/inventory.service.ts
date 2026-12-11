import { Injectable, NotFoundException, BadRequestException, ConflictException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, EntityManager } from "typeorm";
import { StockItem, StockBatch, StockMovement, Supplier, StockLocation, InventoryReceipt } from "./inventory.entity";

const TYPES = ["ingredient", "packaging", "cleaning", "other"];
const UNITS = ["kg", "g", "L", "mL", "hL", "unit"];
const DIM: Record<string, [string, number]> = { kg: ["mass", 1], g: ["mass", 0.001], L: ["vol", 1], mL: ["vol", 0.001], hL: ["vol", 100], unit: ["unit", 1] };
/** Convertit une quantité entre unités compatibles (kg/g, L/mL/hL, unit). null si incompatibles. */
export function convertQty(q: number, from: string, to: string): number | null {
  const a = DIM[from], b = DIM[to];
  if (!a || !b || a[0] !== b[0]) return null;
  return (q * a[1]) / b[1];
}
const round3 = (x: number) => Math.round(x * 1000) / 1000;
const n = (v: unknown) => (v === "" || v == null ? NaN : Number(String(v).replace(",", ".")));

@Injectable()
export class InventoryService {
  constructor(
    @InjectRepository(StockItem) private items: Repository<StockItem>,
    @InjectRepository(StockBatch) private batches: Repository<StockBatch>,
    @InjectRepository(StockMovement) private moves: Repository<StockMovement>,
    @InjectRepository(Supplier) private suppliers: Repository<Supplier>,
    @InjectRepository(StockLocation) private locations: Repository<StockLocation>,
    @InjectRepository(InventoryReceipt) private receipts: Repository<InventoryReceipt>,
    private ds: DataSource,
  ) {}

  async listItems(tenantId: string) {
    const items = await this.items.find({ where: { tenantId }, order: { name: "ASC" } });
    const sums: { id: string; qty: string }[] = await this.batches
      .createQueryBuilder("b").select("b.stockItemId", "id").addSelect("SUM(b.quantity)", "qty")
      .where("b.tenantId = \:tenantId", { tenantId }).groupBy("b.stockItemId").getRawMany();
    const map = new Map(sums.map((s) => [s.id, Number(s.qty)]));
    return items.map((i) => ({ ...i, onHand: map.get(i.id) ?? 0 }));
  }

  async getItem(tenantId: string, id: string) {
    const item = await this.items.findOne({ where: { id, tenantId } });
    if (!item) throw new NotFoundException("Stock item not found");
    const batches = await this.batches.find({ where: { stockItemId: id, tenantId }, order: { expiryDate: "ASC", createdAt: "ASC" } });
    const movements = await this.moves.find({ where: { stockItemId: id, tenantId }, order: { createdAt: "DESC" }, take: 50 });
    const live = batches.filter((b) => b.quantity > 0);
    return { ...item, onHand: live.reduce((s, b) => s + b.quantity, 0), batches: live, movements };
  }

  private cleanItem(d: any, partial = false) {
    const out: Partial<StockItem> = {};
    if (!partial || d.name !== undefined) {
      if (!String(d.name ?? "").trim()) throw new BadRequestException("Name required");
      out.name = String(d.name).trim();
    }
    if (!partial || d.unit !== undefined) {
      if (!UNITS.includes(d.unit)) throw new BadRequestException(`Unit must be one of ${UNITS.join(", ")}`);
      out.unit = d.unit;
    }
    if (d.type !== undefined) {
      if (!TYPES.includes(d.type)) throw new BadRequestException("Invalid type");
      out.type = d.type;
    }
    if (d.subType !== undefined) out.subType = d.subType || null;
    if (d.batchTracked !== undefined) out.batchTracked = !!d.batchTracked;
    if (d.reorderLevel !== undefined) { const r = n(d.reorderLevel); out.reorderLevel = Number.isFinite(r) ? r : null; }
    if (d.costPerUnit !== undefined) { const c = n(d.costPerUnit); if (!Number.isFinite(c) || c < 0) throw new BadRequestException("Invalid cost"); out.costPerUnit = c; }
    if (d.sku !== undefined) out.sku = d.sku || null;
    if (d.supplierId !== undefined) out.supplierId = d.supplierId || null;
    if (d.obsolete !== undefined) out.obsolete = !!d.obsolete;
    if (d.notes !== undefined) out.notes = d.notes || null;
    return out;
  }

  async createItem(tenantId: string, d: any) {
    const data = this.cleanItem(d);
    if (await this.items.findOne({ where: { tenantId, name: data.name } })) throw new ConflictException("A stock item with this name already exists");
    return this.items.save(this.items.create({ type: "ingredient", ...data, tenantId }));
  }

  async updateItem(tenantId: string, id: string, d: any) {
    const item = await this.items.findOne({ where: { id, tenantId } });
    if (!item) throw new NotFoundException("Stock item not found");
    Object.assign(item, this.cleanItem(d, true));
    return this.items.save(item);
  }

  async adjust(tenantId: string, itemId: string, d: any, userId: string | null) {
    const reason = String(d.reason ?? "").trim();
    if (!reason) throw new BadRequestException("Reason required");
    const item = await this.items.findOne({ where: { id: itemId, tenantId } });
    if (!item) throw new NotFoundException("Stock item not found");
    return this.ds.transaction(async (em) => {
      if (d.batchId) {
        const b = await em.findOne(StockBatch, { where: { id: d.batchId, tenantId, stockItemId: itemId } });
        if (!b) throw new NotFoundException("Batch not found");
        const q = n(d.newQuantity);
        if (!Number.isFinite(q) || q < 0) throw new BadRequestException("Invalid quantity");
        const delta = q - b.quantity;
        b.quantity = q;
        if (d.costPerUnit !== undefined) { const c = n(d.costPerUnit); if (Number.isFinite(c) && c >= 0) b.costPerUnit = c; }
        await em.save(b);
        if (delta !== 0) await em.save(em.create(StockMovement, { tenantId, stockItemId: itemId, batchId: b.id, delta, kind: "adjustment", reason, userId }));
        return { ok: true };
      }
      const delta = n(d.delta);
      if (!Number.isFinite(delta) || delta === 0) throw new BadRequestException("Delta required");
      if (delta > 0) {
        const b = await em.save(em.create(StockBatch, { tenantId, stockItemId: itemId, batchCode: d.batchCode || null, quantity: delta, costPerUnit: n(d.costPerUnit) >= 0 ? n(d.costPerUnit) : item.costPerUnit, expiryDate: d.expiryDate || null, locationId: d.locationId || null }));
        await em.save(em.create(StockMovement, { tenantId, stockItemId: itemId, batchId: b.id, delta, kind: "adjustment", reason, userId }));
      } else {
        await this.consumeFifo(em, tenantId, itemId, -delta, "adjustment", reason, userId);
      }
      return { ok: true };
    });
  }

  /** Consomme en FIFO (péremption la plus proche d'abord). Échoue si le stock est insuffisant. Retourne les lots touchés. */
  async consumeFifo(
    em: EntityManager, tenantId: string, itemId: string, qty: number, kind: string, reason: string | null, userId: string | null, brewBatchId: string | null = null,
  ): Promise<Array<{ batchId: string; qty: number }>> {
    const list = await em.find(StockBatch, { where: { tenantId, stockItemId: itemId }, order: { expiryDate: "ASC", createdAt: "ASC" } });
    const live = list.filter((b) => b.quantity > 0);
    if (round3(live.reduce((s, b) => s + b.quantity, 0)) < qty) throw new BadRequestException("Insufficient stock");
    let left = qty;
    const allocations: Array<{ batchId: string; qty: number }> = [];
    for (const b of live) {
      if (left <= 0) break;
      const take = Math.min(b.quantity, left);
      b.quantity = round3(b.quantity - take);
      left = round3(left - take);
      await em.save(b);
      await em.save(em.create(StockMovement, { tenantId, stockItemId: itemId, batchId: b.id, delta: -take, kind, reason, userId, brewBatchId }));
      allocations.push({ batchId: b.id, qty: take });
    }
    return allocations;
  }

  /** Restitue une consommation (annulation) dans les lots d'origine ; recrée un lot si l'original a disparu. */
  async restore(
    em: EntityManager, tenantId: string, itemId: string, allocations: Array<{ batchId: string; qty: number }>, reason: string, userId: string | null, brewBatchId: string | null,
  ) {
    for (const al of allocations) {
      let b = await em.findOne(StockBatch, { where: { id: al.batchId, tenantId, stockItemId: itemId } });
      if (b) { b.quantity = round3(b.quantity + al.qty); await em.save(b); }
      else {
        const item = await em.findOne(StockItem, { where: { id: itemId, tenantId } });
        b = await em.save(em.create(StockBatch, { tenantId, stockItemId: itemId, quantity: al.qty, costPerUnit: item?.costPerUnit ?? 0 }));
      }
      await em.save(em.create(StockMovement, { tenantId, stockItemId: itemId, batchId: b.id, delta: al.qty, kind: "consumption", reason, userId, brewBatchId }));
    }
  }

  listSuppliers(tenantId: string) { return this.suppliers.find({ where: { tenantId }, order: { name: "ASC" } }); }
  async createSupplier(tenantId: string, d: any) {
    if (!String(d.name ?? "").trim()) throw new BadRequestException("Name required");
    return this.suppliers.save(this.suppliers.create({ tenantId, name: d.name.trim(), email: d.email || null, phone: d.phone || null, notes: d.notes || null }));
  }
  async updateSupplier(tenantId: string, id: string, d: any) {
    const s = await this.suppliers.findOne({ where: { id, tenantId } });
    if (!s) throw new NotFoundException("Supplier not found");
    if (d.name !== undefined) { if (!String(d.name).trim()) throw new BadRequestException("Name required"); s.name = d.name.trim(); }
    if (d.email !== undefined) s.email = d.email || null;
    if (d.phone !== undefined) s.phone = d.phone || null;
    if (d.notes !== undefined) s.notes = d.notes || null;
    return this.suppliers.save(s);
  }
  listLocations(tenantId: string) { return this.locations.find({ where: { tenantId }, order: { name: "ASC" } }); }
  async createLocation(tenantId: string, d: any) {
    if (!String(d.name ?? "").trim()) throw new BadRequestException("Name required");
    return this.locations.save(this.locations.create({ tenantId, name: d.name.trim() }));
  }

  listReceipts(tenantId: string) { return this.receipts.find({ where: { tenantId }, order: { createdAt: "DESC" }, take: 200 }); }

  async createReceipt(tenantId: string, d: any, userId: string | null) {
    const lines = Array.isArray(d.lines) ? d.lines : [];
    if (!lines.length) throw new BadRequestException("At least one line required");
    return this.ds.transaction(async (em) => {
      const clean: InventoryReceipt["lines"] = [];
      let total = 0;
      const receipt = await em.save(em.create(InventoryReceipt, {
        tenantId, reference: d.reference || null, supplierId: d.supplierId || null, locationId: d.locationId || null,
        receivedAt: d.receivedAt || new Date().toISOString().slice(0, 10), notes: d.notes || null, lines: [], totalCost: 0,
      }));
      for (const l of lines) {
        const item = await em.findOne(StockItem, { where: { id: l.stockItemId, tenantId } });
        if (!item) throw new BadRequestException("Unknown stock item");
        const qty = n(l.quantity); const cost = n(l.costPerUnit);
        if (!Number.isFinite(qty) || qty <= 0) throw new BadRequestException(`Invalid quantity for ${item.name}`);
        const c = Number.isFinite(cost) && cost >= 0 ? cost : item.costPerUnit;
        if (item.batchTracked && !String(l.batchCode ?? "").trim()) throw new BadRequestException(`Batch code required for ${item.name}`);
        const b = await em.save(em.create(StockBatch, { tenantId, stockItemId: item.id, batchCode: l.batchCode || null, locationId: d.locationId || null, quantity: qty, costPerUnit: c, expiryDate: l.expiryDate || null, receiptId: receipt.id }));
        await em.save(em.create(StockMovement, { tenantId, stockItemId: item.id, batchId: b.id, delta: qty, kind: "receipt", reason: d.reference ? `Réception ${d.reference}` : "Réception", userId }));
        if (Number.isFinite(cost) && cost >= 0) { item.costPerUnit = cost; await em.save(item); }
        clean.push({ stockItemId: item.id, quantity: qty, costPerUnit: c, batchCode: l.batchCode || null, expiryDate: l.expiryDate || null });
        total += qty * c;
      }
      receipt.lines = clean; receipt.totalCost = Math.round(total * 100) / 100;
      return em.save(receipt);
    });
  }
}
