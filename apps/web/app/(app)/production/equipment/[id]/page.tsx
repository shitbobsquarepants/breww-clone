'use client';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { API } from '@/lib/api';

type Sub = { name: string; capacity: number };
type Vessel = { id: string; name: string; capacityUnit: string; subVessels?: Sub[] };

const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });
const BTN = 'bg-gray-200 rounded px-3 py-2';

export default function Equipment() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [vessel, setVessel] = useState<Vessel | null>(null);
  const [error, setError] = useState('');
  const [url, setUrl] = useState('');

  useEffect(() => {
    setUrl(window.location.href);
    fetch(`${API}/production/vessels`, { headers: headers() })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((list: Vessel[]) => { const v = list.find((x) => x.id === id); if (v) setVessel(v); else setError('Équipement introuvable'); })
      .catch(() => setError('Équipement indisponible'));
  }, [id]);

  async function send(method: 'PATCH' | 'DELETE', body?: object) {
    const res = await fetch(`${API}/production/vessels/${id}`, { method, headers: headers(), body: body && JSON.stringify(body) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    if (!res?.ok) { setError(String(data?.message ?? 'Envoi impossible')); return; }
    setError('');
    if (method === 'DELETE') router.push('/production'); else setVessel(data);
  }

  if (!vessel) return <main className="p-8 text-sm">{error || 'Chargement…'}</main>;
  const subs = vessel.subVessels ?? [];
  const save = (list: Sub[]) => send('PATCH', { subVessels: list });

  function edit(i: number) {
    const old = subs[i];
    const name = window.prompt('Nom de la cuve', old?.name ?? '');
    if (!name) return;
    const capacity = Number(window.prompt(`Capacité (${vessel!.capacityUnit})`, String(old?.capacity ?? ''))?.replace(',', '.'));
    if (!(capacity > 0)) { setError('Capacité invalide'); return; }
    save(old ? subs.map((s, j) => (j === i ? { name, capacity } : s)) : [...subs, { name, capacity }]);
  }

  function move(i: number, way: number) {
    const list = [...subs];
    [list[i], list[i + way]] = [list[i + way], list[i]];
    save(list);
  }

  return (
    <main className="p-8 text-sm">
      <div className="flex flex-wrap items-center gap-2 mb-4 print:hidden">
        <p className="text-gray-500 mr-auto"><Link href="/dashboard">Tableau de bord</Link> › <Link href="/production">Production</Link> › {vessel.name}</p>
        <button className={BTN} onClick={() => window.print()}>Imprimer l’étiquette</button>
        <Link href="/production?tab=cleaning" className={BTN}>Nettoyage & maintenance</Link>
        <button className={BTN} onClick={() => { const name = window.prompt('Nom de l’équipement', vessel.name); if (name) send('PATCH', { name }); }}>Modifier</button>
        <button className="bg-red-500 text-white rounded px-3 py-2" onClick={() => window.confirm(`Supprimer « ${vessel.name} » ?`) && send('DELETE')}>Supprimer</button>
      </div>
      <h1 className="text-xl mb-3">Système de brassage <b>{vessel.name}</b></h1>
      {error && <p className="text-red-600 mb-2">{error}</p>}
      <section className="bg-white border rounded p-4 mb-4">
        <div className="flex items-center mb-2">
          <h2 className="font-semibold mr-auto">Cuves de brassage</h2>
          <button className="bg-[#16b364] text-white rounded px-3 py-2 print:hidden" onClick={() => edit(subs.length)}>+ Ajouter une cuve</button>
        </div>
        <table className="w-full text-left">
          <thead><tr className="border-b"><th className="w-24">Ordre</th><th>Nom</th><th>Capacité</th><th className="text-right">Actions</th></tr></thead>
          <tbody>
            {subs.map((s, i) => (
              <tr key={i} className="border-b">
                <td className="py-2">
                  <button className={BTN} aria-label="Monter" disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button className={BTN} aria-label="Descendre" disabled={i === subs.length - 1} onClick={() => move(i, 1)}>↓</button>
                </td>
                <td>{s.name}</td>
                <td>{s.capacity} {vessel.capacityUnit}</td>
                <td className="text-right">
                  <button className={BTN} onClick={() => edit(i)}>Modifier</button>
                  <button className="bg-red-500 text-white rounded px-3 py-2 ml-1" onClick={() => window.confirm(`Supprimer « ${s.name} » ?`) && save(subs.filter((_, j) => j !== i))}>Supprimer</button>
                </td>
              </tr>
            ))}
            {subs.length === 0 && <tr><td colSpan={4} className="py-3 text-gray-400">Aucune cuve.</td></tr>}
          </tbody>
        </table>
      </section>
      <section className="bg-white border rounded p-4 w-72">
        <h2 className="font-semibold mb-3">QR code d’accès rapide</h2>
        {url && <QRCodeSVG value={url} size={200} />}
      </section>
    </main>
  );
}
