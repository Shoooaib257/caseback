/** Turns microphone samples into a loudness curve of the high frequencies, where ticks live. */
export interface Envelope { values: Float32Array; rate: number }

const CUT = 3000; // Hz; speech, hum and traffic are mostly below this

/** `keep` limits how many seconds are held, for listening that goes on and on. */
export function createEnvelope(sampleRate: number, keep = Infinity) {
  const step = Math.max(1, Math.round(sampleRate / 8000));
  const a = 1 - Math.exp((-2 * Math.PI * CUT) / sampleRate);
  let low1 = 0, low2 = 0, sum = 0, count = 0, length = 0;
  let out = new Float32Array(8192);
  const most = Math.round((keep * sampleRate) / step);
  return {
    push(samples: Float32Array) {
      for (const x of samples) {
        // Two gentle high-passes in a row.
        low1 += a * (x - low1);
        const high = x - low1;
        low2 += a * (high - low2);
        sum += Math.abs(high - low2);
        if (++count < step) continue;
        if (length >= 2 * most) { out.copyWithin(0, length - most, length); length = most; }
        if (length === out.length) { const more = new Float32Array(length * 2); more.set(out); out = more; }
        out[length++] = sum / step;
        sum = count = 0;
      }
    },
    get: (): Envelope => ({ values: out.slice(Math.max(0, length - most), length), rate: sampleRate / step }),
  };
}

export function listen(samples: Float32Array, sampleRate: number) {
  const env = createEnvelope(sampleRate);
  env.push(samples);
  return env.get();
}

/** Centres the curve on its usual level and stops bangs from outweighing ticks. */
export function clean(values: Float32Array) {
  const usual = values.slice().sort()[values.length >> 1] ?? 0;
  return values.map((v) => Math.min(v, usual * 4) - usual);
}
