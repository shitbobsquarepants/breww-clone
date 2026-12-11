'use client';

import { useState, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

import { API } from '@/lib/api';

type Vessel = {
  id: string;
  name: string;
  type: 'mash_tun' | 'brew_kettle' | 'fermenter' | 'brite_tank' | 'storage';
  capacity: number;
  capacityUnit: 'L' | 'hl';
  status: 'available' | 'occupied' | 'cleaning' | 'maintenance';
};

type VesselStatus = [string, string];

const VESSEL_STATUS: Record<string, VesselStatus> = {
  available: ['Libre', 'bg-gray-400'],
  occupied: ['Occupée', 'bg-[#4a7c3f]'],
  cleaning: ['Nettoyage', 'bg-[#d08a14]'],
  maintenance: ['Maintenance', 'bg-[#c0392b]'],
};

const VesselTypes = [
  { label: 'Système de brassage', value: 'mash_tun' },
  { label: 'Cuve de brassage', value: 'brew_kettle' },
  { label: 'Fermenteur', value: 'fermenter' },
  { label: 'Cuve primaire', value: 'brite_tank' },
  { label: 'Cuve de stockage', value: 'storage' },
];

export default function VesselPage() {
  const [vessels, setVessels] = useState<Vessel[]>([]);
  const [error, setError] = useState('');
  const [showNewVessel, setShowNewVessel] = useState(false);
  const [openViewDialog, setOpenViewDialog] = useState(false);
  const [filter, setFilter] = useState('all');

  const headers = () => ({ 'Content-Type': 'application/json', Authorization: `Bearer ${sessionStorage.getItem('token')}` });

  useEffect(() => {
    fetch(`${API}/production/vessels`, { headers: headers() })
      .then((res) => res.json())
      .then(setVessels)
      .catch(() => setError('API injoignable'));
  }, []);

  const handleNewVessel = async () => {
    const vessel: Vessel = {
      id: uuidv4(),
      name: '',
      type: 'fermenter' as const,
      capacity: 1000,
      capacityUnit: 'L',
      status: 'available',
    };
    setVessels((prev) => [...prev, vessel]);
    setShowNewVessel(false);
  };

  const viewOptions = [
    { label: 'Statuts', onSelect: () => setOpenViewDialog(true) },
    { label: 'Groupes', onSelect: () => setOpenViewDialog(true) },
    { label: 'Plans', onSelect: () => setOpenViewDialog(true) },
  ];

  return (
    <div className="p-8 text-denim">
      <h1 className="text-2xl font-bold mb-6">Gestion des cuves</h1>
      
      {/* Bouton Nouvelle cuve */}
      <div className="mb-6">
        <button 
          onClick={() => setShowNewVessel(true)} 
          className="bg-denim text-white rounded px-4 py-2 text-sm hover:bg-denim/90"
        >
          Nouvelle cuve
        </button>
        {showNewVessel && (
          <div className="mt-3 p-4 bg-white rounded border p-3">
            <h2 className="text-lg font-semibold">Nouvelle cuve</h2>
            <p className="text-sm text-gray-500">Fonctionnalité en cours de développement</p>
            <button onClick={() => setShowNewVessel(false)} className="mt-2 bg-gray-200 rounded px-3 py-1 text-sm">Annuler</button>
          </div>
        )}
      </div>

      {/* Tableau des cuves */}
      <div className="overflow-x-auto bg-white rounded-lg shadow p-6">
        <table className="w-full text-sm text-left">
          <thead>
            <tr>
              <th className="py-2">Nom</th>
              <th className="py-2">Type</th>
              <th className="py-2">Capacité</th>
              <th className="py-2">Statut</th>
              <th className="py-2 actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {vessels.map((vessel) => (
              <tr key={vessel.id} className="border-b last:border-0">
                <td className="py-2 font-medium">{vessel.name}</td>
                <td className="py-2">
                  <span className="text-xs font-medium">{VesselTypes.find((t) => t.value === vessel.type)?.label}</span>
                </td>
                <td className="py-2">{vessel.capacity} {vessel.capacityUnit}</td>
                <td className="py-2">
                  <span 
                    className={`px-2 py-1 rounded-full text-xs font-semibold ${VESSEL_STATUS[vessel.status][1]} ${VESSEL_STATUS[vessel.status][0].toLowerCase()}`}
                  >
                    {VESSEL_STATUS[vessel.status][0]}
                  </span>
                </td>
                <td className="py-2 actions">
                  <button className="mr-1 text-xs text-blue-600 hover:underline">Modifier</button>
                  <button className="ml-1 text-xs text-red-600 hover:underline">Supprimer</button>
                </td>
              </tr>
            ))}
            {vessels.length === 0 && <tr><td colSpan={5} className="py-4 text-gray-500">Aucune cuve.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Dialogue View */}
      {openViewDialog && (
        <div className="fixed inset-0 bg-black/40 backdrop:bg-black/40 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-xl font-bold mb-6">Vue détaillée</h2>
            <div className="grid grid-cols-2 gap-4 mb-6">
              <div>
                <h3 className="font-medium">Statuts</h3>
                <p className="text-sm text-gray-500">Cette option affiche le statut de chaque cuve (Libre, Occupée, Nettoyage, Maintenance)</p>
              </div>
              <div>
                <h3 className="font-medium">Groupes</h3>
                <p className="text-sm text-gray-500">Cette option groupe les cuves par type (systèmes de brassage, primaires, secondaires)</p>
              </div>
            </div>
            <button 
              onClick={() => setOpenViewDialog(false)} 
              className="w-full bg-denim text-white rounded px-4 py-2 text-sm font-semibold hover:bg-denim/90"
            >
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}