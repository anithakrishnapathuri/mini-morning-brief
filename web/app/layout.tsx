import '@fontsource-variable/archivo';
import './globals.css';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';

export const metadata: Metadata = {
  title: 'Mini Morning Brief',
  description: 'What changed in the stocks you follow, before the market opens.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header">
          <Link href="/" className="site-name">
            Mini Morning Brief
          </Link>
          <nav>
            <Link href="/">Brief</Link>
            <Link href="/watchlist">Watchlist</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
