'use client';
import { useState } from 'react';
import { typical, type Calendar, type Power } from '@/lib/families';

const POWER: [Power, string, string][] = [['quartz', 'Battery', 'The second hand ticks once a second'], ['automatic', 'Automatic', 'The second hand sweeps, and it winds as you move']];
const CALENDAR: [Calendar, string][] = [['none', 'No date'], ['date', 'Date'], ['day', 'Day and date']];

/** For brands that publish no manual we can open: find a guide by what the watch has. */
export function ByType({ brand: initial, busy, onOpen }: { brand: string; busy: boolean; onOpen: (calibre: string, brand: string) => void }) {
  const [brand, setBrand] = useState(initial);
  const [power, setPower] = useState<Power>('quartz');
  const [calendar, setCalendar] = useState<Calendar>('date');
  const [stopwatch, setStopwatch] = useState(false);
  const calibre = typical(power, calendar, stopwatch);
  const choice = 'card flex cursor-pointer items-start gap-3 p-4 has-checked:border-accent';

  return (
    <form className="mt-6 space-y-6" onSubmit={(e) => { e.preventDefault(); if (calibre) onOpen(calibre, brand.trim()); }}>
      <p className="max-w-xl text-ink-2">No manual we can open for your brand? Watches of one kind mostly set the same way. Tell us what yours has and we open the manual of a common movement of that kind.</p>
      <label className="block max-w-sm text-sm text-ink-2">Brand
        <input className="field mt-1" name="brand" autoComplete="off" value={brand} maxLength={40} onChange={(e) => setBrand(e.target.value)} placeholder="Titan…" />
      </label>
      <fieldset>
        <legend className="font-medium">What drives it?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {POWER.map(([value, label, hint]) => (
            <label key={value} className={choice}>
              <input type="radio" name="power" className="mt-1.5" checked={power === value} onChange={() => setPower(value)} />
              <span><span className="block font-medium">{label}</span><span className="text-sm text-muted">{hint}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="font-medium">What does the dial show?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {CALENDAR.map(([value, label]) => (
            <label key={value} className={choice}>
              <input type="radio" name="calendar" className="mt-1.5" checked={calendar === value} onChange={() => setCalendar(value)} />
              <span className="font-medium">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className={choice}>
        <input type="checkbox" name="stopwatch" className="mt-1.5" checked={stopwatch} onChange={(e) => setStopwatch(e.target.checked)} />
        <span><span className="block font-medium">Stopwatch</span><span className="text-sm text-muted">Two buttons beside the crown and small dials</span></span>
      </label>
      <p role="status" className="min-h-6 text-ink-2">{!calibre && 'We have no checked guide for that combination yet.'}</p>
      <button type="submit" className="btn btn-primary" disabled={!calibre || busy}>Open the guide</button>
    </form>
  );
}
