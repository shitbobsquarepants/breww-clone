'use client';

import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LogOutIcon, HomeIcon, SearchIcon, PlusIcon, BellIcon, GlobeIcon, UserIcon } from 'lucide-react';

export default function Navbar() {
  const pathname = usePathname();

  // Ne pas afficher la navbar sur la page de connexion
  if (pathname === '/login') return null;
  const searchParams = useSearchParams();
  const [query, setQuery] = useState<string>('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [locale, setLocale] = useState<'fr' | 'en'>('fr');

  useEffect(() => {
    const params = searchParams?.get('q') || '';
    setQuery(params);
  }, [searchParams]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
  };

  return (
    <nav className="bg-[#1b2a41] text-white h-16 flex items-center border-b border-white/10 px-6">
      <div className="flex items-center gap-4 flex-1">
        <Link
          href="/dashboard"
          className={`text-white hover:text-[#16b364] transition-colors ${pathname === '/dashboard' ? 'font-medium' : ''}`}
        >
          <HomeIcon className="h-6 w-6" />
          <span className="hidden sm:inline font-light tracking-widest">Breww</span>
        </Link>

        <form
          className="relative flex items-center gap-2"
          onSubmit={handleSearch}
        >
          <SearchIcon
            className="h-5 w-5 text-white/60"
            style={{ transform: 'translateY(1px)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher..."
            className="bg-white/10 text-white placeholder-white/60 border rounded px-3 py-2 flex-1"
            disabled={true}
          />
        </form>
      </div>

      <div className="flex items-center gap-2 ml-4">
        <PlusIcon
          className="h-5 w-5 text-white/60 hover:text-white cursor-pointer transition-colors"
        />
        <BellIcon
          className="h-5 w-5 text-white/60 relative cursor-pointer transition-colors"
        >
          <span
            className="absolute -top-1 -right-1 bg-red-500 text-xs text-white rounded-full w-3 h-3"
          />
        </BellIcon>
        <Link
          href="/profile"
          className="hover:text-white transition-colors"
        >
          <GlobeIcon
            className="h-5 w-5 text-white/60 hover:text-[#16b364] cursor-pointer transition-colors"
          />
        </Link>
      </div>

      <div className="ml-6 flex items-center gap-2">
        <Link
          href="/profile"
          className="hover:text-white transition-colors"
        >
          <UserIcon className="h-5 w-5 text-white/60" />
        </Link>
        <span className="text-sm text-white/70 ml-2 font-light tracking-widest">
          {locale === 'fr' ? 'Brasseur' : 'Brewer'}
        </span>
      </div>
    </nav>
  );
}