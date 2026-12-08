export type Kind = 'ingredient' | 'reading' | 'water' | 'check' | 'temp' | 'calculation' | 'custom' | 'note';
export type Category = 'Grains' | 'Houblons' | 'Levures' | 'Autres';
export type Action = {
  id: string; kind: Kind; label: string; required: boolean;
  quantity?: number; unit?: string; minute?: number; timing?: 'start' | 'minute';
  category?: Category; variableId?: string; calcId?: string;
  rtype?: 'density' | 'ph' | 'temperature' | 'custom';
  target?: number; warn?: number; tol?: number; override?: boolean;
  alerts?: boolean; ownTask?: boolean; notes?: string; temp?: number; stockItemId?: string;
};
export type StageType = 'brewing' | 'fermenting' | 'post_fermentation';
export type Stage = { id: string; name: string; type: StageType; durationMin: number; repeatPerTurn: boolean; ownTask?: boolean; actions: Action[] };
export type Details = { beer: string; batchSizeHl: number; wastageHl: number; efficiency: number };

export const STAGE_TYPE_LABEL: Record<StageType, string> = { brewing: 'Brassage', fermenting: 'Fermentation', post_fermentation: 'Post-fermentation' };
export type StageTypeDef = { name: string; type: StageType; durationMin: number; repeatPerTurn: boolean };
export const DEFAULT_STAGE_TYPES: StageTypeDef[] = [
  { name: 'Empâtage', type: 'brewing', durationMin: 60, repeatPerTurn: true },
  { name: 'Ébullition', type: 'brewing', durationMin: 60, repeatPerTurn: true },
  { name: 'Collecte', type: 'brewing', durationMin: 30, repeatPerTurn: false },
  { name: 'Fermentation', type: 'fermenting', durationMin: 14 * 1440, repeatPerTurn: false },
  { name: 'Garde', type: 'post_fermentation', durationMin: 7 * 1440, repeatPerTurn: false },
  { name: 'Whirlpool', type: 'brewing', durationMin: 30, repeatPerTurn: true },
  { name: 'Refroidissement', type: 'brewing', durationMin: 60, repeatPerTurn: true },
  { name: 'Dry hop', type: 'fermenting', durationMin: 3 * 1440, repeatPerTurn: false },
  { name: 'Maturation', type: 'post_fermentation', durationMin: 14 * 1440, repeatPerTurn: false },
  { name: 'Clarification', type: 'post_fermentation', durationMin: 2 * 1440, repeatPerTurn: false },
  { name: 'Conditionnement', type: 'post_fermentation', durationMin: 240, repeatPerTurn: false },
];
export let STAGE_TYPES: StageTypeDef[] = DEFAULT_STAGE_TYPES;

export const KIND_ORDER: Kind[] = ['ingredient', 'reading', 'water', 'check', 'temp', 'calculation', 'custom', 'note'];
export const KIND_LABEL: Record<Kind, string> = {
  ingredient: 'Ajouter un ingrédient', reading: 'Prendre un relevé', water: "Ajouter de l'eau", check: 'Faire un contrôle',
  temp: 'Changer la température', calculation: 'Calcul', custom: 'Instructions personnalisées', note: 'Prendre des notes',
};
export const KIND_SHORT: Record<Kind, string> = {
  ingredient: 'Ajouter', reading: 'Relevé', water: 'Eau', check: 'Contrôle', temp: 'Température', calculation: 'Calcul', custom: 'Instructions', note: 'Note',
};

export type InputVariable = { id: string; name: string; measure: string; unit: string; rtype: 'density' | 'ph' | 'temperature' | 'custom'; warn?: number; tol?: number };
export const DEFAULT_INPUT_VARIABLES: InputVariable[] = [
  { id: 'mash_ph', name: "pH d'empâtage", measure: 'pH', unit: 'pH', rtype: 'ph', warn: 0.15, tol: 0.3 },
  { id: 'mash_temp', name: "Température d'empâtage", measure: 'Température', unit: '°C', rtype: 'temperature', warn: 1, tol: 2 },
  { id: 'preboil_vol', name: 'Volume pré-ébullition', measure: 'Volume', unit: 'L', rtype: 'custom' },
  { id: 'postboil_vol', name: 'Volume post-ébullition', measure: 'Volume', unit: 'L', rtype: 'custom' },
  { id: 'preboil_sg', name: 'Densité pré-ébullition', measure: 'Densité', unit: 'SG', rtype: 'density', warn: 0.002, tol: 0.005 },
  { id: 'og', name: 'Densité initiale (OG)', measure: 'Densité', unit: 'SG', rtype: 'density', warn: 0.002, tol: 0.005 },
  { id: 'fg', name: 'Densité finale (FG)', measure: 'Densité', unit: 'SG', rtype: 'density', warn: 0.002, tol: 0.005 },
  { id: 'ferm_temp', name: 'Température de fermentation', measure: 'Température', unit: '°C', rtype: 'temperature', warn: 1, tol: 2 },
  { id: 'ph', name: 'pH', measure: 'pH', unit: 'pH', rtype: 'ph', warn: 0.1, tol: 0.3 },
];
export let INPUT_VARIABLES: InputVariable[] = DEFAULT_INPUT_VARIABLES;

