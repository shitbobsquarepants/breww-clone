'use client';
import ReadingsTab from "@/components/ReadingsTab";
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import VesselDrawer from '@/components/production/VesselDrawer';
import VesselIcon from '@/components/production/VesselIcon';
import Cleaning from '@/components/production/Cleaning';
import Brewing from '@/components/production/Brewing';
import Planning from '@/components/production/Planning';
import ProductionHeader from '@/components/production/ProductionHeader';
import VesselsTable from '@/components/production/VesselsTable';
import ProductionTabs, { TABS, TAB_KEYS } from '@/components/production/ProductionTabs';

import { API } from '@/lib/api';

type Vessel = { id: string; name: string; type: string; capacity: string; capacityUnit: string; status: string };
type Batch = { id: string; name: string; status: string; plannedVolume: string | null; plannedVolumeUnit: string | null; readings: any[]; vesselId: string | null };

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

export default function ProductionPage() {
  return (
    <Suspense fallback={<main className="p-8 text-denim">Chargement…</main>}>
      <Production />
    </Suspense>
  );
}

function Production() {
  const key = useSearchParams().get('tab');
  const tab = TABS[Math.max(0, TAB_KEYS.indexOf(key ?? ''))];
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selected, setSelected] = useState<Vessel | null>(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [alerts, setAlerts] = useState<any[]>([]);
  const [alertsLoading, setAlertsLoading] = useState(false);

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

  async function loadAlertes() {
    setAlertsLoading(true);
    try {
      const res = await fetch(`${API}/production/alertes`, { headers: headers() });
      if (res.status === 401) { window.location.href = '/login'; return; }
      const data = await res.json();
      setAlerts(Array.isArray(data) ? data : []);
    } catch {
      setAlerts([]);
    } finally {
      setAlertsLoading(false);
    }
  }
  useEffect(() => { load().catch(() => setError('API injoignable')); }, []);
  // Couvre le clic, le lien direct et le bouton Retour
  useEffect(() => { if (key === 'alerts') loadAlertes(); }, [key]);

  async function seedVessels() {
    const defs = [
      ['Cuve de brassage', 'brew_kettle', 1000], ['FV1', 'fermenter', 1000], ['FV2', 'fermenter', 1000],
      ['FV3', 'fermenter', 2000], ['BT1', 'brite_tank', 1000], ['BT2', 'brite_tank', 1000],
    ];
    let success = 0;
    for (const [name, type, capacity] of defs) {
      const res = await fetch(`${API}/production/vessels`, { method: 'POST', headers: headers(), body: JSON.stringify({ name, type, capacity, capacityUnit: 'L' }) });
      if (res.ok) success++;
    }
    if (success === defs.length) {
      setError('');
      load();
    } else {
      setError(`Échec du seeding : ${success}/${defs.length} cuves créées. Vérifiez que vous êtes connecté (token JWT manquant ou expiré).`);
    }
  }

  const [target, setTarget] = useState<Record<string, string>>({});
  const freeFv = Array.isArray(vessels) ? vessels.filter((v) => v.type === 'fermenter' && v.status === 'available') : [];
  const batchOf = (v: Vessel) => (Array.isArray(batches) ? batches : []).find((b) => b.vesselId === v.id && b.status !== 'packaged' && b.status !== 'archived');

  async function ferment(id: string) {
    const vesselId = target[id] || freeFv[0]?.id;
    if (!vesselId) { setError('Aucune cuve de fermentation libre'); return; }
    const res = await fetch(`${API}/production/batches/${id}/ferment`, { method: 'POST', headers: headers(), body: JSON.stringify({ vesselId }) });
    if (!res.ok) { setError(res.status === 409 ? 'Cuve indisponible ou brassin pas en brassage' : `Erreur ${res.status}`); return; }
    setError(''); load();
  }

  const outAlerts = alerts.filter((a) => a.severite === 'out');

  // --- Transfert ---
  const [transferBatchId, setTransferBatchId] = useState<string | null>(null);
  const [transferVesselId, setTransferVesselId] = useState<string>('');
  const [transferError, setTransferError] = useState('');

  const transferableBatches = Array.isArray(batches) ? batches.filter((b) => b.status === 'brewing' || b.status === 'fermenting') : [];
  const eligibleTargetVessels = Array.isArray(vessels) ? vessels.filter((v) => v.status === 'available') : [];

  async function doTransfer() {
    if (!transferBatchId || !transferVesselId) { setTransferError('Sélectionnez un brassin et une cuve cible'); return; }
    setTransferError('');
    const res = await fetch(`${API}/production/batches/${transferBatchId}/transfer`, {
      method: 'POST', headers: headers(), body: JSON.stringify({ vesselId: transferVesselId }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setTransferError(err.message || `Erreur ${res.status}`);
      return;
    }
    setTransferBatchId(null); setTransferVesselId(''); setTransferError('');
    load();
  }

  // --- Conditionnement ---
  const [packageBatchId, setPackageBatchId] = useState<string | null>(null);
  const [packageActualVolume, setPackageActualVolume] = useState('');
  const [packageError, setPackageError] = useState('');

  const fermentingBatches = Array.isArray(batches) ? batches.filter((b) => b.status === 'fermenting') : [];

  async function doPackage() {
    if (!packageBatchId) { setPackageError('Sélectionnez un brassin'); return; }
    if (!packageActualVolume) { setPackageError('Saisissez le volume réel'); return; }
    setPackageError('');
    const res = await fetch(`${API}/production/batches/${packageBatchId}/package`, {
      method: 'POST', headers: headers(), body: JSON.stringify({ actualVolume: Number(packageActualVolume) }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setPackageError(err.message || `Erreur ${res.status}`);
      return;
    }
    setPackageBatchId(null); setPackageActualVolume(''); setPackageError('');
    load();
  }

  // --- CIP & maintenance ---
  const [cipVesselId, setCipVesselId] = useState<string>('');
  const [cipStatus, setCipStatus] = useState<'cleaning' | 'maintenance' | 'available'>('cleaning');
  const [cipError, setCipError] = useState('');

  async function doCip() {
    if (!cipVesselId) { setCipError('Sélectionnez une cuve'); return; }
    setCipError('');
    const res = await fetch(`${API}/production/vessels/${cipVesselId}/status`, {
      method: 'POST', headers: headers(), body: JSON.stringify({ status: cipStatus }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      setCipError(err.message || `Erreur ${res.status}`);
      return;
    }
    setCipVesselId(''); setCipStatus('cleaning'); setCipError('');
    load();
  }

  const shown = Array.isArray(batches) ? batches.filter((b) => filter === 'all' || b.status === filter) : [];

  return (
    <main className="p-8 text-denim">
      <ProductionHeader />
      {error && <p className="text-red-600 mb-4">{error}</p>}

      <div role="tablist" className="flex gap-6 border-b mb-6 text-sm overflow-x-auto">
        <ProductionTabs active={tab} alertCount={outAlerts.length} />
      </div>

      {tab === TABS[0] && (
        <div className="space-y-6">
          {outAlerts.length > 0 && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-center gap-3">
              <span className="text-red-600 font-bold">⚠</span>
              <div>
                <div className="font-semibold text-red-800">{outAlerts.length} déviation(s) critique(s) active(s)</div>
                <div className="text-sm text-red-700">Consultez l'onglet Alertes pour le détail.</div>
              </div>
            </div>
          )}
          <section className="bg-white rounded-xl shadow p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Visualisation des cuves</h2>
              {!Array.isArray(vessels) || vessels.length === 0 ? <button onClick={seedVessels} className="bg-denim text-white rounded px-3 py-1 text-sm">Ajouter des cuves de démo</button> : null}
            </div>
            {GROUPS.map(([title, types]) => {
              const list = Array.isArray(vessels) ? vessels.filter((v) => types.includes(v.type)) : [];
              return (
                <div key={title} className="mb-6">
                  <h3 className="text-sm font-medium text-gray-500 mb-2">{title}</h3>
                  <div className="flex flex-wrap gap-3">
                    {list.map((v) => {
                      const [label] = VESSEL_STATUS[v.status] ?? [v.status];
                      const current = batchOf(v);
                      const volume = current ? Number((current as any).actualVolume ?? current.plannedVolume) : 0;
                      const known = !current || (volume > 0 && Number(v.capacity) > 0);
                      const fill = known ? volume / Number(v.capacity) || 0 : null;
                      const text = `${v.name}, ${label}${current ? `, ${current.name}` : ''}, capacité ${Number(v.capacity)} ${v.capacityUnit}`;
                      return (
                        <button key={v.id} onClick={() => setSelected(v)} title={text} aria-label={text} aria-pressed={selected?.id === v.id}
                          className={`flex flex-col items-center rounded-lg p-2 hover:bg-gray-50 ${selected?.id === v.id ? 'ring-2 ring-denim' : ''}`}>
                          <VesselIcon id={v.id} type={v.type} fill={fill} />
                          <span className="mt-1 rounded-full bg-[#4a66a0] text-white text-xs font-semibold px-3 py-0.5">{v.name}</span>
                          {v.status !== 'available' && v.status !== 'occupied' && <span className="text-xs text-[#c0392b]">{label}</span>}
                        </button>
                      );
                    })}
                    {list.length === 0 && <p className="text-sm text-gray-400">Aucune cuve.</p>}
                  </div>
                </div>
              );
            })}
            {selected && <VesselDrawer key={selected.id} vessel={selected} batch={batchOf(selected)} onClose={() => setSelected(null)} />}
          </section>

          <section className="bg-white rounded-xl shadow p-6">
            <h2 className="text-lg font-semibold mb-4">Brassins en cours</h2>
            {(Array.isArray(batches) ? batches : []).filter((b) => b.status !== 'archived' && b.status !== 'packaged').map((b) => {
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
            {!Array.isArray(batches) || batches.length === 0 ? <p className="text-sm text-gray-400">Aucun brassin. Crée-en un depuis « Brassins ».</p> : null}
          </section>
        </div>
      )}

      {tab === TABS[1] && (
        <>
        <VesselsTable vessels={vessels} batches={batches} />
        <details id="all-batches" className="bg-white rounded-xl shadow p-6 mt-4">
          <summary className="cursor-pointer font-semibold mb-3">Voir tous les brassins</summary>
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
        </details>
        </>
      )}

      {tab === TABS[2] && <Brewing batches={batches} onChange={load} />}

      {tab === TABS[3] && <ReadingsTab batches={batches} vessels={vessels} onSaved={load} />}

      {tab === TABS[4] && <Planning key="transfer" kind="transfer" batches={batches} vessels={vessels} onDone={load} />}
      {tab === TABS[5] && <Planning key="packaging" kind="packaging" batches={batches} vessels={vessels} onDone={load} />}

      {tab === TABS[4] && (
        <section className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Transferts de cuve</h2>
          <p className="text-sm text-gray-600 mb-6">Transférez un brassin de brassage ou fermentation vers une cuve cible disponible.</p>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="text-sm font-semibold mb-3">Brassins transférables</h3>
              {transferableBatches.length === 0 ? (
                <p className="text-xs text-gray-500">Aucun brassin en brassage ou fermentation.</p>
              ) : (
                <div className="space-y-2">
                  {transferableBatches.map((b) => (
                    <button key={b.id} onClick={() => setTransferBatchId(b.id)}
                      className={`w-full text-left rounded px-3 py-2 border ${transferBatchId === b.id ? 'bg-denim/10 border-denim' : 'border-gray-200 hover:bg-gray-100'}`}>
                      <div className="font-medium">{b.name}</div>
                      <div className="text-xs text-gray-500">{BATCH_STATUS[b.status][0]} — cuve actuelle: {b.vesselId ?? '—'}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h3 className="text-sm font-semibold mb-3">Cuve cible</h3>
              {eligibleTargetVessels.length === 0 ? (
                <p className="text-xs text-gray-500">Aucune cuve disponible.</p>
              ) : (
                <div className="space-y-2">
                  {eligibleTargetVessels.map((v) => {
                    const b = (Array.isArray(batches) ? batches : []).find((bb) => bb.vesselId === v.id);
                    return (
                      <button key={v.id} onClick={() => setTransferVesselId(v.id)}
                        className={`w-full text-left rounded px-3 py-2 border ${transferVesselId === v.id ? 'bg-denim/10 border-denim' : 'border-gray-200 hover:bg-gray-100'}`}>
                        <div className="font-medium">{v.name}</div>
                        <div className="text-xs text-gray-500">{v.type} • {v.capacity} {v.capacityUnit} • {(VESSEL_STATUS[v.status] ?? [v.status])[0]}</div>
                        {b && <div className="text-xs text-orange-600 mt-1">Occupée par {b.name}</div>}
                      </button>
                    );
                  })}
                </div>
              )}
              {transferBatchId && transferVesselId && (
                <div className="mt-4">
                  <button onClick={doTransfer} disabled={transferBatchId === null || transferVesselId === ''}
                    className="bg-denim text-white rounded px-4 py-2 text-sm font-semibold hover:bg-denim/90 disabled:opacity-50">
                    Confirmer le transfert
                  </button>
                </div>
              )}
            </div>
          </div>

          {transferError && <p className="mt-3 text-sm text-red-600">{transferError}</p>}
        </section>
      )}

      {tab === TABS[5] && (
        <section className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold mb-4">Conditionnements</h2>
          <p className="text-sm text-gray-600 mb-6">Conditionnez les brassins en fermentation prêts à être embouteillés/mis en fût.</p>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="text-sm font-semibold mb-3">Brassins en fermentation</h3>
              {fermentingBatches.length === 0 ? (
                <p className="text-xs text-gray-500">Aucun brassin en fermentation.</p>
              ) : (
                <div className="space-y-2">
                  {fermentingBatches.map((b) => (
                    <button key={b.id} onClick={() => setPackageBatchId(b.id)}
                      className={`w-full text-left rounded px-3 py-2 border ${packageBatchId === b.id ? 'bg-denim/10 border-denim' : 'border-gray-200 hover:bg-gray-100'}`}>
                      <div className="font-medium">{b.name}</div>
                      <div className="text-xs text-gray-500">Volume prévu: {b.plannedVolume != null ? `${Number(b.plannedVolume)} ${b.plannedVolumeUnit}` : '—'}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h3 className="text-sm font-semibold mb-3">Saisie du volume réel</h3>
              {packageBatchId ? (
                <>
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Volume réel (L)</label>
                    <input type="number" step="0.01" className="w-full border rounded px-3 py-2 text-sm"
                      value={packageActualVolume} onChange={(e) => setPackageActualVolume(e.target.value)} />
                  </div>
                  <button onClick={doPackage} disabled={!packageActualVolume}
                    className="bg-[#4a7c3f] text-white rounded px-4 py-2 text-sm font-semibold hover:bg-[#4a7c3f]/90 disabled:opacity-50">
                    Confirmer le conditionnement
                  </button>
                  <button onClick={() => { setPackageBatchId(null); setPackageActualVolume(''); }}
                    className="mt-2 text-xs text-gray-500 underline hover:text-gray-700">Annuler</button>
                </>
              ) : (
                <p className="text-xs text-gray-500">Sélectionnez un brassin à conditionner.</p>
              )}
            </div>
          </div>

          {packageError && <p className="mt-3 text-sm text-red-600">{packageError}</p>}
        </section>
      )}

      {tab === TABS[6] && <Cleaning vessels={vessels} />}

      {tab === TABS[6] && (
        <section className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-semibold mb-4">CIP & maintenance</h2>
          <p className="text-sm text-gray-600 mb-6">Modifiez le statut d'une cuve : nettoyage, maintenance ou remise en service.</p>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
              <h3 className="text-sm font-semibold mb-3">Grille des cuves</h3>
              <div className="space-y-2">
                {(Array.isArray(vessels) ? vessels : []).map((v) => {
                  const [label, cls] = VESSEL_STATUS[v.status] ?? [v.status, 'bg-gray-400'];
                  const b = batchOf(v);
                  return (
                    <button key={v.id} onClick={() => { setCipVesselId(v.id); setCipStatus(v.status as any); }}
                      className={`w-full text-left rounded px-3 py-2 border ${cipVesselId === v.id ? 'bg-denim/10 border-denim' : 'border-gray-200 hover:bg-gray-100'}`}>
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="font-medium">{v.name}</div>
                          <div className="text-xs text-gray-500">{v.type} • {v.capacity} {v.capacityUnit}</div>
                          {b && <div className="text-xs text-orange-600 mt-1">Occupée par {b.name}</div>}
                        </div>
                        <Pill cls={cls}>{label}</Pill>
                      </div>
                    </button>
                  );
                })}
                {!Array.isArray(vessels) || vessels.length === 0 ? <p className="text-xs text-gray-500">Aucune cuve.</p> : null}
              </div>
            </div>

            <div className="bg-white rounded-lg p-4 border border-gray-200">
              <h3 className="text-sm font-semibold mb-3">Changement de statut</h3>
              {cipVesselId ? (
                <>
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Cuve sélectionnée</label>
                    <div className="text-sm font-medium">{(Array.isArray(vessels) ? vessels : []).find((v) => v.id === cipVesselId)?.name}</div>
                  </div>
                  <div className="mb-3">
                    <label className="block text-xs font-medium text-gray-700 mb-1">Nouveau statut</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['cleaning', 'maintenance', 'available'] as const).map((s) => {
                        const [label] = VESSEL_STATUS[s] ?? [s, ''];
                        const isDisabled = vessels.some((v) => v.id === cipVesselId && v.status === 'occupied' && s !== 'available');
                        return (
                          <button key={s} onClick={() => setCipStatus(s)}
                            disabled={isDisabled}
                            className={`rounded px-3 py-2 text-sm border ${cipStatus === s ? 'bg-denim text-white border-denim' : 'border-gray-200 bg-white hover:bg-gray-50'}${isDisabled ? ' opacity-50 cursor-not-allowed' : ''}`}>
                            {label}
                          </button>
                        );
                      })}
                    </div>
                    {!Array.isArray(vessels) || !(Array.isArray(vessels) ? vessels : []).some((v) => v.id === cipVesselId && v.status === 'occupied') ? null : (
                      <p className="mt-2 text-xs text-orange-600">Cette cuve est occupée par un brassin actif. Seul le passage en « Libre » est autorisé.</p>
                    )}
                  </div>
                  <button onClick={doCip} disabled={!cipVesselId}
                    className="bg-denim text-white rounded px-4 py-2 text-sm font-semibold hover:bg-denim/90 disabled:opacity-50">
                    Appliquer
                  </button>
                </>
              ) : (
                <p className="text-xs text-gray-500">Sélectionnez une cuve dans la grille.</p>
              )}
            </div>
          </div>

          {cipError && <p className="mt-3 text-sm text-red-600">{cipError}</p>}
        </section>
      )}

      {tab === TABS[7] && (
        <section className="bg-white rounded-xl shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Alertes de déviation</h2>
            {alertsLoading && <span className="text-xs text-gray-500">Chargement…</span>}
          </div>
          <p className="text-sm text-gray-600 mb-6">Déviations actives sur les brassins en brassage/fermentation (comparaison relevé vs cible de la recette figée).</p>

          {alerts.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <p className="text-sm">Aucune déviation active.</p>
            </div>
          ) : (
            <div className="-space-y-px">
              <div className="bg-gray-100 border-b border-gray-200">
                <div className="grid md:grid-cols-4 text-xs font-semibold text-gray-500 uppercase px-4 py-3">
                  <div>Brassin</div>
                  <div>Variable</div>
                  <div>Cible → Mesuré</div>
                  <div>Sévérité</div>
                </div>
              </div>
              {alerts.map((a) => (
                <div key={`${a.batch.id}-${a.variable}`} className="border-b border-gray-200 hover:bg-gray-50 cursor-pointer group">
                  <div className="grid md:grid-cols-4 text-sm px-4 py-3">
                    <div className="font-medium">{a.batch.name}</div>
                    <div className="text-gray-600">{a.variable}</div>
                    <div className="text-gray-700">{a.cible} → {a.valeur} <span className="text-xs text-gray-400">({a.ecart > 0 ? '+' : ''}{a.ecart}%)</span></div>
                    <div>
                      <span className={`px-2 py-1 rounded-full text-xs font-bold ${a.severite === 'out' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'}`}>
                        {a.severite === 'out' ? 'HORS SEUIL' : 'ATTENTION'}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
