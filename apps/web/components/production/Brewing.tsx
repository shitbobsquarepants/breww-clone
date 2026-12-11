'use client';
import Link from 'next/link';
import { useState } from 'react';
import { API } from '@/lib/api';

type Batch = { id: string; name: string; status: string; plannedStartAt?: string | null; startedAt?: string | null; plannedVolume: string | null; plannedVolumeUnit: string | null };

const day = (d: Date) => d.toLocaleDateString('fr-CA');

export default function Brewing({ batches, onChange }: { batches: Batch[]; onChange: () => void }) {
  const batchList = Array.isArray(batches) ? batches : [];
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const today = day(new Date());
  const next = new Date(); next.setDate(next.getDate() + 1);
  const tomorrow = day(next);
  const planned = batchList.filter((b) => b.status === 'planned');
  const at = (b: Batch) => (b.plannedStartAt ? day(new Date(b.plannedStartAt)) : '');

  async function post(id: string, action: 'start' | 'schedule', body: object) {
    setBusy(true); setError('');
    const res = await fetch(`${API}/production/batches/${id}/${action}`, {
      method: 'POST', body: JSON.stringify(body),
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` },
    }).catch(() => null);
    if (!res?.ok) setError(String((await res?.json().catch(() => null))?.message ?? 'Envoi impossible'));
    onChange(); setBusy(false);
  }

  const groups: [string, Batch[]][] = [
    ['En retard', planned.filter((b) => at(b) && at(b) < today)],
    ['Prévus aujourd’hui', planned.filter((b) => at(b) === today)],
    ['Prévus demain', planned.filter((b) => at(b) === tomorrow)],
    ['Plus tard', planned.filter((b) => at(b) > tomorrow)],
    ['Sans date', planned.filter((b) => !at(b))],
    ['Démarrés ces 7 derniers jours', batchList.filter((b) => b.startedAt && Date.now() - new Date(b.startedAt).getTime() < 7 * 86400000)],
  ];

  return (
    <section className="bg-white rounded-xl shadow p-6 text-sm">
      <div className="flex items-center mb-2">
        <h2 className="text-lg font-semibold mr-auto">Brassage</h2>
        <Link href="/brew-sheet" className="bg-[#16b364] text-white rounded px-3 py-2">+ Nouveau brassin</Link>
      </div>
      {error && <p className="text-red-600">{error}</p>}
      {groups.map(([title, list]) => (
        <div key={title} className="mt-4">
          <h3 className="font-semibold">{title} ({list.length})</h3>
          {list.length === 0 && <p className="text-gray-400">Aucun brassin.</p>}
          {list.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center gap-3 border-b py-2">
              <Link href={`/brew-sheet/${b.id}`} className="font-medium">{b.name}</Link>
              <span>{b.plannedVolume ? `${Number(b.plannedVolume)} ${b.plannedVolumeUnit ?? ''}` : ''}</span>
              {b.status === 'planned' && (
                <>
                  <input type="date" aria-label={`Date prévue de ${b.name}`} className="border rounded p-1 ml-auto" value={at(b)} disabled={busy}
                    onChange={(e) => e.target.value && post(b.id, 'schedule', { plannedStartAt: new Date(`${e.target.value}T12:00`).toISOString() })} />
                  <button disabled={busy} className="bg-denim text-white rounded px-3 py-1 disabled:opacity-50"
                    onClick={() => window.confirm(`Démarrer « ${b.name} » ?`) && post(b.id, 'start', {})}>Démarrer</button>
                </>
              )}
            </div>
          ))}
        </div>
      ))}
    </section>
  );
}
