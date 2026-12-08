'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Gauge from '@/components/Gauge';
import {
  Action, CALCS, Category, Details, INPUT_VARIABLES, Kind, KIND_LABEL, KIND_ORDER, KIND_SHORT, STAGE_TYPES, STAGE_TYPE_LABEL, Stage, StageType, StockItemLite,
  draftOf, fmtDuration, ingredientsOf, stagesOf, subTypeToCategory, uid, useRecipeSettings, userId,
} from '@/lib/recipe';

const API = 'http://localhost:3001/api/v1';
const CATEGORIES: Category[] = ['Grains', 'Houblons', 'Levures', 'Autres'];

type Form = {
  id: string; kind: Kind; label: string; quantity: string; unit: string; category: Category;
  timing: 'start' | 'minute'; minute: string; variableId: string; calcId: string;
  target: string; temp: string; stockItemId: string; override: boolean; warn: string; tol: string; alerts: boolean; optional: boolean; ownTask: boolean; notes: string;
};
const emptyForm = (kind: Kind): Form => ({
  id: '', kind, label: '', quantity: '', unit: kind === 'water' ? 'L' : 'kg', category: 'Grains', timing: 'start', minute: '0',
  variableId: INPUT_VARIABLES[0].id, calcId: CALCS[0].id, target: '', temp: '', stockItemId: '', override: false, warn: '', tol: '',
  alerts: true, optional: false, ownTask: false, notes: '',
});
const num = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(',', '.')));
const toForm = (a: Action): Form => ({
  ...emptyForm(a.kind), id: a.id, label: a.label, quantity: a.quantity?.toString() ?? '', unit: a.unit ?? (a.kind === 'water' ? 'L' : 'kg'), category: a.category ?? 'Autres',
  timing: a.timing ?? 'start', minute: String(a.minute ?? 0), variableId: a.variableId ?? INPUT_VARIABLES[0].id, calcId: a.calcId ?? CALCS[0].id,
  target: a.target?.toString() ?? '', temp: a.temp?.toString() ?? '', stockItemId: a.stockItemId ?? '', override: !!a.override, warn: a.warn?.toString() ?? '', tol: a.tol?.toString() ?? '',
  alerts: a.alerts ?? true, optional: !a.required, ownTask: !!a.ownTask, notes: a.notes ?? '',
});

type SForm = { id: string; name: string; type: StageType; value: string; unit: 'h' | 'd'; repeatPerTurn: boolean; ownTask: boolean };
const toSForm = (s: Stage): SForm => {
  const days = s.durationMin % 1440 === 0;
  return { id: s.id, name: s.name, type: s.type, value: String(days ? s.durationMin / 1440 : Math.round((s.durationMin / 60) * 10) / 10), unit: days ? 'd' : 'h', repeatPerTurn: s.repeatPerTurn, ownTask: !!s.ownTask };
};
const cloneStage = (s: Stage, name = s.name): Stage => ({ ...s, id: uid(), name, actions: s.actions.map((a) => ({ ...a, id: uid() })) });

