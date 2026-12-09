import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { InventoryService, convertQty } from '../inventory/inventory.service';
import { StockItem } from '../inventory/inventory.entity';
import { RecipeSetting } from './recipe-setting.entity';
import { Recipe, RecipeVersion, Batch, Vessel } from './recipe.entity';
import { convertUoM } from '@breww/shared';

@Injectable()
export class ProductionService {
  constructor(
    @InjectRepository(Recipe) private recipeRepo: Repository<Recipe>,
    @InjectRepository(RecipeVersion) private recipeVersionRepo: Repository<RecipeVersion>,
    @InjectRepository(RecipeSetting) private settingRepo: Repository<RecipeSetting>,
    @InjectRepository(Batch) private batchRepo: Repository<Batch>,
    @InjectRepository(Vessel) private vesselRepo: Repository<Vessel>,
    private dataSource: DataSource,
    private inventory: InventoryService,
  ) {}

  // --- Recipes ---

  async createRecipe(tenantId: string, data: any) {
    const recipe = this.recipeRepo.create({
      ...data,
      tenantId,
      version: 1,
    });
    return this.recipeRepo.save(recipe);
  }

  async getRecipes(tenantId: string) {
    return this.recipeRepo.find({ where: { tenantId } });
  }

  async getRecipe(id: string, tenantId: string) {
    const recipe = await this.recipeRepo.findOne({ where: { id, tenantId } });
    if (!recipe) throw new NotFoundException('Recipe not found');
    return recipe;
  }

  async saveRecipeDraft(tenantId: string, id: string, draft: unknown) {
    const recipe = await this.getRecipe(id, tenantId);
    const spec = { ...(recipe.specifications || {}) } as Record<string, unknown>;
    if (draft) spec.draft = draft;
    else delete spec.draft;
    recipe.specifications = spec;
    return this.recipeRepo.save(recipe);
  }

  async createRecipeVersion(tenantId: string, recipeId: string, data: any, createdBy: string) {
    const recipe = await this.getRecipe(recipeId, tenantId);
    const nextVersion = recipe.version + 1;

    const version = this.recipeVersionRepo.create({
      recipeId,
      version: nextVersion,
      ...data,
      createdBy,
    });
    const saved = await this.recipeVersionRepo.save(version);

    // Update recipe to point to new version
    recipe.version = nextVersion;
    recipe.name = data.name ?? recipe.name;
    recipe.description = data.description ?? recipe.description;
    recipe.ingredients = data.ingredients ?? recipe.ingredients;
    recipe.specifications = data.specifications ?? recipe.specifications;
    recipe.customCalculations = data.customCalculations ?? recipe.customCalculations;
    recipe.status = 'active';
    await this.recipeRepo.save(recipe);

    return saved;
  }

  private static SETTING_KINDS = ['input_variables', 'calculated_variables', 'stage_types'];

  async getSetting(tenantId: string, kind: string) {
    if (!ProductionService.SETTING_KINDS.includes(kind)) throw new BadRequestException('Unknown setting');
    const row = await this.settingRepo.findOne({ where: { tenantId, kind } });
    return { kind, data: row ? row.data : null };
  }

  async putSetting(tenantId: string, kind: string, data: unknown) {
    if (!ProductionService.SETTING_KINDS.includes(kind)) throw new BadRequestException('Unknown setting');
    if (!Array.isArray(data)) throw new BadRequestException('data must be an array');
    let row = await this.settingRepo.findOne({ where: { tenantId, kind } });
    if (!row) row = this.settingRepo.create({ tenantId, kind });
    row.data = data;
    await this.settingRepo.save(row);
    return { kind, data: row.data };
  }

  async updateRecipeDetails(
    tenantId: string,
    id: string,
    d: { name?: string; beer?: string; wastageHl?: number; obsolete?: boolean },
  ) {
    const recipe = await this.getRecipe(id, tenantId);
    if (d.name !== undefined) {
      if (!d.name.trim()) throw new BadRequestException('Name required');
      recipe.name = d.name.trim();
    }
    const patch: Record<string, unknown> = {};
    if (d.beer !== undefined) patch.beer = d.beer;
    if (d.wastageHl !== undefined) patch.wastageHl = Number(d.wastageHl) || 0;
    const spec: any = { ...(recipe.specifications || {}) };
    if (Object.keys(patch).length) {
      spec.details = { ...(spec.details ?? {}), ...patch };
      if (spec.draft?.details) spec.draft = { ...spec.draft, details: { ...spec.draft.details, ...patch } };
    }
    recipe.specifications = spec;
    if (d.obsolete !== undefined) {
      recipe.status = d.obsolete ? 'obsolete' : recipe.version > 1 ? 'active' : 'draft';
    }
    return this.recipeRepo.save(recipe);
  }

