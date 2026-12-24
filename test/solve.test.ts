import { describe, expect, it } from 'vitest';
import { initialF91, pressF91, type Btn, type F91 } from '../lib/f91w';
import { BASE, clockOf, shiftFor, solve, type Goal } from '../lib/solve';
import { SIMS } from '../lib/sim';
import { initialDw, pressDw, type Dw, type DwPress } from '../lib/dw5600';

const sim = SIMS['casio-593']!;

const watch = (over: Partial<F91> = {}): F91 => ({ ...initialF91(), shift: shiftFor({ h: 22, m: 58 }), ...over });
const play = (from: F91, goal: Goal) => (solve(sim, from, goal) as Btn[]).reduce((s, b) => pressF91(s, b, BASE), from);
const keep = { h24: false, signals: 0 } as const;

describe('solver', () => {
  it('sets the time in the fewest presses and leaves the rest alone', () => {
    const goal = { ...keep, time: { h: 7, m: 15 } };
    expect(solve(sim, watch(), goal)).toHaveLength(32);
    const end = play(watch(), goal);
    expect(clockOf(end)).toEqual({ h: 7, m: 15 });
    expect(end).toMatchObject({ mode: 'time', h24: false, signals: 0, dayShift: 0, alarm: { h: 7, m: 0 } });
    expect(new Date(BASE + end.shift).getDate()).toBe(15);
  });
  it('sets the alarm and switches it on without touching the clock', () => {
    const end = play(watch(), { h24: false, signals: 2, alarm: { h: 6, m: 30 } });
    expect(end).toMatchObject({ mode: 'time', signals: 2, alarm: { h: 6, m: 30 }, shift: watch().shift });
  });
  it('switches 24-hour format', () => {
    expect(solve(sim, watch(), { h24: true, signals: 0 })).toEqual(['A']);
  });
  it('finds the seconds field without pressing A on it', () => {
    expect(solve(sim, watch(), { ...keep, at: 'seconds' })).toEqual(['C', 'C', 'C']);
  });
  it('re-routes after a slip that flipped the format', () => {
    const slipped = pressF91(watch(), 'A', BASE);
    expect(play(slipped, { ...keep, time: { h: 22, m: 58 } }).h24).toBe(false);
  });
  it('returns nothing to do when already there', () => {
    expect(solve(sim, watch(), keep)).toEqual([]);
  });
});

describe('solver on the DW-5600', () => {
  const dw = SIMS['casio-3229']!;
  const start: Dw = { ...initialDw(), shift: shiftFor({ h: 22, m: 58 }) };
  const run = (goal: Goal) => solve(dw, start, goal)!.reduce((s, b) => pressDw(s, b as DwPress, BASE), start);

  it('sets the time without moving the date', () => {
    const end = run({ h24: false, signals: 0, time: { h: 7, m: 15 } });
    expect(end.mode).toBe('time');
    expect(clockOf(end)).toEqual({ h: 7, m: 15 });
    expect(new Date(BASE + end.shift).getDate()).toBe(15);
  });
  it('holds A to set the alarm, which switches it on', () => {
    const goal = { h24: false, signals: 2, alarm: { h: 6, m: 30 } } as const;
    expect(solve(dw, start, goal)).toContain('Ah');
    expect(run(goal)).toMatchObject({ mode: 'time', signals: 2, alarm: { h: 6, m: 30 }, shift: start.shift, alarmDate: { month: 0, day: 0 } });
  });
  it('switches 24-hour format from the setting screen', () => {
    expect(solve(dw, start, { h24: true, signals: 0 })).toEqual(['A', 'D', 'A']);
  });
});
