'use client';
import ReadingsTab from "@/components/ReadingsTab";
import { useEffect, useState } from 'react';

const API = 'http://localhost:3001/api/v1';

type Vessel = { id: string; name: string; type: string; capacity: string; capacityUnit: string; status: string };
type Batch = { id: string; name: string; status: string; plannedVolume: string | null; readings: any[]; vesselId: string | null };

const TABS = ['Vue d\'ensemble', 'Brassins', 'Relevés', 'Transferts', 'Conditionnements', 'CIP & maintenance', 'Alertes'];

const VESSEL_STATUS: Record<string, [string, string]> = {
  available: ['Libre', 'bg-gray-400'],
  occupied: ['Occupée', 'bg-[#4a7c3f]'],
  cleaning: ['Nettoyage', 'bg-[#d08a14]'],
  maintenance: ['Maintenance', 'bg-[#c0392b]'],
};
const BATCH_STATUS: Record<string, [string, string, string]> = {
  planned: ['Planifié', 'bg-gray-400', 'Démarrer le brassage'],
  brewing: ['Brassage', 'bg-blue-600', 'Transférer en fermentation'],
  fermenting: ['Fermentation', 'bg-[#d08a14]', 'Saisir le relevé (SG, température)'],
  packaging: ['Conditionnement', 'bg-blue-600', 'Terminer le conditionnement'],
  packaged: ['Conditionné', 'bg-[#4a7c3f]', 'Archiver'],
  archived: ['Archivé', 'bg-gray-400', '—'],
};
const GROUPS: [string, string[]][] = [
  ['Systèmes de brassage', ['mash_tun', 'brew_kettle']],
  ['Cuves primaires', ['fermenter']],
  ['Cuves secondaires', ['brite_tank', 'storage']],
];

const Pill = ({ cls, children }: { cls: string; children: React.ReactNode }) => (
  <span className={`${cls} text-white text-xs font-medium rounded-full px-3 py-1`}>{children}</span>
);

