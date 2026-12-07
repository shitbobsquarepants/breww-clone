export type Kind = 'ingredient' | 'reading' | 'check' | 'note';
export type Action = {
  id: string; kind: Kind; label: string; required: boolean;
  quantity?: number; unit?: string; minute?: number;
  rtype?: 'density' | 'ph' | 'temperature' | 'custom';
  target?: number; warn?: number; tol?: number;
};
export type StageType = 'brewing' | 'fermenting' | 'post_fermentation';
export type Stage = { id: string; name: string; type: StageType; actions: Action[] };

export const STAGE_TYPE_LABEL: Record<StageType, string> = {
  brewing: 'Brassage', fermenting: 'Fermentation', post_fermentation: 'Post-fermentation',
};

export const uid = () => Math.random().toString(36).slice(2, 10);

const DEFAULTS: [string, string, StageType][] = [
  ['mash', 'Empâtage', 'brewing'], ['boil', 'Ébullition', 'brewing'], ['collect', 'Collecte', 'brewing'],
  ['ferment', 'Fermentation', 'fermenting'], ['cellar', 'Garde', 'post_fermentation'],
];

export function stagesOf(recipe: any): Stage[] {
  const saved = recipe?.specifications?.stages;
  if (Array.isArray(saved) && saved.length) return saved;
  const stages: Stage[] = DEFAULTS.map(([id, name, type]) => ({ id, name, type, actions: [] }));
  for (const i of recipe?.ingredients ?? []) {
    stages.find((s) => s.name === i.stage)?.actions.push({
      id: i.materialId, kind: 'ingredient', label: i.materialName, quantity: i.quantity, unit: i.unit, minute: i.timing, required: true,
    });
  }
  return stages;
}

export function deviation(a: Action, v: number): 'ok' | 'warn' | 'out' | null {
  if (a.target == null) return null;
  const d = Math.abs(v - a.target);
  if (a.tol != null && d > a.tol) return 'out';
  if (a.warn != null && d > a.warn) return 'warn';
  return 'ok';
}

export const UNIT_OF: Record<string, string> = { density: 'SG', ph: 'pH', temperature: '°C', custom: '' };
export const userId = (): string => {
  try { return JSON.parse(atob((sessionStorage.getItem('token') || '').split('.')[1])).userId; } catch { return ''; }
};
