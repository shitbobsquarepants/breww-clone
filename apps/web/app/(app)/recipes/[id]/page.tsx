'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Gauge from '@/components/Gauge';
import { Action, KIND_SHORT, StockItemLite, convertQty, STAGE_TYPE_LABEL, detailsOf, draftOf, fmtDuration, ingredientsOf, stagesOf, uid } from '@/lib/recipe';

const API = 'http://localhost:3001/api/v1';
const hdr = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const base = (q: number, u: string): [number, string] => (u === 'g' ? [q / 1000, 'kg'] : u === 'mL' ? [q / 1000, 'L'] : [q, u]);

type DM = { name: string; beer: string; wastage: string; obsolete: boolean; beers: string[] };

export default function RecipeView() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<any>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState<'draft' | 'saved'>('draft');
  const [menu, setMenu] = useState(false);
  const [cost, setCost] = useState(false);
  const [dm, setDm] = useState<DM | null>(null);
  const [stock, setStock] = useState<StockItemLite[]>([]);

  function load() {
    if (!sessionStorage.getItem('token')) { window.location.href = '/login'; return; }
    fetch(`${API}/inventory/stock-items`, { headers: hdr() }).then((r) => r.json()).then((l) => Array.isArray(l) && setStock(l)).catch(() => undefined);
    fetch(`${API}/production/recipes/${id}`, { headers: hdr() }).then((r) => r.json()).then(setRecipe).catch(() => setError('API injoignable'));
  }
  useEffect(load, [id]);

  if (!recipe) return <main className="p-8">{error || 'Chargement…'}</main>;

  const hasDraft = !!recipe.specifications?.draft;
  const isDraft = recipe.status === 'draft';
  const isObsolete = recipe.status === 'obsolete';
  const src = hasDraft && view === 'draft' ? draftOf(recipe) : { details: detailsOf(recipe), stages: stagesOf(recipe) };
  const d = src.details;
  const stages = src.stages;
  const ings = stages.flatMap((s) => s.actions.filter((a) => a.kind === 'ingredient'));
  const groups = new Map<string, Action[]>();
  ings.forEach((a) => groups.set(a.category ?? 'Autres', [...(groups.get(a.category ?? 'Autres') ?? []), a]));
  const total = (list: Action[]) => {
    const t: Record<string, number> = {};
    list.forEach((a) => { const [q, u] = base(a.quantity ?? 0, a.unit ?? ''); t[u] = (t[u] ?? 0) + q; });
    return Object.entries(t).map(([u, q]) => `${Math.round(q * 100) / 100} ${u}`).join(' + ');
  };

  const costLines = ings.map((a) => {
    const it = stock.find((x) => x.id === a.stockItemId);
    const q = it && a.quantity != null && a.unit ? convertQty(a.quantity, a.unit, it.unit) : null;
    return { a, it, q, cost: it && q != null ? q * it.costPerUnit : null };
  });
  const totalCost = costLines.reduce((sum, l) => sum + (l.cost ?? 0), 0);
  const unlinked = costLines.filter((l) => l.cost == null).length;
  const need = new Map<string, { it: StockItemLite; q: number }>();
  costLines.forEach((l) => { if (l.it && l.q != null) need.set(l.it.id, { it: l.it, q: (need.get(l.it.id)?.q ?? 0) + l.q }); });
  const fmtN = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
  const eur = (n: number) => `${(Math.round(n * 100) / 100).toFixed(2).replace('.', ',')} €`;

  async function openDetails() {
    setMenu(false);
    let beers: string[] = [];
    try {
      const r = await fetch(`${API}/production/recipes`, { headers: hdr() });
      beers = Array.from(new Set((await r.json()).map((x: any) => x?.specifications?.details?.beer).filter(Boolean))) as string[];
    } catch { /* liste facultative */ }
    setDm({ name: recipe.name, beer: d.beer, wastage: String(d.wastageHl), obsolete: isObsolete, beers });
  }
  async function patchDetails(body: object) {
    const res = await fetch(`${API}/production/recipes/${id}/details`, { method: 'PATCH', headers: hdr(), body: JSON.stringify(body) });
    if (!res.ok) { setError(`Erreur ${res.status}`); return false; }
    setError(''); load(); return true;
  }
  async function saveDetails() {
    if (!dm) return;
    const w = Number(dm.wastage.replace(',', '.'));
    if (!dm.name.trim() || dm.wastage.trim() === '' || !Number.isFinite(w)) { setError('Nom et perte prévue requis'); return; }
    if (await patchDetails({ name: dm.name, beer: dm.beer, wastageHl: w, obsolete: dm.obsolete })) setDm(null);
  }
  async function duplicate() {
    setMenu(false);
    const copy = stages.map((s) => ({ ...s, id: uid(), actions: s.actions.map((a) => ({ ...a, id: uid() })) }));
    const res = await fetch(`${API}/production/recipes`, {
      method: 'POST', headers: hdr(),
      body: JSON.stringify({
        name: `${recipe.name} (copie)`, slug: `${slugify(recipe.name)}-copie-${Date.now().toString(36)}`, description: recipe.description,
        ingredients: ingredientsOf(copy), specifications: { details: d, stages: copy },
      }),
    });
    if (!res.ok) { setError(`Duplication impossible (${res.status})`); return; }
    window.location.href = `/recipes/${(await res.json()).id}`;
  }

  const Card = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="bg-white rounded-lg border p-4"><div className="text-xs text-gray-500 mb-1">{label}</div><div className="font-medium">{children}</div></div>
  );
  const inp = 'border rounded p-2 text-sm w-full';

  return (
    <main className="p-8 text-denim max-w-5xl">
      <a href="/recipes" className="text-sm underline">← Recettes</a>
      <div className="flex items-center justify-between mt-2 mb-4">
        <h1 className="text-2xl font-bold">{recipe.name}</h1>
        <div className="flex gap-2 text-sm relative">
          <button onClick={() => setCost(!cost)} className="border rounded px-4 py-2">Rapport de coûts</button>
          <button onClick={() => setMenu(!menu)} className="border rounded px-4 py-2">Actions et outils ▾</button>
          <a href={`/recipes/${id}/edit`} className="bg-denim text-white rounded px-4 py-2">Éditer</a>
          {menu && (
            <div className="absolute right-0 top-11 bg-white border rounded-lg shadow z-10 w-60 flex flex-col text-left">
              <button className="px-4 py-2 text-left hover:bg-blue-50" onClick={openDetails}>Mettre à jour les détails</button>
              <button className="px-4 py-2 text-left hover:bg-blue-50" onClick={duplicate}>Dupliquer la recette</button>
              <button className="px-4 py-2 text-left hover:bg-blue-50" onClick={() => { setMenu(false); patchDetails({ obsolete: !isObsolete }); }}>{isObsolete ? 'Réactiver la recette' : 'Marquer comme obsolète'}</button>
            </div>
          )}
        </div>
      </div>
      {error && <p className="text-[#c0392b] text-sm mb-3">{error}</p>}
      {hasDraft && (
        <div className="bg-blue-50 text-blue-900 text-sm rounded p-3 mb-4 flex items-center justify-between">
          <span>{view === 'draft' ? 'Aperçu du brouillon en cours (non confirmé).' : 'Dernière version confirmée.'}</span>
          <span className="space-x-2">
            <button onClick={() => setView('draft')} className={`rounded px-2 py-1 ${view === 'draft' ? 'bg-denim text-white' : 'border'}`}>Brouillon</button>
            <button onClick={() => setView('saved')} className={`rounded px-2 py-1 ${view === 'saved' ? 'bg-denim text-white' : 'border'}`}>Version confirmée</button>
          </span>
        </div>
      )}
      {!hasDraft && isDraft && <p className="bg-blue-50 text-blue-900 text-sm rounded p-3 mb-4">Ceci est une recette brouillon. Pour la confirmer, clique sur « Éditer » puis « Confirmer la version ».</p>}

      <section className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="font-semibold mb-4">Détails de la recette <span className="ml-2 bg-[#4a5fa8] text-white text-xs rounded px-2 py-0.5">Version {recipe.version}</span></h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card label="Nom">{recipe.name}</Card>
          <Card label="Bière">{d.beer || '—'}</Card>
          <Card label="Taille de lot">{d.batchSizeHl} hL</Card>
          <Card label="Perte prévue">{d.wastageHl} hL ({d.batchSizeHl ? Math.round((d.wastageHl / d.batchSizeHl) * 100) : 0} %)</Card>
          <Card label="Statut"><span className={`text-white text-xs rounded px-2 py-0.5 ${isObsolete ? 'bg-[#d08a14]' : isDraft ? 'bg-gray-400' : 'bg-[#4a7c3f]'}`}>{isObsolete ? 'Obsolète' : isDraft ? 'Brouillon' : 'Active'}</span></Card>
          <Card label="Rendement">{d.efficiency} %</Card>
        </div>
      </section>

      {cost && (
        <section className="bg-white rounded-xl shadow p-6 mb-6">
          <h2 className="font-semibold mb-4">Rapport de coûts</h2>
          <table className="w-full text-sm text-left">
            <thead><tr className="border-b text-gray-500"><th className="py-2">Ingrédient</th><th>Quantité</th><th>Coût unitaire</th><th>Coût</th></tr></thead>
            <tbody>
              {costLines.map(({ a, it, cost: c }) => (
                <tr key={a.id} className="border-b last:border-0">
                  <td className="py-2">{a.label}{!it && <span className="ml-2 text-xs text-gray-400">hors stock</span>}</td>
                  <td>{a.quantity} {a.unit}</td>
                  <td>{it ? `${eur(it.costPerUnit)} / ${it.unit}` : '—'}</td>
                  <td>{c != null ? eur(c) : '—'}</td>
                </tr>
              ))}
              {ings.length === 0 && <tr><td colSpan={4} className="py-3 text-gray-400">Aucun ingrédient.</td></tr>}
            </tbody>
            {ings.length > 0 && (
              <tfoot><tr className="border-t font-semibold"><td className="py-2" colSpan={3}>Total ({d.batchSizeHl} hL){d.batchSizeHl > 0 && <span className="font-normal text-gray-500"> · {eur(totalCost / d.batchSizeHl)} / hL</span>}</td><td>{eur(totalCost)}</td></tr></tfoot>
            )}
          </table>
          {unlinked > 0 && <p className="text-xs text-[#d08a14] mt-3">{unlinked} ingrédient(s) non liés au stock ou d'unité incompatible : leur coût n'est pas compté.</p>}
        </section>
      )}

      {need.size > 0 && (
        <section className="bg-white rounded-xl shadow p-6 mb-6">
          <h2 className="font-semibold mb-4">Vérification du stock (pré-brassage)</h2>
          <table className="w-full text-sm text-left">
            <thead><tr className="border-b text-gray-500"><th className="py-2">Stock item</th><th>Besoin</th><th>En stock</th><th>État</th></tr></thead>
            <tbody>
              {Array.from(need.values()).map(({ it, q }) => (
                <tr key={it.id} className="border-b last:border-0">
                  <td className="py-2"><a href={`/stock/${it.id}`} className="underline">{it.name}</a></td>
                  <td>{fmtN(q)} {it.unit}</td><td>{fmtN(it.onHand)} {it.unit}</td>
                  <td>{it.onHand >= q ? <span className="bg-[#4a7c3f] text-white text-xs rounded px-2 py-0.5">OK</span> : <span className="bg-[#c0392b] text-white text-xs rounded px-2 py-0.5">Manque {fmtN(q - it.onHand)} {it.unit}</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      <section className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="font-semibold mb-4">Résumé des ingrédients</h2>
        {groups.size === 0 && <p className="text-sm text-gray-400">Aucun ingrédient.</p>}
        {Array.from(groups.entries()).map(([cat, list]) => (
          <div key={cat} className="mb-3">
            <div className="bg-blue-50 rounded px-3 py-2 text-sm font-medium">{total(list)} de {cat}</div>
            {list.map((a) => <div key={a.id} className="px-3 py-2 text-sm border-b last:border-0">{a.quantity} {a.unit} de <b>{a.label}</b></div>)}
          </div>
        ))}
      </section>

      {stages.map((s) => (
        <section key={s.id} className="bg-white rounded-xl shadow p-6 mb-4">
          <h3 className="font-semibold">{s.name} <span className="text-xs font-normal text-gray-400">{STAGE_TYPE_LABEL[s.type]} · {fmtDuration(s.durationMin)}{s.repeatPerTurn ? ' · répété à chaque tour' : ''}{s.ownTask ? ' · tâche de production' : ''}</span></h3>
          {s.actions.map((a) => (
            <div key={a.id} className="flex items-start justify-between border-b last:border-0 py-2 text-sm">
              <div>
                {a.kind === 'ingredient' ? `Ajouter ${a.quantity} ${a.unit} de ${a.label}`
                  : a.kind === 'water' ? `Ajouter ${a.quantity} ${a.unit} d'eau${a.temp != null ? ` à ${a.temp} °C` : ''}`
                  : a.kind === 'temp' ? `Chauffer / refroidir à ${a.target} °C`
                  : `${KIND_SHORT[a.kind]} : ${a.label}`}
                {!a.required && <span className="text-xs text-gray-400 ml-2">optionnel</span>}
              </div>
              {(a.kind === 'reading' || a.kind === 'calculation') && <Gauge target={a.target} warn={a.warn} tol={a.tol} unit={a.unit} />}
            </div>
          ))}
          {s.actions.length === 0 && <p className="text-sm text-gray-400">Aucune action.</p>}
        </section>
      ))}

      {dm && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">Mettre à jour les détails de la recette</h3><button onClick={() => setDm(null)}>✕</button></div>
            <label>Nom *<input className={inp} value={dm.name} onChange={(e) => setDm({ ...dm, name: e.target.value })} /></label>
            <label>Bière<input className={inp} list="beers" value={dm.beer} onChange={(e) => setDm({ ...dm, beer: e.target.value })} placeholder="Choisir ou saisir" /></label>
            <datalist id="beers">{dm.beers.map((b) => <option key={b} value={b} />)}</datalist>
            <label>Perte prévue (hL) *<input className={inp} inputMode="decimal" value={dm.wastage} onChange={(e) => setDm({ ...dm, wastage: e.target.value })} /></label>
            <label className="block"><input type="checkbox" checked={dm.obsolete} onChange={(e) => setDm({ ...dm, obsolete: e.target.checked })} /> Obsolète</label>
            <div className="flex gap-2 pt-2">
              <button onClick={saveDetails} className="bg-denim text-white rounded px-4 py-2">Enregistrer</button>
              <button onClick={() => setDm(null)} className="underline">Annuler</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
