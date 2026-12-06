import './globals.css';
import { Inter } from 'next/font/google';

const inter = Inter({ subsets: ['latinen'] });

export const metadata = {
  title: 'Breww Clone',
  description: 'Brewery ERP Clone',
  className: 'font-inter',
};

export default function Root({
  children,
}: React.Child) {
  return (
    <html lang="fr" className="bg-cream text-denim antialiased">
      <body className="bg-cream text-denim antialiased">
        {children}
      </body>
    </html>
  );
}
