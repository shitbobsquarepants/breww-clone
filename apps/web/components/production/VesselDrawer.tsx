'use client';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

type Props = { vessel: { id: string; name: string; type: string }; batch?: { id: string; name: string }; onClose: () => void };

export default function VesselDrawer({ vessel, batch, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  const system = vessel.type === 'mash_tun' || vessel.type === 'brew_kettle';
  const BTN = 'block bg-gray-200 rounded px-4 py-3 text-center';

  return (
    <dialog ref={ref} onClose={onClose} aria-label={vessel.name} onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="fixed right-0 left-auto top-0 m-0 h-full max-h-full w-full max-w-md p-0 text-sm backdrop:bg-black/40">
      <div className="p-6 space-y-4">
        <div className="flex items-center border-b pb-3">
          <h2 className="text-lg font-semibold mr-auto">{vessel.name}</h2>
          <button aria-label="Fermer" className="text-xl" onClick={() => ref.current?.close()}>✕</button>
        </div>
        <p className="bg-gray-100 rounded p-4">
          {batch ? <>Contient <Link className="underline" href={`/brew-sheet/${batch.id}`}>{batch.name}</Link></> : `${system ? 'Ce système de brassage' : 'Cette cuve'} est vide pour le moment.`}
        </p>
        <div className="border rounded p-4 space-y-1">
          <h3 className="font-semibold mb-2">Actions suggérées</h3>
          <Link href={`/production/equipment/${vessel.id}`} className={BTN}>Voir / gérer {system ? 'le système de brassage' : 'la cuve'}</Link>
          <Link href="/production?tab=cleaning" className={BTN}>Nettoyage & maintenance</Link>
          {batch && <Link href="/production/volume" className={BTN}>Ajouter ou retirer du volume</Link>}
        </div>
      </div>
    </dialog>
  );
}
