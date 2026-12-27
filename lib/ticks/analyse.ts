/** Finds the beat of a watch in a loudness curve by laying one tick-and-tock on top of the next. */
import { clean } from './envelope';

export const BEATS = [18000, 19800, 21600, 25200, 28800, 36000] as const;
export const BINS = 512;
const SMOOTH = 6;
const SEARCH_SECONDS = 30;

/** Length of one tick and tock, in loudness values. */
export const pairLength = (bph: number, rate: number, envRate: number) => ((7200 / bph) / (1 + rate / 86400)) * envRate;

/** The average of every tick-and-tock in [from, to). Ticks add up; noise cancels. */
export function fold(v: Float32Array, length: number, from = 0, to = v.length, bins = BINS) {
  const sum = new Float64Array(bins), count = new Float64Array(bins);
  for (let i = from; i < to; i++) {
    const turn = i / length;
    const bin = ((turn - Math.floor(turn)) * bins) | 0;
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
export function findBeat(values: Float32Array, envRate: number, beats: readonly number[] = BEATS) {
  const v = clean(values.subarray(0, SEARCH_SECONDS * envRate));
  // A step small enough that the ticks stay on top of each other across the whole stretch.
  const step = Math.max(1, (0.002 * 86400) / (v.length / envRate));
  let best = { bph: 0, rate: 0, score: -Infinity };
  for (const bph of beats) {
    for (let rate = -300; rate <= 300; rate += step) {
      const score = clarity(fold(v, pairLength(bph, rate, envRate)));
      if (score > best.score) best = { bph, rate, score };
    }
  }
  return best;
}

export interface Options {
  quartz?: boolean;
  /** The beat already found, so only it need be searched. */
  bph?: number;
}
export type Result =
  | { ok: false; reason: 'quiet' | 'noisy' | 'quartz' | 'settling' }
  | { ok: true; bph: number; rate: number; margin: number; beatError: number | null; score: number };

const SILENT = 1e-4; // loudness of a muted or missing microphone
const HEARD = 4; // noise alone scores 2 at most over many seeds
const CLEAR = 15; // and below this the two ticks are too ragged to time against each other
const FEWEST = 5; // slices needed to fit a line through
const WIDEST = 8; // s/day; a wider margin than this says nothing useful
const FLOOR = 1; // the fit is surer of itself than the sound justifies

/** How far `a` sits after `b`, in bins, looking no further than `reach` either way. */
function lag(a: Float64Array, b: Float64Array, reach: number) {
  const n = a.length;
  const match: number[] = [];
  let best = 0;
  for (let l = -reach; l <= reach; l++) {
    let sum = 0;
    for (let k = 0; k < n; k++) sum += a[(k + l + n) % n]! * b[k]!;
    match.push(sum);
    if (sum > match[best]!) best = match.length - 1;
  }
  const before = match[best - 1], at = match[best]!, after = match[best + 1];
  const fine = before === undefined || after === undefined ? 0 : (0.5 * (before - after)) / (before - 2 * at + after || 1);
  return best - reach + fine;
}

/** Times each slice of sound against all the others and fits a line: its slope is what the rate is still out by. */
function refine(v: Float32Array, envRate: number, bph: number, start: number) {
  const seconds = Math.max(3, (6 * 7200) / bph);
  const size = Math.round(seconds * envRate), slices = Math.floor(v.length / size);
  if (slices < FEWEST) return null;
  let rate = start, margin = Infinity;
  // A quartz pair is two seconds long, so it needs finer bins to place its ticks.
  const fine = bph === 3600 ? 8 : 1, bins = BINS * fine;
  for (let pass = 0; pass < 5; pass++) {
    const length = pairLength(bph, rate, envRate);
    const folds = Array.from({ length: slices }, (_, i) => fold(v, length, i * size, (i + 1) * size, bins));
    const all = folds[0]!.map((_, k) => folds.reduce((t, f) => t + f[k]!, 0));
    let points = folds.map((f, i) => ({
      t: (i + 0.5) * seconds,
      // Leaving the slice out of what it is compared with stops it agreeing with itself.
      late: (lag(f, all.map((x, k) => x - f[k]!), (pass ? 12 : 40) * fine) * (length / envRate)) / bins,
    }));
    const fit = () => {
      const mt = points.reduce((s, p) => s + p.t, 0) / points.length, my = points.reduce((s, p) => s + p.late, 0) / points.length;
      const xx = points.reduce((s, p) => s + (p.t - mt) ** 2, 0);
      const slope = points.reduce((s, p) => s + (p.t - mt) * (p.late - my), 0) / xx;
      const off = points.map((p) => p.late - my - slope * (p.t - mt));
      return { slope, off, error: Math.sqrt(off.reduce((s, o) => s + o * o, 0) / (points.length - 2) / xx) };
    };
    // A slice with a bang in it lands far from the line; leave it out.
    const first = fit();
    const usual = first.off.map(Math.abs).sort((a, b) => a - b)[points.length >> 1]!;
    const kept = points.filter((_, i) => Math.abs(first.off[i]!) <= 4 * usual + 1e-4);
    if (kept.length >= FEWEST) points = kept;
    const { slope, error } = fit();
    rate -= slope * 86400; // ticks arriving later than expected mean the watch is slower
    // Student's t for 95%: a line through few points is far less sure than it looks.
    const free = points.length - 2;
    margin = (1.96 + 2.4 / free + 3 / free ** 2) * error * 86400;
  }
  return { rate, margin: Math.max(FLOOR, margin) };
}

/** Half the difference between tick-to-tock and tock-to-tick, in milliseconds. */
function beatErrorOf(folded: Float64Array, pairSeconds: number) {
  let first = 0;
  for (let i = 1; i < BINS; i++) if (folded[i]! > folded[first]!) first = i;
  const around = (centre: number) => Float64Array.from({ length: BINS / 4 }, (_, i) => folded[(centre + i - BINS / 8 + BINS) % BINS]!);
  // Compare the two ticks: how far the second sits from exactly half way.
  const shift = lag(around(first + BINS / 2), around(first), BINS / 16);
  return (Math.abs(shift) * pairSeconds * 1000) / BINS;
}

/**
 * A quartz watch ticks once a second, which also fits neatly inside several mechanical beats.
 * It gives itself away by being far louder, once a second, than it is at the beat that was matched.
 */
function onceASecond(v: Float32Array, envRate: number, matched: Float64Array) {
  const height = (f: Float64Array) => Math.max(...f) - f.slice().sort()[f.length >> 1]!;
  let peak = 0;
  for (let rate = -30; rate <= 30; rate += 3) peak = Math.max(peak, height(fold(v, envRate / (1 + rate / 86400))));
  return peak > 2.5 * height(matched);
}

export function analyse(values: Float32Array, envRate: number, { quartz = false, bph }: Options = {}): Result {
  if (!values.some((x) => x > SILENT)) return { ok: false, reason: 'quiet' };
  const found = findBeat(values, envRate, quartz ? [3600] : bph ? [bph] : BEATS);
  const v = clean(values);
  const length = pairLength(found.bph, found.rate, envRate);
  if (!quartz && onceASecond(v, envRate, fold(v, length))) return { ok: false, reason: 'quartz' };
  if (found.score < HEARD) return { ok: false, reason: 'noisy' };
  const fitted = refine(v, envRate, found.bph, found.rate);
  if (!fitted || fitted.margin > WIDEST) return { ok: false, reason: 'settling' };
  const pair = pairLength(found.bph, fitted.rate, envRate);
  const folded = fold(v, pair);
  const score = clarity(folded);
  return {
    ok: true, bph: found.bph, score, ...fitted,
    beatError: quartz || score < CLEAR ? null : beatErrorOf(folded, pair / envRate),
  };
}
