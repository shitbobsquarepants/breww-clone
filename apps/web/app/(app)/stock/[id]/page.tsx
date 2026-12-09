'use client';
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import StockNav from '@/components/StockNav';
import { STOCK_UNITS } from '@/lib/recipe';
import { SUBTYPE_LABEL, TYPE_LABEL, api, fmtMoney, fmtQty } from '@/lib/stock';

const inp = 'border rounded p-2 text-sm w-full';
const KIND: Record<string, string> = { receipt: 'Réception', adjustment: 'Ajustement', consumption: 'Consommation' };

export default function StockItemPage() {
  const { id } = useParams<{ id: string }>();
  const [it, setIt] = useState<any>(null);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [locs, setLocs] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [adj, setAdj] = useState<{ batchId: string; mode: 'batch' | 'add' | 'remove'; qty: string; reason: string; cost: string; code: string; expiry: string } | null>(null);
  const [ed, setEd] = useState<any>(null);

  async function load() {
    const [a, b, c] = await Promise.all([api(`/inventory/stock-items/${id}`), api<any[]>('/inventory/suppliers'), api<any[]>('/inventory/locations')]);
    if (!a.ok) { setError(a.error); return; }
    setIt(a.data); setSuppliers(b.data ?? []); setLocs(c.data ?? []);
  }
  useEffect(() => { load(); }, [id]);

  async function submitAdj() {
    if (!adj) return;
    setError('');
    if (!adj.reason.trim()) { setError('Une raison est obligatoire (traçabilité)'); return; }
    const body: any = { reason: adj.reason };
    if (adj.mode === 'batch') { body.batchId = adj.batchId; body.newQuantity = adj.qty; if (adj.cost) body.costPerUnit = adj.cost; }
    else if (adj.mode === 'add') { body.delta = adj.qty; body.costPerUnit = adj.cost || undefined; body.batchCode = adj.code || undefined; body.expiryDate = adj.expiry || undefined; }
    else body.delta = -Math.abs(Number(adj.qty.replace(',', '.')));
    const r = await api(`/inventory/stock-items/${id}/adjust`, { method: 'POST', body });
    if (!r.ok) { setError(r.error); return; }
    setAdj(null); load();
  }
  async function saveEdit() {
    const r = await api(`/inventory/stock-items/${id}`, { method: 'PATCH', body: ed });
    if (!r.ok) { setError(r.error); return; }
    setEd(null); load();
  }

  if (!it) return <main className="p-8">{error || 'Chargement…'}</main>;
  const sup = suppliers.find((s) => s.id === it.supplierId);
  const locName = (lid: string | null) => locs.find((l) => l.id === lid)?.name ?? '—';
  const low = it.reorderLevel != null && it.onHand <= it.reorderLevel;
  const Card = ({ l, children }: { l: string; children: React.ReactNode }) => <div className="bg-white rounded-lg border p-4"><div className="text-xs text-gray-500 mb-1">{l}</div><div className="font-medium">{children}</div></div>;

  return (
    <main className="p-8 text-denim max-w-6xl">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold">{it.name}{it.obsolete && <span className="ml-3 text-xs bg-[#d08a14] text-white rounded px-2 py-0.5 align-middle">Obsolète</span>}</h1>
        <div className="flex gap-2 text-sm">
          <button onClick={() => { setError(''); setAdj({ batchId: '', mode: 'add', qty: '', reason: '', cost: '', code: '', expiry: '' }); }} className="bg-denim text-white rounded px-4 py-2">Ajuster le stock</button>
          <button onClick={() => { setError(''); setEd({ name: it.name, type: it.type, subType: it.subType ?? '', unit: it.unit, costPerUnit: String(it.costPerUnit), reorderLevel: it.reorderLevel ?? '', sku: it.sku ?? '', supplierId: it.supplierId ?? '', batchTracked: it.batchTracked, notes: it.notes ?? '' }); }} className="border rounded px-4 py-2 bg-white">Modifier</button>
          <button onClick={async () => { const r = await api(`/inventory/stock-items/${id}`, { method: 'PATCH', body: { obsolete: !it.obsolete } }); if (r.ok) load(); else setError(r.error); }} className="border rounded px-4 py-2 bg-white">{it.obsolete ? 'Réactiver' : 'Marquer obsolète'}</button>
        </div>
      </div>
      <StockNav />
      {error && !adj && !ed && <p className="text-red-600 text-sm mb-3">{error}</p>}
      <div className="grid grid-cols-2 md\:grid-cols-4 gap-3 mb-6">
        <Card l="En stock"><span className={low ? 'text-[#c0392b]' : ''}>{fmtQty(it.onHand)} {it.unit}{low && ' ⚠ sous le seuil'}</span></Card>
        <Card l="Coût actuel">{fmtMoney(it.costPerUnit)} / {it.unit}</Card>
        <Card l="Valeur du stock">{fmtMoney(it.batches.reduce((s: number, b: any) => s + b.quantity * b.costPerUnit, 0))}</Card>
        <Card l="Type">{TYPE_LABEL[it.type] ?? it.type}{it.subType ? ` · ${SUBTYPE_LABEL[it.subType] ?? it.subType}` : ''}</Card>
        <Card l="Seuil de réappro">{it.reorderLevel != null ? `${fmtQty(it.reorderLevel)} ${it.unit}` : '—'}</Card>
        <Card l="Fournisseur">{sup?.name ?? '—'}</Card>
        <Card l="SKU">{it.sku ?? '—'}</Card>
        <Card l="Suivi par lot">{it.batchTracked ? 'Oui' : 'Non'}</Card>
      </div>

      <section className="bg-white rounded-xl shadow mb-6">
        <h2 className="font-semibold p-4 border-b">Lots en stock</h2>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-gray-500"><th className="p-3">Lot</th><th>Quantité</th><th>Coût unitaire</th><th>Péremption</th><th>Emplacement</th><th>Reçu le</th><th /></tr></thead>
          <tbody>
            {it.batches.map((b: any) => (
              <tr key={b.id} className="border-b last\:border-0">
                <td className="p-3 font-medium">{b.batchCode ?? '—'}</td><td>{fmtQty(b.quantity)} {it.unit}</td><td>{fmtMoney(b.costPerUnit)}</td>
                <td>{b.expiryDate ?? '—'}</td><td>{locName(b.locationId)}</td><td>{String(b.createdAt).slice(0, 10)}</td>
                <td className="pr-3"><button className="underline text-xs" onClick={() => { setError(''); setAdj({ batchId: b.id, mode: 'batch', qty: String(b.quantity), reason: '', cost: String(b.costPerUnit), code: '', expiry: '' }); }}>Corriger</button></td>
              </tr>
            ))}
            {it.batches.length === 0 && <tr><td colSpan={7} className="p-4 text-gray-400">Aucun stock. Enregistre une réception (goods in) ou ajuste le stock.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="bg-white rounded-xl shadow">
        <h2 className="font-semibold p-4 border-b">Historique des mouvements</h2>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-gray-500"><th className="p-3">Date</th><th>Type</th><th>Variation</th><th>Raison</th></tr></thead>
          <tbody>
            {it.movements.map((m: any) => (
              <tr key={m.id} className="border-b last\:border-0"><td className="p-3">{new Date(m.createdAt).toLocaleString('fr-FR')}</td><td>{KIND[m.kind] ?? m.kind}</td>
                <td className={m.delta < 0 ? 'text-[#c0392b]' : 'text-[#4a7c3f]'}>{m.delta > 0 ? '+' : ''}{fmtQty(m.delta)} {it.unit}</td><td>{m.reason ?? '—'}{m.brewBatchId && <a href={`/brew-sheet/${m.brewBatchId}`} className="underline ml-2 text-xs">voir le brassin</a>}</td></tr>
            ))}
            {it.movements.length === 0 && <tr><td colSpan={4} className="p-4 text-gray-400">Aucun mouvement.</td></tr>}
          </tbody>
        </table>
      </section>

      {adj && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">{adj.mode === 'batch' ? 'Corriger le lot' : 'Ajuster le stock'}</h3><button onClick={() => setAdj(null)}>✕</button></div>
            {adj.mode !== 'batch' && (
              <div className="flex gap-4"><label><input type="radio" checked={adj.mode === 'add'} onChange={() => setAdj({ ...adj, mode: 'add' })} /> Ajouter</label><label><input type="radio" checked={adj.mode === 'remove'} onChange={() => setAdj({ ...adj, mode: 'remove' })} /> Retirer (FIFO)</label></div>
            )}
            <label>{adj.mode === 'batch' ? 'Nouvelle quantité' : 'Quantité'} ({it.unit})<input className={inp} inputMode="decimal" value={adj.qty} onChange={(e) => setAdj({ ...adj, qty: e.target.value })} /></label>
            {adj.mode !== 'remove' && <label>Coût unitaire (€)<input className={inp} inputMode="decimal" value={adj.cost} onChange={(e) => setAdj({ ...adj, cost: e.target.value })} placeholder={String(it.costPerUnit)} /></label>}
            {adj.mode === 'add' && (<div className="grid grid-cols-2 gap-2">
              <label>Code de lot<input className={inp} value={adj.code} onChange={(e) => setAdj({ ...adj, code: e.target.value })} /></label>
              <label>Péremption<input type="date" className={inp} value={adj.expiry} onChange={(e) => setAdj({ ...adj, expiry: e.target.value })} /></label></div>)}
            <label>Raison du changement *<input className={inp} value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} placeholder="ex. Inventaire, perte, prêt à une autre brasserie" /></label>
            {error && <p className="text-xs text-[#c0392b]">{error}</p>}
            <div className="flex gap-2 pt-2"><button onClick={submitAdj} className="bg-denim text-white rounded px-4 py-2">Enregistrer</button><button onClick={() => setAdj(null)} className="underline">Annuler</button></div>
          </div>
        </div>
      )}

      {ed && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">Modifier le stock item</h3><button onClick={() => setEd(null)}>✕</button></div>
            <label>Nom *<input className={inp} value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} /></label>
            <div className="grid grid-cols-3 gap-2">
              <label>Type<select className={inp} value={ed.type} onChange={(e) => setEd({ ...ed, type: e.target.value })}>{Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
              <label>Sous-type<select className={inp} value={ed.subType} onChange={(e) => setEd({ ...ed, subType: e.target.value })}><option value="">—</option>{Object.entries(SUBTYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
              <label>Unité<select className={inp} value={ed.unit} onChange={(e) => setEd({ ...ed, unit: e.target.value })}>{STOCK_UNITS.map((u) => <option key={u}>{u}</option>)}</select></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label>Coût actuel / unité (€)<input className={inp} inputMode="decimal" value={ed.costPerUnit} onChange={(e) => setEd({ ...ed, costPerUnit: e.target.value })} /></label>
              <label>Seuil de réappro<input className={inp} inputMode="decimal" value={ed.reorderLevel} onChange={(e) => setEd({ ...ed, reorderLevel: e.target.value })} /></label>
              <label>Fournisseur<select className={inp} value={ed.supplierId} onChange={(e) => setEd({ ...ed, supplierId: e.target.value })}><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <label>SKU<input className={inp} value={ed.sku} onChange={(e) => setEd({ ...ed, sku: e.target.value })} /></label>
            </div>
            <label className="block"><input type="checkbox" checked={ed.batchTracked} onChange={(e) => setEd({ ...ed, batchTracked: e.target.checked })} /> Suivi par lot</label>
            <label>Notes<textarea className={inp} rows={2} value={ed.notes} onChange={(e) => setEd({ ...ed, notes: e.target.value })} /></label>
            <p className="text-xs text-gray-400">Changer l'unité ne convertit pas les quantités déjà en stock.</p>
            {error && <p className="text-xs text-[#c0392b]">{error}</p>}
            <div className="flex gap-2 pt-2"><button onClick={saveEdit} className="bg-denim text-white rounded px-4 py-2">Enregistrer</button><button onClick={() => setEd(null)} className="underline">Annuler</button></div>
          </div>
        </div>
      )}
    </main>
  );
}
