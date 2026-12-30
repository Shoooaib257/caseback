'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { ExternalLink, LoaderCircle } from 'lucide-react';
import type { Entry } from '@/lib/catalog';

const money = (e: Entry) => (e.price ? new Intl.NumberFormat('en-IN', { style: 'currency', currency: e.currency ?? 'INR', maximumFractionDigits: 0 }).format(e.price) : '');

/** Watches beyond the library: manuals open here, cards go to the maker. */
export function CatalogResults({ query }: { query: string }) {
  const router = useRouter();
  const [found, setFound] = useState<{ total: number; entries: Entry[] }>({ total: 0, entries: [] });
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    if (query.trim().length < 2) return setFound({ total: 0, entries: [] });
    const stop = new AbortController();
    const wait = setTimeout(() => {
      fetch(`/api/catalog?q=${encodeURIComponent(query)}`, { signal: stop.signal }).then((r) => r.json()).then(setFound, () => {});
    }, 200);
    return () => { clearTimeout(wait); stop.abort(); };
  }, [query]);

  async function open(e: Entry) {
    setBusy(e.url); setError('');
    try {
      const res = await fetch('/api/manual', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brand: e.brand, model: e.name, module: e.module || null }) });
      const last = JSON.parse((await res.text()).trim().split('\n').at(-1)!) as { id?: string; error?: string };
      if (!last.id) throw new Error(last.error ?? 'That did not work.');
      router.push(`/watch/${last.id}?model=${encodeURIComponent(e.name)}`);
    } catch (failure) { setError((failure as Error).message); setBusy(''); }
  }

  if (!found.total) return null;
  const card = 'card flex h-full w-full items-center gap-4 p-4 text-left transition-colors hover:border-accent';
  return (
    <div className="mt-8">
      <h3 className="font-semibold">{found.total} more in the catalogue{found.total > found.entries.length && `, showing ${found.entries.length}`}</h3>
      {error && <p className="card mt-3 p-4" role="alert">{error}</p>}
      <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {found.entries.map((e) => (
          <li key={`${e.name} ${e.url}`}>
            {e.kind === 'manual' ? (
              <button type="button" className={card} disabled={!!busy} onClick={() => open(e)}>
                <span className="min-w-0 flex-1"><span className="block font-medium">{e.brand} {e.name}</span><span className="text-sm text-muted">{[e.lessons ? 'Guide' : e.lessons === 0 ? 'Original pages' : 'Official manual', ...e.features.slice(0, 2)].join(' · ')}</span></span>
                {busy === e.url && <LoaderCircle size={20} className="animate-spin" aria-label="Opening" />}
              </button>
            ) : (
              <a className={card} href={e.url} target="_blank" rel="noreferrer">
                {e.image && <img src={e.image} alt="" loading="lazy" referrerPolicy="no-referrer" className="size-20 rounded-lg object-cover" />}
                <span className="min-w-0 flex-1"><span className="block font-medium">{e.name}</span><span className="text-sm text-muted">{[e.brand, money(e), 'Maker’s site'].filter(Boolean).join(' · ')}</span></span>
                <ExternalLink size={16} aria-label="Opens the maker’s site" />
              </a>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
