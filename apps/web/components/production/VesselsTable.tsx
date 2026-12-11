'use client';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { API } from '@/lib/api';

type Vessel = { id: string; name: string; type: string; capacity: string; capacityUnit: string; status: string };
type Batch = { id: string; name: string; status: string; vesselId: string | null; recipeId?: string; plannedVolume: string | null; actualVolume?: string | null; plannedVolumeUnit: string | null; brewSheet?: any; readings?: { type: string; value: number }[] };

const SECTIONS: [string, string[]][] = [['Systèmes de brassage', ['mash_tun', 'brew_kettle']], ['Systèmes pilotes', ['pilot_system']], ['Cuves primaires', ['fermenter']], ['Cuves secondaires', ['brite_tank', 'storage']], ['Cuves pilotes', ['pilot_vessel']]];
const STATUS: Record<string, string> = { available: 'Libre', occupied: 'Occupée', cleaning: 'Nettoyage', maintenance: 'Maintenance' };
const COLOR: Record<string, string> = { available: 'bg-gray-400', occupied: 'bg-[#4a7c3f]', cleaning: 'bg-[#d08a14]', maintenance: 'bg-[#c0392b]' };
function Abv({ readings }: { readings: { type: string; value: number }[] }) {
  const series = (type: string) => readings.filter((r) => r.type === type).map((r) => Number(r.value));
  const gravity = series('density');
  const line = (v: number[], color: string) => {
    if (v.length < 2) return null;
    const min = Math.min(...v), span = Math.max(...v) - min || 1;
    return <polyline fill="none" stroke={color} strokeWidth="1.5" points={v.map((n, i) => `${(i / (v.length - 1)) * 90 + 2},${22 - ((n - min) / span) * 20}`).join(' ')} />;
  };
  const abv = gravity.length > 1 ? Math.max(0, (gravity[0] - gravity[gravity.length - 1]) * 131.25) : null;
  return (
    <span className="flex items-center gap-2">
      {abv === null ? '-' : `${abv.toLocaleString('fr-FR', { maximumFractionDigits: 2 })} %`}
      <svg width="94" height="24" role="img" aria-label="Évolution densité et température">{line(gravity, '#4a90d9')}{line(series('temperature'), '#e8746a')}</svg>
    </span>
  );
}

const BTN = 'border rounded px-2 py-1 text-xs whitespace-nowrap hover:bg-cream';

function nextStep(b: Batch) {
  const actions = (b.brewSheet?.stages ?? []).flatMap((s: any) => s.actions ?? []);
  return actions.find((a: any) => !b.brewSheet.done?.[a.id] && !b.brewSheet.skipped?.[a.id])?.label || '—';
}

