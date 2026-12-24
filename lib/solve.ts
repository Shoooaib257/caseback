/** The fewest presses from what the watch shows to what the owner wants. */
import type { Sim, SimState } from './sim';

export interface Clock { h: number; m: number }
export interface Goal {
  h24: boolean;
  signals: SimState['signals'];
  time?: Clock;
  alarm?: Clock;
  /** Stop on this screen; timekeeping when left out. */
  at?: 'alarm' | 'seconds';
}

/** A fixed virtual "now" (no daylight-saving change that day), so the search does not tick. */
export const BASE = new Date(2026, 0, 15, 12, 0).getTime();
export const shiftFor = ({ h, m }: Clock) => new Date(2026, 0, 15, h, m).getTime() - BASE;
export const clockOf = (s: SimState): Clock => {
  const d = new Date(BASE + s.shift);
  return { h: d.getHours(), m: d.getMinutes() };
};

const same = (a: Clock, b: Clock) => a.h === b.h && a.m === b.m;

export function reached(s: SimState, g: Goal) {
  const there = g.at === 'seconds' ? s.mode === 'set' && s.field === 0 : s.mode === (g.at ?? 'time')
    // The F-91W sets its alarm without leaving alarm mode.
    && !(s as { alarmField?: number }).alarmField;
  return there && s.h24 === g.h24 && s.signals === g.signals
    && (!g.time || same(clockOf(s), g.time)) && (!g.alarm || same(s.alarm, g.alarm));
}

/** A press may only change what the goal is about: never the date, the seconds, the stopwatch or the timer. */
function allowed<S extends SimState>(sim: Sim<S>, from: S, prev: S, next: S, g: Goal) {
  return (next.h24 === prev.h24 || from.h24 !== g.h24)
    && (next.signals === prev.signals || from.signals !== g.signals)
    && (next.alarm === prev.alarm || !!g.alarm)
    && (next.shift === prev.shift || (!!g.time && prev.mode === 'set' && (prev.field === 1 || prev.field === 2)))
    && sim.keeps(prev, next);
}

export function solve<S extends SimState>(sim: Sim<S>, from: S, goal: Goal): string[] | null {
  if (reached(from, goal)) return [];
  const key = (s: S) => [s.mode, s.field, s.h24, s.signals, s.shift, s.alarm.h, s.alarm.m, ...sim.key(s)].join();
  const seen = new Set([key(from)]);
  const queue: [S, string[]][] = [[from, []]];
  for (let i = 0; i < queue.length; i++) {
    const [state, path] = queue[i]!;
    for (const b of sim.presses) {
      const next = sim.press(state, b, BASE);
      const k = key(next);
      if (seen.has(k) || !allowed(sim, from, state, next, goal)) continue;
      if (reached(next, goal)) return [...path, b];
      seen.add(k);
      queue.push([next, [...path, b]]);
    }
  }
  return null;
}
