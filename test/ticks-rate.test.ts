import { describe, expect, it } from 'vitest';
import { range, sweep, watch } from './ticks-helpers';

describe('rate and margin', () => {
  it('reads a clear watch closely', () => {
    const r = watch({ rate: 12 });
    expect(r).toMatchObject({ ok: true, bph: 21600 });
    if (r.ok) { expect(Math.abs(r.rate - 12)).toBeLessThan(1); expect(r.margin).toBeGreaterThanOrEqual(1); }
  });
  it('is inside its own margin at least 95 times in 100, clear ticks', () => {
    const runs = sweep(range(1, 20), { snr: 5 });
    expect(runs.filter((r) => !r.reading)).toEqual([]);
    expect(runs.filter((r) => !r.inside).length).toBeLessThanOrEqual(1);
  }, 60_000);
  it('does not get worse by listening longer', () => {
    const short = watch({ rate: -20, seconds: 20 }), long = watch({ rate: -20, seconds: 60 });
    if (!short.ok || !long.ok) throw new Error('not read');
    expect(long.margin).toBeLessThanOrEqual(short.margin);
    expect(Math.abs(long.rate + 20)).toBeLessThan(1);
  });
  it('says it is still settling when there is too little to go on', () => {
    expect(watch({ seconds: 8 })).toEqual({ ok: false, reason: 'settling' });
  });
  it('reads a quartz watch when asked to, for calibrating', () => {
    const r = watch({ bph: 3600, rate: 6, seconds: 70 }, { quartz: true });
    expect(r).toMatchObject({ ok: true, bph: 3600 });
    if (r.ok) expect(Math.abs(r.rate - 6)).toBeLessThanOrEqual(r.margin);
  });
});

describe('once the beat is known', () => {
  it('only looks there', () => {
    expect(watch({ rate: 9 }, { bph: 21600 })).toMatchObject({ ok: true, bph: 21600 });
    expect(watch({ rate: 9 }, { bph: 28800 })).toMatchObject({ ok: false });
  });
});
