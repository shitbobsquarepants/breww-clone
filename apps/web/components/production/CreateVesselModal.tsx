'use client';

import { useState, useRef, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';

import { API } from '@/lib/api';

type VesselType = 'mash_tun' | 'brew_kettle' | 'fermenter' | 'brite_tank' | 'storage';

interface CreateVesselModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (vessel: { id: string; name: string; type: VesselType; capacity: number; capacityUnit: string }) => void;
}

export default function CreateVesselModal({ isOpen, onClose, onCreate }: CreateVesselModalProps) {
  const [name, setName] = useState('');
  const [type, setType] = useState<VesselType>('fermenter');
  const [capacity, setCapacity] = useState(1000);
  const [capacityUnit, setCapacityUnit] = useState('L');
  const [error, setError] = useState('');

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [isOpen]);

  const types: { label: string; value: VesselType }[] = [
    { label: 'Système de brassage', value: 'mash_tun' },
    { label: 'Cuve de brassage', value: 'brew_kettle' },
    { label: 'Fermenteur', value: 'fermenter' },
    { label: 'Cuve primaire', value: 'brite_tank' },
    { label: 'Cuve de stockage', value: 'storage' },
  ];

  const handleCreate = async () => {
    if (!name.trim()) {
      setError('Le nom est requis');
      return;
    }
    if (capacity <= 0) {
      setError('La capacité doit être supérieure à 0');
      return;
    }

    const vessel = {
      id: uuidv4(),
      name: name.trim(),
      type,
      capacity,
      capacityUnit,
      status: 'available',
    };

    try {
      const res = await fetch(`${API}/production/vessels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${sessionStorage.getItem('token')}`,
        },
        body: JSON.stringify(vessel),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.message || 'Erreur lors de la création de la cuve');
        return;
      }

      onCreate(vessel);
    } catch (err) {
      setError('Erreur de connexion au serveur');
    }
  };

  return (
    <dialog ref={dialogRef} aria-label="Créer une nouvelle cuve" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="p-6 space-y-4">
        <h2 className="text-lg font-semibold">Nouvelle cuve</h2>
        
        {error && <p className="text-red-600 text-sm">{error}</p>}
        
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm"
              placeholder="Ex: FV1"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as VesselType)}
              className="w-full border rounded px-3 py-2 text-sm"
            >
              {types.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Capacité *</label>
          <div className="grid grid-cols-2 gap-4">
            <input
              type="number"
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-full border rounded px-3 py-2 text-sm"
              min="1"
              required
            />
            <select
              value={capacityUnit}
              onChange={(e) => setCapacityUnit(e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm"
            >
              <option value="L">Litres</option>
              <option value="hl">Hectolitres</option>
            </select>
          </div>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border rounded text-sm text-gray-700 hover:bg-gray-50"
          >
            Annuler
          </button>
          <button
            type="button"
            onClick={handleCreate}
            disabled={!name.trim() || capacity <= 0}
            className="bg-denim text-white px-4 py-2 rounded text-sm font-semibold hover:bg-denim/90 disabled:opacity-50"
          >
            Créer
          </button>
        </div>
      </div>
    </dialog>
  );
}