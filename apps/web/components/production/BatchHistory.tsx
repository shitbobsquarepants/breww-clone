'use client';
import { useEffect, useState } from 'react';
import { API } from '@/lib/api';

type Event = { id: string; summary: string; occurredAt: string };

export default function BatchHistory({ batchId, refresh }: { batchId: string; refresh: unknown }) {
  const [events, setEvents] = useState<Event[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(`${API}/production/batches/${batchId}/events`, { headers: { Authorization: `Bearer ${sessionStorage.getItem('token')}` } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { setEvents(d); setError(false); })
      .catch(() => setError(true));
  }, [batchId, refresh]);

  return (
    <section className="bg-white rounded-xl shadow p-5 mt-6 text-sm">
      <h2 className="font-semibold mb-2">Historique</h2>
      {error ? <p className="text-red-600">Historique indisponible.</p>
        : !events ? <p>Chargement…</p>
        : events.length === 0 ? <p className="text-gray-500">Aucun événement.</p>
        : <ul>{events.map((e) => <li key={e.id}>{new Date(e.occurredAt).toLocaleString('fr-FR')} : {e.summary}</li>)}</ul>}
    </section>
  );
}
