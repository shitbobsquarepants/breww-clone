'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Gauge from '@/components/Gauge';
import { Action, STAGE_TYPE_LABEL, detailsOf, fmtDuration, stagesOf } from '@/lib/recipe';

const API = 'http://localhost:3001/api/v1';

const base = (q: number, u: string): [number, string] =>
  u === 'g' ? [q / 1000, 'kg'] : u === 'mL' ? [q / 1000, 'L'] : [q, u];

export default function RecipeView() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const t = sessionStorage.getItem('token');
    if (!t) { window.location.href = '/login'; return; }
    fetch(`${API}/production/recipes/${id}`, { headers: { Authorization: `Bearer ${t}` } })
      .then((r) => r.json()).then(setRecipe).catch(() => setError('API injoignable'));
  }, [id]);

  if (!recipe) return <main className="p-8">{error || 'Chargement…'}</main>;

  const d = detailsOf(recipe);
  const stages = stagesOf(recipe);
  const hasDraft = !!recipe.specifications?.draft;
  const isDraft = recipe.status === 'draft';
  const ings = stages.flatMap((s) => s.actions.filter((a) => a.kind === 'ingredient'));
  const groups = new Map<string, Action[]>();
  ings.forEach((a) => groups.set(a.category ?? 'Autres', [...(groups.get(a.category ?? 'Autres') ?? []), a]));

  const total = (list: Action[]) => {
    const t: Record<string, number> = {};
    list.forEach((a) => { const [q, u] = base(a.quantity ?? 0, a.unit ?? ''); t[u] = (t[u] ?? 0) + q; });
    return Object.entries(t).map(([u, q]) => `${Math.round(q * 100) / 100} ${u}`).join(' + ');
  };

  const Card = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="bg-white rounded-lg border p-4"><div className="text-xs text-gray-500 mb-1">{label}</div><div className="font-medium">{children}</div></div>
  );

  return (
    <main className="p-8 text-denim max-w-5xl">
      <a href="/recipes" className="text-sm underline">← Recettes</a>
      <div className="flex items-center justify-between mt-2 mb-4">
        <h1 className="text-2xl font-bold">{recipe.name}</h1>
        <a href={`/recipes/${id}/edit`} className="bg-denim text-white rounded px-4 py-2 text-sm">Éditer les étapes</a>
      </div>
      {(isDraft || hasDraft) && (
        <p className="bg-blue-50 text-blue-900 text-sm rounded p-3 mb-4">
          {hasDraft ? 'Un brouillon est en cours : ce résumé montre la dernière version confirmée.' : 'Ceci est une recette brouillon. Pour la confirmer, clique sur « Éditer les étapes » puis « Confirmer la version ».'}
        </p>
      )}

      <section className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="font-semibold mb-4">Détails de la recette <span className="ml-2 bg-[#4a5fa8] text-white text-xs rounded px-2 py-0.5">Version {recipe.version}</span></h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Card label="Nom">{recipe.name}</Card>
          <Card label="Bière">{d.beer || '—'}</Card>
          <Card label="Taille de lot">{d.batchSizeHl} hL</Card>
          <Card label="Perte prévue">{d.wastageHl} hL ({d.batchSizeHl ? Math.round((d.wastageHl / d.batchSizeHl) * 100) : 0} %)</Card>
          <Card label="Statut"><span className={`text-white text-xs rounded px-2 py-0.5 ${isDraft ? 'bg-gray-400' : 'bg-[#4a7c3f]'}`}>{isDraft ? 'Brouillon' : 'Active'}</span></Card>
          <Card label="Rendement">{d.efficiency} %</Card>
        </div>
      </section>

      <section className="bg-white rounded-xl shadow p-6 mb-6">
        <h2 className="font-semibold mb-4">Résumé des ingrédients</h2>
        {groups.size === 0 && <p className="text-sm text-gray-400">Aucun ingrédient.</p>}
        {[...groups.entries()].map(([cat, list]) => (
          <div key={cat} className="mb-3">
            <div className="bg-blue-50 rounded px-3 py-2 text-sm font-medium">{total(list)} de {cat}</div>
            {list.map((a) => <div key={a.id} className="px-3 py-2 text-sm border-b last:border-0">{a.quantity} {a.unit} de <b>{a.label}</b></div>)}
          </div>
        ))}
      </section>

      {stages.map((s) => (
        <section key={s.id} className="bg-white rounded-xl shadow p-6 mb-4">
          <h3 className="font-semibold">{s.name} <span className="text-xs font-normal text-gray-400">{STAGE_TYPE_LABEL[s.type]} · {fmtDuration(s.durationMin)}{s.repeatPerTurn ? ' · répété à chaque tour' : ''}</span></h3>
          {s.actions.map((a) => (
            <div key={a.id} className="flex items-start justify-between border-b last:border-0 py-2 text-sm">
              <div>
                {a.kind === 'ingredient' ? `Ajouter ${a.quantity} ${a.unit} de ${a.label}` : `${a.kind === 'reading' ? 'Relevé' : a.kind === 'calculation' ? 'Calcul' : a.kind === 'check' ? 'Contrôle' : 'Note'} : ${a.label}`}
                {!a.required && <span className="text-xs text-gray-400 ml-2">optionnel</span>}
              </div>
              {(a.kind === 'reading' || a.kind === 'calculation') && <Gauge target={a.target} warn={a.warn} tol={a.tol} unit={a.unit} />}
            </div>
          ))}
          {s.actions.length === 0 && <p className="text-sm text-gray-400">Aucune action.</p>}
        </section>
      ))}
    </main>
  );
}
