/** Finds the beat of a watch in a loudness curve by laying one tick-and-tock on top of the next. */
import { clean } from './envelope';

export const BEATS = [18000, 19800, 21600, 25200, 28800, 36000] as const;
export const BINS = 512;
const SMOOTH = 6;
const SEARCH_SECONDS = 30;

/** Length of one tick and tock, in loudness values. */
export const pairLength = (bph: number, rate: number, envRate: number) => ((7200 / bph) / (1 + rate / 86400)) * envRate;

/** The average of every tick-and-tock in [from, to). Ticks add up; noise cancels. */
export function fold(v: Float32Array, length: number, from = 0, to = v.length) {
  const sum = new Float64Array(BINS), count = new Float64Array(BINS);
  for (let i = from; i < to; i++) {
    const turn = i / length;
    const bin = ((turn - Math.floor(turn)) * BINS) | 0;
    sum[bin]! += v[i]!;
    count[bin]!++;
  }
  return sum.map((s, i) => s / (count[i] || 1));
}

/**
 * How clearly a fold shows exactly two ticks half a pair apart, in units of its own noise.
 * One tick alone means the beat is really half as fast; ticks at the quarters mean twice as fast.
 */
export function clarity(folded: Float64Array) {
  const s = folded.map((_, i) => {
    let t = 0;
    for (let j = 0; j < SMOOTH; j++) t += folded[(i + j) % BINS]!;
    return t / SMOOTH;
  });
  const middle = s.slice().sort()[BINS >> 1]!;
  const spread = 1.4826 * s.map((x) => Math.abs(x - middle)).sort()[BINS >> 1]! || 1e-12;
  let first = 0;
  for (let i = 1; i < BINS; i++) if (s[i]! > s[first]!) first = i;
  const near = (offset: number) => {
    let best = -Infinity;
    for (let j = -BINS / 16; j <= BINS / 16; j++) best = Math.max(best, s[(first + offset + j + BINS) % BINS]!);
    return best - middle;
  };
  const two = Math.min(near(0), near(BINS / 2));
  const extra = Math.max(near(BINS / 4), near((3 * BINS) / 4));
  return (two - Math.max(0, extra)) / spread;
}

/** The likeliest beat rate and a rough rate in seconds a day, searched within five minutes a day. */
export function findBeat(values: Float32Array, envRate: number) {
  const v = clean(values.subarray(0, SEARCH_SECONDS * envRate));
  // A step small enough that the ticks stay on top of each other across the whole stretch.
  const step = Math.max(1, (0.002 * 86400) / (v.length / envRate));
  let best = { bph: 0, rate: 0, score: -Infinity };
  for (const bph of BEATS) {
    for (let rate = -300; rate <= 300; rate += step) {
      const score = clarity(fold(v, pairLength(bph, rate, envRate)));
      if (score > best.score) best = { bph, rate, score };
    }
  }
  return best;
}

export interface Options { quartz?: boolean }
export type Result =
  | { ok: false; reason: 'quiet' | 'noisy' | 'quartz' | 'settling' }
  | { ok: true; bph: number; rate: number; margin: number; beatError: number | null; score: number };
export function analyse(_: Float32Array, __: number, ___?: Options): Result { return { ok: false, reason: 'noisy' }; }
