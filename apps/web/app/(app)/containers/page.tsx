'use client';

import { useState, useEffect } from 'react';
import { API } from '@/lib/api';

type Container = {
  id: string;
  name: string;
  type: string;
  capacity: number;
  capacityUnit: string;
  status: string;
  lastScannedAt: string | null;
};

export default function Containers() {
  const [containers, setContainers] = useState<Container[]>([]);
  const [error, setError] = useState('');

  const headers = () => ({
    'Content-Type': 'application/json',
    Authorization: 'Bearer ' + sessionStorage.getItem('token'),
  });

  async function load() {
    if (!sessionStorage.getItem('token')) {
      window.location.href = '/login';
      return;
    }
    try {
      const res = await fetch(API + '/containers', { headers: headers() });
      if (res.status === 401) {
        window.location.href = '/login';
        return;
      }
      const data = await res.json();
      setContainers(Array.isArray(data) ? data : []);
    } catch (e) {
      setError('Impossible de charger les conteneurs');
      console.error(e);
    }
  }

  async function handleScan(id: string) {
    try {
      await fetch(API + '/containers/' + id + '/scan', {
        method: 'POST',
        headers: headers(),
      });
      await load();
    } catch (e) {
      console.error(e);
    }
  }

  async function handleStatusChange(id: string, status: string) {
    try {
      await fetch(API + '/containers/' + id + '/status', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    load();
  }, []);

  if (!sessionStorage.getItem('token')) {
    return null;
  }

  return (
    <main className='p-6'>
      <div className='flex items-center justify-between mb-4'>
        <h1 className='text-2xl font-semibold'>Gestion des conteneurs</h1>
        <button onClick={load} className='bg-denim text-white rounded px-3 py-2 text-sm'>
          Actualiser
        </button>
      </div>
      {error && <p className='text-sm text-red-600 mb-4'>{error}</p>}
      <div className='overflow-x-auto'>
        <table className='min-w-full bg-white rounded-xl shadow overflow-hidden'>
          <thead>
            <tr className='border-b border-gray-200'>
              <th className='text-left text-sm font-medium text-gray-500 p-4'>Nom</th>
              <th className='text-left text-sm font-medium text-gray-500 p-4'>Type</th>
              <th className='text-left text-sm font-medium text-gray-500 p-4'>Capacité</th>
              <th className='text-left text-sm font-medium text-gray-500 p-4'>Statut</th>
              <th className='text-left text-sm font-medium text-gray-500 p-4'>Dernier relevé</th>
              <th className='text-left text-sm font-medium text-gray-500 p-4'>Actions</th>
            </tr>
          </thead>
          <tbody>
            {containers.map((c) => (
              <tr key={c.id} className='border-b border-gray-100 hover:bg-gray-50'>
                <td className='font-medium p-4'>{c.name}</td>
                <td className='p-4'>{c.type}</td>
                <td className='p-4'>{c.capacity} {c.capacityUnit}</td>
                <td className='p-4'>
                  <span
                    className={
                        c.status === 'available'
                        ? 'bg-gray-100 text-gray-800 text-xs font-medium rounded'
                        : c.status === 'in-use'
                        ? 'bg-blue-100 text-blue-800 text-xs font-medium rounded'
                        : 'bg-gray-100 text-gray-800 text-xs font-medium rounded'}
                    >
                      {c.status}
                    </span>
                </td>
                <td className='p-4'>{c.lastScannedAt ? new Date(c.lastScannedAt).toLocaleDateString() : 'Jamais'}</td>
                <td className='p-4'>
                  <button onClick={() => handleScan(c.id)} className='bg-yellow-500 text-black text-xs font-medium rounded px-2 py-1 hover:bg-yellow-600'>
                    Scanner
                  </button>
                  <button
                    onClick={() => handleStatusChange(c.id, 'available')}
                    className='bg-green-500 text-white text-xs font-medium rounded px-2 py-1 hover:bg-green-600'
                  >
                    Disponible
                  </button>
                  <button
                    onClick={() => handleStatusChange(c.id, 'maintenance')}
                    className='bg-orange-500 text-white text-xs font-medium rounded px-2 py-1 hover:bg-orange-600'
                  >
                    Maintenance
                  </button>
                  <button
                    onClick={() => handleStatusChange(c.id, 'cleaning')}
                    className='bg-blue-500 text-white text-xs font-medium rounded px-2 py-1 hover:bg-blue-600'
                  >
                    Nettoyage
                  </button>
                </td>
              </tr>
            ))}
            {containers.length === 0 && (
              <tr>
                <td colSpan={6} className='p-8 text-center text-gray-500'>
                  Aucun conteneur trouvé. Cliquez sur 'Actualiser'.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {error && <p className='mt-4 text-sm text-red-600'>{error}</p>}
    </main>
  );
}