  async bulkSwapIngredient(tenantId: string, from: string, to: string) {
    if (!from?.trim() || !to?.trim()) throw new BadRequestException('from and to required');
    const swap = (stages: any[]) =>
      stages.map((s) => ({
        ...s,
        actions: (s.actions ?? []).map((a: any) => (a.kind === 'ingredient' && a.label === from ? { ...a, label: to } : a)),
      }));
    const recipes = await this.recipeRepo.find({ where: { tenantId } });
    let changed = 0;
    for (const r of recipes) {
      const before = JSON.stringify([r.specifications, r.ingredients]);
      const spec: any = { ...(r.specifications || {}) };
      if (Array.isArray(spec.stages)) spec.stages = swap(spec.stages);
      if (Array.isArray(spec.draft?.stages)) spec.draft = { ...spec.draft, stages: swap(spec.draft.stages) };
      const ings = (r.ingredients ?? []).map((i) => (i.materialName === from ? { ...i, materialName: to } : i));
      if (JSON.stringify([spec, ings]) !== before) {
        r.specifications = spec;
        r.ingredients = ings;
        await this.recipeRepo.save(r);
        changed++;
      }
    }
    return { changed };
  }

  // --- Batches ---

  async createBatch(tenantId: string, data: any) {
    const batch = this.batchRepo.create({
      ...data,
      tenantId,
      status: 'planned',
    });
    return this.batchRepo.save(batch);
  }

  async getBatches(tenantId: string, status?: string) {
    const where: any = { tenantId };
    if (status) where.status = status;
    return this.batchRepo.find({ where, order: { createdAt: 'DESC' } });
  }

  async getBatch(id: string, tenantId: string) {
    const batch = await this.batchRepo.findOne({ where: { id, tenantId } });
    if (!batch) throw new NotFoundException('Batch not found');
    return batch;
  }

  async startBatch(id: string, tenantId: string) {
    const batch = await this.getBatch(id, tenantId);
    if (batch.status !== 'planned') {
      throw new ConflictException('Batch is not in planned status');
    }
    batch.status = 'brewing';
    batch.startedAt = new Date();
    return this.batchRepo.save(batch);
  }

  async updateBrewSheet(id: string, tenantId: string, patch: Record<string, unknown>, userId: string | null = null) {
    const ALLOWED_SHEET_KEYS = ['stages', 'done', 'skipped', 'notes'];
    return this.dataSource.transaction(async (em) => {
      const batch = await em.findOne(Batch, { where: { id, tenantId } });
      if (!batch) throw new NotFoundException('Batch not found');
      const clean: Record<string, unknown> = {};
      for (const k of ALLOWED_SHEET_KEYS) if (k in patch) clean[k] = patch[k];
      batch.brewSheet = { ...(batch.brewSheet || {}), ...clean };
      if ('done' in clean || 'skipped' in clean || 'stages' in clean) await this.reconcileConsumption(em, batch, tenantId, userId);
      return em.save(batch);
    });
  }

