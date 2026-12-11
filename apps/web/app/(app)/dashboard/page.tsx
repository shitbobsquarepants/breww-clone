'use client';
import { useEffect, useState } from 'react';

import { API } from '@/lib/api';

type Lot = { lotId: string; totalCost: number; totalQuantity: number; costPerUnit: number | null };

const eur = (n: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(n);

export default function Dashboard() {
  const [vat, setVat] = useState<any>(null);
  const [lots, setLots] = useState<{ lotCount: number; overallAverageCost: number; lots: Lot[] } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) { window.location.href = '/login'; return; }
    const h = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API}/finance/tax-rates/calculate?amount=100&countryCode=FR`, { headers: h }),
      fetch(`${API}/finance/batch-costs`, { headers: h }),
    ])
      .then(async ([a, b]) => {
        if (a.status === 401) { window.location.href = '/login'; return; }
        setVat(await a.json());
        setLots(await b.json());
      })
      .catch(() => setError('API injoignable'));
  }, []);

  const logout = () => { sessionStorage.removeItem('token'); window.location.href = '/login'; };

  return (
    <main className="min-h-screen bg-cream text-denim p-8">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-bold">Tableau de bord</h1>
          <button onClick={logout} className="text-sm underline">Déconnexion</button>
        </header>
        {error && <p className="text-red-600 mb-4">{error}</p>}

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card label="TVA sur 100 € HT" value={vat ? eur(vat.vatAmount) : '…'} />
          <Card label="Total TTC" value={vat ? eur(vat.totalWithVat) : '…'} />
          <Card label="Coût moyen / unité" value={lots ? eur(lots.overallAverageCost) : '…'} />
        </section>

        <section className="bg-white rounded-xl shadow p-6">
          <h2 className="text-xl font-semibold mb-4">Lots ({lots?.lotCount ?? 0})</h2>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="py-2">Lot</th>
                <th>Coût total</th>
                <th>Quantité</th>
                <th>Coût / unité</th>
              </tr>
            </thead>
            <tbody>
              {(Array.isArray(lots) ? lots : (lots?.lots ?? [])).map((l) => (
                <tr key={(l.lotId ?? l.batchId ?? "—")} className="border-b last:border-0">
                  <td className="py-2 font-medium">{l.lotId}</td>
                  <td>{eur(l.totalCost)}</td>
                  <td>{l.totalQuantity}</td>
                  <td>{l.costPerUnit != null ? eur(l.costPerUnit) : '-'}</td>
                </tr>
              ))}
              {((lots ? (Array.isArray(lots) ? lots : lots.lots) : [])).length === 0 && (
                <tr><td colSpan={4} className="py-4 text-gray-500">Aucun lot enregistré.</td></tr>
              )}
            </tbody>
          </table>
        </section>
      </div>
    </main>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl shadow p-5">
      <p className="text-sm text-gray-500">{label}</p>
      <p className="text-2xl font-bold mt-1">{value}</p>
    </div>
  );
}