export default function VesselsTable({ vessels, batches }: { vessels: Vessel[]; batches: Batch[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const q = params.get('q') ?? '';
  const status = params.get('status') ?? '';
  const sort = params.get('sort') ?? '';
  const [recipes, setRecipes] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch(`${API}/production/recipes`, { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } })
      .then((r) => (r.ok ? r.json() : []))
      .then((list: { id: string; name: string }[]) => setRecipes(Object.fromEntries(list.map((r) => [r.id, r.name]))))
      .catch(() => {});
  }, []);

  // Filtres et tri dans l'URL : la vue est partageable et restaurée par Retour
  function set(key: string, value: string) {
    const next = new URLSearchParams(params.toString());
    if (value) next.set(key, value); else next.delete(key);
    router.replace(`/production?${next}`, { scroll: false });
  }

  const rows = (Array.isArray(vessels) ? vessels : [])
    .map((v) => {
      const b = (Array.isArray(batches) ? batches : []).find((x) => x.vesselId === v.id && x.status !== 'packaged' && x.status !== 'archived');
      const volume = b ? Number(b.actualVolume ?? b.plannedVolume ?? NaN) : NaN;
      return { v, b, volume, recipe: (b?.recipeId && recipes[b.recipeId]) || '—' };
    })
    .filter((r) => (!status || r.v.status === status) && `${r.v.name} ${r.b?.name ?? ''} ${r.recipe}`.toLowerCase().includes(q.toLowerCase()))
    .sort((x, y) => sort === 'name' ? x.v.name.localeCompare(y.v.name) : sort === 'status' ? x.v.status.localeCompare(y.v.status) : sort === 'volume' ? (y.volume || 0) - (x.volume || 0) : 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-sm">
        <input className="border rounded p-2" aria-label="Rechercher" placeholder="Cuve, brassin, recette" value={q} onChange={(e) => set('q', e.target.value)} />
        <select className="border rounded p-2" aria-label="Statut" value={status} onChange={(e) => set('status', e.target.value)}>
          <option value="">Tous les statuts</option>
          {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select className="border rounded p-2" aria-label="Tri" value={sort} onChange={(e) => set('sort', e.target.value)}>
          <option value="">Ordre de configuration</option><option value="name">Nom</option><option value="status">Statut</option><option value="volume">Volume</option>
        </select>
        <Link href="/brew-sheet" className="bg-[#16b364] text-white rounded px-3 py-2 ml-auto">+ Nouveau brassin</Link>
        <button onClick={() => { const d = document.getElementById('all-batches') as HTMLDetailsElement; d.open = true; d.scrollIntoView(); }} className="bg-gray-200 rounded px-3 py-2">Voir tous les brassins</button>
      </div>

      {SECTIONS.map(([title, types]) => {
        const list = rows.filter((r) => types.includes(r.v.type));
        return (
          <section key={title} className="bg-white rounded-xl shadow p-4 overflow-x-auto">
            <h2 className="font-semibold mb-2">{title}</h2>
            <table className="w-full text-sm text-left">
              <thead><tr className="border-b">{(types.some((t) => ['mash_tun', 'brew_kettle', 'pilot_system'].includes(t))
                ? ['Système', 'Brassin', 'Bière', 'Volume actuel', 'Brew sheet', 'Actions']
                : ['Cuve', 'Brassin', 'Contenu', 'Volume actuel', 'Statut', 'ABV mesuré', 'Prochaine étape']
              ).map((h) => <th key={h} className="py-3 px-3">{h}</th>)}</tr></thead>
              <tbody>
                {list.map(({ v, b, volume, recipe }) => {
                  const system = ['mash_tun', 'brew_kettle', 'pilot_system'].includes(v.type);
                  return (
                    <tr key={v.id} className="border-b last:border-0">
                      <td className="py-3 px-3"><Link href="/production?tab=overview" className="text-denim">{v.name}</Link></td>
                      <td className="px-3">{b ? <Link href={`/brew-sheet/${b.id}`} className="font-semibold text-denim">{b.name}</Link> : '-'}</td>
                      <td className="px-3 whitespace-nowrap">{b && <span aria-hidden className="inline-block w-3 h-3 rounded-full bg-[#d49a1a] mr-2" />}{recipe === '—' ? '-' : recipe}</td>
                      <td className="px-3 whitespace-nowrap">{Number.isFinite(volume) ? `${volume.toLocaleString('fr-FR')} ${b?.plannedVolumeUnit ?? ''}${b?.actualVolume == null ? ' (prévu)' : ''}` : '-'}</td>
                      {system ? (
                        <>
                          <td className="px-3">{b ? <Link href={`/brew-sheet/${b.id}`} className={BTN}>Ouvrir</Link> : '-'}</td>
                          <td className="px-3"><Link href="/production?tab=cleaning" className={BTN}>Maintenance</Link></td>
                        </>
                      ) : (
                        <>
                          <td className="px-3">{v.status === 'available' || v.status === 'occupied' ? '-' : <span className={`${COLOR[v.status] ?? 'bg-gray-400'} text-white text-xs rounded-full px-3 py-1`}>{STATUS[v.status] ?? v.status}</span>}</td>
                          <td className="px-3">{b ? <Abv readings={b.readings ?? []} /> : '-'}</td>
                          <td className="px-3">{b ? nextStep(b) : '-'}</td>
                        </>
                      )}
                    </tr>
                  );
                })}
                {list.length === 0 && <tr><td colSpan={7} className="py-3 px-3 text-gray-400">Aucune cuve dans ce groupe.</td></tr>}
              </tbody>
            </table>
          </section>
        );
      })}
    </div>
  );
}