  /**
   * Aligne le stock sur la brew sheet : chaque ingrédient lié à un stock item, coché et non passé, est déduit (FIFO) une seule fois ;
   * décoché ou passé, il est restitué. Quantités mises à l'échelle du volume planifié du brassin. Tout est annulé si une ligne échoue.
   */
  private async reconcileConsumption(em: EntityManager, batch: Batch, tenantId: string, userId: string | null) {
    const sheet: any = batch.brewSheet || {};
    const stages: any[] = Array.isArray(sheet.stages) ? sheet.stages : [];
    const done = sheet.done ?? {};
    const skipped = sheet.skipped ?? {};
    const consumed: Record<string, any> = { ...(sheet.consumed ?? {}) };

    const want = new Map<string, any>();
    for (const s of stages) for (const a of s.actions ?? []) {
      if (a.kind === 'ingredient' && a.stockItemId && done[a.id] && !skipped[a.id]) want.set(a.id, a);
    }

    for (const [aid, c] of Object.entries(consumed)) {
      if (want.has(aid)) continue;
      await this.inventory.restore(em, tenantId, c.stockItemId, c.allocations ?? [], `Annulation — brassin ${batch.name}`, userId, batch.id);
      delete consumed[aid];
    }

    let factor = 1;
    const recipe = await em.findOne(Recipe, { where: { id: batch.recipeId, tenantId } });
    const baseHl = Number((recipe?.specifications as any)?.details?.batchSizeHl);
    const planned = batch.plannedVolume != null ? Number(batch.plannedVolume) : NaN;
    if (baseHl > 0 && planned > 0) factor = (batch.plannedVolumeUnit === 'hL' ? planned : planned / 100) / baseHl;

    for (const [aid, a] of want) {
      if (consumed[aid]) continue;
      const item = await em.findOne(StockItem, { where: { id: a.stockItemId, tenantId } });
      if (!item) throw new ConflictException(`Stock item introuvable pour « ${a.label} »`);
      const q = convertQty(Number(a.quantity ?? 0) * factor, a.unit, item.unit);
      if (q == null) throw new BadRequestException(`Unité incompatible pour « ${item.name} » (${a.unit} → ${item.unit})`);
      const qty = Math.round(q * 1000) / 1000;
      if (qty <= 0) continue;
      let allocations: Array<{ batchId: string; qty: number }>;
      try {
        allocations = await this.inventory.consumeFifo(em, tenantId, item.id, qty, 'consumption', `Brassin ${batch.name} — ${a.label}`, userId, batch.id);
      } catch (e: any) {
        if (e?.message === 'Insufficient stock') throw new ConflictException(`Stock insuffisant pour « ${item.name} » : besoin de ${qty} ${item.unit}`);
        throw e;
      }
      consumed[aid] = { stockItemId: item.id, name: item.name, quantity: qty, unit: item.unit, allocations };
    }
    batch.brewSheet = { ...sheet, consumed };
  }

  private async setVesselStatus(tenantId: string, vesselId: string | null | undefined, status: 'available' | 'occupied') {
    if (!vesselId) return;
    await this.vesselRepo.update({ id: vesselId, tenantId }, { status });
  }

  async fermentBatch(id: string, tenantId: string, vesselId?: string) {
    const batch = await this.getBatch(id, tenantId);
    if (batch.status !== 'brewing') {
      throw new ConflictException('Batch must be brewing');
    }
    if (vesselId && vesselId !== batch.vesselId) {
      const vessel = await this.vesselRepo.findOne({ where: { id: vesselId, tenantId } });
      if (!vessel) throw new NotFoundException('Vessel not found');
      if (vessel.status !== 'available') throw new ConflictException('Vessel is not available');
      await this.setVesselStatus(tenantId, batch.vesselId, 'available');
      await this.setVesselStatus(tenantId, vesselId, 'occupied');
      batch.vesselId = vesselId;
    }
    batch.status = 'fermenting';
    return this.batchRepo.save(batch);
  }

  async addReading(id: string, tenantId: string, reading: any) {
    const batch = await this.getBatch(id, tenantId);
    batch.readings = [...(batch.readings || []), { ...reading, takenAt: new Date().toISOString() }];
    return this.batchRepo.save(batch);
  }

  async packageBatch(id: string, tenantId: string, data: any) {
    const batch = await this.getBatch(id, tenantId);
    if (batch.status !== 'fermenting' && batch.status !== 'brewing') {
      throw new ConflictException('Batch must be fermenting or brewing before packaging');
    }
    batch.status = 'packaged';
    batch.finishedAt = new Date();
    await this.setVesselStatus(tenantId, batch.vesselId, 'available');
    return this.batchRepo.save(batch);
  }

  // --- Vessels ---

  async getVessels(tenantId: string) {
    return this.vesselRepo.find({ where: { tenantId } });
  }

  async createVessel(tenantId: string, data: any) {
    return this.vesselRepo.save(this.vesselRepo.create({ ...data, tenantId }));
  }

  async checkVesselConflict(tenantId: string, vesselId: string, from: Date, to: Date) {
    const vessel = await this.vesselRepo.findOne({ where: { id: vesselId, tenantId } });
    if (!vessel) throw new NotFoundException('Vessel not found');

    const conflict = await this.vesselRepo.findOne({
      where: {
        id: vesselId,
        tenantId,
        status: 'occupied',
      },
    });
    return Boolean(conflict);
  }
}