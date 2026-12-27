/** Where each tick goes on the paper strip: how far ahead of a perfect watch it arrived. */
import { fold, pairLength, BINS } from './analyse';
import { clean } from './envelope';

/** `t` in seconds, `fast` in milliseconds. */
export interface Dot { t: number; fast: number }

export function trace(values: Float32Array, envRate: number, bph: number, rate: number): Dot[] {
  const v = clean(values);
  const length = pairLength(bph, rate, envRate);
  const folded = fold(v, length);
  let first = 0;
  for (let i = 1; i < BINS; i++) if (folded[i]! > folded[first]!) first = i;
  if (!(folded[first]! > 0)) return [];

  const gap = length / 2, reach = Math.round(0.005 * envRate);
  const perfect = pairLength(bph, 0, envRate) / 2;
  // A heard tick stands well clear of the usual level.
  const floor = folded[first]! / 3;
  const start = ((first / BINS) * length) % gap;
  const dots: Dot[] = [];
  for (let n = 0; start + n * gap + reach < v.length; n++) {
    const expected = Math.round(start + n * gap);
    let at = -1;
    for (let i = Math.max(0, expected - reach); i <= expected + reach; i++) if (at < 0 || v[i]! > v[at]!) at = i;
    if (at >= 0 && v[at]! > floor) dots.push({ t: at / envRate, fast: ((n * perfect - (at - start)) / envRate) * 1000 });
  }
  return dots;
}
