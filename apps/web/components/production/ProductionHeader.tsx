import Link from 'next/link';

const BTN = 'bg-gray-200 rounded px-4 py-2 cursor-pointer list-none';

function Menu({ label, className, items }: { label: string; className: string; items: [string, string][] }) {
  return (
    <details className="relative">
      <summary className={className}>{label} ▾</summary>
      <div className="absolute right-0 mt-1 w-52 bg-white shadow rounded border z-10">
        {items.map(([text, href]) => <Link key={text} href={href} className="block px-4 py-2 hover:bg-gray-100">{text}</Link>)}
      </div>
    </details>
  );
}

export default function ProductionHeader() {
  return (
    <header className="flex flex-wrap items-center gap-2 mb-6 text-sm">
      <div className="mr-auto">
        <h1 className="text-2xl font-bold">Production</h1>
        <p className="text-gray-500"><Link href="/dashboard">Tableau de bord</Link> › Production</p>
      </div>
      <Menu label="+ Ajouter" className="bg-[#16b364] text-white rounded px-4 py-2 cursor-pointer list-none" items={[['Brassin', '/brew-sheet'], ['Recette', '/recipes'], ['Relevé', '/production?tab=readings']]} />
      <Link href="/brew-sheet" className={BTN}>Planning des brassins</Link>
      <Menu label="Vue" className={BTN} items={[['Vue d’ensemble', '/production?tab=overview'], ['Cuves & brassins', '/production?tab=batches'], ['Alertes', '/production?tab=alerts']]} />
      <Menu label="Actions" className={BTN} items={[['Transférer', '/production?tab=transfers'], ['Conditionner', '/production?tab=packaging'], ['Nettoyage', '/production?tab=cleaning']]} />
    </header>
  );
}
