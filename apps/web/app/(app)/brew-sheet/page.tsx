'use client';
import { useEffect, useState } from 'react';

import { API } from '@/lib/api';

type Recipe = { id: string; name: string };
type Batch = { id: string; name: string; status: string; plannedVolume: string | null; plannedVolumeUnit: string | null; recipeId: string; readings: any[] };

export default function BrewSheet() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [name, setName] = useState('');
  const [recipeId, setRecipeId] = useState('');
  const [volume, setVolume] = useState('');
  const [error, setError] = useState('');

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });

  async function load() {
    if (!sessionStorage.getItem('token')) { window.location.href = '/login'; return; }
    const [b, r] = await Promise.all([
      fetch(`${API}/production/batches`, { headers: headers() }),
      fetch(`${API}/production/recipes`, { headers: headers() }),
    ]);
    if (b.status === 401) { window.location.href = '/login'; return; }
    setBatches(await b.json());
    const rs = await r.json();
    setRecipes(rs);
    if (!recipeId && rs[0]) setRecipeId(rs[0].id);
  }

  useEffect(() => { load().catch(() => setError('API injoignable')); }, []);

  async function create() {
    setError('');
    if (!name.trim() || !recipeId) { setError('Nom et recette requis'); return; }
    const res = await fetch(`${API}/production/batches`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ name, recipeId, status: 'planned', plannedVolume: volume ? Number(volume) : null, plannedVolumeUnit: 'L' }),
    });
    if (!res.ok) { setError(`Erreur ${res.status}`); return; }
    setName(''); setVolume('');
    load();
  }

  const [starting, setStarting] = useState('');

  async function start(id: string) {
    const batch = batches.find((b) => b.id === id);
    if (!window.confirm(`Démarrer le brassin « ${batch?.name} » ?`)) return;
    setStarting(id); setError('');
    const res = await fetch(`${API}/production/batches/${id}/start`, { method: 'POST', headers: headers(), body: '{}' }).catch(() => null);
    if (!res?.ok) setError(res?.status === 409 ? 'Brassin déjà démarré' : 'Démarrage impossible');
    await load().catch(() => setError('API injoignable'));
    setStarting('');
  }

  return (
    <main className="min-h-screen bg-cream text-denim p-8">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Brassins</h1>
          <nav className="text-sm space-x-4">
            <a href="/dashboard" className="underline">Tableau de bord</a>
            <a href="/recipes" className="underline">Recettes</a>
          </nav>
        </header>
        {error && <p className="text-red-600 mb-4">{error}</p>}

        <section className="bg-white rounded-xl shadow p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Nouveau brassin</h2>
          {recipes.length === 0 && <p className="text-sm text-gray-500 mb-2">Crée d'abord une recette.</p>}
          <input className="border rounded w-full p-2 mb-2" placeholder="Nom du brassin" value={name} onChange={(e) => setName(e.target.value)} />
          <select className="border rounded w-full p-2 mb-2" value={recipeId} onChange={(e) => setRecipeId(e.target.value)}>
            {recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <input className="border rounded w-full p-2 mb-3" type="number" placeholder="Volume prévu (L)" value={volume} onChange={(e) => setVolume(e.target.value)} />
          <button onClick={create} className="bg-denim text-white rounded px-4 py-2">Créer</button>
        </section>

        <section className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Brassins ({batches.length})</h2>
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b"><th className="py-2">Nom</th><th>Statut</th><th>Volume prévu</th><th>Mesures</th><th></th></tr></thead>
            <tbody>
              {batches.map((b) => (
                <tr key={b.id} className="border-b last:border-0">
                  <td className="py-2 font-medium"><a href={`/brew-sheet/${b.id}`} className="underline">{b.name}</a></td>
                  <td>{b.status}</td>
                  <td>{b.plannedVolume != null ? `${Number(b.plannedVolume)} ${b.plannedVolumeUnit ?? ''}` : '-'}</td>
                  <td>{b.readings?.length ?? 0}</td>
                  <td>{b.status === 'planned' && <button onClick={() => start(b.id)} disabled={!!starting} className="underline disabled:opacity-50">Démarrer</button>}</td>
                </tr>
              ))}
              {batches.length === 0 && <tr><td colSpan={5} className="py-4 text-gray-500">Aucun brassin.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
