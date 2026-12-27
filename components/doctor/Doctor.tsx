'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Mic, Play, Square, Trash2, Upload } from 'lucide-react';
import { movements } from '@/data/movements';
import { addEntry, calibrationFor, loadHistory, removeEntry, setCalibration, type Entry, type Position } from '@/lib/ticks/history';
import { corrected, inWords, spread, verdict } from '@/lib/ticks/verdict';
import { Trace } from './Trace';
import { DEMO, useListen } from './useListen';

const POSITIONS: Position[] = ['Dial up', 'Dial down', 'Crown down'];
const HINTS = {
  quiet: 'No sound is arriving. Check the microphone is on.',
  noisy: 'Can’t hear the ticks yet. Put the caseback against the microphone, somewhere quiet.',
  quartz: 'That ticks once a second, so it sounds like a quartz watch. Use it to calibrate, below.',
  settling: 'Hearing something. Keep the watch still while the reading settles.',
};
const signed = (n: number) => `${n > 0 ? '+' : ''}${Math.round(n)}`;
const count = new Intl.NumberFormat('en');
const when = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const VERDICTS = { inside: 'Within', outside: 'Outside', borderline: 'Too close to call against' };

export function Doctor({ calibre: asked }: { calibre: string }) {
  const { source, from, result, dots, device, seconds, note, start, stop, clear } = useListen();
  const [calibre, setCalibre] = useState(asked);
  const [position, setPosition] = useState<Position>('Dial up');
  const [quartz, setQuartz] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [clock, setClock] = useState<number | undefined>();
  const [saved, setSaved] = useState('');
  const file = useRef<HTMLInputElement>(null);

  const reload = () => setEntries(loadHistory(localStorage).entries);
  useEffect(reload, []);
  useEffect(() => { setClock(device ? calibrationFor(localStorage, device.name, device.sampleRate) : undefined); }, [device]);
  const listen = (...args: Parameters<typeof start>) => { setSaved(''); void start(...args); };

  const movement = movements.find((m) => m.calibre === calibre);
  // A pretend watch has no clock to correct.
  const reading = result?.ok
    ? { ...(from === 'demo' ? { rate: result.rate, margin: result.margin } : corrected(result, clock)), bph: result.bph, beatError: result.beatError }
    : null;
  const margin = reading ? Math.ceil(reading.margin) : 0;
  const judged = reading && verdict(reading.rate, reading.margin, movement?.limits);
  const watch = calibre || 'Unnamed watch';
  const mine = entries.filter((e) => e.watch === watch);
  const latest = POSITIONS.flatMap((p) => mine.filter((e) => e.position === p).slice(-1));
  const apart = spread(latest);

  function keep() {
    if (!reading) return;
    const { rate, margin: m, bph, beatError } = reading;
    const ok = addEntry(localStorage, { at: Date.now(), watch, position, rate, margin: m, bph, beatError });
    setSaved(ok ? `Saved as ${position.toLowerCase()}.` : 'This browser would not save it.');
    reload();
    if (ok) { stop(); clear(); setPosition(POSITIONS[(POSITIONS.indexOf(position) + 1) % POSITIONS.length]!); }
  }

  function calibrate() {
    if (!result?.ok || !device) return;
    const ok = setCalibration(localStorage, device.name, device.sampleRate, result.rate);
    setSaved(ok ? 'Correction saved for this microphone.' : 'This browser would not save it.');
    if (ok) { setClock(result.rate); setQuartz(false); stop(); clear(); }
  }

  return (
    <div className="teach">
      <div className="teach-stage max-lg:!h-[34vh]">
        <div className="teach-watch flex flex-col gap-2 pb-2">
          <Trace dots={dots} />
          <p className="flex justify-between text-sm text-muted"><span>Climbing is fast, falling is slow</span><span className="tabular-nums">{source ? `${seconds} s heard` : '30 s across'}</span></p>
        </div>
      </div>

      <div className="teach-text min-w-0">
        <h1 className="display text-6xl sm:text-8xl">Watch doctor</h1>
        <p className="mt-4 max-w-md text-lg text-ink-2">Hold a mechanical watch to the microphone. Hear how fast or slow it runs. The sound never leaves this device.</p>

        <div className="mt-6 flex flex-wrap gap-2">
          {source ? (
            <button type="button" className="btn btn-primary" onClick={stop}><Square size={16} aria-hidden /> Stop listening</button>
          ) : (
            <>
              <button type="button" className="btn btn-primary" onClick={() => listen('mic', quartz)}><Mic size={16} aria-hidden /> Use microphone</button>
              <button type="button" className="btn" onClick={() => file.current?.click()}><Upload size={16} aria-hidden /> Use a recording</button>
              <button type="button" className="btn" onClick={() => listen('demo', quartz)}><Play size={16} aria-hidden /> Try a pretend watch</button>
            </>
          )}
          <input ref={file} type="file" accept="audio/*" className="sr-only" tabIndex={-1} aria-label="Recording of your watch"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) listen('file', quartz, f); e.target.value = ''; }} />
        </div>

        <div className="mt-6 min-h-32" aria-live="polite">
          {from === 'demo' && <p className="mb-2 text-sm text-muted">Pretend watch: simulated, set to run {signed(DEMO.rate)} s/day.</p>}
          {note && <p className="card mb-3 p-4">{note}</p>}
          {device?.processed && <p className="card mb-3 p-4">This browser is still filtering the microphone, which can erase ticks. A recording may work better.</p>}
          {source && !reading && <p className="text-xl">{!result || result.ok ? 'Listening…' : source === 'file' && result.reason === 'settling' ? 'Too short or unsteady to read. Record at least 30 seconds.' : HINTS[result.reason]}</p>}
          {reading && !quartz && (
            <>
              <p className="display text-7xl tabular-nums">{signed(reading.rate)} <span className="text-3xl">s/day</span></p>
              <p className="text-ink-2">Give or take {margin}. {count.format(reading.bph)} beats an hour.{reading.beatError !== null && ` Beat error ${reading.beatError.toFixed(1)} ms.`}</p>
              <p className="mt-2 text-lg">{inWords(reading.rate, reading.margin)}</p>
              {movement && reading.bph !== movement.bph && <p className="mt-2">The {movement.calibre} should beat {count.format(movement.bph)} an hour. Check the movement chosen below.</p>}
              {judged && movement?.limits && movement.limitCite && (
                <p className="mt-2">
                  {VERDICTS[judged]} the maker’s {signed(movement.limits.fast)} to {signed(movement.limits.slow)} s/day for the {movement.calibre}.{' '}
                  <a className="underline underline-offset-4" href={`${movement.url}#page=${movement.limitCite.page}`} target="_blank" rel="noreferrer">Manual p.&nbsp;{movement.limitCite.page}</a>
                  {judged === 'outside' && calibre === '4R36' && <> · <Link className="underline underline-offset-4" href="/watch/seiko-4r36">What the manual says to do</Link></>}
                </p>
              )}
              {from === 'file' && <p className="mt-2 text-sm text-muted">The margin is wider because the recorder’s clock was not checked.</p>}
              {from === 'mic' && clock === undefined && <p className="mt-2 text-sm text-muted">The margin is wider because this computer’s sound clock is unchecked. Calibrate below.</p>}
              {from !== 'demo' && <button type="button" className="btn mt-3" onClick={keep}>Save as {position.toLowerCase()}</button>}
            </>
          )}
          {reading && quartz && (
            <>
              <p className="text-xl">This computer’s clock adds <span className="tabular-nums">{signed(result?.ok ? result.rate : 0)}</span> s/day.</p>
              {from === 'mic' ? <button type="button" className="btn mt-3" onClick={calibrate}>Use this correction</button>
                : <p className="mt-2 text-sm text-muted">Only the microphone can be calibrated.</p>}
            </>
          )}
          {saved && <p className="mt-2 text-sm">{saved}</p>}
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-ink-2">Movement
            <select className="field mt-1" value={calibre} onChange={(e) => setCalibre(e.target.value)}>
              <option value="">Not sure</option>
              {movements.map((m) => <option key={m.calibre} value={m.calibre}>Seiko {m.calibre}</option>)}
            </select>
          </label>
          <label className="text-sm text-ink-2">Position
            <select className="field mt-1" value={position} onChange={(e) => setPosition(e.target.value as Position)}>
              {POSITIONS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
        </div>
        <label className="mt-3 flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" className="size-5" checked={quartz} disabled={!!source} onChange={(e) => { setQuartz(e.target.checked); clear(); }} />
          Calibrate with a quartz watch (needs about a minute)
        </label>

        {mine.length > 0 && (
          <section className="mt-10">
            <h2 className="text-2xl font-semibold">Readings for {watch}</h2>
            {apart && <p className="mt-1 text-muted">{Math.round(apart.difference)} s/day between {apart.from.toLowerCase()} and {apart.to.toLowerCase()}.</p>}
            <ul className="mt-3 divide-y divide-line">
              {[...mine].reverse().map((e) => (
                <li key={e.at} className="flex items-center gap-3 py-2">
                  <span className="min-w-0 flex-1"><span className="block">{e.position}</span><span className="text-sm text-muted">{when.format(e.at)}</span></span>
                  <span className="tabular-nums">{signed(e.rate)} ± {Math.ceil(e.margin)}</span>
                  <button type="button" className="btn btn-quiet !px-3" aria-label={`Delete ${e.position} reading from ${when.format(e.at)}`}
                    onClick={() => { if (window.confirm('Delete this reading?')) { removeEntry(localStorage, e.at); reload(); } }}><Trash2 size={16} aria-hidden /></button>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p className="mt-10 max-w-md text-sm text-muted">A laptop microphone may miss a quiet watch; a phone recording is the next thing to try. This is a guide, not a service diagnosis.</p>
      </div>
    </div>
  );
}
