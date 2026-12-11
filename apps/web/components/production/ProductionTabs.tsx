import Link from 'next/link';

export const TABS = ['Vue d\'ensemble', 'Cuves & brassins', 'Brassage', 'Relevés', 'Transferts', 'Conditionnements', 'CIP & maintenance', 'Alertes'];
export const TAB_KEYS = ['overview', 'batches', 'brewing', 'readings', 'transfers', 'packaging', 'cleaning', 'alerts', 'vessels'];

export default function ProductionTabs({ active, alertCount }: { active: string; alertCount: number }) {
  return (
    <>
      {TABS.map((t, i) => (
        <Link key={t} href={`/production?tab=${TAB_KEYS[i]}`} scroll={false} role="tab" aria-selected={active === t}
          className={`pb-3 whitespace-nowrap ${active === t ? 'border-b-2 border-denim font-semibold' : 'text-gray-500'}`}>
          {t}
          {t === 'Alertes' && alertCount > 0 && (
            <span className="ml-2 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-bold">{alertCount}</span>
          )}
        </Link>
      ))}
    </>
  );
}

