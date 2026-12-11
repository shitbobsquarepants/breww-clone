'use client';
import { useEffect, useRef, useState } from 'react';

import { API } from '@/lib/api';

type Reading = { type: 'density' | 'ph' | 'temperature' | 'pressure' | 'adjonctions' | 'dry_hop' | 'diacetyle'; value: number; unit: string; takenAt: string; pressure?: string; adjonctions?: string; dry_hop?: string; diacetyle?: string };
type Batch = { id: string; name: string; status: string; readings: Reading[]; vesselId?: string | null; startedAt?: string | null };

const KINDS: { type: Reading['type']; label: string; unit: string }[] = [
  { type: 'density', label: 'SG', unit: 'SG' },
  { type: 'ph', label: 'pH', unit: 'pH' },
  { type: 'temperature', label: 'Température', unit: '°C' },
  { type: 'pressure', label: 'Pression', unit: 'bar' },
  { type: 'adjonctions', label: 'Adjonctions', unit: '' },
  { type: 'dry_hop', label: 'Dry hop', unit: '' },
  { type: 'diacetyle', label: 'Diacétyle', unit: '' },
];

const TEXT_TYPES: Reading['type'][] = ['adjonctions', 'dry_hop', 'diacetyle'];
const REQUIRED: Reading['type'][] = ['density', 'ph', 'temperature'];
const num = (v: string) => Number(v.trim().replace(',', '.'));

type Def = { type: Reading['type']; active: boolean; required: boolean };
type Kind = (typeof KINDS)[number] & Def;
const DEFAULT_DEFS: Def[] = KINDS.map((k) => ({ type: k.type, active: true, required: REQUIRED.includes(k.type) }));
const SETTING_URL = `${API}/production/settings/reading_definitions`;
const authHeaders = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });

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

function Tile({ batch, kinds, vessel, onSaved }: { batch: Batch; kinds: Kind[]; vessel?: string; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  // showModal() fournit le piège à focus, Échap et le retour du focus
  useEffect(() => { if (open) dialog.current?.showModal(); }, [open]);

  function close() {
    if (saving) return;
    if (Object.values(vals).some(Boolean) && !window.confirm('Abandonner la saisie ?')) return;
    setVals({}); setError(''); setOpen(false);
  }

  const today = (batch.readings || []).filter((r) => isToday(r.takenAt));
  const doneTypes = new Set(today.map((r) => r.type));
  const missing = kinds.filter((k) => k.required && !doneTypes.has(k.type));
  const required = kinds.filter((k) => k.required);
  const [label, cls] = badge(required.length - missing.length, required.length);
  const last = [...(batch.readings || [])].reverse().find((r) => r.type === 'density');

  async function save() {
    setError('');
    const entries = kinds.filter((k) => vals[k.type] !== undefined && vals[k.type] !== '');
    if (entries.length === 0) { setError('Saisis au moins une valeur'); return; }
    // Tout valider avant le premier envoi, pour éviter un enregistrement partiel
    const bad = entries.find((k) => {
      if (TEXT_TYPES.includes(k.type)) return false;
      const n = num(vals[k.type]);
      return !Number.isFinite(n) || (k.type === 'ph' && (n < 0 || n > 14)) || (k.type === 'density' && n <= 0);
    });
    if (bad) { setError(`Valeur invalide : ${bad.label}`); return; }
    setSaving(true);
    for (const k of entries) {
      const readingPayload: Record<string, unknown> = {
        type: k.type,
        value: TEXT_TYPES.includes(k.type) ? 0 : num(vals[k.type]),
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
      }).catch(() => null);
      if (!res?.ok) {
        const body = await res?.json().catch(() => null);
        setError(`${k.label} : ${body?.message ?? 'envoi impossible'}`);
        setSaving(false); onSaved(); return;
      }
      // Retiré de la saisie : un nouvel essai ne le renverra pas
      setVals((v) => ({ ...v, [k.type]: '' }));
    }
    setSaving(false); setVals({}); setOpen(false); onSaved();
  }

  return (
    <div className={`bg-white rounded border shadow-sm p-4 ${missing.length ? 'border-[#f0953c]' : ''}`}>
      <div className="flex items-center justify-between border-b pb-2 mb-2">
        <span className="font-semibold">{vessel ?? 'Sans cuve'}</span>
        <span className={`${cls} text-white text-xs font-bold rounded px-2 py-1`}>{label}</span>
      </div>
      <div className="text-sm space-y-1 mb-3">
        <p>
          {batch.name}
          <a href={`/brew-sheet/${batch.id}`} className="ml-2 bg-gray-200 rounded px-2 py-0.5 text-xs">Voir</a>
        </p>
        {batch.startedAt && <p className="text-gray-600">{Math.max(0, Math.floor((Date.now() - new Date(batch.startedAt).getTime()) / 86400000))} jour(s) depuis le démarrage</p>}
        <p><span className="bg-[#364152] text-white text-xs font-semibold rounded px-2 py-0.5">Relevés quotidiens</span></p>
        <p className="text-gray-600">Chaque jour, {missing.length} relevé(s) à faire aujourd’hui</p>
        <p className="flex flex-wrap gap-2">
          {required.map((k) => (
            <span key={k.type} title={k.label} role="img" aria-label={`${k.label} : ${doneTypes.has(k.type) ? 'fait' : 'manquant'}`}
              className={`w-6 h-6 rounded-full border-2 flex items-center justify-center text-xs ${doneTypes.has(k.type) ? 'border-[#16b364] text-[#16b364]' : 'border-[#e5484d] text-[#e5484d]'}`}>
              {doneTypes.has(k.type) ? '✓' : '✕'}
            </span>
          ))}
        </p>
      </div>
      <button onClick={() => setOpen(true)} className="w-full bg-[#16b364] text-white font-semibold rounded px-3 py-2 text-sm">+ Saisir un relevé</button>
      {open && (
        <dialog ref={dialog} aria-label={`Relevé ${batch.name}`} onCancel={(e) => { e.preventDefault(); close(); }}
          className="rounded-xl shadow p-5 w-full max-w-md space-y-2 backdrop:bg-black/40">
          <h2 className="font-semibold">Relevé : {batch.name}</h2>
          {kinds.map((k) => (
            <input key={k.type} className="border rounded w-full p-2 text-sm" placeholder={k.unit ? `${k.label} (${k.unit})` : k.label}
              inputMode={TEXT_TYPES.includes(k.type) ? 'text' : 'decimal'} value={vals[k.type] ?? ''} onChange={(e) => setVals({ ...vals, [k.type]: e.target.value })} />
          ))}
          {error && <p className="text-red-600 text-xs">{error}</p>}
          <div className="flex gap-2">
            <button onClick={save} disabled={saving} className="bg-denim text-white rounded px-3 py-2 text-sm disabled:opacity-50">Enregistrer</button>
            <button onClick={close} disabled={saving} className="text-sm underline">Annuler</button>
          </div>
        </dialog>
      )}
    </div>
  );
}

