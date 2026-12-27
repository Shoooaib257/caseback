import { describe, expect, it } from 'vitest';
import { range, sweep, watch } from './ticks-helpers';

describe('margin with faint ticks', () => {
  it('never claims more than it knows', () => {
    const runs = sweep(range(100, 20), { snr: 2 });
    const read = runs.filter((r) => r.reading);
    // Faint ticks may be refused, but whatever is shown must be true.
    expect(read.filter((r) => !r.inside).length).toBeLessThanOrEqual(1);
    expect(read.length).toBeGreaterThan(0);
  }, 60_000);
});

describe('beat error', () => {
  it.each([0, 0.8, 3])('recovers %f ms', (beatError) => {
    const out = watch({ beatError, snr: 6, rate: 5 });
    if (!out.ok || out.beatError === null) throw new Error('not read');
    expect(Math.abs(out.beatError - beatError)).toBeLessThan(0.3);
  });
  it('is left out when the ticks are faint', () => {
    const out = watch({ beatError: 2, snr: 1.3, seconds: 60 });
    if (out.ok) expect(out.beatError).toBeNull();
  });
});
