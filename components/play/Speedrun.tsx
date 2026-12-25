'use client';
import { useEffect, useMemo, useState } from 'react';
import type { Watch } from '@/lib/schema';
import { buttonOf, pressName, SIMS, type Sim, type SimState } from '@/lib/sim';
import { BASE, reached, shiftFor, solve, type Clock, type Goal } from '@/lib/solve';
import { WatchView } from '../watch/WatchView';

interface Round { start: SimState; goal: Goal; task: string; solution: string[] }
interface Best { extra: number; pace: number } // presses over par, then seconds per par press

const rand = (n: number) => Math.floor(Math.random() * n);
const randomClock = (): Clock => ({ h: rand(24), m: rand(60) });
const say = ({ h, m }: Clock) => `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
const SIGNALS = ['alarm and hourly beep off', 'alarm and hourly beep on', 'alarm on, hourly beep off', 'alarm off, hourly beep on'];

function deal(sim: Sim): Round {
  const signals = rand(4) as SimState['signals'];
  const start = { ...sim.initial(), signals, shift: shiftFor(randomClock()) };
  const keep: Goal = { h24: false, signals };
  const time = randomClock();
  const other = ((signals + 1 + rand(3)) % 4) as SimState['signals'];
  const [goal, task] = ([
    [{ ...keep, time }, `Set the time to ${say(time)}`],
    [{ ...keep, signals: signals === 1 || signals === 3 ? 1 : 2, alarm: time }, `Set the alarm to ${say(time)} and have it on`],
    [{ ...keep, signals: other }, `Leave ${SIGNALS[other]}`],
    [{ ...keep, h24: true }, 'Switch to 24-hour time'],
  ] as [Goal, string][])[rand(4)]!;
  const solution = solve(sim, start, goal);
  return solution?.length ? { start, goal, task, solution } : deal(sim);
}

export function Speedrun({ watches }: { watches: Watch[] }) {
  const [watch, setWatch] = useState(watches[0]!);
  const sim = SIMS[watch.id]!;
  const [round, setRound] = useState<Round | null>(null);
  const [state, setState] = useState<SimState>(sim.initial);
  const [presses, setPresses] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [result, setResult] = useState<{ seconds: number; extra: number; record: boolean } | null>(null);
  const [best, setBest] = useState<Best | null>(null);
  const [replay, setReplay] = useState<number | null>(null);

  function play(next: Round) {
    setRound(next); setState(next.start); setPresses(0); setStartedAt(null); setElapsed(0); setResult(null); setReplay(null);
  }

  // Dealt after mount: a random round cannot be rendered on the server.
  useEffect(() => {
    play(deal(SIMS[watch.id]!));
    try { setBest(JSON.parse(localStorage.getItem(`best:${watch.id}`) ?? 'null')); } catch { setBest(null); }
  }, [watch.id]);

  useEffect(() => {
    if (startedAt === null || result) return;
    const id = window.setInterval(() => setElapsed((Date.now() - startedAt) / 1000), 100);
    return () => window.clearInterval(id);
  }, [startedAt, result]);

  function press(id: string, held: boolean) {
    if (!round || result || replay !== null) return;
    // Holding only means something on a button the watch treats differently when held.
    const b = held && sim.presses.includes(`${id}h`) ? `${id}h` : id;
    const to = sim.press(state, b, BASE);
    const from = startedAt ?? Date.now();
    setStartedAt(from);
    setState(to);
    setPresses(presses + 1);
    if (!reached(to, round.goal)) return;
    const seconds = (Date.now() - from) / 1000;
    const run: Best = { extra: presses + 1 - round.solution.length, pace: seconds / round.solution.length };
    const record = !best || run.extra < best.extra || (run.extra === best.extra && run.pace < best.pace);
    if (record) { setBest(run); localStorage.setItem(`best:${watch.id}`, JSON.stringify(run)); }
    setElapsed(seconds);
    setResult({ seconds, extra: run.extra, record });
  }

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target instanceof HTMLSelectElement) return;
      const button = watch.buttons.find((b) => b.id.toLowerCase() === e.key.toLowerCase());
      if (button) press(button.id, e.shiftKey);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });

  // The solver's run, one press at a time.
  useEffect(() => {
    if (replay === null || !round || replay >= round.solution.length) return;
    const id = window.setTimeout(() => {
      setState((s) => sim.press(s, round.solution[replay]!, BASE));
      setReplay(replay + 1);
    }, 350);
    return () => window.clearTimeout(id);
  }, [replay, round, sim]);

  const left = useMemo(() => (round ? solve(sim, state, round.goal)?.length : undefined), [sim, state, round]);
  const par = round?.solution.length ?? 1;
  const mine = left === undefined ? 0 : Math.max(0, 1 - left / par);
  const ghost = startedAt === null ? 0 : Math.min(1, elapsed / (par * (best?.pace ?? 0.6)));
  const playing = replay !== null && replay < par;
  const showing = playing ? round!.solution[replay]! : null;

  const bar = (label: string, part: number, colour: string) => (
    <div className="flex items-center gap-3 text-sm">
      <span className="w-20 text-muted">{label}</span>
      <span className="h-2 flex-1 overflow-hidden rounded-full bg-line"><span className={`block h-full ${colour}`} style={{ width: `${part * 100}%` }} /></span>
    </div>
  );

  return (
    <div className="teach">
      <div className="teach-stage">
        <div className="teach-watch"><WatchView key={watch.id} watch={watch} screen={round ? sim.screen(state, BASE) : null} target={showing && buttonOf(showing)} onPress={press} /></div>
      </div>
      <div className="teach-text">
        <h1 className="display text-5xl sm:text-7xl">Beat the machine</h1>
        <label className="mt-4 block"><span className="sr-only">Watch</span>
          <select className="field" value={watch.id} onChange={(e) => { setRound(null); const next = watches.find((w) => w.id === e.target.value)!; setState(SIMS[next.id]!.initial()); setWatch(next); e.target.blur(); }}>
            {watches.map((w) => <option key={w.id} value={w.id}>{w.brand} {w.model}</option>)}
          </select>
        </label>
        {round && (
          <>
            <p className="mt-5 text-2xl font-medium">{round.task}</p>
            <p className="mt-1 text-muted">The machine needs {par} presses. You have used {presses}.</p>
            <p className="display mt-3 text-6xl tabular-nums" role="timer">{elapsed.toFixed(1)}</p>
            <div className="mt-3 space-y-2">
              {bar('You', mine, 'bg-accent')}
              {bar(best ? 'Your best' : 'Ghost', ghost, 'bg-ink')}
            </div>
            <div className="mt-3 min-h-16" role="status">
              {result && (
                <p className="text-lg">
                  Done in {result.seconds.toFixed(1)} s, {result.extra === 0 ? 'on par' : result.extra > 0 ? `${result.extra} over par` : `${-result.extra} under par`}.
                  {result.record && ' New best.'}
                </p>
              )}
              {showing && <p>{pressName(showing)}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="btn btn-primary" onClick={(e) => { e.currentTarget.blur(); play(deal(sim)); }}>New round</button>
              <button type="button" className="btn" onClick={(e) => { e.currentTarget.blur(); play(round); }}>Try again</button>
              <button type="button" className="btn" disabled={playing} onClick={() => { play(round); setReplay(0); }}>Watch the machine</button>
            </div>
            <p className="mt-4 text-sm text-muted">
              Press the buttons on the watch, or type {watch.buttons.map((b) => b.id).join(', ')}.
              {sim.presses.some((p) => p.endsWith('h')) && ' Hold the button, or add Shift, for a long press.'}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
