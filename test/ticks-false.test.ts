import { describe, expect, it } from 'vitest';
import { simulate } from '../lib/ticks/simulate';
import { read, SR, watch } from './ticks-helpers';

/** Builds a sound from a formula of time, on top of a little hiss. */
const sound = (f: (t: number, i: number) => number, seconds = 30) =>
  simulate({ bph: 21600, seconds, sampleRate: SR, snr: 0 }).map((hiss, i) => hiss + f(i / SR, i));
// A repeatable scramble of an index, for bursts that start and stop irregularly.
const scramble = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

describe('never a number without a watch', () => {
  it('calls silence quiet', () => {
    expect(read(new Float32Array(30 * SR))).toEqual({ ok: false, reason: 'quiet' });
  });
  it.each([1, 2, 3, 4, 5, 6])('refuses plain noise, seed %i', (seed) => {
    expect(watch({ snr: 0, seed })).toMatchObject({ ok: false, reason: 'noisy' });
  });
  it('refuses mains hum', () => {
    expect(read(sound((t) => 30 * Math.sin(2 * Math.PI * 50 * t) + 8 * Math.sin(2 * Math.PI * 150 * t)))).toMatchObject({ ok: false });
  });
  it('refuses music with a steady beat', () => {
    const notes = [440, 660, 880, 3520, 5000];
    expect(read(sound((t) => {
      const beat = Math.floor(t * 2); // 120 a minute
      return 10 * Math.exp(-(t * 2 - beat) * 6) * Math.sin(2 * Math.PI * notes[beat % notes.length]! * t);
    }))).toMatchObject({ ok: false });
  });
  it('refuses speech-like bursts', () => {
    expect(read(sound((t, i) => (scramble(Math.floor(t * 7)) > 0.5 ? 12 * (scramble(i) - 0.5) : 0)))).toMatchObject({ ok: false });
  });
  it('refuses a room full of random knocks', () => {
    expect(watch({ snr: 0, knocks: 90 })).toMatchObject({ ok: false });
  });
  it('does not take a quartz watch for a mechanical one', () => {
    expect(watch({ bph: 3600 })).toEqual({ ok: false, reason: 'quartz' });
  });
});
