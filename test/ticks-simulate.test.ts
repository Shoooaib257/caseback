import { describe, expect, it } from 'vitest';
import { simulate, tickTimes } from '../lib/ticks/simulate';

const gaps = (t: number[]) => t.slice(1).map((x, i) => x - t[i]!);
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length;
const base = { bph: 21600, seconds: 10, jitter: 0 };

describe('tick times', () => {
  it('come six a second at 21,600 beats an hour', () => {
    const t = tickTimes(base);
    expect(t).toHaveLength(60);
    expect(mean(gaps(t))).toBeCloseTo(1 / 6, 9);
  });
  it('come closer together on a fast watch', () => {
    expect(mean(gaps(tickTimes({ ...base, rate: 60 })))).toBeCloseTo(1 / 6 / (1 + 60 / 86400), 9);
  });
  it('put the beat error on every other tick', () => {
    const [a, b] = gaps(tickTimes({ ...base, beatError: 1 }));
    // Beat error is half the difference between tick-to-tock and tock-to-tick.
    expect((a! - b!) / 2).toBeCloseTo(0.001, 9);
  });
  it('can lose some ticks', () => {
    const n = tickTimes({ ...base, seconds: 60, drop: 0.2 }).length;
    expect(n).toBeGreaterThan(260);
    expect(n).toBeLessThan(320);
  });
});

describe('simulated sound', () => {
  const sound = { ...base, seconds: 1, sampleRate: 24000, snr: 8 };
  it('is the same for the same seed and different for another', () => {
    expect(simulate(sound)).toEqual(simulate(sound));
    expect(simulate({ ...sound, seed: 2 })).not.toEqual(simulate(sound));
  });
  it('is loud at the ticks and quiet between them', () => {
    const x = simulate(sound);
    // A tick rings for about a millisecond, so compare peaks: an average over the window would bury it.
    const loud = (from: number) => Math.max(...x.slice(Math.round(from * 24000), Math.round((from + 0.012) * 24000)).map(Math.abs));
    const first = tickTimes(sound)[0]!;
    expect(loud(first)).toBeGreaterThan(2 * loud(first + 0.08));
  });
  it('can be pure noise, with no ticks at all', () => {
    const x = simulate({ ...sound, snr: 0 });
    expect(x).toHaveLength(24000);
    expect(Math.max(...x.map(Math.abs))).toBeLessThan(6);
  });
});