export type CalcVariable = { id: string; name: string; unit: string; formula: string; inputs: string[] };

export const formulaVars = (formula: string): string[] => Array.from(new Set(formula.match(/[a-z_][a-z0-9_]*/gi) ?? []));

export function evalFormula(formula: string, vars: Record<string, number>): number {
  const tokens = formula.match(/\d+(?:\.\d+)?|[a-z_][a-z0-9_]*|[-+*/^()]|\S/gi) ?? [];
  let pos = 0;
  const peek = () => tokens[pos];
  const next = () => tokens[pos++];
  function primary(): number {
    const t = next();
    if (t === undefined) throw new Error('Formule incomplète');
    if (t === '(') { const v = expr(); if (next() !== ')') throw new Error('Parenthèse manquante'); return v; }
    if (t === '-') return -power();
    if (t === '+') return power();
    if (/^\d/.test(t)) return Number(t);
    if (/^[a-z_]/i.test(t)) { if (!(t in vars)) throw new Error(`Variable inconnue : ${t}`); return vars[t]; }
    throw new Error(`Symbole inattendu : ${t}`);
  }
  function power(): number { const b = primary(); if (peek() === '^') { next(); return Math.pow(b, power()); } return b; }
  function term(): number { let v = power(); while (peek() === '*' || peek() === '/') { const o = next(); const r = power(); v = o === '*' ? v * r : v / r; } return v; }
  function expr(): number { let v = term(); while (peek() === '+' || peek() === '-') { const o = next(); const r = term(); v = o === '+' ? v + r : v - r; } return v; }
  const out = expr();
  if (pos < tokens.length) throw new Error(`Symbole inattendu : ${tokens[pos]}`);
  return out;
}

export function validateFormula(formula: string, knownIds: string[]): string | null {
  if (!formula.trim()) return 'Formule requise';
  const used = formulaVars(formula);
  const unknown = used.filter((v) => !knownIds.includes(v));
  if (unknown.length) return `Variable(s) inconnue(s) : ${unknown.join(', ')}`;
  try { evalFormula(formula, Object.fromEntries(used.map((v) => [v, 2]))); } catch (e: any) { return e.message; }
  return null;
}

const mkCalc = (id: string, name: string, unit: string, formula: string): CalcVariable => ({ id, name, unit, formula, inputs: formulaVars(formula) });
export const DEFAULT_CALCS: CalcVariable[] = [
  mkCalc('evap', 'Évaporation %', '%', '(preboil_vol - postboil_vol) / preboil_vol * 100'),
  mkCalc('abv', 'ABV %', '%', '(og - fg) * 131.25'),
  mkCalc('atten', 'Atténuation apparente %', '%', '(og - fg) / (og - 1) * 100'),
];
export let CALCS: CalcVariable[] = DEFAULT_CALCS;

export function computeCalc(calcId: string | undefined, get: (varId: string) => number | undefined): number | undefined {
  const c = CALCS.find((x) => x.id === calcId);
  if (!c) return undefined;
  const vars: Record<string, number> = {};
  for (const id of c.inputs) { const v = get(id); if (v === undefined) return undefined; vars[id] = v; }
  try { const r = evalFormula(c.formula, vars); return Number.isFinite(r) ? Math.round(r * 100) / 100 : undefined; } catch { return undefined; }
}

export const uid = () => Math.random().toString(36).slice(2, 10);

export function fmtDuration(min: number): string {
  if (min >= 1440) { const d = Math.round(min / 1440); return `${d} jour${d > 1 ? 's' : ''}`; }
  const h = Math.round((min / 60) * 10) / 10;
  return `${h} heure${h > 1 ? 's' : ''}`;
}

export const defaultDetails = (): Details => ({ beer: '', batchSizeHl: 10, wastageHl: 0, efficiency: 70 });

