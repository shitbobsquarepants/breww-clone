'use client';
import { useCallback, useEffect, useState } from 'react';
import { API } from '@/lib/api';

type Process = { id: string; name: string; vesselId: string; everyDays: number; instructions: string; nextDueAt: string; records: { at: string; by: string; notes: string }[] };

const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
const EMPTY = { name: '', vesselId: '', everyDays: '7', instructions: '' };

export default function Cleaning({ vessels }: { vessels: { id: string; name: string }[] }) {
  const vesselList = Array.isArray(vessels) ? vessels : [];
  const [list, setList] = useState<Process[] | null>(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => fetch(`${API}/production/cleaning`, { headers: headers() })
    .then((r) => (r.ok ? r.json() : Promise.reject()))
    .then(setList)
    .catch(() => setError('Nettoyage indisponible')), []);
  useEffect(() => { load(); }, [load]);

  async function post(path: string, body: object) {
    setBusy(true); setError('');
    const res = await fetch(`${API}/production/cleaning${path}`, { method: 'POST', headers: headers(), body: JSON.stringify(body) }).catch(() => null);
    if (!res?.ok) setError(String((await res?.json().catch(() => null))?.message ?? 'Envoi impossible'));
    await load(); setBusy(false);
    return !!res?.ok;
  }

  return (
    <section className="bg-white rounded-xl shadow p-6 mb-4 text-sm">
      <h2 className="text-lg font-semibold mb-3">Processus de nettoyage</h2>
      <details className="mb-4">
        <summary className="cursor-pointer inline-block bg-[#16b364] text-white rounded px-3 py-2">+ Ajouter un processus</summary>
        <div className="grid gap-2 max-w-md mt-3">
          <input aria-label="Nom" placeholder="Nom (ex. CIP fermenteur)" className="border rounded p-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select aria-label="Cuve" className="border rounded p-2" value={form.vesselId} onChange={(e) => setForm({ ...form, vesselId: e.target.value })}>
            <option value="">Cuve</option>
            {vesselList.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <label>Tous les <input type="number" min="1" max="730" className="border rounded p-2 w-24" value={form.everyDays} onChange={(e) => setForm({ ...form, everyDays: e.target.value })} /> jours</label>
          <textarea aria-label="Instructions" placeholder="Instructions" rows={4} className="border rounded p-2" value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
          <button disabled={busy || !form.name || !form.vesselId} className="bg-denim text-white rounded px-3 py-2 disabled:opacity-50"
            onClick={() => post('', { ...form, everyDays: Number(form.everyDays) }).then((ok) => ok && setForm(EMPTY))}>Enregistrer</button>
        </div>
      </details>
      {error && <p className="text-red-600 mb-2">{error}</p>}
      {list?.length === 0 && <p className="text-gray-400">Aucun processus.</p>}
      {list?.map((p) => {
        const due = new Date(p.nextDueAt) <= new Date();
        return (
          <div key={p.id} className="border-t py-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">{p.name}</span>
              <span>{vesselList.find((v) => v.id === p.vesselId)?.name ?? '-'}</span>
              <span className={`text-white text-xs rounded px-2 py-1 ${due ? 'bg-[#d08a14]' : 'bg-[#4a7c3f]'}`}>{due ? 'À faire' : `Prochain : ${new Date(p.nextDueAt).toLocaleDateString('fr-FR')}`}</span>
              <button disabled={busy} className="ml-auto border rounded px-2 py-1 disabled:opacity-50"
                onClick={() => { const notes = window.prompt(`Marquer « ${p.name} » comme réalisé. Observations (facultatif) :`); if (notes !== null) post(`/${p.id}/records`, { notes }); }}>Marquer réalisé</button>
            </div>
            <details className="mt-1">
              <summary className="cursor-pointer text-gray-500">Instructions et historique ({p.records.length})</summary>
              <p className="whitespace-pre-wrap my-2">{p.instructions || 'Aucune instruction.'}</p>
              <ul>{p.records.map((r) => <li key={r.at}>{new Date(r.at).toLocaleString('fr-FR')} · {r.by}{r.notes && ` · ${r.notes}`}</li>)}</ul>
            </details>
          </div>
        );
      })}
    </section>
  );
}
