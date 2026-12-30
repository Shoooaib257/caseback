'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { AlarmClock, CalendarDays, Hourglass, Lightbulb, RotateCw, Timer, Watch as Plain, type LucideIcon } from 'lucide-react';
import type { Screen, Watch } from '@/lib/schema';
import { WatchDiagram } from '../watch/WatchDiagram';

export type Tile = Pick<Watch, 'id' | 'brand' | 'model' | 'module' | 'face' | 'shape' | 'features' | 'buttons' | 'unplaced'>;

const ICONS: [RegExp, LucideIcon, string][] = [
  [/stopwatch/i, Timer, 'Stopwatch'], [/countdown|timer/i, Hourglass, 'Timer'], [/alarm/i, AlarmClock, 'Alarm'],
  [/light/i, Lightbulb, 'Light'], [/automatic|winding/i, RotateCw, 'Automatic'], [/date|calendar/i, CalendarDays, 'Date'],
];
const abilities = (features: string[]) => ICONS.filter(([match]) => features.some((f) => match.test(f))).slice(0, 3);
const SHOWN: Screen = { top: 'MO 12', main: '10:08', small: '36', marks: [], blink: 'none' };

/** A studio picture of the model, taken only when the tile comes into view. */
function Picture({ watch }: { watch: Tile }) {
  const box = useRef<HTMLDivElement>(null);
  const [src, setSrc] = useState('');
  const [flat, setFlat] = useState(false);
  useEffect(() => {
    let seen = false, gone = false;
    const take = async () => {
      if (!seen) return;
      try {
        const { still } = await import('../watch/model');
        await document.fonts?.ready;
        const url = await still(watch.unplaced ? { ...watch, buttons: [] } : watch, SHOWN, document.documentElement.classList.contains('lit'));
        if (!gone) setSrc(url);
      } catch { setFlat(true); }
    };
    const view = new IntersectionObserver(([e]) => { if (e?.isIntersecting && !seen) { seen = true; void take(); } }, { rootMargin: '200px' });
    view.observe(box.current!);
    const theme = new MutationObserver(() => void take());
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    return () => { gone = true; view.disconnect(); theme.disconnect(); };
  }, [watch]);
  return (
    <div ref={box} className="tile-art" aria-hidden>
      {src ? <img src={src} alt="" /> : flat ? <div className="pointer-events-none w-4/5" inert><WatchDiagram watch={watch} screen={SHOWN} /></div> : <Plain size={32} className="text-muted" />}
    </div>
  );
}

export function WatchTile({ watch: w }: { watch: Tile }) {
  return (
    <Link href={`/watch/${w.id}`} className="tile">
      <Picture watch={w} />
      <p className="mt-3 font-medium">{w.brand} {w.model}</p>
      <p className="text-sm text-muted tabular-nums">{w.module}</p>
      <ul className="mt-2 flex flex-wrap gap-x-4 text-xs text-muted">
        {abilities(w.features).map(([, Icon, label]) => <li key={label} className="flex items-center gap-1"><Icon size={16} strokeWidth={1.5} /> {label}</li>)}
      </ul>
    </Link>
  );
}

export function Rail({ title, watches }: { title: string; watches: Tile[] }) {
  if (!watches.length) return null;
  return (
    <section aria-label={title}>
      <h2 className="display text-4xl sm:text-5xl">{title}</h2>
      <ul className="rail mt-5">
        {watches.map((w) => (
          <li key={w.id}>
            <WatchTile watch={w} />
          </li>
        ))}
      </ul>
    </section>
  );
}
