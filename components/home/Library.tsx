'use client';
import Link from 'next/link';
import { useState } from 'react';
import { X } from 'lucide-react';
import { toggleBookmark, toggleWatch, useSaved } from '@/lib/collection';
import { searchWatches, type Summary } from '@/lib/search';
import { WatchTile, type Tile } from './Tiles';
import { CatalogResults } from './Catalog';

const Row = ({ w }: { w: Summary }) => (
  <Link href={`/watch/${w.id}`} className="card flex flex-1 items-baseline justify-between gap-3 p-4 transition-colors hover:border-accent">
    <span className="font-medium">{w.brand} {w.model}</span>
    <span className="text-sm text-muted tabular-nums">{w.module}</span>
  </Link>
);

export function Search({ watches }: { watches: Summary[] }) {
  const [query, setQuery] = useState('');
  const found = searchWatches(watches, query);
  return (
    <section aria-labelledby="search-h">
      <h2 id="search-h" className="text-2xl font-semibold">Find by name or number</h2>
      <input type="search" aria-label="Search by brand, model or module" className="field mt-3" placeholder="F-91W, 5611, Seiko" value={query} onChange={(e) => setQuery(e.target.value)} />
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">{found.map((w) => <li key={w.id} className="flex"><Row w={w} /></li>)}</ul>
      <CatalogResults query={query} />
      {!found.length && (
        <p className="mt-3 text-ink-2">No manual loaded for “{query}” yet. <Link className="underline" href={`/identify?mode=describe&text=${encodeURIComponent(query)}`}>Identify it and fetch one</Link>, or <Link className="underline" href="/identify?mode=type">find a guide by type</Link></p>
      )}
    </section>
  );
}

export function Collection({ watches }: { watches: Tile[] }) {
  const saved = useSaved();
  const mine = saved.watches.map((id) => watches.find((w) => w.id === id)).filter((w): w is Tile => !!w);
  return (
    <div className="space-y-16">
      <section>
        <h2 className="text-2xl font-semibold">Your watches</h2>
        {!mine.length && <p className="mt-2 text-muted">Nothing saved yet. Open a manual and choose Save to collection.</p>}
        <ul className="mt-5 grid gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">
          {mine.map((w) => (
            <li key={w.id} className="relative">
              <WatchTile watch={w} />
              <button type="button" className="btn absolute top-2 right-2 !px-3" onClick={() => toggleWatch(w.id)} aria-label={`Remove ${w.model}`}><X size={16} /></button>
            </li>
          ))}
        </ul>
      </section>
      <section className="max-w-2xl">
        <h2 className="text-2xl font-semibold">Bookmarked lessons</h2>
        {!saved.bookmarks.length && <p className="mt-2 text-muted">Bookmark a lesson to keep it here.</p>}
        <ul className="mt-3 space-y-2">
          {saved.bookmarks.map((b) => {
            const w = watches.find((x) => x.id === b.watch);
            return (
              <li key={b.watch + b.lesson} className="flex gap-2">
                <Link href={`/watch/${b.watch}/learn/${b.lesson}`} className="card flex-1 p-4 hover:border-accent">
                  <span className="font-medium capitalize">{b.lesson.replaceAll('-', ' ')}</span>{' '}
                  <span className="text-muted">{w ? `${w.brand} ${w.model}` : ''}</span>
                </Link>
                <button type="button" className="btn" onClick={() => toggleBookmark(b.watch, b.lesson)} aria-label={`Remove bookmark ${b.lesson}`}><X size={16} /></button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
