'use client';
import type { Button } from '@/lib/schema';
import type { Hotspot } from '@/lib/photo';
import { normalize } from '@/lib/manuals/verify';

/** The owner's own photo with the manual's buttons placed where recognition saw them. */
export function PhotoHotspots({ url, spots, buttons, selected, onPress }: {
  url: string; spots: Hotspot[]; buttons: Button[]; selected: string | null; onPress: (id: string) => void;
}) {
  return (
    <figure>
      <div className="relative">
        <img src={url} alt="Your watch" className="w-full rounded-2xl" />
        {spots.map((s, i) => {
          const b = buttons.find((x) => normalize(x.label) === normalize(s.label) || normalize(x.name) === normalize(s.label));
          return b && (
            <button key={i} type="button" className={`pusher ${selected === b.id ? 'pusher-selected' : ''}`}
              style={{ left: `${s.x * 100}%`, top: `${s.y * 100}%`, height: 44, borderRadius: 99 }}
              aria-label={`${b.label} button: ${b.name}`} onClick={() => onPress(b.id)}>{b.label}</button>
          );
        })}
      </div>
      <figcaption className="mt-1 text-center text-sm text-muted">Button positions on your photo are estimated</figcaption>
    </figure>
  );
}
