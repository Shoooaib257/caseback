import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import { BacklightButton } from '@/components/Backlight';
import './globals.css';

export const metadata: Metadata = { title: 'Caseback: the manual for your watch', description: 'Identify your watch and learn it from its official manual.' };
export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

const restore = `try{if(localStorage.getItem('lit'))document.documentElement.classList.add('lit')}catch{}`;

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: restore }} /></head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only">Skip to content</a>
        <header className="no-print mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:gap-4 sm:px-8">
          <Link href="/" className="text-lg font-semibold">Caseback</Link>
          <nav className="flex items-center sm:gap-1">
            <Link href="/identify" className="btn btn-quiet !px-2 sm:!px-3">Identify</Link>
            <Link href="/collection" className="btn btn-quiet !px-2 sm:!px-3">Collection</Link>
            <Link href="/play" className="btn btn-quiet !px-2 sm:!px-3">Play</Link>
            <Link href="/doctor" className="btn btn-quiet max-sm:!hidden sm:!px-3">Doctor</Link>
            <BacklightButton />
          </nav>
        </header>
        <main id="main" className="mx-auto max-w-7xl px-4 pb-24 sm:px-8">{children}</main>
      </body>
    </html>
  );
}
