'use client';
import { usePathname } from 'next/navigation';

const tabs: [string, string][] = [['Stock items', '/stock'], ['Réceptions (goods in)', '/stock/receipts'], ['Fournisseurs et emplacements', '/stock/suppliers']];

export default function StockNav() {
  const path = usePathname();
  const active = (href: string) => (href === '/stock' ? path === '/stock' || /^\/stock\/(?!receipts|suppliers)/.test(path) : path.startsWith(href));
  return (
    <div className="flex gap-2 mb-6 text-sm flex-wrap">
      {tabs.map(([l, h]) => <a key={h} href={h} className={`rounded px-3 py-2 ${active(h) ? 'bg-denim text-white' : 'border bg-white'}`}>{l}</a>)}
    </div>
  );
}
