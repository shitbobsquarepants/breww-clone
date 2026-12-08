'use client';
import { useEffect, useState } from 'react';
import {
  CalcVariable, InputVariable, STAGE_TYPE_LABEL, StageType, StageTypeDef, draftOf, fmtDuration, formulaVars, saveRecipeSetting, stagesOf,
  useRecipeSettings, validateFormula,
} from '@/lib/recipe';

const API = 'http://localhost:3001/api/v1';
const hdr = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
const TABS: [string, string][] = [['input', 'Variables de saisie'], ['calc', 'Variables calculées'], ['stages', "Types d'étape"], ['swap', "Remplacement d'ingrédient en masse"]];
const slug = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const num = (s: string) => (s.trim() === '' ? undefined : Number(s.replace(',', '.')));
const inp = 'border rounded p-2 text-sm w-full';
const th = 'p-3 text-gray-500';

type IV = { orig?: string; name: string; measure: string; unit: string; rtype: InputVariable['rtype']; warn: string; tol: string };
type CV = { orig?: string; name: string; unit: string; formula: string };
type SV = { orig?: string; name: string; type: StageType; value: string; unit: 'h' | 'd'; repeat: boolean };

export default function RecipeSettings() {
  const { inputVars, calcs, stageTypes, refresh } = useRecipeSettings();
  const [tab, setTab] = useState('input');
  const [msg, setMsg] = useState('');
  const [iv, setIv] = useState<IV | null>(null);
  const [cv, setCv] = useState<CV | null>(null);
  const [sv, setSv] = useState<SV | null>(null);
  const [names, setNames] = useState<string[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  async function loadIngredients() {
    const res = await fetch(`${API}/production/recipes`, { headers: hdr() });
    const all = await res.json();
    const set = new Set<string>();
    (Array.isArray(all) ? all : []).forEach((r: any) => {
      [...stagesOf(r), ...(r.specifications?.draft ? draftOf(r).stages : [])].forEach((s) => s.actions.forEach((a) => a.kind === 'ingredient' && set.add(a.label)));
    });
    setNames(Array.from(set).sort());
  }
  useEffect(() => {
    if (!sessionStorage.getItem('token')) { window.location.href = '/login'; return; }
    const t = new URLSearchParams(window.location.search).get('tab');
    if (t && TABS.some(([k]) => k === t)) setTab(t);
    loadIngredients().catch(() => setMsg('API injoignable'));
  }, []);

  async function save(kind: 'input_variables' | 'calculated_variables' | 'stage_types', data: any[]) {
    const err = await saveRecipeSetting(kind, data);
    if (err) { setMsg(err); return false; }
    setMsg('Enregistré'); refresh(); return true;
  }

  async function submitIv() {
    if (!iv) return;
    if (!iv.name.trim() || !iv.unit.trim()) { setMsg('Nom et unité requis'); return; }
    const id = iv.orig ?? slug(iv.name);
    if (!iv.orig && inputVars.some((v) => v.id === id)) { setMsg('Une variable avec ce nom existe déjà'); return; }
    const row: InputVariable = { id, name: iv.name.trim(), measure: iv.measure.trim() || 'Autre', unit: iv.unit.trim(), rtype: iv.rtype, warn: num(iv.warn), tol: num(iv.tol) };
    if (row.warn != null && row.tol != null && row.warn > row.tol) { setMsg("Le seuil d'alerte doit être inférieur au seuil hors spec"); return; }
    if (await save('input_variables', iv.orig ? inputVars.map((v) => (v.id === iv.orig ? row : v)) : [...inputVars, row])) setIv(null);
  }
  async function deleteIv(v: InputVariable) {
    const users = calcs.filter((c) => c.inputs.includes(v.id));
    if (users.length) { setMsg(`Utilisée par la variable calculée : ${users.map((c) => c.name).join(', ')}`); return; }
    if (confirm(`Supprimer « ${v.name} » ? Les recettes qui l'utilisent gardent leur libellé.`)) save('input_variables', inputVars.filter((x) => x.id !== v.id));
  }

  async function submitCv() {
    if (!cv) return;
    if (!cv.name.trim()) { setMsg('Nom requis'); return; }
    const err = validateFormula(cv.formula, inputVars.map((v) => v.id));
    if (err) { setMsg(err); return; }
    const id = cv.orig ?? slug(cv.name);
    if (!cv.orig && calcs.some((c) => c.id === id)) { setMsg('Une variable avec ce nom existe déjà'); return; }
    const row = { id, name: cv.name.trim(), unit: cv.unit.trim(), formula: cv.formula.trim() };
    const next = cv.orig ? calcs.map((c) => (c.id === cv.orig ? row : c)) : [...calcs, row];
    if (await save('calculated_variables', next.map(({ id, name, unit, formula }) => ({ id, name, unit, formula })))) setCv(null);
  }
  const deleteCv = (c: CalcVariable) => confirm(`Supprimer « ${c.name} » ?`) &&
    save('calculated_variables', calcs.filter((x) => x.id !== c.id).map(({ id, name, unit, formula }) => ({ id, name, unit, formula })));

  async function submitSv() {
    if (!sv) return;
    const v = num(sv.value);
    if (!sv.name.trim() || !v || v <= 0) { setMsg('Nom et durée requis'); return; }
    if (stageTypes.some((t) => t.name.toLowerCase() === sv.name.trim().toLowerCase() && t.name !== sv.orig)) { setMsg('Un type avec ce nom existe déjà'); return; }
    const row: StageTypeDef = { name: sv.name.trim(), type: sv.type, durationMin: Math.round(v * (sv.unit === 'd' ? 1440 : 60)), repeatPerTurn: sv.repeat };
    if (await save('stage_types', sv.orig ? stageTypes.map((t) => (t.name === sv.orig ? row : t)) : [...stageTypes, row])) setSv(null);
  }
  const deleteSv = (t: StageTypeDef) => confirm(`Supprimer le type « ${t.name} » ? Les étapes déjà créées ne changent pas.`) && save('stage_types', stageTypes.filter((x) => x.name !== t.name));
  const editSv = (t: StageTypeDef) => { const d = t.durationMin % 1440 === 0; setSv({ orig: t.name, name: t.name, type: t.type, value: String(d ? t.durationMin / 1440 : Math.round((t.durationMin / 60) * 10) / 10), unit: d ? 'd' : 'h', repeat: t.repeatPerTurn }); };

  async function swap() {
    if (!from || !to.trim()) { setMsg('Ingrédient source et de remplacement requis'); return; }
    if (!confirm(`Remplacer « ${from} » par « ${to} » dans toutes les recettes (brouillons inclus) ?`)) return;
    const res = await fetch(`${API}/production/recipes/bulk-swap`, { method: 'POST', headers: hdr(), body: JSON.stringify({ from, to: to.trim() }) });
    if (!res.ok) { setMsg(`Erreur ${res.status}`); return; }
    const { changed } = await res.json();
    setMsg(`${changed} recette(s) modifiée(s)`); setFrom(''); setTo(''); loadIngredients();
  }

  const act = (edit: () => void, del: () => void) => (
    <td className="space-x-3 text-xs pr-3 whitespace-nowrap"><button onClick={edit} className="underline">Modifier</button><button onClick={del} className="text-[#c0392b]">Supprimer</button></td>
  );
  const Modal = ({ title, close, children, ok }: { title: string; close: () => void; children: React.ReactNode; ok: () => void }) => (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
      <div className="bg-white rounded-xl w-full max-w-lg p-6 space-y-3 text-sm">
        <div className="flex justify-between"><h3 className="text-lg font-semibold">{title}</h3><button onClick={close}>✕</button></div>
        {children}
        {msg && <p className="text-xs text-[#c0392b]">{msg}</p>}
        <div className="flex gap-2 pt-2"><button onClick={ok} className="bg-denim text-white rounded px-4 py-2">Enregistrer</button><button onClick={close} className="underline">Annuler</button></div>
      </div>
    </div>
  );

  return (
    <main className="p-8 text-denim max-w-5xl">
      <a href="/recipes" className="text-sm underline">← Recettes</a>
      <h1 className="text-2xl font-bold mt-2 mb-4">Paramètres et options</h1>
      <div className="flex gap-2 mb-4 text-sm flex-wrap">
        {TABS.map(([k, l]) => <button key={k} onClick={() => { setTab(k); setMsg(''); }} className={`rounded px-3 py-2 ${tab === k ? 'bg-denim text-white' : 'border bg-white'}`}>{l}</button>)}
      </div>
      {msg && !iv && !cv && !sv && <p className="text-sm text-[#d08a14] mb-3">{msg}</p>}

      <section className="bg-white rounded-xl shadow p-4 text-sm">
        {tab === 'input' && (<>
          <div className="flex justify-end mb-3"><button onClick={() => { setMsg(''); setIv({ name: '', measure: '', unit: '', rtype: 'custom', warn: '', tol: '' }); }} className="bg-denim text-white rounded px-3 py-2">+ Nouvelle variable</button></div>
          <table className="w-full text-left"><thead><tr className="border-b"><th className={th}>Nom</th><th className={th}>Identifiant</th><th className={th}>Mesure</th><th className={th}>Unité</th><th className={th}>Alerte ±</th><th className={th}>Hors spec ±</th><th /></tr></thead>
            <tbody>{inputVars.map((v) => (
              <tr key={v.id} className="border-b last:border-0"><td className="p-3 font-medium">{v.name}</td><td className="font-mono text-xs">{v.id}</td><td>{v.measure}</td><td>{v.unit}</td><td>{v.warn ?? '—'}</td><td>{v.tol ?? '—'}</td>
                {act(() => { setMsg(''); setIv({ orig: v.id, name: v.name, measure: v.measure, unit: v.unit, rtype: v.rtype, warn: v.warn?.toString() ?? '', tol: v.tol?.toString() ?? '' }); }, () => deleteIv(v))}</tr>
            ))}</tbody></table>
        </>)}

        {tab === 'calc' && (<>
          <div className="flex justify-end mb-3"><button onClick={() => { setMsg(''); setCv({ name: '', unit: '', formula: '' }); }} className="bg-denim text-white rounded px-3 py-2">+ Nouvelle variable calculée</button></div>
          <table className="w-full text-left"><thead><tr className="border-b"><th className={th}>Nom</th><th className={th}>Unité</th><th className={th}>Formule</th><th className={th}>Variables utilisées</th><th /></tr></thead>
            <tbody>{calcs.map((c) => (
              <tr key={c.id} className="border-b last:border-0"><td className="p-3 font-medium">{c.name}</td><td>{c.unit}</td><td className="font-mono text-xs">{c.formula}</td>
                <td>{c.inputs.map((i) => inputVars.find((v) => v.id === i)?.name ?? i).join(', ')}</td>
                {act(() => { setMsg(''); setCv({ orig: c.id, name: c.name, unit: c.unit, formula: c.formula }); }, () => deleteCv(c))}</tr>
            ))}</tbody></table>
        </>)}

        {tab === 'stages' && (<>
          <div className="flex justify-end mb-3"><button onClick={() => { setMsg(''); setSv({ name: '', type: 'brewing', value: '1', unit: 'h', repeat: false }); }} className="bg-denim text-white rounded px-3 py-2">+ Nouveau type d'étape</button></div>
          <table className="w-full text-left"><thead><tr className="border-b"><th className={th}>Nom</th><th className={th}>Catégorie</th><th className={th}>Durée par défaut</th><th className={th}>Répété à chaque tour</th><th /></tr></thead>
            <tbody>{stageTypes.map((t) => (
              <tr key={t.name} className="border-b last:border-0"><td className="p-3 font-medium">{t.name}</td><td>{STAGE_TYPE_LABEL[t.type]}</td><td>{fmtDuration(t.durationMin)}</td><td>{t.repeatPerTurn ? 'Oui' : 'Non'}</td>
                {act(() => { setMsg(''); editSv(t); }, () => deleteSv(t))}</tr>
            ))}</tbody></table>
        </>)}

        {tab === 'swap' && (
          <div className="space-y-3 max-w-md">
            <p className="text-gray-500">Remplace un ingrédient par un autre dans toutes les recettes, versions confirmées et brouillons.</p>
            <label className="block">Ingrédient à remplacer<select className={inp} value={from} onChange={(e) => setFrom(e.target.value)}><option value="">Choisir…</option>{names.map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="block">Remplacer par<input className={inp} value={to} onChange={(e) => setTo(e.target.value)} list="ing-names" /></label>
            <datalist id="ing-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
            <button onClick={swap} className="bg-denim text-white rounded px-4 py-2">Remplacer partout</button>
          </div>
        )}
      </section>

      {iv && (
        <Modal title={iv.orig ? 'Modifier la variable de saisie' : 'Nouvelle variable de saisie'} close={() => setIv(null)} ok={submitIv}>
          <label>Nom *<input className={inp} value={iv.name} onChange={(e) => setIv({ ...iv, name: e.target.value })} /></label>
          <div className="grid grid-cols-2 gap-2">
            <label>Mesure<input className={inp} value={iv.measure} onChange={(e) => setIv({ ...iv, measure: e.target.value })} placeholder="Densité, Volume…" /></label>
            <label>Unité *<input className={inp} value={iv.unit} onChange={(e) => setIv({ ...iv, unit: e.target.value })} placeholder="SG, °C, L…" /></label>
          </div>
          <label>Type de relevé<select className={inp} value={iv.rtype} onChange={(e) => setIv({ ...iv, rtype: e.target.value as IV['rtype'] })}>
            <option value="density">Densité</option><option value="ph">pH</option><option value="temperature">Température</option><option value="custom">Autre</option></select></label>
          <div className="grid grid-cols-2 gap-2">
            <label>Seuil d'alerte ±<input className={inp} inputMode="decimal" value={iv.warn} onChange={(e) => setIv({ ...iv, warn: e.target.value })} /></label>
            <label>Seuil hors spec ±<input className={inp} inputMode="decimal" value={iv.tol} onChange={(e) => setIv({ ...iv, tol: e.target.value })} /></label>
          </div>
          {iv.orig && <p className="text-xs text-gray-400">Identifiant : <span className="font-mono">{iv.orig}</span> (inchangé, utilisé dans les formules)</p>}
        </Modal>
      )}

      {cv && (
        <Modal title={cv.orig ? 'Modifier la variable calculée' : 'Nouvelle variable calculée'} close={() => setCv(null)} ok={submitCv}>
          <label>Nom *<input className={inp} value={cv.name} onChange={(e) => setCv({ ...cv, name: e.target.value })} /></label>
          <label>Unité<input className={inp} value={cv.unit} onChange={(e) => setCv({ ...cv, unit: e.target.value })} placeholder="%" /></label>
          <label>Formule *<input className={`${inp} font-mono`} value={cv.formula} onChange={(e) => setCv({ ...cv, formula: e.target.value })} placeholder="(og - fg) * 131.25" /></label>
          <div className="text-xs text-gray-500">Opérateurs : + - * / ^ ( ). Clique une variable pour l'insérer :
            <div className="flex flex-wrap gap-1 mt-1">{inputVars.map((v) => <button key={v.id} type="button" onClick={() => setCv({ ...cv, formula: `${cv.formula}${cv.formula && !/[\s(]$/.test(cv.formula) ? ' ' : ''}${v.id}` })} className="border rounded px-2 py-0.5 font-mono" title={v.name}>{v.id}</button>)}</div>
          </div>
          {cv.formula.trim() && <p className="text-xs">{validateFormula(cv.formula, inputVars.map((v) => v.id)) ?? `✓ Formule valide (${formulaVars(cv.formula).length} variable(s))`}</p>}
        </Modal>
      )}

      {sv && (
        <Modal title={sv.orig ? "Modifier le type d'étape" : "Nouveau type d'étape"} close={() => setSv(null)} ok={submitSv}>
          <label>Nom *<input className={inp} value={sv.name} onChange={(e) => setSv({ ...sv, name: e.target.value })} /></label>
          <label>Catégorie<select className={inp} value={sv.type} onChange={(e) => setSv({ ...sv, type: e.target.value as StageType })}>
            {(Object.keys(STAGE_TYPE_LABEL) as StageType[]).map((t) => <option key={t} value={t}>{STAGE_TYPE_LABEL[t]}</option>)}</select></label>
          <div className="grid grid-cols-2 gap-2">
            <label>Durée par défaut *<input className={inp} inputMode="decimal" value={sv.value} onChange={(e) => setSv({ ...sv, value: e.target.value })} /></label>
            <label>Unité<select className={inp} value={sv.unit} onChange={(e) => setSv({ ...sv, unit: e.target.value as 'h' | 'd' })}><option value="h">heures</option><option value="d">jours</option></select></label>
          </div>
          <label className="block"><input type="checkbox" checked={sv.repeat} onChange={(e) => setSv({ ...sv, repeat: e.target.checked })} /> Répété à chaque tour</label>
        </Modal>
      )}
    </main>
  );
}
