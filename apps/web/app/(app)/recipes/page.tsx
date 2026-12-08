'use client';
import { useEffect, useState } from 'react';
import { defaultDetails, detailsOf, draftOf, stagesOf } from '@/lib/recipe';

const API = 'http://localhost:3001/api/v1';
const hdr = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const STATUS: Record<string, [string, string]> = {
  draft: ['Brouillon', 'bg-gray-400'], active: ['Active', 'bg-[#4a7c3f]'], obsolete: ['Obsolète', 'bg-[#d08a14]'], archived: ['Archivée', 'bg-gray-600'],
};
const SETTINGS = [['input', 'Variables de saisie'], ['calc', 'Variables calculées'], ['stages', "Types d'étape"], ['swap', 'Remplacement d\'ingrédient en masse']];

export default function Recipes() {
  const [recipes, setRecipes] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [showObsolete, setShowObsolete] = useState(false);
  const [menu, setMenu] = useState(false);
  const [nm, setNm] = useState<{ name: string; beer: string; description: string } | null>(null);
  const [error, setError] = useState('');

  async function load() {
    if (!sessionStorage.getItem('token')) { window.location.href = '/login'; return; }
    const res = await fetch(`${API}/production/recipes`, { headers: hdr() });
    if (res.status === 401) { window.location.href = '/login'; return; }
    setRecipes(await res.json());
  }
  useEffect(() => { load().catch(() => setError('API injoignable')); }, []);

  async function create() {
    if (!nm || !nm.name.trim()) { setError('Nom requis'); return; }
    const res = await fetch(`${API}/production/recipes`, {
      method: 'POST', headers: hdr(),
      body: JSON.stringify({ name: nm.name.trim(), slug: slugify(nm.name), description: nm.description || null, specifications: { details: { ...defaultDetails(), beer: nm.beer } } }),
    });
    if (!res.ok) { setError(`Erreur ${res.status}`); return; }
    window.location.href = `/recipes/${(await res.json()).id}`;
  }

  const rows = recipes
    .filter((r) => showObsolete || r.status !== 'obsolete')
    .filter((r) => !q.trim() || `${r.name} ${detailsOf(r).beer}`.toLowerCase().includes(q.toLowerCase()));
  const inp = 'border rounded p-2 text-sm w-full';

  return (
    <main className="min-h-screen bg-cream text-denim p-8">
      <div className="max-w-6xl mx-auto">
        <header className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold">Recettes</h1>
          <div className="flex gap-2 text-sm relative">
            <button onClick={() => setMenu(!menu)} className="border bg-white rounded px-4 py-2">Paramètres et options ▾</button>
            <button onClick={() => setNm({ name: '', beer: '', description: '' })} className="bg-denim text-white rounded px-4 py-2">+ Nouvelle recette</button>
            {menu && (
              <div className="absolute right-40 top-11 bg-white border rounded-lg shadow z-10 w-64 flex flex-col">
                {SETTINGS.map(([k, l]) => <a key={k} href={`/recipes/settings?tab=${k}`} className="px-4 py-2 hover:bg-blue-50">{l}</a>)}
              </div>
            )}
          </div>
        </header>
        {error && <p className="text-red-600 mb-4 text-sm">{error}</p>}

        <div className="flex gap-4 items-center mb-3 text-sm">
          <input className="border rounded p-2 w-72 bg-white" placeholder="Rechercher une recette ou une bière" value={q} onChange={(e) => setQ(e.target.value)} />
          <label><input type="checkbox" checked={showObsolete} onChange={(e) => setShowObsolete(e.target.checked)} /> Afficher les recettes obsolètes</label>
          <span className="text-gray-500 ml-auto">{rows.length} recette(s)</span>
        </div>

        <section className="bg-white rounded-xl shadow overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b text-gray-500">
              <th className="p-3">Recette</th><th>Bière</th><th>Statut</th><th>Version</th><th>Taille de lot</th><th>Perte prévue</th><th>Étapes</th><th>Actions</th><th>Brouillon</th>
            </tr></thead>
            <tbody>
              {rows.map((r) => {
                const d = detailsOf(r); const st = STATUS[r.status] ?? [r.status, 'bg-gray-400'];
                const stages = stagesOf(r);
                return (
                  <tr key={r.id} className="border-b last:border-0 hover:bg-blue-50">
                    <td className="p-3 font-medium"><a href={`/recipes/${r.id}`} className="underline">{r.name}</a></td>
                    <td>{d.beer || '—'}</td>
                    <td><span className={`${st[1]} text-white text-xs rounded px-2 py-0.5`}>{st[0]}</span></td>
                    <td>v{r.version}</td>
                    <td>{d.batchSizeHl} hL</td>
                    <td>{d.wastageHl} hL</td>
                    <td>{stages.length}</td>
                    <td>{stages.reduce((n, s) => n + s.actions.length, 0)}</td>
                    <td>{r.specifications?.draft ? <a href={`/recipes/${r.id}/edit`} className="underline text-xs">En cours ({draftOf(r).stages.length} étapes)</a> : ''}</td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={9} className="p-4 text-gray-500">Aucune recette.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>

      {nm && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">Nouvelle recette</h3><button onClick={() => setNm(null)}>✕</button></div>
            <label>Nom *<input className={inp} value={nm.name} onChange={(e) => setNm({ ...nm, name: e.target.value })} placeholder="ex. IPA Houblon Citra" /></label>
            <label>Bière<input className={inp} value={nm.beer} onChange={(e) => setNm({ ...nm, beer: e.target.value })} /></label>
            <label>Description<input className={inp} value={nm.description} onChange={(e) => setNm({ ...nm, description: e.target.value })} /></label>
            <div className="flex gap-2 pt-2">
              <button onClick={create} className="bg-denim text-white rounded px-4 py-2">Créer</button>
              <button onClick={() => setNm(null)} className="underline">Annuler</button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
