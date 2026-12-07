'use client';
import { useEffect, useState } from 'react';

const API = 'http://localhost:3001/api/v1';

type Recipe = { id: string; name: string; slug: string; description: string | null; status: string; version: number };

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export default function Recipes() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const token = () => sessionStorage.getItem('token');

  async function load() {
    const t = token();
    if (!t) { window.location.href = '/login'; return; }
    const res = await fetch(`${API}/production/recipes`, { headers: { Authorization: `Bearer ${t}` } });
    if (res.status === 401) { window.location.href = '/login'; return; }
    setRecipes(await res.json());
  }

  useEffect(() => { load().catch(() => setError('API injoignable')); }, []);

  async function create() {
    setError('');
    if (!name.trim()) return;
    const res = await fetch(`${API}/production/recipes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token()}` },
      body: JSON.stringify({ name, slug: slugify(name), description: description || null }),
    });
    if (!res.ok) { setError(`Erreur ${res.status}`); return; }
    setName(''); setDescription('');
    load();
  }

  return (
    <main className="min-h-screen bg-cream text-denim p-8">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Recettes</h1>
          <a href="/dashboard" className="text-sm underline">Tableau de bord</a>
        </header>
        {error && <p className="text-red-600 mb-4">{error}</p>}

        <section className="bg-white rounded-xl shadow p-6 mb-8">
          <h2 className="text-xl font-semibold mb-4">Nouvelle recette</h2>
          <input className="border rounded w-full p-2 mb-2" placeholder="Nom (ex. IPA Houblon Citra)" value={name} onChange={(e) => setName(e.target.value)} />
          <input className="border rounded w-full p-2 mb-3" placeholder="Description (optionnel)" value={description} onChange={(e) => setDescription(e.target.value)} />
          <button onClick={create} className="bg-denim text-white rounded px-4 py-2">Créer</button>
        </section>

        <section className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Recettes existantes ({recipes.length})</h2>
          <table className="w-full text-left text-sm">
            <thead><tr className="border-b"><th className="py-2">Nom</th><th>Statut</th><th>Version</th></tr></thead>
            <tbody>
              {recipes.map((r) => (
                <tr key={r.id} className="border-b last:border-0">
                  <td className="py-2 font-medium"><a href={`/recipes/${r.id}`} className="underline">{r.name}</a></td><td>{r.status}</td><td>v{r.version}</td>
                </tr>
              ))}
              {recipes.length === 0 && <tr><td colSpan={3} className="py-4 text-gray-500">Aucune recette.</td></tr>}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}
