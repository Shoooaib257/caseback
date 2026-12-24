'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Camera, Check, LoaderCircle } from 'lucide-react';
import type { Watch } from '@/lib/schema';
import type { Reading } from '@/lib/ai';
import { preparePhoto, type Hotspot } from '@/lib/photo';
import { BASE, shiftFor, solve, type Clock, type Goal } from '@/lib/solve';
import { buttonOf, pressName, SIMS, type SimState } from '@/lib/sim';
import { PhotoHotspots } from '../watch/PhotoHotspots';
import { WatchDiagram } from '../watch/WatchDiagram';

const WANT = {
  exact: 'Set it to the second', time: 'Set the time', alarm: 'Set the alarm',
  signals: 'Alarm and hourly beep on or off', format: '12 or 24 hour',
} as const;
type Want = keyof typeof WANT;

const parse = (v: string): Clock => { const [h, m] = v.split(':').map(Number); return { h: h!, m: m! }; };
const format = ({ h, m }: Clock) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const deviceClock = (): Clock => { const d = new Date(); return { h: d.getHours(), m: d.getMinutes() }; };

export function Guide({ watch }: { watch: Watch }) {
  const sim = SIMS[watch.id]!;
  const [want, setWant] = useState<Want>('exact');
  const [time, setTime] = useState('07:00');
  const [alarmOn, setAlarmOn] = useState(true);
  const [chimeOn, setChimeOn] = useState(false);
  const [h24, setH24] = useState(false);

  const [seen, setSeen] = useState('time');
  const [reads, setReads] = useState('12:00');
  const [marks, setMarks] = useState({ h24: false, alm: false, sig: false });

  const [phase, setPhase] = useState<'ask' | 'guide' | 'count'>('ask');
  const [state, setState] = useState<SimState>(sim.initial);
  const [knows, setKnows] = useState({ clock: false, alarm: false });
  const [synced, setSynced] = useState(false); // seconds already matched to the device
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<{ url: string; spots: Hotspot[] } | null>(null);
  const [onPhoto, setOnPhoto] = useState(false);
  const [reading, setReading] = useState(false);

  // Which value must the owner read before the last leg can be planned?
  const needs = (want === 'time' || (want === 'exact' && synced)) && !knows.clock ? 'clock'
    : want === 'alarm' && !knows.alarm ? 'alarm' : null;
  const leg = want === 'exact' && !synced ? 'seconds' : needs;

  // The settings to preserve are the ones first read, so a slip gets undone.
  const [kept, setKept] = useState({ h24: false, signals: 0 as SimState['signals'] });
  // Device time when the watch was read. The watch keeps running after that, so the target must not.
  const [asOf, setAsOf] = useState<Clock>({ h: 0, m: 0 });

  function target(): Goal {
    if (leg === 'seconds') return { ...kept, at: 'seconds' };
    if (leg === 'alarm') return { ...kept, at: 'alarm' };
    if (leg === 'clock') return kept;
    if (want === 'exact') return { ...kept, time: asOf };
    if (want === 'time') return { ...kept, time: parse(time) };
    if (want === 'alarm') return { ...kept, signals: kept.signals === 1 || kept.signals === 3 ? 1 : 2, alarm: parse(time) };
    if (want === 'format') return { ...kept, h24 };
    return { ...kept, signals: alarmOn ? (chimeOn ? 1 : 2) : chimeOn ? 3 : 0 };
  }
  const plan = phase === 'guide' ? solve(sim, state, target()) : null;
  const next = plan?.[0] ?? null;
  let run = 0;
  while (plan && plan[run] === next) run++;
  const after = plan?.slice(0, run).reduce((s, b) => sim.press(s, b, BASE), state);

  function view(s: SimState) {
    const screen = sim.screen(s, BASE);
    if (s.mode.startsWith('alarm')) return knows.alarm ? screen : { ...screen, main: '--:--' };
    if (s.mode === 'stopwatch' || s.mode.startsWith('timer')) return screen;
    // Seconds keep running on the real watch, and the calendar is never asked for.
    return {
      ...screen, top: screen.blink === 'top' ? '--' : '', small: screen.blink === 'small' ? '00' : '',
      main: !screen.main.includes(':') ? '--' : knows.clock ? screen.main : '--:--',
    };
  }

  function start() {
    const shown = parse(reads);
    const shows = sim.screens[seen]!.shows;
    const signals: SimState['signals'] = marks.alm ? (marks.sig ? 1 : 2) : marks.sig ? 3 : 0;
    setState({
      ...sim.initial(), ...sim.screens[seen]!.state, h24: marks.h24, signals,
      shift: shows === 'clock' ? shiftFor(shown) : knows.clock ? state.shift : 0,
      alarm: shows === 'alarm' ? shown : state.alarm,
    });
    setKnows({ clock: shows === 'clock' || knows.clock, alarm: shows === 'alarm' || knows.alarm });
    // A later re-read keeps the settings first seen, so it cannot adopt a slip.
    if (!note) setKept({ h24: marks.h24, signals });
    setAsOf(deviceClock());
    setNote('');
    setPhase('guide');
  }

  function press(id: string, held: boolean) {
    // A keyboard press counts as a hold, so only read it as one where a tap was not wanted.
    const b = held && sim.presses.includes(`${id}h`) && next !== id ? `${id}h` : id;
    const to = sim.press(state, b, BASE);
    if (b !== next) {
      const lasting = !sim.keeps(state, to) || (to.shift !== state.shift && state.mode === 'set' && state.field >= 3);
      setNote(next === `${id}h` ? 'Hold it down a moment longer.'
        : lasting ? 'That press changed something the new route will not put back.'
        : 'Not that one. Here is the new route from where you are now.');
    } else setNote('');
    setState(to);
  }

  async function readPhoto(file: File | undefined) {
    if (!file) return;
    setReading(true); setNote('');
    try {
      const image = await preparePhoto(file);
      const res = await fetch('/api/read', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: watch.id, image: image.data }) });
      const data = await res.json().catch(() => ({ error: 'The server did not answer.' })) as Reading & { error?: string };
      if (data.error) throw new Error(data.error);
      setPhoto(data.buttons.length ? { url: image.url, spots: data.buttons } : null);
      if (!data.screen) throw new Error('Could not read the display. Fill it in below.');
      setSeen(data.screen);
      if (data.time) setReads(data.time);
      setMarks({ h24: data.h24, alm: data.alarmMark, sig: data.chimeMark });
      setNote('Read from your photo. Check it against your watch before going on.');
    } catch (e) { setNote((e as Error).message); }
    setReading(false);
  }

  // On the seconds field there is nothing left to press: count down.
  useEffect(() => {
    if (phase === 'guide' && leg === 'seconds' && plan?.length === 0) setPhase('count');
  }, [phase, leg, plan?.length]);

  function ask(message: string) {
    setNote(message);
    setPhase('ask');
  }

  function restart(w: Want) {
    setWant(w); setPhase('ask'); setSynced(false); setNote('');
    setKnows({ clock: false, alarm: false });
  }

  function reset() {
    // The seconds are now zeroed.
    setSynced(true); setKnows({ clock: false, alarm: false }); setSeen('second');
    ask(sim.resetNote);
  }

  const tap = (id: string, held: boolean) => {
    if (phase === 'guide') press(id, held);
    else if (phase === 'count' && id === sim.reset) reset();
  };

  const label = (b: string) => watch.buttons.find((x) => x.id === buttonOf(b))!;
  const done = phase === 'guide' && plan?.length === 0 && !leg;
  const arrived = phase === 'guide' && plan?.length === 0 && !!leg && leg !== 'seconds';

  return (
    <div className="grid gap-6 lg:grid-cols-2 lg:gap-12">
      <div className="sticky top-0 z-10 bg-bg py-2 lg:top-6 lg:self-start">
        <div className="mx-auto w-full max-w-[12.5rem] sm:max-w-[22rem] lg:max-w-[28rem]">
          {photo && (
            <div className="mb-2 flex justify-center gap-2" role="group" aria-label="Show buttons on">
              <button type="button" className={`btn ${onPhoto ? '' : 'btn-primary'}`} aria-pressed={!onPhoto} onClick={() => setOnPhoto(false)}>Diagram</button>
              <button type="button" className={`btn ${onPhoto ? 'btn-primary' : ''}`} aria-pressed={onPhoto} onClick={() => setOnPhoto(true)}>Your photo</button>
            </div>
          )}
          {photo && onPhoto
            ? <PhotoHotspots url={photo.url} spots={photo.spots} buttons={watch.buttons}
                selected={phase === 'count' ? sim.reset : next && buttonOf(next)} onPress={(id) => tap(id, false)} />
            : <WatchDiagram watch={watch} screen={phase === 'ask' ? null : view(state)}
                target={phase === 'count' ? sim.reset : next && buttonOf(next)} onPress={tap} />}
        </div>
      </div>

      <div>
        <Link href={`/watch/${watch.id}`} className="btn btn-quiet -ml-4"><ArrowLeft size={16} /> {watch.model}</Link>
        <h1 className="display mt-2 text-4xl sm:text-5xl">Get me there</h1>

        {phase === 'ask' && (
          <form className="mt-5 space-y-5" onSubmit={(e) => { e.preventDefault(); start(); }}>
            {note && <p className="text-accent" role="status">{note}</p>}
            <label className="block"><span className="font-medium">I want to</span>
              <select className="field mt-1" value={want} onChange={(e) => restart(e.target.value as Want)}>
                {Object.entries(WANT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            {(want === 'time' || want === 'alarm') && (
              <label className="block"><span className="font-medium">{want === 'time' ? 'New time' : 'Alarm time'}</span>
                <input type="time" required className="field mt-1" value={time} onChange={(e) => setTime(e.target.value)} />
              </label>
            )}
            {want === 'signals' && (
              <fieldset className="flex gap-6">
                <label className="flex items-center gap-2"><input type="checkbox" checked={alarmOn} onChange={(e) => setAlarmOn(e.target.checked)} /> Alarm on</label>
                <label className="flex items-center gap-2"><input type="checkbox" checked={chimeOn} onChange={(e) => setChimeOn(e.target.checked)} /> Hourly beep on</label>
              </fieldset>
            )}
            {want === 'format' && (
              <label className="flex items-center gap-2"><input type="checkbox" checked={h24} onChange={(e) => setH24(e.target.checked)} /> 24-hour</label>
            )}

            <fieldset className="card space-y-3 p-4">
              <legend className="px-1 font-semibold">What your watch shows now</legend>
              <label className="btn w-full cursor-pointer">
                {reading ? <><LoaderCircle size={16} className="animate-spin" /> Reading your watch</> : <><Camera size={16} /> Read it from a photo</>}
                <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={reading}
                  onChange={(e) => { void readPhoto(e.target.files?.[0]); e.target.value = ''; }} />
              </label>
              <label className="block">Screen
                <select className="field mt-1" value={seen} onChange={(e) => setSeen(e.target.value)}>
                  {Object.entries(sim.screens).map(([k, { text }]) => <option key={k} value={k}>{text}</option>)}
                </select>
              </label>
              {sim.screens[seen]!.shows && (
                <label className="block">{sim.screens[seen]!.shows === 'alarm' ? 'Alarm time it reads' : 'Time it reads'}
                  <input type="time" required className="field mt-1" value={reads} onChange={(e) => setReads(e.target.value)} />
                </label>
              )}
              <div className="flex flex-wrap gap-5">
                {([['h24', '24H mark'], ['alm', 'Alarm mark'], ['sig', 'Hourly beep mark']] as const).map(([k, text]) => (
                  <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={marks[k]} onChange={(e) => setMarks({ ...marks, [k]: e.target.checked })} /> {text}</label>
                ))}
              </div>
            </fieldset>
            <button type="submit" className="btn btn-primary w-full">Show me the presses</button>
          </form>
        )}

        {phase === 'count' && <Countdown button={sim.reset} onPressed={reset} />}

        {phase === 'guide' && (
          <div className="mt-5" aria-live="polite">
            {next && (
              <>
                <p className="text-muted">{plan!.length} {plan!.length === 1 ? 'press' : 'presses'} {leg ? 'to the next check' : 'to go'}</p>
                <p className="mt-2 text-3xl font-medium">{pressName(next)}{run > 1 && ` ${run} times`}</p>
                <p className="mt-1 text-ink-2">{label(next).name} button, {label(next).side} side. {describe(view(after!), after!.mode)}</p>
                <div className="mt-4 flex gap-2">
                  <button type="button" className="btn btn-primary flex-1" onClick={() => press(buttonOf(next), next.endsWith('h'))}>{next.endsWith('h') ? 'Held it' : 'Pressed once'}</button>
                  {run > 1 && <button type="button" className="btn flex-1" onClick={() => { setState(after!); setNote(''); }}>Did all {run}</button>}
                </div>
              </>
            )}
            {arrived && (
              <>
                <p className="text-2xl font-medium">Your watch should now show {leg === 'alarm' ? 'the alarm (AL)' : 'the time'}.</p>
                <button type="button" className="btn btn-primary mt-4" onClick={() => { setSeen(leg === 'alarm' ? 'alarm' : 'time'); ask('Enter what it reads.'); }}>Enter what it reads</button>
              </>
            )}
            {done && (
              <>
                <p className="flex items-center gap-2 text-2xl font-medium"><Check /> Done</p>
                {want === 'alarm' && watch.id === 'casio-3229' && <p className="mt-2 text-ink-2">For an every-day alarm, month and day must show dashes.</p>}
                {want === 'exact' && <p className="mt-2 text-ink-2">Your device says {format(deviceClock())}. If your watch differs, say so below.</p>}
                <button type="button" className="btn mt-4" onClick={() => restart(want)}>Do another</button>
              </>
            )}
            <p className="mt-3 min-h-6 text-accent" role="status">{note}</p>
            <button type="button" className="btn btn-quiet -ml-4 underline" onClick={() => ask('Enter what you see and the route is planned again.')}>Mine shows something else</button>
          </div>
        )}
      </div>
    </div>
  );
}

function describe(screen: { main: string; blink: string }, mode: string) {
  if (screen.blink === 'small' && mode === 'set') return 'Then the seconds flash.';
  if (mode.startsWith('alarm')) return screen.blink === 'none' ? 'Then you are on the alarm screen (AL).' : `Then the alarm reads ${screen.main}, flashing.`;
  if (mode === 'stopwatch') return 'Then you are on the stopwatch (ST).';
  if (mode.startsWith('timer')) return 'Then you are on the countdown timer (TR).';
  if (mode === 'set') return screen.main.startsWith('-') ? 'Then keep going.' : `Then it reads ${screen.main}.`;
  return 'Then you are back on the time.';
}

/** Counts down to the next full minute on the device's clock, beeping the last three seconds. */
function Countdown({ button, onPressed }: { button: string; onPressed: () => void }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const audio = new AudioContext();
    let last = -1;
    const tick = () => {
      const s = 60 - new Date().getSeconds();
      if (s === last) return;
      last = s;
      setLeft(s % 60);
      if (s <= 3 || s === 60) {
        const tone = audio.createOscillator();
        tone.frequency.value = s === 60 ? 1320 : 880;
        tone.connect(audio.destination);
        tone.start();
        tone.stop(audio.currentTime + (s === 60 ? 0.4 : 0.1));
      }
    };
    tick();
    const id = window.setInterval(tick, 50);
    return () => { window.clearInterval(id); void audio.close(); };
  }, []);

  return (
    <div className="mt-5">
      <p className="text-2xl font-medium">Press {button} the moment this reaches 0.</p>
      <p className="display mt-3 text-8xl tabular-nums" role="timer">{left ?? ''}</p>
      <p className="mt-2 text-muted">Uses your device's clock. Turn sound on to hear the last three seconds.</p>
      <button type="button" className="btn btn-primary mt-4" onClick={onPressed}>I pressed {button}</button>
    </div>
  );
}
