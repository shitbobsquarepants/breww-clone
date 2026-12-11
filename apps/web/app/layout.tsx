import './globals.css';
import type { ReactNode } from 'react';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/lib/auth/auth-context';
import Navbar from '@/components/layout/Navbar';

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Breww Clone',
  description: 'Brewery ERP Clone',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body className={inter.className}>
        <AuthProvider>
          <Navbar />
          <main style={{ minHeight: '100vh' }}>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
