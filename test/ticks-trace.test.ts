import { describe, expect, it } from 'vitest';
import { listen } from '../lib/ticks/envelope';
import { simulate } from '../lib/ticks/simulate';
import { trace } from '../lib/ticks/trace';

const dots = (rate: number, snr = 6) => {
  const env = listen(simulate({ bph: 21600, seconds: 20, sampleRate: 24000, snr, rate, jitter: 0 }), 24000);
  return trace(env.values, env.rate, 21600, rate);
};
/** Milliseconds the dots rise each second, from the average of the two ends. */
const slope = (d: { t: number; fast: number }[]) => {
  const end = (part: typeof d) => ({ t: part.reduce((s, p) => s + p.t, 0) / part.length, y: part.reduce((s, p) => s + p.fast, 0) / part.length });
  const a = end(d.slice(0, 20)), b = end(d.slice(-20));
  return (b.y - a.y) / (b.t - a.t);
};

describe('paper strip', () => {
  it('has about one dot a tick', () => {
    expect(dots(0).length).toBeGreaterThan(110);
    expect(dots(0).length).toBeLessThanOrEqual(120);
  });
  it('stays level on time, climbs when fast and falls when slow', () => {
    expect(Math.abs(slope(dots(0)))).toBeLessThan(0.05);
    expect(slope(dots(120))).toBeCloseTo(120 / 86.4, 1);
    expect(slope(dots(-120))).toBeCloseTo(-120 / 86.4, 1);
  });
  it('draws nothing for silence', () => {
    expect(trace(new Float32Array(16000), 8000, 21600, 0)).toEqual([]);
  });
});
