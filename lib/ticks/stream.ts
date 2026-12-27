/** Sound arriving a little at a time, kept as the last two minutes of loudness. */
import { createEnvelope } from './envelope';

const KEEP = 120; // seconds

export function createStream(sampleRate: number) {
  let env = createEnvelope(sampleRate, KEEP), next: number | null = null;
  return {
    /** True when sound went missing and listening started over: a hole would bend the rate. */
    push(samples: Float32Array, frame: number) {
      const gap = next !== null && frame !== next;
      if (gap) env = createEnvelope(sampleRate, KEEP);
      next = frame + samples.length;
      env.push(samples);
      return gap;
    },
    envelope: () => env.get(),
  };
}
