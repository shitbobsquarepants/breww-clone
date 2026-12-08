'use client';
import { usePathname } from 'next/navigation';

const items = [
  ['Tableau de bord', '/dashboard'],
  ['Production', '/production'],
  ['Recettes', '/recipes'],
  ['Stock', '/stock'],
  ['Brassins', '/brew-sheet'],
];

export default function Sidebar() {
  const path = usePathname();
  const logout = () => { sessionStorage.removeItem('token'); window.location.href = '/login'; };
  return (
    <aside className="w-60 shrink-0 bg-[#1b2a41] text-white min-h-screen flex flex-col p-4">
      <div className="text-2xl font-light tracking-widest mb-8 px-2">BREWERY</div>
      <nav className="flex-1 space-y-1">
        {items.map(([label, href]) => (
          <a key={href} href={href}
            className={`block rounded px-3 py-2 text-sm ${path.startsWith(href) ? 'bg-[#2c4a6e] font-medium' : 'text-white/70 hover:bg-white/10'}`}>
            {label}
          </a>
        ))}
      </nav>
      <button onClick={logout} className="text-left text-sm text-white/60 px-3 py-2 hover:text-white">Déconnexion</button>
    </aside>
  );
}
