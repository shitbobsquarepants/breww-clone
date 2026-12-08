'use client';
import { useEffect, useState } from 'react';
import StockNav from '@/components/StockNav';
import { STOCK_UNITS, StockItemLite } from '@/lib/recipe';
import { SUBTYPE_LABEL, TYPE_LABEL, api, fmtMoney, fmtQty } from '@/lib/stock';

type NI = { name: string; type: string; subType: string; unit: string; batchTracked: boolean; reorderLevel: string; costPerUnit: string; sku: string; supplierId: string };
const empty: NI = { name: '', type: 'ingredient', subType: 'malt', unit: 'kg', batchTracked: false, reorderLevel: '', costPerUnit: '', sku: '', supplierId: '' };
const inp = 'border rounded p-2 text-sm w-full';

export default function StockItems() {
  const [items, setItems] = useState<StockItemLite[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [showObsolete, setShowObsolete] = useState(false);
  const [ni, setNi] = useState<NI | null>(null);
  const [error, setError] = useState('');

  async function load() {
    const [a, b] = await Promise.all([api<StockItemLite[]>('/inventory/stock-items'), api<any[]>('/inventory/suppliers')]);
    if (!a.ok) { setError(a.error); return; }
    setItems(a.data!); setSuppliers(b.data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function create() {
    if (!ni) return;
    setError('');
    const r = await api('/inventory/stock-items', { method: 'POST', body: { ...ni, subType: ni.type === 'ingredient' ? ni.subType : null, reorderLevel: ni.reorderLevel, costPerUnit: ni.costPerUnit || 0, supplierId: ni.supplierId || null } });
    if (!r.ok) { setError(r.error); return; }
    setNi(null); load();
  }

  const rows = items.filter((i) => (showObsolete || !i.obsolete) && (!type || i.type === type) && (!q.trim() || i.name.toLowerCase().includes(q.toLowerCase())));
  const low = (i: StockItemLite) => i.reorderLevel != null && i.onHand <= i.reorderLevel;
  const supName = (id: string | null) => suppliers.find((s) => s.id === id)?.name ?? '—';

  return (
    <main className="p-8 text-denim max-w-6xl">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl font-bold">Stock</h1>
        <button onClick={() => { setError(''); setNi({ ...empty }); }} className="bg-denim text-white rounded px-4 py-2 text-sm">+ Nouveau stock item</button>
      </div>
      <StockNav />
      {error && !ni && <p className="text-red-600 text-sm mb-3">{error}</p>}
      <div className="flex gap-3 items-center mb-3 text-sm flex-wrap">
        <input className="border rounded p-2 w-64 bg-white" placeholder="Rechercher" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="border rounded p-2 bg-white" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Tous les types</option>{Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <label><input type="checkbox" checked={showObsolete} onChange={(e) => setShowObsolete(e.target.checked)} /> Afficher les obsolètes</label>
        <span className="ml-auto text-gray-500">{rows.length} item(s)</span>
      </div>
      <section className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-gray-500"><th className="p-3">Nom</th><th>Type</th><th>En stock</th><th>Réappro</th><th>Coût unitaire</th><th>Valeur</th><th>Fournisseur</th></tr></thead>
          <tbody>
            {rows.map((i) => (
              <tr key={i.id} className="border-b last\:border-0 hover\:bg-blue-50">
                <td className="p-3 font-medium"><a href={`/stock/${i.id}`} className="underline">{i.name}</a>{i.obsolete && <span className="ml-2 text-xs bg-[#d08a14] text-white rounded px-2 py-0.5">Obsolète</span>}</td>
                <td>{TYPE_LABEL[i.type] ?? i.type}{i.subType ? ` · ${SUBTYPE_LABEL[i.subType] ?? i.subType}` : ''}</td>
                <td className={low(i) ? 'text-[#c0392b] font-semibold' : ''}>{fmtQty(i.onHand)} {i.unit}{low(i) && ' ⚠'}</td>
                <td>{i.reorderLevel != null ? `${fmtQty(i.reorderLevel)} ${i.unit}` : '—'}</td>
                <td>{fmtMoney(i.costPerUnit)}/{i.unit}</td>
                <td>{fmtMoney(i.onHand * i.costPerUnit)}</td>
                <td>{supName(i.supplierId)}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={7} className="p-4 text-gray-400">Aucun stock item. Crée-en un, puis enregistre une réception pour alimenter le stock.</td></tr>}
          </tbody>
        </table>
      </section>

      {ni && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-lg p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">Nouveau stock item</h3><button onClick={() => setNi(null)}>✕</button></div>
            <label>Nom *<input className={inp} value={ni.name} onChange={(e) => setNi({ ...ni, name: e.target.value })} placeholder="ex. Maris Otter" /></label>
            <div className="grid grid-cols-2 gap-2">
              <label>Type<select className={inp} value={ni.type} onChange={(e) => setNi({ ...ni, type: e.target.value })}>{Object.entries(TYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
              {ni.type === 'ingredient' && <label>Sous-type<select className={inp} value={ni.subType} onChange={(e) => setNi({ ...ni, subType: e.target.value })}>{Object.entries(SUBTYPE_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <label>Unité *<select className={inp} value={ni.unit} onChange={(e) => setNi({ ...ni, unit: e.target.value })}>{STOCK_UNITS.map((u) => <option key={u}>{u}</option>)}</select></label>
              <label>Coût / unité (€)<input className={inp} inputMode="decimal" value={ni.costPerUnit} onChange={(e) => setNi({ ...ni, costPerUnit: e.target.value })} /></label>
              <label>Seuil de réappro<input className={inp} inputMode="decimal" value={ni.reorderLevel} onChange={(e) => setNi({ ...ni, reorderLevel: e.target.value })} /></label>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <label>Fournisseur<select className={inp} value={ni.supplierId} onChange={(e) => setNi({ ...ni, supplierId: e.target.value })}><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <label>SKU<input className={inp} value={ni.sku} onChange={(e) => setNi({ ...ni, sku: e.target.value })} /></label>
            </div>
            <label className="block"><input type="checkbox" checked={ni.batchTracked} onChange={(e) => setNi({ ...ni, batchTracked: e.target.checked })} /> Suivi par lot (code de lot obligatoire à la réception)</label>
            {error && <p className="text-xs text-[#c0392b]">{error}</p>}
            <div className="flex gap-2 pt-2"><button onClick={create} className="bg-denim text-white rounded px-4 py-2">Créer</button><button onClick={() => setNi(null)} className="underline">Annuler</button></div>
          </div>
        </div>
      )}
    </main>
  );
}