export default function Production() {
  const [tab, setTab] = useState(TABS[0]);
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selected, setSelected] = useState<Vessel | null>(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });

  async function load() {
    if (!sessionStorage.getItem('token')) { window.location.href = '/login'; return; }
    const [v, b] = await Promise.all([
      fetch(`${API}/production/vessels`, { headers: headers() }),
      fetch(`${API}/production/batches`, { headers: headers() }),
    ]);
    if (v.status === 401) { window.location.href = '/login'; return; }
    setVessels(await v.json());
    setBatches(await b.json());
  }
  useEffect(() => { load().catch(() => setError('API injoignable')); }, []);

  async function seedVessels() {
    const defs = [
      ['Cuve de brassage', 'brew_kettle', 1000], ['FV1', 'fermenter', 1000], ['FV2', 'fermenter', 1000],
      ['FV3', 'fermenter', 2000], ['BT1', 'brite_tank', 1000], ['BT2', 'brite_tank', 1000],
    ];
    for (const [name, type, capacity] of defs) {
      await fetch(`${API}/production/vessels`, { method: 'POST', headers: headers(), body: JSON.stringify({ name, type, capacity, capacityUnit: 'L' }) });
    }
    load();
  }

  const [target, setTarget] = useState<Record<string, string>>({});
  const freeFv = vessels.filter((v) => v.type === 'fermenter' && v.status === 'available');
  const batchOf = (v: Vessel) => batches.find((b) => b.vesselId === v.id && b.status !== 'packaged' && b.status !== 'archived');

  async function ferment(id: string) {
    const vesselId = target[id] || freeFv[0]?.id;
    if (!vesselId) { setError('Aucune cuve de fermentation libre'); return; }
    const res = await fetch(`${API}/production/batches/${id}/ferment`, { method: 'POST', headers: headers(), body: JSON.stringify({ vesselId }) });
    if (!res.ok) { setError(res.status === 409 ? 'Cuve indisponible ou brassin pas en brassage' : `Erreur ${res.status}`); return; }
    setError(''); load();
  }

  const shown = batches.filter((b) => filter === 'all' || b.status === filter);

  return (
    <main className="p-8 text-denim">
      <h1 className="text-2xl font-bold mb-4">Production</h1>
      {error && <p className="text-red-600 mb-4">{error}</p>}

      <div className="flex gap-6 border-b mb-6 text-sm overflow-x-auto">
        {TABS.map((t) => (
          <button key={t} onClick={() => setTab(t)}
            className={`pb-3 whitespace-nowrap ${tab === t ? 'border-b-2 border-denim font-semibold' : 'text-gray-500'}`}>{t}</button>
        ))}
      </div>

      {tab === TABS[0] && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Visualisation des cuves</h2>
              {vessels.length === 0 && <button onClick={seedVessels} className="bg-denim text-white rounded px-3 py-1 text-sm">Ajouter des cuves de démo</button>}
            </div>
            {GROUPS.map(([title, types]) => {
              const list = vessels.filter((v) => types.includes(v.type));
              return (
                <div key={title} className="mb-6">
                  <h3 className="text-sm font-medium text-gray-500 mb-2">{title}</h3>
                  <div className="flex flex-wrap gap-3">
                    {list.map((v) => {
                      const [label, cls] = VESSEL_STATUS[v.status] ?? [v.status, 'bg-gray-400'];
                      return (
                        <button key={v.id} onClick={() => setSelected(v)}
                          className={`w-36 text-left rounded-xl border p-3 hover:shadow ${selected?.id === v.id ? 'ring-2 ring-denim' : ''}`}>
                          <div className="font-semibold">{v.name}</div>
                          <div className="text-xs text-gray-500 mb-2">{Number(v.capacity)} {v.capacityUnit}</div>
                          {(() => {
                            const b = batchOf(v);
                            if (!b) return null;
                            const pct = b.plannedVolume ? Math.min(100, Math.round((Number(b.plannedVolume) / Number(v.capacity)) * 100)) : null;
                            return (
                              <div className="text-xs mb-2">
                                <div className="font-medium truncate">{b.name}</div>
                                {pct != null && <div className="h-1.5 bg-gray-200 rounded mt-1"><div className="h-1.5 bg-[#d08a14] rounded" style={{ width: `${pct}%` }} /></div>}
                                {pct != null && <div className="text-gray-500">{pct} % (volume prévu)</div>}
                              </div>
                            );
                          })()}
                          <Pill cls={cls}>{label}</Pill>
                        </button>
                      );
                    })}
                    {list.length === 0 && <p className="text-sm text-gray-400">Aucune cuve.</p>}
                  </div>
                </div>
              );
            })}
            {selected && (
              <div className="border-t pt-4 text-sm">
                <b>{selected.name}</b> — capacité {Number(selected.capacity)} {selected.capacityUnit}, statut : {(VESSEL_STATUS[selected.status] ?? [selected.status])[0]}
              </div>
            )}
          </section>

          <section className="bg-white rounded-xl shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Brassins en cours</h2>
            {batches.filter((b) => b.status !== 'archived' && b.status !== 'packaged').map((b) => {
              const [label, cls, next] = BATCH_STATUS[b.status] ?? [b.status, 'bg-gray-400', '—'];
              return (
                <div key={b.id} className="flex items-center justify-between border-b last:border-0 py-3">
                  <div>
                    <div className="font-medium">{b.name}</div>
                    <div className="text-xs text-gray-500">Prochaine étape : {next}</div>
                    {b.status === 'brewing' && (
                      <div className="flex gap-2 mt-2">
                        <select className="border rounded p-1 text-xs" value={target[b.id] ?? freeFv[0]?.id ?? ''} onChange={(e) => setTarget({ ...target, [b.id]: e.target.value })}>
                          {freeFv.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                          {freeFv.length === 0 && <option value="">Aucune cuve libre</option>}
                        </select>
                        <button onClick={() => ferment(b.id)} className="bg-denim text-white rounded px-2 py-1 text-xs">Passer en fermentation</button>
                      </div>
                    )}
                  </div>
                  <Pill cls={cls}>{label}</Pill>
                </div>
              );
            })}
            {batches.length === 0 && <p className="text-sm text-gray-400">Aucun brassin. Crée-en un depuis « Brassins ».</p>}
          </section>
        </div>
      )}

      {tab === TABS[1] && (
        <section className="bg-white rounded-xl shadow p-6">
          <div className="flex gap-2 mb-4 text-sm">
            {['all', 'planned', 'brewing', 'fermenting', 'packaging', 'packaged'].map((s) => (
              <button key={s} onClick={() => setFilter(s)} className={`rounded-full px-3 py-1 border ${filter === s ? 'bg-denim text-white' : ''}`}>
                {s === 'all' ? 'Tous' : BATCH_STATUS[s][0]}
              </button>
            ))}
          </div>
          <table className="w-full text-sm text-left">
            <thead><tr className="border-b"><th className="py-2">Brassin</th><th>Statut</th><th>Volume</th><th>Relevés</th></tr></thead>
            <tbody>
              {shown.map((b) => (
                <tr key={b.id} className="border-b last:border-0">
                  <td className="py-2 font-medium">{b.name}</td>
                  <td><Pill cls={(BATCH_STATUS[b.status] ?? ['', 'bg-gray-400'])[1]}>{(BATCH_STATUS[b.status] ?? [b.status])[0]}</Pill></td>
                  <td>{b.plannedVolume != null ? `${Number(b.plannedVolume)} L` : '—'}</td>
                  <td>{b.readings?.length ?? 0}</td>
                </tr>
              ))}
              {shown.length === 0 && <tr><td colSpan={4} className="py-4 text-gray-400">Aucun brassin.</td></tr>}
            </tbody>
          </table>
        </section>
      )}

      {tab === TABS[2] && <ReadingsTab batches={batches} onSaved={load} />}
      {tab !== TABS[0] && tab !== TABS[1] && tab !== TABS[2] && (
        <section className="bg-white rounded-xl shadow p-6 text-gray-500 text-sm">« {tab} » : onglet pas encore construit.</section>
      )}
    </main>
  );
}
