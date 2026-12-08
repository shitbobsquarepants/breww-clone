'use client';
import { useEffect, useState } from 'react';
import StockNav from '@/components/StockNav';
import { StockItemLite } from '@/lib/recipe';
import { api, fmtMoney, fmtQty } from '@/lib/stock';

type Line = { stockItemId: string; quantity: string; costPerUnit: string; batchCode: string; expiryDate: string };
const emptyLine = (): Line => ({ stockItemId: '', quantity: '', costPerUnit: '', batchCode: '', expiryDate: '' });
const inp = 'border rounded p-2 text-sm w-full';

export default function Receipts() {
  const [receipts, setReceipts] = useState<any[]>([]);
  const [items, setItems] = useState<StockItemLite[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [locs, setLocs] = useState<any[]>([]);
  const [form, setForm] = useState<{ reference: string; supplierId: string; locationId: string; receivedAt: string; notes: string; lines: Line[] } | null>(null);
  const [error, setError] = useState('');

  async function load() {
    const [a, b, c, d] = await Promise.all([api<any[]>('/inventory/receipts'), api<StockItemLite[]>('/inventory/stock-items'), api<any[]>('/inventory/suppliers'), api<any[]>('/inventory/locations')]);
    if (!a.ok) { setError(a.error); return; }
    setReceipts(a.data!); setItems(b.data ?? []); setSuppliers(c.data ?? []); setLocs(d.data ?? []);
  }
  useEffect(() => { load(); }, []);

  const item = (id: string) => items.find((i) => i.id === id);
  const setLine = (i: number, p: Partial<Line>) => form && setForm({ ...form, lines: form.lines.map((l, k) => (k === i ? { ...l, ...p } : l)) });

  async function submit() {
    if (!form) return;
    setError('');
    const lines = form.lines.filter((l) => l.stockItemId || l.quantity);
    if (!lines.length) { setError('Ajoute au moins une ligne'); return; }
    for (const l of lines) {
      const it = item(l.stockItemId);
      if (!it) { setError('Choisis un stock item sur chaque ligne'); return; }
      if (!(Number(l.quantity.replace(',', '.')) > 0)) { setError(`Quantité invalide pour ${it.name}`); return; }
      if (it.batchTracked && !l.batchCode.trim()) { setError(`Code de lot requis pour ${it.name}`); return; }
    }
    const r = await api('/inventory/receipts', { method: 'POST', body: { ...form, supplierId: form.supplierId || null, locationId: form.locationId || null, lines } });
    if (!r.ok) { setError(r.error); return; }
    setForm(null); load();
  }

  return (
    <main className="p-8 text-denim max-w-6xl">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl font-bold">Stock</h1>
        <button onClick={() => { setError(''); setForm({ reference: '', supplierId: '', locationId: '', receivedAt: new Date().toISOString().slice(0, 10), notes: '', lines: [emptyLine()] }); }} className="bg-denim text-white rounded px-4 py-2 text-sm">+ Nouvelle réception</button>
      </div>
      <StockNav />
      {error && !form && <p className="text-red-600 text-sm mb-3">{error}</p>}
      <section className="bg-white rounded-xl shadow overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-gray-500"><th className="p-3">Date</th><th>Référence</th><th>Fournisseur</th><th>Emplacement</th><th>Lignes</th><th>Total</th><th>Statut</th></tr></thead>
          <tbody>
            {receipts.map((r) => (
              <tr key={r.id} className="border-b last\:border-0 align-top">
                <td className="p-3">{r.receivedAt}</td><td>{r.reference ?? '—'}</td><td>{suppliers.find((s) => s.id === r.supplierId)?.name ?? '—'}</td><td>{locs.find((l) => l.id === r.locationId)?.name ?? '—'}</td>
                <td>{r.lines.map((l: any, i: number) => <div key={i}>{fmtQty(l.quantity)} {item(l.stockItemId)?.unit} · {item(l.stockItemId)?.name ?? '?'}{l.batchCode ? ` (${l.batchCode})` : ''}</div>)}</td>
                <td>{fmtMoney(r.totalCost)}</td><td><span className="bg-[#4a7c3f] text-white text-xs rounded px-2 py-0.5">Ajoutée au stock</span></td>
              </tr>
            ))}
            {receipts.length === 0 && <tr><td colSpan={7} className="p-4 text-gray-400">Aucune réception.</td></tr>}
          </tbody>
        </table>
      </section>

      {form && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-3xl p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">Nouvelle réception</h3><button onClick={() => setForm(null)}>✕</button></div>
            <div className="grid grid-cols-2 gap-3">
              <label>Référence (n° BL)<input className={inp} value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} /></label>
              <label>Date de réception<input type="date" className={inp} value={form.receivedAt} onChange={(e) => setForm({ ...form, receivedAt: e.target.value })} /></label>
              <label>Fournisseur<select className={inp} value={form.supplierId} onChange={(e) => setForm({ ...form, supplierId: e.target.value })}><option value="">—</option>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
              <label>Emplacement<select className={inp} value={form.locationId} onChange={(e) => setForm({ ...form, locationId: e.target.value })}><option value="">—</option>{locs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
            </div>
            <table className="w-full text-left"><thead><tr className="text-gray-500"><th>Stock item</th><th>Quantité</th><th>Coût / unité (€)</th><th>Lot</th><th>Péremption</th><th /></tr></thead>
              <tbody>{form.lines.map((l, i) => {
                const it = item(l.stockItemId);
                return (
                  <tr key={i}>
                    <td className="pr-2"><select className={inp} value={l.stockItemId} onChange={(e) => { const x = item(e.target.value); setLine(i, { stockItemId: e.target.value, costPerUnit: x ? String(x.costPerUnit) : '' }); }}>
                      <option value="">Choisir…</option>{items.filter((x) => !x.obsolete).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></td>
                    <td className="pr-2"><div className="flex items-center gap-1"><input className={inp} inputMode="decimal" value={l.quantity} onChange={(e) => setLine(i, { quantity: e.target.value })} /><span className="text-xs text-gray-500">{it?.unit}</span></div></td>
                    <td className="pr-2"><input className={inp} inputMode="decimal" value={l.costPerUnit} onChange={(e) => setLine(i, { costPerUnit: e.target.value })} /></td>
                    <td className="pr-2"><input className={inp} value={l.batchCode} placeholder={it?.batchTracked ? 'requis' : ''} onChange={(e) => setLine(i, { batchCode: e.target.value })} /></td>
                    <td className="pr-2"><input type="date" className={inp} value={l.expiryDate} onChange={(e) => setLine(i, { expiryDate: e.target.value })} /></td>
                    <td><button onClick={() => setForm({ ...form, lines: form.lines.filter((_, k) => k !== i) })} className="text-[#c0392b]">✕</button></td>
                  </tr>
                );
              })}</tbody></table>
            <button onClick={() => setForm({ ...form, lines: [...form.lines, emptyLine()] })} className="border rounded px-3 py-1">+ Ajouter une ligne</button>
            <label className="block">Notes<textarea className={inp} rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></label>
            {error && <p className="text-xs text-[#c0392b]">{error}</p>}
            <div className="flex gap-2 pt-2"><button onClick={submit} className="bg-denim text-white rounded px-4 py-2">Ajouter au stock</button><button onClick={() => setForm(null)} className="underline">Annuler</button></div>
          </div>
        </div>
      )}
    </main>
  );
}
