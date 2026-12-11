'use client';
import { useCallback, useEffect, useState } from 'react';
import { API } from '@/lib/api';

type Plan = { id: string; batchId: string; vesselId: string | null; plannedAt: string; volume: number | null; approved: boolean; status: string };
type Item = { id: string; name: string; status?: string };

const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
const day = (d: Date) => d.toLocaleDateString('fr-CA');
const inDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d; };

export default function Planning({ kind, batches, vessels, onDone }: { kind: 'transfer' | 'packaging'; batches: Item[]; vessels: Item[]; onDone: () => void }) {
  const batchList = Array.isArray(batches) ? batches : [];
  const vesselList = Array.isArray(vessels) ? vessels : [];
  const [plans, setPlans] = useState<Plan[]>([]);
  const [form, setForm] = useState({ batchId: '', vesselId: '', plannedAt: '', volume: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const transfer = kind === 'transfer';

  const load = useCallback(() => fetch(`${API}/production/plans?kind=${kind}`, { headers: headers() })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then(setPlans)
    .catch(() => setError('Planning indisponible')), [kind]);
  useEffect(() => { load(); }, [load]);

  async function post(path: string, body: object = {}) {
    setBusy(true); setError('');
    const res = await fetch(`${API}/production/plans${path}`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }).catch(() => null);
    if (!res?.ok) setError(String((await res?.json().catch(() => null))?.message ?? 'Envoi impossible'));
    await load(); setBusy(false);
    return !!res?.ok;
  }

  async function add() {
    if (!form.batchId || !form.plannedAt || (transfer && !form.vesselId)) { setError('Brassin, date et destination sont requis'); return; }
    const ok = await post('', { kind, batchId: form.batchId, plannedAt: new Date(form.plannedAt).toISOString(),
      vesselId: transfer ? form.vesselId : undefined, volume: !transfer && form.volume ? Number(form.volume.replace(',', '.')) : undefined });
    if (ok) setForm({ batchId: '', vesselId: '', plannedAt: '', volume: '' });
  }

  const name = (list: Item[], id: string | null) => list.find((x) => x.id === id)?.name ?? '-';
  const of = (n: number) => plans.filter((p) => day(new Date(p.plannedAt)) === day(inDays(n)));
  const late = plans.filter((p) => p.status !== 'done' && day(new Date(p.plannedAt)) < day(new Date()));

  const block = (title: string, list: Plan[]) => (
    <div>
      <h3 className="font-semibold mt-4 mb-1">{title} ({list.length})</h3>
      {list.length === 0 && <p className="text-gray-400">Rien de prévu.</p>}
      {list.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center gap-3 border-b py-2">
          <span className="font-medium">{name(batchList, p.batchId)}</span>
          <span>{new Date(p.plannedAt).toLocaleString('fr-FR')}</span>
          <span>{transfer ? `→ ${name(vesselList, p.vesselId)}` : p.volume ? `${p.volume} L` : ''}</span>
          <span className="ml-auto">{p.status === 'done' ? 'Terminé' : p.approved ? 'Approuvé' : 'En attente'}</span>
          {p.status === 'planned' && (
            <button disabled={busy} className="border rounded px-2 py-1 disabled:opacity-50"
              onClick={() => { if (!p.approved) post(`/${p.id}/approve`); else if (window.confirm('Exécuter cette opération ?')) post(`/${p.id}/complete`).then((ok) => ok && onDone()); }}>
              {p.approved ? 'Exécuter' : 'Approuver'}
            </button>
          )}
        </div>
      ))}
    </div>
  );

  return (
    <section className="bg-white rounded-xl shadow p-6 mb-4 text-sm">
      <h2 className="text-lg font-semibold mb-3">{transfer ? 'Planning des transferts' : 'Planning des conditionnements'}</h2>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Brassin" className="border rounded p-2" value={form.batchId} onChange={(e) => setForm({ ...form, batchId: e.target.value })}>
          <option value="">Brassin</option>
          {batchList.filter((b) => b.status === 'brewing' || b.status === 'fermenting').map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
        </select>
        {transfer ? (
          <select aria-label="Destination" className="border rounded p-2" value={form.vesselId} onChange={(e) => setForm({ ...form, vesselId: e.target.value })}>
            <option value="">Destination</option>
            {vesselList.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
        ) : <input aria-label="Volume en litres" placeholder="Volume (L)" inputMode="decimal" className="border rounded p-2 w-32" value={form.volume} onChange={(e) => setForm({ ...form, volume: e.target.value })} />}
        <input aria-label="Date prévue" type="datetime-local" className="border rounded p-2" value={form.plannedAt} onChange={(e) => setForm({ ...form, plannedAt: e.target.value })} />
        <button onClick={add} disabled={busy} className="bg-[#16b364] text-white rounded px-3 py-2 disabled:opacity-50">+ Planifier</button>
      </div>
      {error && <p className="text-red-600 mt-2">{error}</p>}
      {late.length > 0 && block('En retard', late)}
      {block('Aujourd’hui', of(0))}
      {block('Demain', of(1))}
      <h3 className="font-semibold mt-4 mb-1">14 prochains jours</h3>
      <table className="w-full text-left">
        <thead><tr className="border-b"><th>Jour</th><th>Prévus</th><th>Terminés</th></tr></thead>
        <tbody>
          {Array.from({ length: 14 }, (_, i) => (
            <tr key={i} className="border-b"><td>{inDays(i).toLocaleDateString('fr-FR')}</td><td>{of(i).length}</td><td>{of(i).filter((p) => p.status === 'done').length}</td></tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
