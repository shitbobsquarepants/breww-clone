'use client';
import Link from 'next/link';
import { useState } from 'react';
import { API } from '@/lib/api';

type Batch = { status: string; plannedVolume?: number | string | null; plannedVolumeUnit?: string | null; actualVolume?: number | string | null; actualVolumeUnit?: string | null };

export default function BatchActions({ batchId, batch, onDone }: { batchId: string; batch: Batch; onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState('reduce');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (batch.status !== 'brewing' && batch.status !== 'fermenting') return null;

  const volume = batch.actualVolume ?? batch.plannedVolume;
  const unit = (batch.actualVolume != null ? batch.actualVolumeUnit : batch.plannedVolumeUnit) ?? '';
  const value = Number(amount.replace(',', '.'));

  async function save() {
    setBusy(true); setError('');
    const res = await fetch(`${API}/production/batches/${batchId}/actions/volume-adjustment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` },
      body: JSON.stringify({ adjustmentType: type, amount: value, reason }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) { setError(String((await res?.json().catch(() => null))?.message ?? 'Envoi impossible')); return; }
    setOpen(false); setAmount(''); setReason(''); onDone();
  }

  return (
    <section className="bg-white rounded-xl shadow p-5 mt-6 text-sm">
      <div className="flex flex-wrap gap-2 items-center">
        <h2 className="font-semibold mr-auto">Actions · volume : {volume != null ? `${Number(volume)} ${unit}` : 'inconnu'}</h2>
        <button onClick={() => setOpen(!open)} className="border rounded px-3 py-2">Ajuster le volume</button>
        <Link href="/production?tab=transfers" className="border rounded px-3 py-2">Transférer</Link>
        <Link href="/production?tab=packaging" className="border rounded px-3 py-2">Conditionner</Link>
      </div>
      {open && (
        <div className="flex flex-wrap gap-2 mt-3">
          <select aria-label="Type" className="border rounded p-2" value={type} onChange={(e) => setType(e.target.value)}>
            <option value="reduce">Retirer</option><option value="add">Ajouter</option>
          </select>
          <input aria-label="Quantité" placeholder={`Quantité (${unit})`} inputMode="decimal" className="border rounded p-2 w-36" value={amount} onChange={(e) => setAmount(e.target.value)} />
          <input aria-label="Motif" placeholder="Motif" className="border rounded p-2" value={reason} onChange={(e) => setReason(e.target.value)} />
          <button disabled={busy || !(value > 0) || !reason.trim()} onClick={save} className="bg-denim text-white rounded px-3 py-2 disabled:opacity-50">Valider</button>
          {error && <p className="text-red-600 w-full">{error}</p>}
        </div>
      )}
    </section>
  );
}
