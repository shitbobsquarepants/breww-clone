import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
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

  async updateBrewSheet(id: string, tenantId: string, patch: Record<string, unknown>) {
    const ALLOWED_SHEET_KEYS = ['stages', 'done', 'skipped', 'notes'];
    const batch = await this.getBatch(id, tenantId);
    const clean: Record<string, unknown> = {};
    for (const k of ALLOWED_SHEET_KEYS) if (k in patch) clean[k] = patch[k];
    batch.brewSheet = { ...(batch.brewSheet || {}), ...clean };
    return this.batchRepo.save(batch);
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