export default function RecipeEdit() {
  useRecipeSettings();
  const [stock, setStock] = useState<StockItemLite[]>([]);
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<any>(null);
  const [details, setDetails] = useState<Details | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [modal, setModal] = useState<{ stageId: string; form: Form } | null>(null);
  const [sModal, setSModal] = useState<SForm | null>(null);
  const [cp, setCp] = useState<{ recipes: any[]; recipeId: string; stageId: string } | null>(null);
  const [hideOpt, setHideOpt] = useState<Record<string, boolean>>({});
  const [newStage, setNewStage] = useState(STAGE_TYPES[0].name);
  const [msg, setMsg] = useState('');

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
  const call = (path: string, body: unknown) => fetch(`${API}/production/recipes/${id}/${path}`, { method: 'POST', headers: headers(), body: JSON.stringify(body) });

  useEffect(() => {
    if (!sessionStorage.getItem('token')) { window.location.href = '/login'; return; }
    fetch(`${API}/inventory/stock-items`, { headers: headers() }).then((r) => r.json()).then((l) => Array.isArray(l) && setStock(l)).catch(() => undefined);
    fetch(`${API}/production/recipes/${id}`, { headers: headers() }).then((r) => r.json()).then((r) => {
      setRecipe(r);
      const d = draftOf(r);
      setDetails(d.details); setStages(d.stages);
    }).catch(() => setMsg('API injoignable'));
  }, [id]);

  async function persist(d: Details, s: Stage[]) {
    setDetails(d); setStages(s);
    const res = await call('draft', { draft: { details: d, stages: s } });
    setMsg(res.ok ? 'Brouillon enregistré' : `Erreur ${res.status}`);
  }

  function addStage() {
    const t = STAGE_TYPES.find((x) => x.name === newStage)!;
    persist(details!, [...stages, { id: uid(), ...t, actions: [] }]);
  }
  const patchStage = (sid: string, fn: (s: Stage) => Stage) => persist(details!, stages.map((s) => (s.id === sid ? fn(s) : s)));
  const duplicateStage = (s: Stage) => persist(details!, stages.flatMap((x) => (x.id === s.id ? [x, cloneStage(s, `${s.name} (copie)`)] : [x])));
  const deleteStage = (s: Stage) => confirm(`Supprimer l'étape « ${s.name} » ?`) && persist(details!, stages.filter((x) => x.id !== s.id));

  function submitStage() {
    if (!sModal) return;
    const v = num(sModal.value);
    if (!sModal.name.trim() || !v) { setMsg('Nom et durée requis'); return; }
    const durationMin = Math.round(v * (sModal.unit === 'd' ? 1440 : 60));
    patchStage(sModal.id, (s) => ({ ...s, name: sModal.name.trim(), type: sModal.type, durationMin, repeatPerTurn: sModal.repeatPerTurn, ownTask: sModal.ownTask }));
    setSModal(null); setMsg('');
  }

  async function openCopy() {
    const r = await fetch(`${API}/production/recipes`, { headers: headers() });
    const all = await r.json();
    setCp({ recipes: Array.isArray(all) ? all.filter((x: any) => x.id !== id) : [], recipeId: '', stageId: '' });
  }
  const cpStages: Stage[] = cp?.recipeId ? stagesOf(cp.recipes.find((x: any) => x.id === cp.recipeId)) : [];
  function copyStage() {
    const s = cpStages.find((x) => x.id === cp?.stageId);
    if (!s) return;
    persist(details!, [...stages, cloneStage(s)]);
    setCp(null);
  }

  function submitModal() {
    if (!modal) return;
    const f = modal.form;
    const base: Action = {
      id: f.id || uid(), kind: f.kind, label: f.label, required: !f.optional, ownTask: f.ownTask, notes: f.notes || undefined,
      timing: f.timing, minute: f.timing === 'minute' ? num(f.minute) ?? 0 : 0,
    };
    if (f.kind === 'ingredient') {
      if (!f.label.trim() || !num(f.quantity)) { setMsg('Ingrédient et quantité requis'); return; }
      Object.assign(base, { quantity: num(f.quantity), unit: f.unit, category: f.category, stockItemId: f.stockItemId || undefined });
    } else if (f.kind === 'water') {
      if (!num(f.quantity)) { setMsg("Volume d'eau requis"); return; }
      Object.assign(base, { label: 'Eau', quantity: num(f.quantity), unit: f.unit, temp: num(f.temp) });
    } else if (f.kind === 'temp') {
      if (num(f.target) === undefined) { setMsg('Température requise'); return; }
      Object.assign(base, { label: 'Changement de température', target: num(f.target), unit: '°C' });
    } else if (f.kind === 'reading') {
      const v = INPUT_VARIABLES.find((x) => x.id === f.variableId)!;
      Object.assign(base, {
        label: v.name, unit: v.unit, rtype: v.rtype, variableId: v.id, target: num(f.target), alerts: f.alerts, override: f.override,
        warn: f.override ? num(f.warn) : v.warn, tol: f.override ? num(f.tol) : v.tol,
      });
    } else if (f.kind === 'calculation') {
      const c = CALCS.find((x) => x.id === f.calcId)!;
      Object.assign(base, { label: c.name, unit: c.unit, calcId: c.id, target: num(f.target), alerts: f.alerts, override: true, warn: num(f.warn), tol: num(f.tol) });
    } else if (!f.label.trim()) { setMsg('Texte requis'); return; }
    const existing = stages.find((s) => s.id === modal.stageId)!.actions.some((a) => a.id === base.id);
    patchStage(modal.stageId, (s) => ({ ...s, actions: existing ? s.actions.map((a) => (a.id === base.id ? base : a)) : [...s.actions, base] }));
    setModal(null); setMsg('');
  }

  async function confirmVersion() {
    const res = await call('versions', {
      name: recipe.name, description: recipe.description, ingredients: ingredientsOf(stages),
      specifications: { details, stages }, createdBy: userId(),
    });
    if (!res.ok) { setMsg(`Confirmation impossible (${res.status})`); return; }
    window.location.href = `/recipes/${id}`;
  }
  async function deleteDraft() {
    if (!confirm('Supprimer le brouillon ?')) return;
    await call('draft', { draft: null });
    window.location.href = `/recipes/${id}`;
  }

  if (!recipe || !details) return <main className="p-8">{msg || 'Chargement…'}</main>;
  const f = modal?.form;
  const setF = (p: Partial<Form>) => modal && setModal({ ...modal, form: { ...modal.form, ...p } });
  const setS = (p: Partial<SForm>) => sModal && setSModal({ ...sModal, ...p });
  const varOf = f ? INPUT_VARIABLES.find((v) => v.id === f.variableId) : undefined;
  const inp = 'border rounded p-2 text-sm w-full';
  const btn = 'border rounded px-2 py-1';

  const detailsRow = (a: Action) => (
    a.kind === 'ingredient' ? <>{a.label}<div className="text-xs text-gray-400">{a.category}</div></> : a.label
  );
  const valueCell = (a: Action) =>
    a.kind === 'ingredient' ? `${a.quantity} ${a.unit}`
    : a.kind === 'water' ? `${a.quantity} ${a.unit}${a.temp != null ? ` à ${a.temp} °C` : ''}`
    : a.kind === 'temp' ? `${a.target} °C`
    : (a.kind === 'reading' || a.kind === 'calculation') ? <Gauge target={a.target} warn={a.warn} tol={a.tol} unit={a.unit} /> : '';

  return (
    <main className="p-8 text-denim max-w-5xl">
      <a href={`/recipes/${id}`} className="text-sm underline">← {recipe.name}</a>
      <div className="flex items-center justify-between mt-2 mb-4">
        <h1 className="text-2xl font-bold">Édition : {recipe.name}</h1>
        <div className="flex gap-2 text-sm">
          <button onClick={confirmVersion} className="bg-denim text-white rounded px-3 py-2">Confirmer la version</button>
          <a href={`/recipes/${id}`} className="border rounded px-3 py-2">Voir le résumé</a>
          <button onClick={deleteDraft} className="bg-[#c0392b] text-white rounded px-3 py-2">Supprimer le brouillon</button>
        </div>
      </div>
      <p className="bg-blue-50 text-blue-900 text-sm rounded p-3 mb-2">Ceci est une version brouillon. Clique sur « Confirmer la version » pour l'enregistrer comme nouvelle version de la recette. Tant que ce n'est pas fait, elle peut être modifiée autant que nécessaire.</p>
      {msg && <p className="text-xs text-[#d08a14] mb-3">{msg}</p>}

      <section className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="font-semibold mb-4">Détails de la recette</h2>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <label>Bière<input className={inp} value={details.beer} onChange={(e) => setDetails({ ...details, beer: e.target.value })} /></label>
          <label>Taille de lot (hL)<input className={inp} inputMode="decimal" value={details.batchSizeHl} onChange={(e) => setDetails({ ...details, batchSizeHl: Number(e.target.value.replace(',', '.')) || 0 })} /></label>
          <label>Perte prévue (hL)<input className={inp} inputMode="decimal" value={details.wastageHl} onChange={(e) => setDetails({ ...details, wastageHl: Number(e.target.value.replace(',', '.')) || 0 })} /></label>
          <label>Rendement brasserie (%)<input className={inp} inputMode="decimal" value={details.efficiency} onChange={(e) => setDetails({ ...details, efficiency: Number(e.target.value.replace(',', '.')) || 0 })} /></label>
        </div>
        <p className="text-xs text-gray-400 mt-2">Les quantités d'ingrédients se saisissent pour cette taille de lot. Le rendement est indicatif.</p>
        <button onClick={() => persist(details, stages)} className="bg-denim text-white rounded px-3 py-2 text-sm mt-3">Enregistrer les détails</button>
      </section>

      {stages.map((s) => {
        const nOpt = s.actions.filter((a) => !a.required).length;
        const rows = s.actions.filter((a) => a.required || !hideOpt[s.id]);
        return (
        <section key={s.id} className="bg-white rounded-xl shadow mb-5">
          <div className="p-4 border-b space-y-3">
            <div className="flex items-center gap-2 text-sm flex-wrap">
              <span className="font-semibold text-lg">{s.name}</span>
              <span className="bg-[#8a5a3c] text-white rounded px-2 py-0.5 text-xs">{STAGE_TYPE_LABEL[s.type]}</span>
              <span className="bg-blue-500 text-white rounded px-2 py-0.5 text-xs">Durée : {fmtDuration(s.durationMin)}</span>
              {s.repeatPerTurn && <span className="bg-gray-700 text-white rounded px-2 py-0.5 text-xs">Répété à chaque tour</span>}
              {s.ownTask && <span className="bg-[#d08a14] text-white rounded px-2 py-0.5 text-xs">Tâche de production</span>}
            </div>
            <div className="flex gap-2 text-sm flex-wrap items-center">
              <select className={btn} value="" onChange={(e) => e.target.value && setModal({ stageId: s.id, form: emptyForm(e.target.value as Kind) })}>
                <option value="">+ Ajouter une action</option>
                {KIND_ORDER.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
              </select>
              <button onClick={() => setHideOpt({ ...hideOpt, [s.id]: !hideOpt[s.id] })} className={btn}>Étapes optionnelles ({nOpt}) · {hideOpt[s.id] ? 'masquées' : 'affichées'}</button>
              <button onClick={() => setSModal(toSForm(s))} className={btn}>Modifier l'étape</button>
              <button onClick={() => duplicateStage(s)} className={btn}>Dupliquer l'étape</button>
              <button onClick={() => deleteStage(s)} className={`${btn} text-[#c0392b]`}>Supprimer l'étape</button>
            </div>
            <label className="text-xs flex items-center gap-2"><input type="checkbox" checked={!!s.ownTask} onChange={(e) => patchStage(s.id, (x) => ({ ...x, ownTask: e.target.checked }))} /> Afficher cette étape comme tâche de production à part</label>
          </div>
          {s.repeatPerTurn && <p className="bg-blue-50 text-blue-900 text-xs px-4 py-2">Cette étape est répétée à chaque tour. Saisis les quantités pour la taille de lot de la recette ({details.batchSizeHl} hL), sans les ajuster au nombre de tours.</p>}
          <table className="w-full text-sm text-left">
            <thead><tr className="border-b text-gray-500"><th className="p-3">Action</th><th>Détails</th><th>Valeur / cible</th><th>Timing</th><th>Notes</th><th></th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="border-b last:border-0 align-top">
                  <td className="p-3 font-medium">{KIND_SHORT[a.kind]}{!a.required && <div className="text-xs text-gray-400">optionnel</div>}</td>
                  <td>{detailsRow(a)}</td>
                  <td className="py-2 pr-4">{valueCell(a)}</td>
                  <td>{a.timing === 'minute' ? `À ${a.minute} min` : "Au début de l'étape"}</td>
                  <td className="text-gray-500">{a.notes ?? '-'}</td>
                  <td className="space-x-2 text-xs pr-3 whitespace-nowrap">
                    <button onClick={() => setModal({ stageId: s.id, form: toForm(a) })} className="underline">Modifier</button>
                    <button onClick={() => patchStage(s.id, (x) => ({ ...x, actions: [...x.actions, { ...a, id: uid() }] }))} className="underline">Dupliquer</button>
                    <button onClick={() => patchStage(s.id, (x) => ({ ...x, actions: x.actions.filter((y) => y.id !== a.id) }))} className="text-[#c0392b]">Supprimer</button>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="p-4 text-gray-400">Aucune action.</td></tr>}
            </tbody>
          </table>
        </section>
        );
      })}

      <section className="bg-white rounded-xl shadow p-5 flex gap-2 text-sm items-center flex-wrap">
        <span className="font-semibold">+ Ajouter une étape</span>
        <select className="border rounded p-2" value={newStage} onChange={(e) => setNewStage(e.target.value)}>
          {STAGE_TYPES.map((t) => <option key={t.name}>{t.name}</option>)}
        </select>
        <button onClick={addStage} className="bg-denim text-white rounded px-3 py-2">Ajouter</button>
        <button onClick={openCopy} className="border rounded px-3 py-2 ml-auto">Copier une étape d'une autre recette</button>
      </section>

      {cp && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">Copier une étape</h3><button onClick={() => setCp(null)}>✕</button></div>
            <label>Recette<select className={inp} value={cp.recipeId} onChange={(e) => setCp({ ...cp, recipeId: e.target.value, stageId: '' })}>
              <option value="">Choisir…</option>{cp.recipes.map((r: any) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
            <label>Étape<select className={inp} value={cp.stageId} onChange={(e) => setCp({ ...cp, stageId: e.target.value })}>
              <option value="">Choisir…</option>{cpStages.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.actions.length} actions)</option>)}</select></label>
            <div className="flex gap-2 pt-2">
              <button onClick={copyStage} disabled={!cp.stageId} className="bg-denim text-white rounded px-4 py-2 disabled:opacity-40">Copier</button>
              <button onClick={() => setCp(null)} className="underline">Annuler</button>
            </div>
          </div>
        </div>
      )}

      {sModal && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">Modifier l'étape</h3><button onClick={() => setSModal(null)}>✕</button></div>
            <label>Nom<input className={inp} value={sModal.name} onChange={(e) => setS({ name: e.target.value })} /></label>
            <label>Type<select className={inp} value={sModal.type} onChange={(e) => setS({ type: e.target.value as StageType })}>
              {(Object.keys(STAGE_TYPE_LABEL) as StageType[]).map((t) => <option key={t} value={t}>{STAGE_TYPE_LABEL[t]}</option>)}</select></label>
            <div className="grid grid-cols-2 gap-2">
              <label>Durée<input className={inp} inputMode="decimal" value={sModal.value} onChange={(e) => setS({ value: e.target.value })} /></label>
              <label>Unité<select className={inp} value={sModal.unit} onChange={(e) => setS({ unit: e.target.value as 'h' | 'd' })}><option value="h">heures</option><option value="d">jours</option></select></label>
            </div>
            <label className="block"><input type="checkbox" checked={sModal.repeatPerTurn} onChange={(e) => setS({ repeatPerTurn: e.target.checked })} /> Répétée à chaque tour</label>
            <label className="block"><input type="checkbox" checked={sModal.ownTask} onChange={(e) => setS({ ownTask: e.target.checked })} /> Afficher cette étape comme tâche de production à part</label>
            <div className="flex gap-2 pt-2">
              <button onClick={submitStage} className="bg-denim text-white rounded px-4 py-2">Enregistrer</button>
              <button onClick={() => setSModal(null)} className="underline">Annuler</button>
            </div>
          </div>
        </div>
      )}

      {modal && f && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">{f.id ? 'Modifier' : 'Ajouter'} : {KIND_LABEL[f.kind]}</h3><button onClick={() => setModal(null)}>✕</button></div>

            {f.kind === 'ingredient' && (<>
              <label>Stock item
                <select className={inp} value={f.stockItemId} onChange={(e) => {
                  const it = stock.find((x) => x.id === e.target.value);
                  setF(it ? { stockItemId: it.id, label: it.name, unit: it.unit, category: subTypeToCategory(it.subType) } : { stockItemId: '' });
                }}>
                  <option value="">— Ingrédient libre (hors stock) —</option>
                  {stock.filter((x) => !x.obsolete && x.type === 'ingredient').map((x) => <option key={x.id} value={x.id}>{x.name} ({x.onHand} {x.unit} en stock)</option>)}
                </select>
              </label>
              {!f.stockItemId && <label>Nom de l'ingrédient<input className={inp} value={f.label} onChange={(e) => setF({ label: e.target.value })} placeholder="ex. Maris Otter" /></label>}
              {f.stockItemId && <p className="text-xs text-gray-500">Lié au stock : le coût et la disponibilité sont calculés dans le résumé de la recette.</p>}
              <div className="grid grid-cols-3 gap-2">
                <label>Quantité<input className={inp} inputMode="decimal" value={f.quantity} onChange={(e) => setF({ quantity: e.target.value })} /></label>
                <label>Unité<select className={inp} value={f.unit} onChange={(e) => setF({ unit: e.target.value })}>{['kg', 'g', 'L', 'mL', 'hL', 'unit'].map((u) => <option key={u}>{u}</option>)}</select></label>
                <label>Catégorie<select className={inp} value={f.category} onChange={(e) => setF({ category: e.target.value as Category })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
              </div>
            </>)}

            {f.kind === 'water' && (
              <div className="grid grid-cols-3 gap-2">
                <label>Volume<input className={inp} inputMode="decimal" value={f.quantity} onChange={(e) => setF({ quantity: e.target.value })} /></label>
                <label>Unité<select className={inp} value={f.unit} onChange={(e) => setF({ unit: e.target.value })}>{['L', 'hL'].map((u) => <option key={u}>{u}</option>)}</select></label>
                <label>Temp. (°C)<input className={inp} inputMode="decimal" value={f.temp} onChange={(e) => setF({ temp: e.target.value })} /></label>
              </div>
            )}

            {f.kind === 'temp' && (
              <label>Température cible (°C)<input className={inp} inputMode="decimal" value={f.target} onChange={(e) => setF({ target: e.target.value })} /></label>
            )}

            {f.kind === 'reading' && (<>
              <label>Variable de saisie<select className={inp} value={f.variableId} onChange={(e) => setF({ variableId: e.target.value })}>{INPUT_VARIABLES.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></label>
              <p className="text-xs text-gray-500">Unité : {varOf?.unit} ({varOf?.measure})</p>
            </>)}

            {f.kind === 'calculation' && (
              <label>Variable calculée<select className={inp} value={f.calcId} onChange={(e) => setF({ calcId: e.target.value })}>{CALCS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            )}

            {(f.kind === 'check' || f.kind === 'note') && (
              <label>Texte<input className={inp} value={f.label} onChange={(e) => setF({ label: e.target.value })} /></label>
            )}
            {f.kind === 'custom' && (
              <label>Instructions<textarea className={inp} rows={3} value={f.label} onChange={(e) => setF({ label: e.target.value })} /></label>
            )}

            {(f.kind === 'reading' || f.kind === 'calculation') && (<>
              <label>Cible<input className={inp} inputMode="decimal" value={f.target} onChange={(e) => setF({ target: e.target.value })} /></label>
              {f.kind === 'reading' && (
                <div>
                  <p className="font-medium mb-1">Source des seuils de déviation</p>
                  <label className="block"><input type="radio" checked={!f.override} onChange={() => setF({ override: false })} /> Utiliser les seuils de la variable{varOf?.warn != null ? ` (alerte ±${varOf.warn}, hors spec ±${varOf.tol})` : ' (aucun)'}</label>
                  <label className="block"><input type="radio" checked={f.override} onChange={() => setF({ override: true })} /> Personnaliser les seuils</label>
                </div>
              )}
              {(f.override || f.kind === 'calculation') && (
                <div className="grid grid-cols-2 gap-2">
                  <label>Alerte ±<input className={inp} inputMode="decimal" value={f.warn} onChange={(e) => setF({ warn: e.target.value })} /></label>
                  <label>Hors spec ±<input className={inp} inputMode="decimal" value={f.tol} onChange={(e) => setF({ tol: e.target.value })} /></label>
                </div>
              )}
              <Gauge target={num(f.target)} warn={f.override || f.kind === 'calculation' ? num(f.warn) : varOf?.warn} tol={f.override || f.kind === 'calculation' ? num(f.tol) : varOf?.tol} unit={varOf?.unit} />
              <label className="block"><input type="checkbox" checked={f.alerts} onChange={(e) => setF({ alerts: e.target.checked })} /> Afficher les alertes sur le tableau de bord Production</label>
            </>)}

            <label className="block"><input type="checkbox" checked={f.optional} onChange={(e) => setF({ optional: e.target.checked })} /> Optionnel <span className="text-xs text-gray-400">(peut être passé sur la brew sheet ; les étapes obligatoires doivent être terminées)</span></label>
            <label className="block"><input type="checkbox" checked={f.ownTask} onChange={(e) => setF({ ownTask: e.target.checked })} /> Afficher comme tâche de production à part</label>
            <label>Notes<textarea className={inp} rows={2} value={f.notes} onChange={(e) => setF({ notes: e.target.value })} /></label>
            <label>Timing / déclencheur
              <select className={inp} value={f.timing} onChange={(e) => setF({ timing: e.target.value as 'start' | 'minute' })}>
                <option value="start">Au début de l'étape</option><option value="minute">À X minutes</option>
              </select>
            </label>
            {f.timing === 'minute' && <input className={inp} inputMode="numeric" value={f.minute} onChange={(e) => setF({ minute: e.target.value })} placeholder="Minutes depuis le début" />}
            <div className="flex gap-2 pt-2">
              <button onClick={submitModal} className="bg-denim text-white rounded px-4 py-2">Enregistrer</button>
              <button onClick={() => setModal(null)} className="underline">Annuler</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
