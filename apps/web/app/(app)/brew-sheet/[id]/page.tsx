'use client';
import { useEffect, useState } from 'react';
import BatchActions from '@/components/production/BatchActions';
import BatchHistory from '@/components/production/BatchHistory';
import { useParams } from 'next/navigation';
import { Action, Stage, computeCalc, deviation, stagesOf, useRecipeSettings, userId } from '@/lib/recipe';

import { API } from '@/lib/api';
const DEV: Record<string, [string, string]> = { ok: ['Dans la cible', 'bg-[#4a7c3f]'], warn: ['Alerte', 'bg-[#d08a14]'], out: ['Hors spec', 'bg-[#c0392b]'] };

export default function BrewSheet() {
  useRecipeSettings();
  const { id } = useParams<{ id: string }>();
  const [batch, setBatch] = useState<any>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [skipped, setSkipped] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [post, setPost] = useState(false);
  const [stageId, setStageId] = useState('');
  const [error, setError] = useState('');
  const [consumed, setConsumed] = useState<Record<string, { quantity: number; unit: string }>>({});

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });

  async function post_(path: string, body: any) {
    return fetch(`${API}/production/batches/${id}/${path}`, { method: 'POST', headers: headers(), body: JSON.stringify(body) });
  }

  async function load() {
    if (!sessionStorage.getItem('token')) { window.location.href = '/login'; return; }
    const b = await fetch(`${API}/production/batches/${id}`, { headers: headers() });
    if (b.status === 401) { window.location.href = '/login'; return; }
    const bj = await b.json();
    setBatch(bj);
    const sheet = bj.brewSheet ?? {};
    let st: Stage[] = sheet.stages;
    if (!st) {
      const r = await (await fetch(`${API}/production/recipes/${bj.recipeId}`, { headers: headers() })).json();
      st = stagesOf(r);
      await post_('brew-sheet', { stages: st });
    }
    setStages(st);
    setDone(sheet.done ?? {}); setSkipped(sheet.skipped ?? {}); setNotes(sheet.notes ?? {}); setConsumed(sheet.consumed ?? {});
    setStageId((cur) => cur || st.find((s) => s.type === 'brewing')?.id || st[0]?.id || '');
  }
  useEffect(() => { load().catch(() => setError('API injoignable')); }, []);

  async function save(patch: any) {
    const res = await post_('brew-sheet', patch);
    if (res.ok) {
      const b = await res.json().catch(() => null);
      setConsumed(b?.brewSheet?.consumed ?? {});
      setError('');
      return true;
    }
    let msg = `Enregistrement impossible (${res.status})`;
    try { const j = await res.json(); if (j?.message) msg = Array.isArray(j.message) ? j.message.join(', ') : j.message; } catch { /* message générique */ }
    await load();
    setError(msg);
    return false;
  }
  const tick = (aid: string, v: boolean) => { const n = { ...done, [aid]: v }; setDone(n); save({ done: n }); };
  const skip = (aid: string) => { const n = { ...skipped, [aid]: true }; setSkipped(n); save({ skipped: n }); };
  const saveNote = (aid: string) => { const n = { ...notes, [aid]: inputs[aid] ?? '' }; setNotes(n); save({ notes: n }); };

  async function submitReading(a: Action) {
    const v = Number((inputs[a.id] ?? '').replace(',', '.'));
    if (!inputs[a.id] || Number.isNaN(v)) { setError('Valeur invalide'); return; }
    setError('');
    const res = await post_('readings', { type: a.rtype ?? 'custom', value: v, unit: a.unit ?? '', takenBy: userId(), notes: null, actionId: a.id, label: a.label });
    if (!res.ok) { setError(`Erreur ${res.status}`); return; }
    setInputs({ ...inputs, [a.id]: '' });
    load();
  }

  if (!batch) return <main className="p-8">{error || 'Chargement…'}</main>;

  const readingOf = (aid: string) => [...(batch.readings ?? [])].reverse().find((r: any) => r.actionId === aid);
  const valueOfVar = (vid: string): number | undefined => {
    for (const st of stages) for (const x of st.actions) if (x.kind === 'reading' && x.variableId === vid) { const r = readingOf(x.id); if (r) return Number(r.value); }
    return undefined;
  };
  const calcValue = (a: Action) => computeCalc(a.calcId, valueOfVar);
  const isDone = (a: Action) => !!skipped[a.id] || (a.kind === 'reading' ? !!readingOf(a.id) : a.kind === 'note' ? !!notes[a.id] : a.kind === 'calculation' ? calcValue(a) !== undefined : !!done[a.id]);
  const visible = stages.filter((s) => (post ? s.type !== 'brewing' : s.type === 'brewing'));
  const stage = visible.find((s) => s.id === stageId) ?? visible[0];
  const count = (s: Stage) => `${s.actions.filter(isDone).length}/${s.actions.length}`;
  const pending = stage ? stage.actions.filter((a) => (a.kind === 'ingredient' || a.kind === 'check') && !isDone(a)) : [];
  const finishAll = () => { const n = { ...done }; pending.forEach((a) => { n[a.id] = true; }); setDone(n); save({ done: n }); };

  return (
    <main className="p-8 text-denim max-w-4xl">
      <a href="/brew-sheet" className="text-sm underline">← Brassins</a>
      <h1 className="text-2xl font-bold mt-2">{batch.name}</h1>
      <p className="text-sm text-gray-500 mb-6">Statut : {batch.status} · la brew sheet reprend la recette, elle ne se modifie pas ici</p>
      {error && <p className="text-red-600 mb-4">{error}</p>}

      <div className="flex items-center justify-between border-b mb-6">
        <div className="flex gap-6 text-sm">
          {visible.map((s) => (
            <button key={s.id} onClick={() => setStageId(s.id)} className={`pb-3 ${stage?.id === s.id ? 'border-b-2 border-denim font-semibold' : 'text-gray-500'}`}>
              {s.name} <span className="text-xs text-gray-400">{count(s)}</span>
            </button>
          ))}
        </div>
        <button onClick={() => { const p = !post; setPost(p); setStageId(''); }} className="text-sm underline pb-3">{post ? 'Étapes de brassage' : 'Étapes post-brassage'}</button>
      </div>

      {!stage && <p className="text-sm text-gray-400">Aucune étape. Définis-les dans la recette.</p>}
      {stage && (
        <section className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">{stage.name}</h2>
            {pending.length > 0 && <button onClick={finishAll} className="text-sm underline">Terminer toutes les actions ({pending.length})</button>}
          </div>
          {stage.actions.length === 0 && <p className="text-sm text-gray-400">Aucune action dans la recette pour cette étape.</p>}
          {stage.actions.map((a) => {
            const finished = isDone(a);
            const r = a.kind === 'reading' ? readingOf(a.id) : null;
            const dev = r && deviation(a, Number(r.value));
            return (
              <div key={a.id} className="border-b last:border-0 py-3">
                <div className="flex items-start gap-3">
                  {(a.kind === 'ingredient' || a.kind === 'check') && (
                    <input type="checkbox" className="mt-1" checked={!!done[a.id]} disabled={!!skipped[a.id]} onChange={(e) => tick(a.id, e.target.checked)} />
                  )}
                  <div className="flex-1">
                    <div className={finished ? 'line-through text-gray-400' : 'font-medium'}>
                      {a.kind === 'ingredient' && `Ajouter ${a.quantity} ${a.unit} de ${a.label}`}
                      {a.kind === 'ingredient' && <span className="text-xs text-gray-500 ml-2 no-underline">à {a.minute} min</span>}
                      {consumed[a.id] && <span className="ml-2 text-xs bg-[#4a7c3f] text-white rounded px-2 py-0.5 no-underline inline-block">Déduit du stock : {consumed[a.id].quantity} {consumed[a.id].unit}</span>}
                      {a.kind === 'ingredient' && a.stockItemId && !consumed[a.id] && <span className="ml-2 text-xs text-gray-400">lié au stock</span>}
                      {a.kind === 'check' && a.label}
                      {a.kind === 'reading' && a.label}
                      {a.kind === 'note' && a.label}
                      {a.kind === 'calculation' && `Calcul : ${a.label}`}
                      {!a.required && <span className="ml-2 text-xs text-gray-400">optionnel</span>}
                    </div>

                    {a.kind === 'reading' && (
                      <div className="mt-1 text-sm">
                        {a.target != null && <div className="text-xs text-gray-500">Cible : {a.target} {a.unit}{a.warn != null ? ` (alerte ±${a.warn})` : ''}{a.tol != null ? ` (hors spec ±${a.tol})` : ''}</div>}
                        {r && <div className="mt-1">Dernier relevé : <b>{r.value} {r.unit}</b> {dev && <span className={`${DEV[dev][1]} text-white text-xs rounded-full px-2 py-0.5 ml-1`}>{DEV[dev][0]}</span>}</div>}
                        {!skipped[a.id] && (
                          <div className="flex gap-2 mt-2">
                            <input className="border rounded p-1 w-28" inputMode="decimal" placeholder={a.unit || 'valeur'} value={inputs[a.id] ?? ''} onChange={(e) => setInputs({ ...inputs, [a.id]: e.target.value })} />
                            <button onClick={() => submitReading(a)} className="bg-denim text-white rounded px-3 text-xs">Saisir le relevé</button>
                          </div>
                        )}
                      </div>
                    )}

                    {a.kind === 'calculation' && (() => {
                      const v = calcValue(a);
                      const dv = v !== undefined ? deviation(a, v) : null;
                      return (
                        <div className="mt-1 text-sm">
                          {v === undefined ? <span className="text-xs text-gray-400">En attente des relevés nécessaires</span> : <>Résultat : <b>{v} {a.unit}</b> {dv && <span className={`${DEV[dv][1]} text-white text-xs rounded-full px-2 py-0.5 ml-1`}>{DEV[dv][0]}</span>}</>}
                          {a.target != null && <div className="text-xs text-gray-500">Cible : {a.target} {a.unit}</div>}
                        </div>
                      );
                    })()}

                    {a.kind === 'note' && !skipped[a.id] && (
                      <div className="mt-2 flex gap-2">
                        <textarea className="border rounded p-2 text-sm flex-1" rows={2} defaultValue={notes[a.id] ?? ''} onChange={(e) => setInputs({ ...inputs, [a.id]: e.target.value })} />
                        <button onClick={() => saveNote(a.id)} className="bg-denim text-white rounded px-3 text-xs self-start">Enregistrer</button>
                      </div>
                    )}
                  </div>
                  {!a.required && !finished && <button onClick={() => skip(a.id)} className="text-xs underline text-gray-500">Passer</button>}
                  {skipped[a.id] && <span className="text-xs text-gray-400">Passé</span>}
                </div>
              </div>
            );
          })}
        </section>
      )}
      {batch && <BatchActions batchId={id} batch={batch} onDone={load} />}
      <BatchHistory batchId={id} refresh={batch} />
    </main>
  );
}
