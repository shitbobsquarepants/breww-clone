'use client';
import { useEffect, useState } from 'react';
import StockNav from '@/components/StockNav';
import { api } from '@/lib/stock';

const inp = 'border rounded p-2 text-sm w-full';
type SF = { id?: string; name: string; email: string; phone: string; notes: string };

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [locs, setLocs] = useState<any[]>([]);
  const [sf, setSf] = useState<SF | null>(null);
  const [loc, setLoc] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [a, b] = await Promise.all([api<any[]>('/inventory/suppliers'), api<any[]>('/inventory/locations')]);
    if (!a.ok) { setError(a.error); return; }
    setSuppliers(a.data!); setLocs(b.data ?? []);
  }
  useEffect(() => { load(); }, []);

  async function saveSupplier() {
    if (!sf) return;
    const body = { name: sf.name, email: sf.email, phone: sf.phone, notes: sf.notes };
    const r = sf.id ? await api(`/inventory/suppliers/${sf.id}`, { method: 'PATCH', body }) : await api('/inventory/suppliers', { method: 'POST', body });
    if (!r.ok) { setError(r.error); return; }
    setSf(null); setError(''); load();
  }
  async function addLoc() {
    if (!loc.trim()) return;
    const r = await api('/inventory/locations', { method: 'POST', body: { name: loc } });
    if (!r.ok) { setError(r.error); return; }
    setLoc(''); setError(''); load();
  }

  return (
    <main className="p-8 text-denim max-w-5xl">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl font-bold">Stock</h1>
        <button onClick={() => { setError(''); setSf({ name: '', email: '', phone: '', notes: '' }); }} className="bg-denim text-white rounded px-4 py-2 text-sm">+ Nouveau fournisseur</button>
      </div>
      <StockNav />
      {error && !sf && <p className="text-red-600 text-sm mb-3">{error}</p>}
      <section className="bg-white rounded-xl shadow mb-6">
        <h2 className="font-semibold p-4 border-b">Fournisseurs</h2>
        <table className="w-full text-left text-sm">
          <thead><tr className="border-b text-gray-500"><th className="p-3">Nom</th><th>Email</th><th>Téléphone</th><th>Notes</th><th /></tr></thead>
          <tbody>
            {suppliers.map((s) => (
              <tr key={s.id} className="border-b last:border-0"><td className="p-3 font-medium">{s.name}</td><td>{s.email ?? '—'}</td><td>{s.phone ?? '—'}</td><td className="text-gray-500">{s.notes ?? ''}</td>
                <td className="pr-3"><button className="underline text-xs" onClick={() => { setError(''); setSf({ id: s.id, name: s.name, email: s.email ?? '', phone: s.phone ?? '', notes: s.notes ?? '' }); }}>Modifier</button></td></tr>
            ))}
            {suppliers.length === 0 && <tr><td colSpan={5} className="p-4 text-gray-400">Aucun fournisseur.</td></tr>}
          </tbody>
        </table>
      </section>
      <section className="bg-white rounded-xl shadow p-4">
        <h2 className="font-semibold mb-3">Emplacements de stock</h2>
        <div className="flex gap-2 flex-wrap mb-3">{locs.map((l) => <span key={l.id} className="border rounded px-3 py-1 text-sm">{l.name}</span>)}{locs.length === 0 && <span className="text-sm text-gray-400">Aucun emplacement.</span>}</div>
        <div className="flex gap-2 max-w-sm"><input className={inp} placeholder="Nouvel emplacement (ex. Magasin, Chambre froide)" value={loc} onChange={(e) => setLoc(e.target.value)} /><button onClick={addLoc} className="bg-denim text-white rounded px-3 text-sm">Ajouter</button></div>
      </section>

      {sf && (
        <div className="fixed inset-0 bg-black/40 flex items-start justify-center overflow-y-auto p-8 z-50">
          <div className="bg-white rounded-xl w-full max-w-md p-6 space-y-3 text-sm">
            <div className="flex justify-between"><h3 className="text-lg font-semibold">{sf.id ? 'Modifier' : 'Nouveau'} fournisseur</h3><button onClick={() => setSf(null)}>✕</button></div>
            <label>Nom *<input className={inp} value={sf.name} onChange={(e) => setSf({ ...sf, name: e.target.value })} /></label>
            <label>Email<input className={inp} value={sf.email} onChange={(e) => setSf({ ...sf, email: e.target.value })} /></label>
            <label>Téléphone<input className={inp} value={sf.phone} onChange={(e) => setSf({ ...sf, phone: e.target.value })} /></label>
            <label>Notes<textarea className={inp} rows={2} value={sf.notes} onChange={(e) => setSf({ ...sf, notes: e.target.value })} /></label>
            {error && <p className="text-xs text-[#c0392b]">{error}</p>}
            <div className="flex gap-2 pt-2"><button onClick={saveSupplier} className="bg-denim text-white rounded px-4 py-2">Enregistrer</button><button onClick={() => setSf(null)} className="underline">Annuler</button></div>
          </div>
        </div>
      )}
    </main>
  );
}