export default function ReadingsTab({ batches, vessels, onSaved }: { batches: Batch[]; vessels: { id: string; name: string }[]; onSaved: () => void }) {
  const batchList = Array.isArray(batches) ? batches : [];
  const vesselList = Array.isArray(vessels) ? vessels : [];
  const active = batchList.filter((b) => b.status === 'brewing' || b.status === 'fermenting');
  const [defs, setDefs] = useState(DEFAULT_DEFS);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetch(SETTING_URL, { headers: authHeaders() })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(({ data }: { data: Def[] | null }) => {
        if (data) setDefs(DEFAULT_DEFS.map((d) => data.find((x) => x.type === d.type) ?? d));
        setReady(true);
      })
      // Pas de modification possible : on écraserait la configuration enregistrée
      .catch(() => setMessage('Configuration des relevés indisponible, valeurs par défaut affichées.'));
  }, []);

  async function toggle(type: Def['type'], field: 'active' | 'required') {
    const next = defs.map((d) => (d.type === type ? { ...d, [field]: !d[field] } : d));
    setReady(false);
    const res = await fetch(SETTING_URL, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ data: next }) }).catch(() => null);
    if (res?.ok) { setDefs(next); setMessage(''); } else setMessage('Configuration non enregistrée.');
    setReady(true);
  }

  const kinds = KINDS.map((k) => ({ ...k, ...defs.find((d) => d.type === k.type)! })).filter((k) => k.active);
  if (active.length === 0)
    return <section className="bg-white rounded-xl shadow p-6 text-sm text-gray-500">Aucun brassin en cours. Démarre un brassin depuis « Brassins ».</section>;
  return (
    <>
      {message && <p className="text-red-600 text-sm mb-3">{message}</p>}
      <h2 className="text-lg font-semibold mb-2">Relevés des brassins</h2>
      <details className="bg-white rounded-xl shadow p-4 mb-4 text-sm">
        <summary className="cursor-pointer font-semibold">⚙ Réglages des relevés</summary>
        {KINDS.map((k) => {
          const d = defs.find((x) => x.type === k.type)!;
          return (
            <div key={k.type} className="flex gap-4 mt-2">
              <span className="w-32">{k.label}</span>
              <label><input type="checkbox" disabled={!ready} checked={d.active} onChange={() => toggle(k.type, 'active')} /> Actif</label>
              <label><input type="checkbox" disabled={!ready || !d.active} checked={d.required} onChange={() => toggle(k.type, 'required')} /> Obligatoire</label>
            </div>
          );
        })}
      </details>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">{active.map((b) => <Tile key={b.id} batch={b} vessel={vesselList.find((v) => v.id === b.vesselId)?.name} kinds={kinds} onSaved={onSaved} />)}</div>
    </>
  );
}
