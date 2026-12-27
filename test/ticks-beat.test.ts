import { describe, expect, it } from 'vitest';
import { BEATS, findBeat } from '../lib/ticks/analyse';
import { listen } from '../lib/ticks/envelope';
import { simulate, type Sim } from '../lib/ticks/simulate';

const hear = (sim: Partial<Sim> & { bph: number }) => {
  const { values, rate } = listen(simulate({ seconds: 20, sampleRate: 24000, snr: 4, ...sim }), 24000);
  return findBeat(values, rate);
};

describe('beat rate', () => {
  it.each(BEATS)('finds %i beats an hour and roughly how fast it runs', (bph) => {
    const found = hear({ bph, rate: 40 });
    expect(found.bph).toBe(bph);
    expect(Math.abs(found.rate - 40)).toBeLessThan(12);
  });
  it('does not mistake 18,000 for 36,000 or the other way round', () => {
    for (const seed of [2, 3, 4]) {
      expect(hear({ bph: 18000, seed, beatError: 2 }).bph).toBe(18000);
      expect(hear({ bph: 36000, seed }).bph).toBe(36000);
    }
  });
  it('still finds it with a fifth of the ticks missing and knocks in the room', () => {
    expect(hear({ bph: 28800, rate: -90, drop: 0.2, knocks: 6 })).toMatchObject({ bph: 28800 });
  });
});
