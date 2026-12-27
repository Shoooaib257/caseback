import { describe, expect, it } from 'vitest';
import { clean, createEnvelope, listen } from '../lib/ticks/envelope';
import { simulate } from '../lib/ticks/simulate';

const SR = 24000;
const sound = { bph: 21600, seconds: 4, sampleRate: SR, snr: 8, jitter: 0 };
const at = (env: { values: Float32Array; rate: number }, t: number) => Math.max(...env.values.slice(Math.round(t * env.rate), Math.round((t + 0.012) * env.rate)));

describe('hearing', () => {
  it('keeps the ticks through a loud low hum', () => {
    const x = simulate(sound).map((v, i) => v + 40 * Math.sin((2 * Math.PI * 50 * i) / SR));
    const env = listen(x, SR);
    expect(at(env, 0.05)).toBeGreaterThan(2 * at(env, 0.13));
  });
  it('gives about 8,000 loudness values a second at any microphone rate', () => {
    for (const rate of [24000, 44100, 48000]) {
      const env = listen(new Float32Array(rate), rate);
      expect(env.rate).toBeGreaterThan(7000);
      expect(env.rate).toBeLessThan(9000);
      expect(Math.abs(env.values.length - env.rate)).toBeLessThanOrEqual(1);
    }
  });
  it('hears the same thing whether sound arrives whole or in pieces', () => {
    const x = simulate(sound);
    const pieces = createEnvelope(SR);
    for (let i = 0; i < x.length; i += 128) pieces.push(x.subarray(i, i + 128));
    expect(pieces.get().values).toEqual(listen(x, SR).values);
  });
  it('caps a knock so it cannot outweigh the ticks', () => {
    const env = listen(simulate({ ...sound, knocks: 1 }), SR);
    const capped = clean(env.values);
    expect(Math.max(...env.values)).toBeGreaterThan(3 * Math.max(...capped));
  });
});
