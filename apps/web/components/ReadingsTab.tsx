'use client';
import { useState } from 'react';

import { API } from '@/lib/api';

type Reading = { type: 'density' | 'ph' | 'temperature' | 'pressure' | 'adjonctions' | 'dry_hop' | 'diacetyle'; value: number; unit: string; takenAt: string; pressure?: string; adjonctions?: string; dry_hop?: string; diacetyle?: string };
type Batch = { id: string; name: string; status: string; readings: Reading[] };

const KINDS: { type: Reading['type']; label: string; unit: string }[] = [
  { type: 'density', label: 'SG', unit: 'SG' },
  { type: 'ph', label: 'pH', unit: 'pH' },
  { type: 'temperature', label: 'Température', unit: '°C' },
  { type: 'pressure', label: 'Pression', unit: 'bar' },
  { type: 'adjonctions', label: 'Adjonctions', unit: '' },
  { type: 'dry_hop', label: 'Dry hop', unit: '' },
  { type: 'diacetyle', label: 'Diacétyle', unit: '' },
];

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

function badge(done: number, total: number): [string, string] {
  if (done === total) return ['Fait', 'bg-[#4a7c3f]'];
  if (done > 0) return ['En cours', 'bg-blue-600'];
  return ['À faire', 'bg-[#d08a14]'];
}

function userEmail(): string {
  try {
    const p = JSON.parse(atob((sessionStorage.getItem('token') || '').split('.')[1]));
    return p.userEmail || 'inconnu';
  } catch { return 'inconnu'; }
}

function Tile({ batch, onSaved }: { batch: Batch; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const today = (batch.readings || []).filter((r) => isToday(r.takenAt));
  const doneTypes = new Set(today.map((r) => r.type));
  const missing = KINDS.filter((k) => !doneTypes.has(k.type));
  const [label, cls] = badge(KINDS.length - missing.length, KINDS.length);
  const last = [...(batch.readings || [])].reverse().find((r) => r.type === 'density');

  async function save() {
    setError('');
    const entries = KINDS.filter((k) => vals[k.type] !== undefined && vals[k.type] !== '');
    if (entries.length === 0) { setError('Saisis au moins une valeur'); return; }
    for (const k of entries) {
      const readingPayload: Record<string, unknown> = {
        type: k.type,
        value: Number(vals[k.type].replace(',', '.')),
        unit: k.unit,
        takenBy: userEmail(),
        notes: null,
      };
      if (k.type === 'pressure') readingPayload['pressure'] = String(vals['pressure'] ?? '');
      if (k.type === 'adjonctions') readingPayload['adjonctions'] = String(vals['adjonctions'] ?? '');
      if (k.type === 'dry_hop') readingPayload['dry_hop'] = String(vals['dry_hop'] ?? '');
      if (k.type === 'diacetyle') readingPayload['diacetyle'] = String(vals['diacetyle'] ?? '');
      const res = await fetch(`${API}/production/batches/${batch.id}/readings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` },
        body: JSON.stringify(readingPayload),
      });
      if (!res.ok) { setError(`Erreur ${res.status}`); return; }
    }
    setVals({}); setOpen(false); onSaved();
  }

  return (
    <div className="bg-white rounded-xl shadow p-5">
      <div className="flex items-start justify-between mb-2">
        <div>
          <div className="font-semibold">{batch.name}</div>
          <div className="text-xs text-gray-500">{batch.status === 'brewing' ? 'Brassage' : 'Fermentation'}{last ? ` · dernière SG ${last.value}` : ''}</div>
        </div>
        <span className={`${cls} text-white text-xs font-medium rounded-full px-3 py-1`}>{label}</span>
      </div>
      <p className="text-sm text-gray-600 mb-2">3 relevés attendus aujourd'hui (SG, pH, température)</p>
      <div className="flex gap-3 text-sm mb-2">
        {KINDS.map((k) => (
          <span key={k.type} className={doneTypes.has(k.type) ? 'text-[#4a7c3f]' : 'text-gray-400'}>
            {doneTypes.has(k.type) ? '✓' : '○'} {k.label}
          </span>
        ))}
      </div>
      {missing.length > 0 && <p className="text-xs text-[#d08a14] mb-3">Encore nécessaire : {missing.map((k) => k.label).join(', ')}</p>}

      {!open ? (
        <button onClick={() => setOpen(true)} className="bg-denim text-white rounded px-3 py-2 text-sm">Saisir le relevé</button>
      ) : (
        <div className="space-y-2">
          {KINDS.map((k) => (
            <input key={k.type} className="border rounded w-full p-2 text-sm" placeholder={`${k.label} (${k.unit})`}
              inputMode="decimal" value={vals[k.type] ?? ''} onChange={(e) => setVals({ ...vals, [k.type]: e.target.value })} />
          ))}
          {error && <p className="text-red-600 text-xs">{error}</p>}
          <div className="flex gap-2">
            <button onClick={save} className="bg-denim text-white rounded px-3 py-2 text-sm">Enregistrer</button>
            <button onClick={() => setOpen(false)} className="text-sm underline">Annuler</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ReadingsTab({ batches, onSaved }: { batches: Batch[]; onSaved: () => void }) {
  const active = batches.filter((b) => b.status === 'brewing' || b.status === 'fermenting');
  if (active.length === 0)
    return <section className="bg-white rounded-xl shadow p-6 text-sm text-gray-500">Aucun brassin en cours. Démarre un brassin depuis « Brassins ».</section>;
  return <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{active.map((b) => <Tile key={b.id} batch={b} onSaved={onSaved} />)}</div>;
}
