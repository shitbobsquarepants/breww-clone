import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository, DataSource, EntityManager } from "typeorm";
import { InventoryService, convertQty } from "../inventory/inventory.service";
import { StockItem } from "../inventory/inventory.entity";
import { RecipeSetting } from "./recipe-setting.entity";
import { Recipe, RecipeVersion, Batch, Vessel } from "./recipe.entity";
import { BatchEvent } from "./batch-event.entity";
import { convertUoM } from "@breww/shared";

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

  private logEvent(em: EntityManager, batch: Batch, type: string, summary: string, actorId?: string) {
    return em.insert(BatchEvent, { tenantId: batch.tenantId, batchId: batch.id, type, summary, actorId: actorId ?? null });
  }

  async getBatchEvents(id: string, tenantId: string) {
    await this.getBatch(id, tenantId);
    return this.dataSource.getRepository(BatchEvent).find({ where: { batchId: id, tenantId }, order: { occurredAt: "DESC" } });
  }

  async adjustVolume(id: string, tenantId: string, data: { adjustmentType: "add" | "reduce"; amount: number; reason?: string; doneAt?: string; stockItems?: { stockItemId: string; quantity: number }[] }, actorId?: string) {
    return this.dataSource.transaction(async (em) => {
      const batch = await em.findOne(Batch, { where: { id, tenantId }, lock: { mode: "pessimistic_write" } });
      if (!batch) throw new NotFoundException("Batch not found");
      if (batch.status !== "brewing" && batch.status !== "fermenting") {
        throw new ConflictException({ code: "INVALID_BATCH_TRANSITION", message: "Ce brassin n’est pas en cours" });
      }
      const useActual = batch.actualVolume != null;
      const unit = (useActual ? batch.actualVolumeUnit : batch.plannedVolumeUnit) ?? "L";
      const before = Number((useActual ? batch.actualVolume : batch.plannedVolume) ?? 0);
      const after = Math.round((before + (data.adjustmentType === "add" ? data.amount : -data.amount)) * 100) / 100;
      if (after < 0) {
        throw new ConflictException({ code: "INSUFFICIENT_BATCH_VOLUME", message: `Volume insuffisant : ${before} ${unit} disponibles`, available: before, requested: data.amount, unit });
      }
      batch.actualVolume = after;
      batch.actualVolumeUnit = unit;
      // Même transaction : un stock insuffisant annule aussi le changement de volume
      for (const item of data.stockItems ?? []) {
        await this.inventory.consumeFifo(em, tenantId, item.stockItemId, item.quantity, "production", `Ajustement de volume — ${batch.name}`, actorId ?? null, batch.id);
      }
      const when = data.doneAt ? ` le ${new Date(data.doneAt).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })}` : "";
      await this.logEvent(em, batch, "VOLUME_ADJUSTED", `Volume ${before} → ${after} ${unit}${when}${data.reason ? ` : ${data.reason}` : ""}`, actorId);
      return em.save(batch);
    });
  }

  async scheduleBatch(id: string, tenantId: string, plannedStartAt: string) {
    const res = await this.batchRepo.update({ id, tenantId, status: "planned" }, { plannedStartAt: new Date(plannedStartAt) });
    if (!res.affected) throw new ConflictException("Seul un brassin planifié peut être daté");
    return { ok: true };
  }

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
    if (!recipe) throw new NotFoundException("Recipe not found");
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
    recipe.status = "active";
    await this.recipeRepo.save(recipe);

    return saved;
  }

  private static SETTING_KINDS = ["input_variables", "calculated_variables", "stage_types", "reading_definitions"];

  async getSetting(tenantId: string, kind: string) {
    if (!ProductionService.SETTING_KINDS.includes(kind)) throw new BadRequestException("Unknown setting");
    const row = await this.settingRepo.findOne({ where: { tenantId, kind } });
    return { kind, data: row ? row.data : null };
  }

  async putSetting(tenantId: string, kind: string, data: unknown) {
    if (!ProductionService.SETTING_KINDS.includes(kind)) throw new BadRequestException("Unknown setting");
    if (!Array.isArray(data)) throw new BadRequestException("data must be an array");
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
      if (!d.name.trim()) throw new BadRequestException("Name required");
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
      recipe.status = d.obsolete ? "obsolete" : recipe.version > 1 ? "active" : "draft";
    }
    return this.recipeRepo.save(recipe);
  }

  async bulkSwapIngredient(tenantId: string, from: string, to: string) {
    if (!from?.trim() || !to?.trim()) throw new BadRequestException("from and to required");
    const swap = (stages: any[]) =>
      stages.map((s) => ({
        ...s,
        actions: (s.actions ?? []).map((a: any) => (a.kind === "ingredient" && a.label === from ? { ...a, label: to } : a)),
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
    // If recipeId is not provided, use the tenant's first recipe
    let recipeId = data.recipeId as string | undefined;
    if (!recipeId) {
      const firstRecipe = await this.recipeRepo.findOne({
        where: { tenantId },
        order: { createdAt: "ASC" },
      });
      recipeId = firstRecipe?.id;
    }
    const batch = this.batchRepo.create({
      ...data,
      tenantId,
      status: "planned",
      recipeId: recipeId || undefined,
    });
    return this.batchRepo.save(batch);
  }

  async getBatches(tenantId: string, status?: string) {
    const where: any = { tenantId };
    if (status) where.status = status;
    return this.batchRepo.find({ where, order: { createdAt: "DESC" } });
  }

  async getBatch(id: string, tenantId: string) {
    const batch = await this.batchRepo.findOne({ where: { id, tenantId } });
    if (!batch) throw new NotFoundException("Batch not found");
    return batch;
  }

  async startBatch(id: string, tenantId: string, actorId?: string) {
    return this.dataSource.transaction(async (em) => {
      // Mise à jour conditionnelle : une seule requête simultanée peut réussir
      const res = await em.update(Batch, { id, tenantId, status: "planned" }, { status: "brewing", startedAt: new Date() });
      const batch = await em.findOne(Batch, { where: { id, tenantId } });
      if (!batch) throw new NotFoundException("Batch not found");
      if (!res.affected) throw new ConflictException("Ce brassin n’est plus au statut planifié");
      await this.logEvent(em, batch, "BATCH_STARTED", "Brassage démarré", actorId);
      return batch;
    });
  }

  async updateBrewSheet(id: string, tenantId: string, patch: Record<string, unknown>, userId: string | null = null) {
    const ALLOWED_SHEET_KEYS = ["stages", "done", "skipped", "notes"];
    return this.dataSource.transaction(async (em) => {
      const batch = await em.findOne(Batch, { where: { id, tenantId } });
      if (!batch) throw new NotFoundException("Batch not found");
      const clean: Record<string, unknown> = {};
      for (const k of ALLOWED_SHEET_KEYS) if (k in patch) clean[k] = patch[k];
      batch.brewSheet = { ...(batch.brewSheet || {}), ...clean };
      if ("done" in clean || "skipped" in clean || "stages" in clean) await this.reconcileConsumption(em, batch, tenantId, userId);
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
      if (a.kind === "ingredient" && a.stockItemId && done[a.id] && !skipped[a.id]) want.set(a.id, a);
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
    if (baseHl > 0 && planned > 0) factor = (batch.plannedVolumeUnit === "hL" ? planned : planned / 100) / baseHl;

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
        allocations = await this.inventory.consumeFifo(em, tenantId, item.id, qty, "consumption", `Brassin ${batch.name} — ${a.label}`, userId, batch.id);
      } catch (e: any) {
        if (e?.message === "Insufficient stock") throw new ConflictException(`Stock insuffisant pour « ${item.name} » : besoin de ${qty} ${item.unit}`);
        throw e;
      }
      consumed[aid] = { stockItemId: item.id, name: item.name, quantity: qty, unit: item.unit, allocations };
    }
    batch.brewSheet = { ...sheet, consumed };
  }

  async fermentBatch(id: string, tenantId: string, vesselId?: string, actorId?: string) {
    return this.dataSource.transaction(async (manager) => {
      const batch = await manager.getRepository(Batch).findOne({ where: { id, tenantId } });
      if (!batch) throw new NotFoundException("Batch not found");
      if (batch.status !== "brewing") {
        throw new ConflictException("Batch must be brewing");
      }
      if (vesselId && vesselId !== batch.vesselId) {
        const vessel = await manager.getRepository(Vessel).findOne({
          where: { id: vesselId, tenantId },
          lock: { mode: "pessimistic_write" },
        });
        if (!vessel) throw new NotFoundException("Vessel not found");
        if (vessel.status !== "available") throw new ConflictException("Vessel is not available");
        if (batch.vesselId) {
          await manager.getRepository(Vessel).update({ id: batch.vesselId, tenantId }, { status: "available" });
        }
        await manager.getRepository(Vessel).update({ id: vesselId, tenantId }, { status: "occupied" });
        batch.vesselId = vesselId;
      }
      batch.status = "fermenting";
      await this.logEvent(manager, batch, "BATCH_TRANSFERRED", "Passage en fermentation", actorId);
      return manager.getRepository(Batch).save(batch);
    });
  }

  async addReading(id: string, tenantId: string, reading: any, actorId?: string) {
    if (reading.type === "ph" && (reading.value < 0 || reading.value > 14)) {
      throw new BadRequestException("pH hors plage (0 à 14)");
    }
    if (reading.type === "density" && reading.value <= 0) {
      throw new BadRequestException("La densité doit être positive");
    }
    const setting = await this.settingRepo.findOne({ where: { tenantId, kind: "reading_definitions" } });
    const defs = (setting?.data ?? []) as { type: string; active: boolean }[];
    if (defs.some((d) => d.type === reading.type && !d.active)) {
      throw new BadRequestException("Ce type de relevé est désactivé");
    }
    return this.dataSource.transaction(async (em) => {
    // Verrou : deux relevés simultanés ne s'écrasent pas
      const batch = await em.findOne(Batch, { where: { id, tenantId }, lock: { mode: "pessimistic_write" } });
      if (!batch) throw new NotFoundException("Batch not found");
      // spread the DTO fields; extra unknown keys are tolerated by jsonb column
      const readingEntry = {
        type: reading.type,
        value: reading.value,
        unit: reading.unit,
        takenAt: new Date().toISOString(),
        takenBy: reading.takenBy,
        notes: reading.notes,
        ...(reading.pressure && { pressure: reading.pressure }),
        ...(reading.adjonctions && { adjonctions: reading.adjonctions }),
        ...(reading.dry_hop && { dry_hop: reading.dry_hop }),
        ...(reading.diacetyle && { diacetyle: reading.diacetyle }),
      };
      batch.readings = [...(batch.readings || []), readingEntry];
      await this.logEvent(em, batch, "READING_RECORDED", `Relevé ${reading.type}`, actorId);
      return em.save(batch);
    });
  }

  async transferBatch(id: string, tenantId: string, data: { vesselId: string }, actorId?: string) {
    return this.dataSource.transaction(async (em) => {
      const batch = await em.findOne(Batch, { where: { id, tenantId } });
      if (!batch) throw new NotFoundException("Batch not found");
      if (batch.status !== "brewing" && batch.status !== "fermenting") {
        throw new ConflictException("Le brassin doit être en brassage ou fermentation pour être transféré");
      }

      const targetVessel = await em.findOne(Vessel, {
        where: { id: data.vesselId, tenantId },
        lock: { mode: "pessimistic_write" },
      });
      if (!targetVessel) throw new NotFoundException("Cuve cible introuvable");
      if (targetVessel.status !== "available") {
        throw new ConflictException("La cuve cible n'est pas disponible");
      }

      // Vérifie le conflit via checkVesselConflict (réutilisation de la méthode existante)
      const conflict = await this.checkVesselConflict(tenantId, data.vesselId, new Date(), new Date());
      if (conflict) {
        throw new ConflictException("La cuve cible est déjà occupée");
      }

      const oldVesselId = batch.vesselId;
      let oldVesselName: string | null = null;

      // Libère l'ancienne cuve
      if (oldVesselId) {
        const oldVessel = await em.findOne(Vessel, { where: { id: oldVesselId, tenantId } });
        if (oldVessel) {
          oldVesselName = oldVessel.name;
          await em.getRepository(Vessel).update({ id: oldVesselId, tenantId }, { status: "available" });
        }
      }

      // Occupe la nouvelle cuve
      await em.getRepository(Vessel).update({ id: data.vesselId, tenantId }, { status: "occupied" });
      batch.vesselId = data.vesselId;

      // Journalise l'événement horodaté dans batch.brewSheet
      const sheet: any = batch.brewSheet || {};
      const events: any[] = Array.isArray(sheet.events) ? sheet.events : [];
      events.push({
        type: "transfer",
        fromVesselId: oldVesselId,
        toVesselId: data.vesselId,
        fromVesselName: oldVesselName,
        toVesselName: targetVessel.name,
        at: new Date().toISOString(),
      });
      batch.brewSheet = { ...sheet, events };
      await this.logEvent(em, batch, "BATCH_TRANSFERRED", `Transfert vers ${targetVessel.name}`, actorId);

      return em.getRepository(Batch).save(batch);
    });
  }

  async packageBatch(id: string, tenantId: string, data: { actualVolume?: number }, actorId?: string) {
    return this.dataSource.transaction(async (em) => {
      const batch = await em.findOne(Batch, { where: { id, tenantId }, lock: { mode: "pessimistic_write" } });
      if (!batch) throw new NotFoundException("Batch not found");
      if (batch.status !== "fermenting" && batch.status !== "brewing") {
        throw new ConflictException("Batch must be fermenting or brewing before packaging");
      }

      // Passe la cuve en 'cleaning' puis 'available'
      if (batch.vesselId) {
        await em.update(Vessel, { id: batch.vesselId, tenantId }, { status: "cleaning" });
        await em.update(Vessel, { id: batch.vesselId, tenantId }, { status: "available" });
      }

      batch.status = "packaged";
      batch.finishedAt = new Date();
      if (data.actualVolume != null) {
        batch.actualVolume = data.actualVolume;
        batch.actualVolumeUnit = batch.plannedVolumeUnit;
      }

      await this.logEvent(em, batch, "PACKAGING_COMPLETED", "Brassin conditionné", actorId);
      return em.save(batch);
    });
  }

  async getAlertes(tenantId: string) {
    const batches = await this.batchRepo.find({
      where: { tenantId, status: ["brewing", "fermenting"] as any },
    });

    const alertes: any[] = [];

    for (const batch of batches) {
      const recipe = await this.recipeRepo.findOne({ where: { id: batch.recipeId, tenantId } });
      if (!recipe) continue;

      const steps: any[] = recipe.steps || [];
      const readingActions: any[] = [];
      for (const step of steps) {
        for (const action of step.actions || []) {
          if (action.type === "density" || action.type === "ph" || action.type === "temperature") {
            readingActions.push({ ...action, stepName: step.name });
          }
        }
      }

      const readings: any[] = batch.readings || [];
      for (const action of readingActions) {
        const relevantReadings = readings.filter((r: any) => r.type === action.type);
        if (relevantReadings.length === 0) continue;

        const latest = relevantReadings[relevantReadings.length - 1];
        const cible = action.target;
        const valeur = latest.value;

        if (cible == null || cible === 0) continue;

        // Tolérance par défaut : warn à 5%, out à 10% de déviation
        const deviation = Math.abs((valeur - cible) / cible);

        let severite: "warn" | "out" | null = null;
        if (deviation > 0.10) {
          severite = "out";
        } else if (deviation > 0.05) {
          severite = "warn";
        }

        if (severite) {
          alertes.push({
            batch: { id: batch.id, name: batch.name, status: batch.status, vesselId: batch.vesselId },
            step: action.stepName,
            variable: action.type,
            cible,
            valeur,
            severite,
            ecart: Number(((valeur - cible) / cible * 100).toFixed(2)),
          });
        }
      }
    }

    return alertes;
  }

  async setVesselStatus(tenantId: string, vesselId: string, status: "cleaning" | "maintenance" | "available") {
    const vessel = await this.vesselRepo.findOne({ where: { id: vesselId, tenantId } });
    if (!vessel) throw new NotFoundException("Vessel not found");

    // Refusé si occupée par un brassin actif
    const activeBatch = await this.batchRepo.findOne({
      where: { vesselId, tenantId, status: ["brewing", "fermenting"] as any },
    });
    if (activeBatch && status !== "available") {
      throw new ConflictException(`Impossible : la cuve est occupée par le brassin actif « ${activeBatch.name} »`);
    }

    await this.vesselRepo.update({ id: vesselId, tenantId }, { status });
    return this.vesselRepo.findOne({ where: { id: vesselId, tenantId } });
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
    if (!vessel) throw new NotFoundException("Vessel not found");

    const conflict = await this.vesselRepo.findOne({
      where: {
        id: vesselId,
        tenantId,
        status: "occupied",
      },
    });
    return Boolean(conflict);
  }
}