export function stagesOf(recipe: any): Stage[] {
  const saved = recipe?.specifications?.stages;
  if (Array.isArray(saved) && saved.length) {
    return saved.map((s: any) => ({ ...s, durationMin: s.durationMin ?? 60, repeatPerTurn: s.repeatPerTurn ?? false }));
  }
  const stages: Stage[] = STAGE_TYPES.slice(0, 4).map((t) => ({ id: uid(), ...t, actions: [] }));
  for (const i of recipe?.ingredients ?? []) {
    stages.find((s) => s.name === i.stage)?.actions.push({
      id: i.materialId, kind: 'ingredient', label: i.materialName, quantity: i.quantity, unit: i.unit, minute: i.timing, timing: 'start', category: 'Autres', required: true,
    });
  }
  return stages;
}

export const detailsOf = (recipe: any): Details => ({ ...defaultDetails(), ...(recipe?.specifications?.details ?? {}) });
export const draftOf = (recipe: any): { details: Details; stages: Stage[] } =>
  recipe?.specifications?.draft ?? { details: detailsOf(recipe), stages: stagesOf(recipe) };

export function deviation(a: Action, v: number): 'ok' | 'warn' | 'out' | null {
  if (a.target == null) return null;
  const d = Math.abs(v - a.target);
  if (a.tol != null && d > a.tol) return 'out';
  if (a.warn != null && d > a.warn) return 'warn';
  return 'ok';
}

export const userId = (): string => {
  try { return JSON.parse(atob((sessionStorage.getItem('token') || '').split('.')[1])).userId; } catch { return ''; }
};

export function ingredientsOf(stages: Stage[]) {
  return stages.flatMap((s) => s.actions.filter((a) => a.kind === 'ingredient').map((a) => ({
    materialId: a.id, materialName: a.label, quantity: a.quantity ?? 0, unit: a.unit ?? '', stage: s.name, timing: a.minute ?? 0,
  })));
}

// ---------- Réglages de recettes (persistés par tenant côté API) ----------
import { useEffect as useEffectRS, useState as useStateRS } from 'react';
export const SETTINGS_API = 'http://localhost:3001/api/v1';
type SettingKind = 'input_variables' | 'calculated_variables' | 'stage_types';
let settingsLoaded: Promise<void> | null = null;

function applySetting(kind: SettingKind, data: any[] | null) {
  if (!Array.isArray(data)) return;
  if (kind === 'input_variables') INPUT_VARIABLES = data as InputVariable[];
  if (kind === 'calculated_variables') CALCS = data.map((c: any) => mkCalc(c.id, c.name, c.unit, c.formula));
  if (kind === 'stage_types') STAGE_TYPES = data as StageTypeDef[];
}

const authHeaders = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });

export function loadRecipeSettings(force = false): Promise<void> {
  if (!settingsLoaded || force) {
    settingsLoaded = Promise.all((['input_variables', 'calculated_variables', 'stage_types'] as SettingKind[]).map(async (k) => {
      const r = await fetch(`${SETTINGS_API}/production/settings/${k}`, { headers: authHeaders() });
      if (r.ok) applySetting(k, (await r.json()).data);
    })).then(() => undefined).catch(() => { settingsLoaded = null; });
  }
  return settingsLoaded;
}

export async function saveRecipeSetting(kind: SettingKind, data: any[]): Promise<string | null> {
  const r = await fetch(`${SETTINGS_API}/production/settings/${kind}`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ data }) });
  if (!r.ok) return `Erreur ${r.status}`;
  applySetting(kind, data);
  return null;
}

/** Charge les réglages du tenant et force un re-rendu une fois appliqués. */
export function useRecipeSettings() {
  const [, setTick] = useStateRS(0);
  useEffectRS(() => { loadRecipeSettings().then(() => setTick((t) => t + 1)); }, []);
  return { inputVars: INPUT_VARIABLES, calcs: CALCS, stageTypes: STAGE_TYPES, refresh: () => setTick((t) => t + 1) };
}

// ---------- Unités & stock ----------
const DIM: Record<string, [string, number]> = { kg: ['mass', 1], g: ['mass', 0.001], L: ['vol', 1], mL: ['vol', 0.001], hL: ['vol', 100], unit: ['unit', 1] };
export function convertQty(q: number, from: string, to: string): number | null {
  const a = DIM[from], b = DIM[to];
  if (!a || !b || a[0] !== b[0]) return null;
  return (q * a[1]) / b[1];
}
export const STOCK_UNITS = ['kg', 'g', 'L', 'mL', 'hL', 'unit'];
export const subTypeToCategory = (sub?: string | null): Category => (sub === 'malt' ? 'Grains' : sub === 'hop' ? 'Houblons' : sub === 'yeast' ? 'Levures' : 'Autres');
export type StockItemLite = { id: string; name: string; type: string; subType: string | null; unit: string; costPerUnit: number; onHand: number; obsolete: boolean; reorderLevel: number | null; batchTracked: boolean; sku: string | null; supplierId: string | null; notes: string | null };
