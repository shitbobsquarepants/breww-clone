'use client';
import Link from 'next/link';

const BTN = 'bg-gray-200 rounded px-4 py-2 cursor-pointer list-none';

// [libellé, lien] ; sans lien, la fonction n'existe pas encore ; null = séparateur
type Item = [string, string?] | null;

const VIEW: Item[] = [
  ['Tâches de production'], ['Brassins de bière', '/production?tab=batches'], ['Bières', '/recipes'], ['Recettes', '/recipes'], null,
  ['Cuves', '/production?tab=vessels'], ['Tous les équipements'], ['Nettoyage & maintenance', '/production?tab=cleaning'], ['Résumé des actions sur les brassins'], null,
  ['Palettes'], ['Contrats houblon'], ['Brasseurs à façon'], ['Conditionneurs tiers'], ['Conditionnements externes'], null,
  ['Lots de levure / ingrédients'], ['Brassins de service'], ['Libérations d’enfûtage différées'], null,
  ['Réglages de production', '/recipes/settings'],
];

const ACTIONS: Item[] = [
  ['Nouveau brassin', '/brew-sheet'], ['Vérification du stock avant brassage'], null,
  ['Conditionner', '/production?tab=packaging'], ['Envoyer en conditionnement externe'], ['Réceptionner un conditionnement externe'], null,
  ['Transférer', '/production?tab=transfers'], ['Vider une cuve'], ['Ajouter ou retirer du volume', '/production/volume'], ['Déplacer des cuves transportables'], null,
  ['Extraire levure / ingrédient d’une cuve'], null,
  ['Modifier le plan au sol'],
];

function Menu({ label, className, items }: { label: string; className: string; items: Item[] }) {
  return (
    <details className="relative">
      <summary className={className}>{label} ▾</summary>
      <div className="absolute right-0 mt-1 w-80 max-h-[70vh] overflow-y-auto bg-white shadow-lg rounded border z-20">
        {items.map((item, i) => {
          if (!item) return <hr key={i} />;
          const [text, href] = item;
          return href
            ? <Link key={text} href={href} className="block px-4 py-2 hover:bg-gray-100">{text}</Link>
            : <span key={text} aria-disabled className="flex justify-between px-4 py-2 text-gray-400">{text}<small>bientôt</small></span>;
        })}
      </div>
    </details>
  );
}

export default function ProductionHeader() {
  return (
    <header className="flex flex-wrap items-center gap-2 mb-6 text-sm border-b pb-4">
      <div className="mr-auto">
        <h1 className="text-2xl font-bold">Production</h1>
        <p className="text-gray-500"><Link href="/dashboard">Tableau de bord</Link> › Production</p>
      </div>
      <Menu label="+ Ajouter" className="bg-[#16b364] text-white rounded px-4 py-2 cursor-pointer list-none" items={[['Brassin', '/brew-sheet'], ['Recette', '/recipes'], ['Relevé', '/production?tab=readings']]} />
      <Link href="/production/schedule" className={BTN}>Planning des brassins</Link>
      <Menu label="Vue" className={BTN} items={VIEW} />
      <Menu label="Actions" className={BTN} items={ACTIONS} />
    </header>
  );
}
