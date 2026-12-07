'use client';
import { useEffect, useState } from 'react';

const API = 'http://localhost:3001/api/v1';

export default function Dashboard() {
  const [vat, setVat] = useState<any>(null);
  const [lots, setLots] = useState<any>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) { window.location.href = '/login'; return; }
    const h = { Authorization: `Bearer ${token}` };
    Promise.all([
      fetch(`${API}/finance/tax-rates/calculate?amount=100&countryCode=FR`, { headers: h }),
      fetch(`${API}/finance/batch-cost`, { headers: h }),
    ])
      .then(async ([a, b]) => {
        if (a.status === 401) { window.location.href = '/login'; return; }
        setVat(await a.json());
        setLots(await b.json());
      })
      .catch(() => setError('API injoignable'));
  }, []);

  return (
    <main style={{ maxWidth: 700, margin: '40px auto' }}>
      <h1>Tableau de bord</h1>
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      <h2>TVA (100 € HT, France)</h2>
      <pre>{vat ? JSON.stringify(vat, null, 2) : '...'}</pre>
      <h2>Lots</h2>
      <pre>{lots ? JSON.stringify(lots, null, 2) : '...'}</pre>
    </main>
  );
}
