'use client';
import { useEffect, useState, type RefObject } from 'react';
import f91w from '@/data/watches/f91w';
import { initialF91, pressF91, screenF91, type Btn } from '@/lib/f91w';
import { WatchView } from './WatchView';
import { toggleBacklight } from '../Backlight';

/** A working F-91W showing the visitor's real time. */
export function LiveF91({ turn }: { turn?: RefObject<number> }) {
  const [state, setState] = useState(initialF91);
  const [now, setNow] = useState<number | null>(null);
  const [said, setSaid] = useState('Press C. It changes mode, like the real one.');

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), state.sw.since === null ? 250 : 47);
    return () => window.clearInterval(id);
  }, [state.sw.since]);

  const screen = now === null ? { top: '', main: '', small: '', marks: [], blink: 'none' as const } : screenF91(state, now);
  return (
    <figure className="flex h-full w-full flex-col">
      <div className="min-h-0 flex-1"><WatchView watch={f91w} screen={screen} turn={turn} onPress={(id) => {
        const next = pressF91(state, id as Btn, Date.now());
        setState(next);
        setNow(Date.now());
        if (id === 'L') toggleBacklight();
        setSaid(id === 'L' ? 'L is the light. The page uses it too.'
          : ({ time: 'Timekeeping. A switches 12/24 hour.', alarm: 'Daily alarm. L sets it, A toggles the marks.',
              stopwatch: 'Stopwatch. A starts and stops, L splits or resets.', set: 'Setting. L moves along, A changes the value.' })[next.mode]);
      }} /></div>
      <figcaption className="mt-2 text-center text-sm text-muted" aria-live="polite">{said}</figcaption>
    </figure>
  );
}
