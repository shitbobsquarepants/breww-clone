'use client';
import { useEffect, useState } from 'react';
import { CALCS, INPUT_VARIABLES, STAGE_TYPES, STAGE_TYPE_LABEL, draftOf, fmtDuration, stagesOf } from '@/lib/recipe';

const API = 'http://localhost:3001/api/v1';
const hdr = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
const TABS: [string, string][] = [['input', 'Variables de saisie'], ['calc', 'Variables calculées'], ['stages', "Types d'étape"], ['swap', "Remplacement d'ingrédient en masse"]];

export default function RecipeSettings() {
  const [tab, setTab] = useState('input');
  const [names, setNames] = useState<string[]>([]);
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [msg, setMsg] = useState('');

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

  async function swap() {
    if (!from || !to.trim()) { setMsg('Ingrédient source et de remplacement requis'); return; }
    if (!confirm(`Remplacer « ${from} » par « ${to} » dans toutes les recettes (brouillons inclus) ?`)) return;
    const res = await fetch(`${API}/production/recipes/bulk-swap`, { method: 'POST', headers: hdr(), body: JSON.stringify({ from, to: to.trim() }) });
    if (!res.ok) { setMsg(`Erreur ${res.status}`); return; }
    const { changed } = await res.json();
    setMsg(`${changed} recette(s) modifiée(s)`); setFrom(''); setTo(''); loadIngredients();
  }

  const th = 'p-3 text-gray-500';
  return (
    <main className="p-8 text-denim max-w-5xl">
      <a href="/recipes" className="text-sm underline">← Recettes</a>
      <h1 className="text-2xl font-bold mt-2 mb-4">Paramètres et options</h1>
      <div className="flex gap-2 mb-4 text-sm flex-wrap">
        {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`rounded px-3 py-2 ${tab === k ? 'bg-denim text-white' : 'border bg-white'}`}>{l}</button>)}
      </div>
      {msg && <p className="text-sm text-[#d08a14] mb-3">{msg}</p>}

      <section className="bg-white rounded-xl shadow p-4 text-sm">
        {tab === 'input' && (
          <table className="w-full text-left"><thead><tr className="border-b"><th className={th}>Nom</th><th className={th}>Mesure</th><th className={th}>Unité</th><th className={th}>Alerte ±</th><th className={th}>Hors spec ±</th></tr></thead>
            <tbody>{INPUT_VARIABLES.map((v) => <tr key={v.id} className="border-b last:border-0"><td className="p-3 font-medium">{v.name}</td><td>{v.measure}</td><td>{v.unit}</td><td>{v.warn ?? '—'}</td><td>{v.tol ?? '—'}</td></tr>)}</tbody></table>
        )}
        {tab === 'calc' && (
          <table className="w-full text-left"><thead><tr className="border-b"><th className={th}>Nom</th><th className={th}>Unité</th><th className={th}>Calculée à partir de</th></tr></thead>
            <tbody>{CALCS.map((c) => <tr key={c.id} className="border-b last:border-0"><td className="p-3 font-medium">{c.name}</td><td>{c.unit}</td><td>{c.inputs.map((i) => INPUT_VARIABLES.find((v) => v.id === i)?.name ?? i).join(', ')}</td></tr>)}</tbody></table>
        )}
        {tab === 'stages' && (
          <table className="w-full text-left"><thead><tr className="border-b"><th className={th}>Nom</th><th className={th}>Catégorie</th><th className={th}>Durée par défaut</th><th className={th}>Répété à chaque tour</th></tr></thead>
            <tbody>{STAGE_TYPES.map((t) => <tr key={t.name} className="border-b last:border-0"><td className="p-3 font-medium">{t.name}</td><td>{STAGE_TYPE_LABEL[t.type]}</td><td>{fmtDuration(t.durationMin)}</td><td>{t.repeatPerTurn ? 'Oui' : 'Non'}</td></tr>)}</tbody></table>
        )}
        {tab === 'swap' && (
          <div className="space-y-3 max-w-md">
            <p className="text-gray-500">Remplace un ingrédient par un autre dans toutes les recettes, versions confirmées et brouillons.</p>
            <label className="block">Ingrédient à remplacer<select className="border rounded p-2 w-full" value={from} onChange={(e) => setFrom(e.target.value)}><option value="">Choisir…</option>{names.map((n) => <option key={n}>{n}</option>)}</select></label>
            <label className="block">Remplacer par<input className="border rounded p-2 w-full" value={to} onChange={(e) => setTo(e.target.value)} list="ing-names" /></label>
            <datalist id="ing-names">{names.map((n) => <option key={n} value={n} />)}</datalist>
            <button onClick={swap} className="bg-denim text-white rounded px-4 py-2">Remplacer partout</button>
          </div>
        )}
      </section>
    </main>
  );
}
