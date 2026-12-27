import { analyse, type Options } from '../lib/ticks/analyse';
import { listen } from '../lib/ticks/envelope';
import { simulate, type Sim } from '../lib/ticks/simulate';

export const SR = 24000;
export const read = (samples: Float32Array, options?: Options) => {
  const { values, rate } = listen(samples, SR);
  return analyse(values, rate, options);
};
export const watch = (sim: Partial<Sim> = {}, options?: Options) =>
  read(simulate({ bph: 21600, seconds: 30, sampleRate: SR, snr: 4, ...sim }), options);

/** Seeded runs across -60 to +60 s/day: how many land inside the margin shown. */
export function sweep(seeds: number[], sim: Partial<Sim>) {
  return seeds.map((seed) => {
    const rate = ((seed * 37) % 121) - 60;
    const r = watch({ ...sim, rate, seed, beatError: (seed % 5) * 0.3 });
    return { seed, rate, reading: r.ok ? r : null, inside: r.ok && Math.abs(r.rate - rate) <= r.margin };
  });
}
export const range = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i);
