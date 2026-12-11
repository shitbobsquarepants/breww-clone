'use client';
import Link from 'next/link';
import { Fragment, useEffect, useState } from 'react';
import { API } from '@/lib/api';

type Vessel = { id: string; name: string; type: string; capacity: string; capacityUnit: string };
type Batch = { id: string; name: string; status: string; vesselId: string | null; startedAt?: string | null; plannedStartAt?: string | null };
type Plan = { id: string; batchId: string; vesselId: string | null; plannedAt: string; status: string };
type Bar = { key: string; batchId: string; label: string; from: number; to: number; color: string };

const GROUPS: [string, string[]][] = [['Systèmes de brassage', ['mash_tun', 'brew_kettle']], ['Cuves primaires', ['fermenter']], ['Cuves secondaires', ['brite_tank', 'storage']]];
const DAY = 86400000;
const W = 34;

export default function Schedule() {
  const [data, setData] = useState<{ vessels: Vessel[]; batches: Batch[]; plans: Plan[] } | null>(null);
  const [error, setError] = useState('');
  const [view, setView] = useState('60');
  const [offset, setOffset] = useState(-2);
  const [tab, setTab] = useState<'brewery' | 'packagings'>('brewery');
  const [closed, setClosed] = useState<string[]>([]);
  const [packagings, setPackagings] = useState<Plan[]>([]);

  useEffect(() => {
    const get = (path: string) => fetch(`${API}/production/${path}`, { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()));
    Promise.all([get('vessels'), get('batches'), get('plans?kind=transfer'), get('plans?kind=packaging')])
      .then(([vessels, batches, plans, packs]) => { setData({ vessels, batches, plans }); setPackagings(packs); })
      .catch(() => setError('Planning indisponible'));
  }, []);

  // Month et Year partent du début de la période ; les autres vues suivent le décalage en jours
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const now = start.getTime();
  let days = Number(view);
  if (view === 'month') {
    start.setDate(1); start.setMonth(start.getMonth() + offset);
    days = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
  } else if (view === 'year') {
    start.setMonth(0, 1); start.setFullYear(start.getFullYear() + offset);
    days = Math.round((new Date(start.getFullYear() + 1, 0, 1).getTime() - start.getTime()) / DAY);
  } else start.setDate(start.getDate() + offset);
  const dates = Array.from({ length: days }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
  const index = (iso: string) => { const d = new Date(iso); d.setHours(0, 0, 0, 0); return Math.round((d.getTime() - start.getTime()) / DAY); };
  const today = Math.round((now - start.getTime()) / DAY);
  const calendar = view === 'month' || view === 'year';
  const choose = (v: string) => { setView(v); setOffset(v === 'month' || v === 'year' ? 0 : -2); };
  const shift = (way: number) => setOffset(offset + way * (calendar ? 1 : days / 2));

  // Barres : occupation réelle jusqu'à aujourd'hui, puis transferts et brassages planifiés (1 jour)
  function bars(vesselId: string | null): Bar[] {
    if (!data) return [];
    const list: Bar[] = [];
    for (const b of data.batches) {
      if (b.vesselId === vesselId && b.startedAt && (b.status === 'brewing' || b.status === 'fermenting')) {
        list.push({ key: b.id, batchId: b.id, label: b.name, from: index(b.startedAt), to: today, color: b.status === 'brewing' ? 'bg-[#5a9467]' : 'bg-[#d4a94a]' });
      }
      if (!vesselId && b.status === 'planned' && b.plannedStartAt) {
        list.push({ key: b.id, batchId: b.id, label: b.name, from: index(b.plannedStartAt), to: index(b.plannedStartAt), color: 'bg-[#8e4148]' });
      }
    }
    for (const p of data.plans) {
      if (vesselId && p.vesselId === vesselId && p.status !== 'done') {
        list.push({ key: p.id, batchId: p.batchId, label: data.batches.find((b) => b.id === p.batchId)?.name ?? 'Transfert', from: index(p.plannedAt), to: index(p.plannedAt), color: 'bg-[#f26b6b]' });
      }
    }
    return list.filter((x) => x.to >= 0 && x.from < days);
  }

  const row = (key: string, label: string, vesselId: string | null) => (
    <div key={key} className="flex border-b h-9">
      <div className="w-44 shrink-0 sticky left-0 bg-white border-r px-3 flex items-center z-10">{label}</div>
      <div className="relative flex">
        {dates.map((d, i) => <div key={i} style={{ width: W }} className={`border-r ${d.getDay() % 6 === 0 ? 'bg-gray-100' : ''}`} />)}
        {today >= 0 && today < days && <div aria-hidden className="absolute inset-y-0 w-px bg-red-500" style={{ left: today * W + W / 2 }} />}
        {bars(vesselId).map((b) => {
          const from = Math.max(0, b.from), to = Math.min(days - 1, b.to);
          return (
            <Link key={b.key} href={`/brew-sheet/${b.batchId}`} title={b.label} style={{ left: from * W, width: (to - from + 1) * W - 2 }}
              className={`absolute top-1.5 h-6 rounded text-white text-xs px-1 leading-6 truncate ${b.color}`}>{b.label}</Link>
          );
        })}
      </div>
    </div>
  );

  const BTN = 'bg-gray-200 rounded px-3 py-2';
  return (
    <main className="p-8 text-sm">
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="mr-auto">
          <h1 className="text-2xl font-bold">Planning des brassins</h1>
          <p className="text-gray-500"><Link href="/dashboard">Tableau de bord</Link> › <Link href="/production">Production</Link> › Planning</p>
        </div>
        <Link href="/production?tab=batches" className={BTN}>Tous les brassins</Link>
        <Link href="/brew-sheet" className="bg-[#16b364] text-white rounded px-3 py-2">+ Nouveau brassin</Link>
        <button disabled title="Bientôt disponible" className={`${BTN} text-gray-400`}>Ajouter une note</button>
      </div>
      <div role="tablist" className="flex gap-6 border-b mb-4">
        {([['brewery', 'Brasserie'], ['packagings', 'Conditionnements prévus']] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`pb-2 ${tab === k ? 'border-b-2 border-denim font-semibold' : 'text-gray-500'}`}>{l}</button>
        ))}
      </div>
      {tab === 'brewery' && (
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <button className={BTN} onClick={() => setOffset(calendar ? 0 : -2)}>Aujourd’hui</button>
          <button className={BTN} aria-label="Période précédente" onClick={() => shift(-1)}>‹</button>
          <button className={BTN} aria-label="Période suivante" onClick={() => shift(1)}>›</button>
          <h2 className="text-xl font-bold mx-auto">
            {start.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })} – {dates[days - 1].toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}
          </h2>
          {[['30', '30 jours'], ['60', '60 jours'], ['120', '120 jours'], ['month', 'Mois'], ['year', 'Année']].map(([v, l]) => (
            <button key={v} aria-pressed={view === v} className={`${BTN} ${view === v ? 'font-bold' : ''}`} onClick={() => choose(v)}>{l}</button>
          ))}
        </div>
      )}
      {tab === 'packagings' && (
        <div className="bg-white border rounded p-4">
          {packagings.length === 0 && <p className="text-gray-400">Aucun conditionnement prévu.</p>}
          {packagings.map((p) => (
            <p key={p.id} className="border-b py-2">
              {new Date(p.plannedAt).toLocaleString('fr-FR')} · {data?.batches.find((x) => x.id === p.batchId)?.name} · {p.status === 'done' ? 'Terminé' : 'Prévu'}
            </p>
          ))}
        </div>
      )}
      {error && <p className="text-red-600">{error}</p>}
      {!data && !error && <p>Chargement…</p>}
      {data && tab === 'brewery' && (
        <div className="bg-white border rounded overflow-x-auto">
          <div className="w-max">
            <div className="flex border-b">
              <div className="w-44 shrink-0 sticky left-0 bg-white border-r px-3 py-2 font-semibold">Équipement</div>
              {dates.map((d, i) => (
                <div key={i} style={{ width: W }} className="border-r text-center">
                  <div className="text-[10px] text-gray-500">{i === 0 || d.getDate() === 1 ? d.toLocaleDateString('fr-FR', { month: 'short' }) : '\u00a0'}</div>
                  <div>{d.getDate()}</div>
                </div>
              ))}
            </div>
            {GROUPS.map(([title, types]) => (
              <Fragment key={title}>
                <button aria-expanded={!closed.includes(title)} onClick={() => setClosed(closed.includes(title) ? closed.filter((c) => c !== title) : [...closed, title])}
                  className="block w-full text-left bg-gray-100 border-b px-3 py-1 font-semibold">{closed.includes(title) ? '⊞' : '⊟'} {title}</button>
                {!closed.includes(title) && data.vessels.filter((v) => types.includes(v.type)).map((v) => row(v.id, `${v.name} (${Number(v.capacity)} ${v.capacityUnit})`, v.id))}
              </Fragment>
            ))}
            <div className="bg-gray-100 border-b px-3 py-1 font-semibold">Sans cuve</div>
            {row('none', 'Brassins planifiés', null)}
          </div>
        </div>
      )}
    </main>
  );
}
