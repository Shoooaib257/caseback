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
        <footer className="no-print mx-auto max-w-7xl px-4 pb-8 text-sm text-muted sm:px-8">
          <p className="max-w-2xl">
            F-91W 3D model by <a className="underline" href="https://sketchfab.com/3d-models/casio-f-91w-7026d57540ff4574b413e97dbcb7a216">zachernuk</a>, based
            on <a className="underline" href="https://sketchfab.com/3d-models/reloj-casio-f91w-0518a9ae9cd14ae89efffa4213a8cce4">a model by ivan_fragio</a>, both <a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
            We changed the materials, colours, display and one button.
          </p>
          <p className="mt-2 max-w-2xl">Caseback is independent. It is not affiliated with or endorsed by Casio or any other watchmaker. Brand names belong to their owners.</p>
        </footer>
      </body>
    </html>
  );
}
