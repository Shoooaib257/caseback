'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Bookmark, Check, Download, Plus, Printer, Rotate3d } from 'lucide-react';
import type { Fact, Watch } from '@/lib/schema';
import { toggleWatch, useSaved } from '@/lib/collection';
import { toMarkdown } from '@/lib/markdown';
import { SIMS } from '@/lib/sim';
import { movements } from '@/data/movements';
import { normalize } from '@/lib/manuals/verify';
import { WatchView } from '../watch/WatchView';
import { Rail, type Tile } from '../home/Tiles';
import { PhotoHotspots } from '../watch/PhotoHotspots';
import type { Hotspot } from '@/lib/photo';
import { PageFan } from '../motion/PageFan';
import { Cite } from './Cited';
import { ManualPage } from './ManualPage';
import { Troubleshoot } from './Troubleshoot';
import type { Model } from '@/lib/catalog';
import { TypeNote } from './TypeNote';

export function ManualView({ watch, others, like, model }: { watch: Watch; others: Tile[]; like: string; model?: Model }) {
  const [flipped, setFlipped] = useState(false);
  const [flat, setFlat] = useState(false);
  const noModel = useCallback(() => setFlat(true), []);
  const saved = useSaved();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(watch.buttons[0]?.id ?? null);
  const [photo, setPhoto] = useState<{ url: string; spots: Hotspot[] } | null>(null);
  const [onPhoto, setOnPhoto] = useState(false);
  useEffect(() => {
    try { setPhoto(JSON.parse(localStorage.getItem(`photo:${watch.id}`) ?? 'null')); } catch {}
  }, [watch.id]);
  const button = watch.buttons.find((b) => b.id === selected);
  const q = normalize(query);
  const has = (...text: string[]) => !q || normalize(text.join(' ')).includes(q);
  const lessons = watch.lessons.filter((l) => has(l.title, l.group, ...l.steps.map((s) => s.text)));
  const inCollection = saved.watches.includes(watch.id);

  function download() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([toMarkdown(watch)], { type: 'text/markdown' }));
    a.download = `${watch.brand}-${watch.model}-manual.md`.replace(/[^\w.-]+/g, '-');
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const facts = (title: string, list: Fact[], missing: string) => {
    const shown = list.filter((f) => has(title, f.title, f.text));
    // A guide read from text alone may simply not have picked a section up, so do not claim the manual lacks it.
    if ((q || watch.unplaced) && !shown.length) return null;
    return (
      <section>
        <h2 className="text-2xl font-semibold">{title}</h2>
        {!list.length && <p className="mt-2 text-muted">This manual does not cover {missing}.</p>}
        <dl className="mt-3 divide-y divide-line">
          {shown.map((f) => (
            <div key={f.title} className="py-3">
              <dt className="font-medium">{f.title}</dt>
              <dd className="text-ink-2">{f.text} <Cite cite={f.cite} source={watch.source} /></dd>
            </div>
          ))}
        </dl>
      </section>
    );
  };

  const movement = watch.brand === 'Seiko' ? movements.find((m) => m.calibre === watch.module) : undefined;

  return (
    <div className="space-y-24">
    <div className="surfacing grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-12">
      <aside className="no-print flex flex-col lg:sticky lg:top-0 lg:order-2 lg:h-[calc(100vh-5rem)] lg:self-start lg:py-4">
        {photo && (
          <div className="mb-3 flex justify-center gap-2" role="group" aria-label="Show buttons on">
            <button type="button" className={`btn ${onPhoto ? '' : 'btn-primary'}`} aria-pressed={!onPhoto} onClick={() => setOnPhoto(false)}>Diagram</button>
            <button type="button" className={`btn ${onPhoto ? 'btn-primary' : ''}`} aria-pressed={onPhoto} onClick={() => setOnPhoto(true)}>Your photo</button>
          </div>
        )}
        <div className="h-[55vh] lg:h-auto lg:min-h-0 lg:flex-1">
          {watch.unplaced
            ? <ManualPage id={watch.id} url={watch.source.url} page={button?.uses[0]?.cite.page ?? 1} />
            : photo && onPhoto
            ? <div className="mx-auto max-w-[24rem]"><PhotoHotspots url={photo.url} spots={photo.spots} buttons={watch.buttons} selected={selected} onPress={setSelected} /></div>
            : <WatchView watch={watch} screen={null} selected={selected} onPress={setSelected} flipped={flipped} onFlat={noModel} />}
        </div>
        {!flat && !onPhoto && !watch.unplaced && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 text-sm text-muted">
            <button type="button" className="btn btn-quiet" aria-pressed={flipped} onClick={() => setFlipped(!flipped)}><Rotate3d size={16} /> {flipped ? 'Show the front' : 'Turn it over'}</button>
            <span>Drag to turn it</span>
          </div>
        )}
        {watch.unplaced && watch.buttons.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Buttons named in the manual">
            {watch.buttons.map((b) => <button key={b.id} type="button" className={`btn ${selected === b.id ? 'btn-primary' : ''}`} aria-pressed={selected === b.id} onClick={() => setSelected(b.id)}>{b.label}</button>)}
          </div>
        )}
        {button && (
          <div key={button.id} className="card enter mt-2 p-4 lg:max-h-[32vh] lg:overflow-y-auto" aria-live="polite">
            <h2 className="font-semibold">{button.label === 'Crown' ? 'Crown' : `${button.label}: ${button.name}`}</h2>
            <p className="text-ink-2">{button.summary}</p>
            <ul className="mt-2 space-y-2 text-sm">
              {button.uses.map((u) => (
                <li key={u.when + u.does}><span className="text-muted">{u.when}.</span> {u.does} <Cite cite={u.cite} source={watch.source} /></li>
              ))}
            </ul>
          </div>
        )}
      </aside>

      <div className="min-w-0 space-y-12 lg:order-1">
        <header className="lg:flex lg:min-h-[80vh] lg:flex-col lg:justify-center">
          <p className="text-muted">{watch.brand} · {watch.kind}</p>
          <h1 className={`display stretch mt-1 text-balance ${watch.model.length > 10 ? 'text-6xl sm:text-8xl' : 'text-7xl sm:text-9xl'}`}>{watch.model.replaceAll('-', '\u2011')}</h1>
          <p className="mt-4 max-w-xl text-lg text-ink-2">{watch.intro}</p>
          {!like && <p className="mt-2 text-sm text-muted">{watch.caveat}</p>}
          <p className="mt-2 text-sm">
            <a className="underline underline-offset-4" href={watch.source.url} target="_blank" rel="noreferrer">{watch.source.title}</a>
            <span className="text-muted">{watch.source.textChecked ? ' · every instruction checked against this text' : watch.unplaced ? ' · scanned, not searchable' : ' · read from page images, not text-checked'}</span>
          </p>
          {model && <p className="mt-2 text-sm">Your {model.model} uses calibre {model.calibre}, says <a className="underline" href={model.url} target="_blank" rel="noreferrer">{model.brand}</a>. This guide covers that movement.</p>}
          {like && <TypeNote brand={like} />}
          {watch.source.link === 'dead' && <p className="mt-2 text-sm">The maker’s link no longer works. This guide was read from it while it did.</p>}
          {watch.source.link === 'changed' && <p className="mt-2 text-sm">The maker has changed this manual since the guide was read. Check a step against the original before relying on it.</p>}
          <div className="no-print mt-5 flex flex-wrap gap-2">
            {movement && <Link href={`/doctor?calibre=${movement.calibre}`} className="btn">Check its accuracy</Link>}
            {SIMS[watch.id] && <Link href={`/watch/${watch.id}/go`} className="btn btn-primary">Get me there</Link>}
            <button type="button" className={`btn ${SIMS[watch.id] ? '' : 'btn-primary'}`} onClick={() => toggleWatch(watch.id)} aria-pressed={inCollection}>
              {inCollection ? <><Check size={16} /> In your collection</> : <><Plus size={16} /> Save to collection</>}
            </button>
            <button type="button" className="btn" onClick={() => window.print()}><Printer size={16} /> Print</button>
            <button type="button" className="btn" onClick={download}><Download size={16} /> Download</button>
          </div>
          {!watch.unplaced && <PageFan id={watch.id} url={watch.source.url} />}
        </header>

        <div className="no-print">
          <label className="sr-only" htmlFor="q">Search this manual</label>
          <input id="q" type="search" className="field" placeholder="Search this manual" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        <section className="no-print" hidden={watch.unplaced && !watch.lessons.length}>
          <h2 className="text-2xl font-semibold">Learn</h2>
          {!lessons.length && <p className="mt-2 text-muted">No lesson matches “{query}”.</p>}
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {lessons.map((l) => (
              <li key={l.id}>
                <Link href={`/watch/${watch.id}/learn/${l.id}${like && `?for=${encodeURIComponent(like)}`}`} className="card flex h-full items-center justify-between gap-3 p-4 transition-colors hover:border-accent">
                  <span>
                    <span className="block font-medium">{l.title}</span>
                    <span className="text-sm text-muted">{l.group} · {l.steps.length} {l.steps.length === 1 ? 'step' : 'steps'}</span>
                  </span>
                  {saved.bookmarks.some((b) => b.watch === watch.id && b.lesson === l.id) && <Bookmark size={16} fill="currentColor" aria-label="Bookmarked" />}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <div className="print-only space-y-6">
          {watch.buttons.map((b) => <p key={b.id}><strong>{b.label} ({b.name}).</strong> {b.summary}</p>)}
          {watch.lessons.map((l) => (
            <section key={l.id}>
              <h2 className="text-xl font-semibold">{l.title}</h2>
              {l.cautions?.map((c) => <p key={c.text}><strong>Before you start:</strong> {c.text} (p. {c.cite.page})</p>)}
              <ol className="list-decimal pl-5">{l.steps.map((s, i) => <li key={i}>{s.text} (p. {s.cite.page})</li>)}</ol>
            </section>
          ))}
        </div>

        {facts('Changing modes', watch.modes, 'modes')}
        {!watch.unplaced && (!q || watch.symbols.some((s) => has('symbols display', s.symbol, s.meaning))) && (
          <section>
            <h2 className="text-2xl font-semibold">Display symbols</h2>
            {!watch.symbols.length && <p className="mt-2 text-muted">This manual does not list display symbols.</p>}
            <dl className="mt-3 divide-y divide-line">
              {watch.symbols.filter((s) => has('symbols display', s.symbol, s.meaning)).map((s) => (
                <div key={s.symbol} className="grid grid-cols-[9rem_1fr] gap-3 py-3">
                  <dt className="font-semibold">{s.symbol}</dt>
                  <dd className="text-ink-2">{s.meaning} <Cite cite={s.cite} source={watch.source} /></dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        {facts('Special features', watch.special, 'any special features')}
        {facts('Battery', watch.battery, 'the battery')}
        {facts('Water resistance', watch.water, 'water resistance')}
        {!watch.unplaced && (
          <section>
            <h2 className="mb-3 text-2xl font-semibold">Troubleshooting</h2>
            <Troubleshoot watch={watch} />
          </section>
        )}
      </div>
    </div>
    <div className="no-print"><Rail title="Other watches" watches={others} /></div>
    </div>
  );
}
