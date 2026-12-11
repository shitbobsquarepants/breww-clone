'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { API } from '@/lib/api';

type Batch = { id: string; name: string; status: string; vesselId: string | null; plannedVolumeUnit?: string | null; actualVolumeUnit?: string | null };
type Named = { id: string; name: string };

const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
const num = (v: string) => Number(v.replace(',', '.'));
const FIELD = 'block w-full border rounded p-2 mt-1';

export default function VolumePage() {
  const router = useRouter();
  const [filled, setFilled] = useState<{ vessel: Named; batch: Batch }[]>([]);
  const [stock, setStock] = useState<Named[]>([]);
  const [batchId, setBatchId] = useState('');
  const [type, setType] = useState('add');
  const [amount, setAmount] = useState('');
  const [doneAt, setDoneAt] = useState(() => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState([{ stockItemId: '', quantity: '' }]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const get = (path: string) => fetch(`${API}/${path}`, { headers: headers() }).then((r) => (r.ok ? r.json() : Promise.reject()));
    Promise.all([get('production/vessels'), get('production/batches')])
      .then(([vessels, batches]: [Named[], Batch[]]) => setFilled(batches
        .filter((b) => b.status === 'brewing' || b.status === 'fermenting')
        .flatMap((batch) => { const vessel = vessels.find((v) => v.id === batch.vesselId); return vessel ? [{ vessel, batch }] : []; })))
      .catch(() => setError('Données indisponibles'));
    get('inventory/stock-items').then(setStock).catch(() => {});
  }, []);

  const batch = filled.find((f) => f.batch.id === batchId)?.batch;
  const unit = batch?.actualVolumeUnit ?? batch?.plannedVolumeUnit ?? '';

  async function save() {
    const used = rows.filter((r) => r.stockItemId || r.quantity);
    if (!batchId || !(num(amount) > 0) || !doneAt) { setError('Cuve, volume et date sont requis'); return; }
    if (used.some((r) => !r.stockItemId || !(num(r.quantity) > 0))) { setError('Chaque article utilisé doit avoir une quantité'); return; }
    setBusy(true); setError('');
    const res = await fetch(`${API}/production/batches/${batchId}/actions/volume-adjustment`, {
      method: 'POST', headers: headers(),
      body: JSON.stringify({ adjustmentType: type, amount: num(amount), reason: notes, doneAt: new Date(doneAt).toISOString(),
        stockItems: used.map((r) => ({ stockItemId: r.stockItemId, quantity: num(r.quantity) })) }),
    }).catch(() => null);
    if (res?.ok) { router.push(`/brew-sheet/${batchId}`); return; }
    setError(String((await res?.json().catch(() => null))?.message ?? 'Envoi impossible'));
    setBusy(false);
  }

  const setRow = (i: number, patch: Partial<(typeof rows)[number]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <main className="p-8 text-sm">
      <p className="text-gray-500 mb-3"><Link href="/dashboard">Tableau de bord</Link> › <Link href="/production">Production</Link> › Ajouter ou retirer du volume</p>
      <div className="bg-white rounded border p-5 space-y-4">
        <h1 className="text-lg font-semibold">Ajouter ou retirer du volume en cuve</h1>
        <p className="bg-blue-100 text-blue-800 rounded p-3">Pour les changements en cours de process : ajout d’un ingrédient liquide, concentration, désalcoolisation ou évaporation.</p>
        <label className="block">Cuve à ajuster *
          <select className={FIELD} value={batchId} onChange={(e) => setBatchId(e.target.value)}>
            <option value="">Choisir</option>
            {filled.map((f) => <option key={f.batch.id} value={f.batch.id}>{f.vessel.name} · {f.batch.name}</option>)}
          </select>
          <small className="text-gray-500">Seules les cuves actuellement remplies apparaissent.</small>
        </label>
        <fieldset>
          <legend>Augmenter ou diminuer le volume *</legend>
          {[['add', 'Augmenter le volume'], ['reduce', 'Diminuer le volume']].map(([v, l]) => (
            <label key={v} className="block"><input type="radio" checked={type === v} onChange={() => setType(v)} /> {l}</label>
          ))}
          <small className="text-gray-500">Pour un transfert ou un conditionnement, utilisez les outils dédiés.</small>
        </fieldset>
        <label className="block">Volume de liquide * {unit && `(${unit})`}<input inputMode="decimal" className={FIELD} value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <label className="block">Date et heure *<input type="datetime-local" className={FIELD} value={doneAt} onChange={(e) => setDoneAt(e.target.value)} /></label>
        <label className="block">Notes<textarea maxLength={300} className={FIELD} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
        <fieldset className="border rounded p-4">
          <legend className="font-semibold px-1">Articles de stock utilisés</legend>
          {rows.map((r, i) => (
            <div key={i} className="flex gap-2 mb-2">
              <select aria-label="Article" className="border rounded p-2 flex-1" value={r.stockItemId} onChange={(e) => setRow(i, { stockItemId: e.target.value })}>
                <option value="">---------</option>
                {stock.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <input aria-label="Quantité" placeholder="Quantité" inputMode="decimal" className="border rounded p-2 flex-1" value={r.quantity} onChange={(e) => setRow(i, { quantity: e.target.value })} />
              <button aria-label="Retirer la ligne" className="bg-red-500 text-white rounded px-3" onClick={() => setRows(rows.filter((_, j) => j !== i))}>✕</button>
            </div>
          ))}
          <button className="bg-[#16b364] text-white rounded px-3 py-2" onClick={() => setRows([...rows, { stockItemId: '', quantity: '' }])}>+ Ajouter un article</button>
        </fieldset>
        {error && <p className="text-red-600">{error}</p>}
        <button disabled={busy} onClick={save} className="bg-denim text-white rounded px-4 py-2 disabled:opacity-50">Enregistrer</button>
      </div>
    </main>
  );
}
