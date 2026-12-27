/** Makes the sound of a watch with a known rate, so the listening code has an answer to be held to. */
export interface Sim {
  bph: number; seconds: number;
  /** Seconds a day, fast is positive. */
  rate?: number;
  /** Milliseconds. */
  beatError?: number;
  /** Random wander of each tick, seconds. */
  jitter?: number;
  /** Share of ticks that go unheard. */
  drop?: number;
  /** Loud bangs that are not ticks. */
  knocks?: number;
  /** Tick loudness against noise of 1; 0 is noise alone. */
  snr?: number;
  sampleRate?: number; seed?: number;
}

function random(seed: number) {
  let s = seed >>> 0;
  const next = () => { // mulberry32
    let t = (s = (s + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const gauss = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  return { next, gauss };
}

export function tickTimes({ bph, seconds, rate = 0, beatError = 0, jitter = 0.0002, drop = 0, seed = 1 }: Sim) {
  const { next, gauss } = random(seed);
  const gap = 3600 / bph / (1 + rate / 86400);
  const times: number[] = [];
  for (let i = 0, t = 0.05; t < seconds; i++, t = 0.05 + i * gap) {
    if (next() >= drop) times.push(t + (i % 2 ? beatError / 1000 : 0) + gauss() * jitter);
  }
  return times;
}

export function simulate(sim: Sim) {
  const { seconds, sampleRate = 48000, snr = 6, knocks = 0, seed = 1 } = sim;
  const { next, gauss } = random(seed + 1);
  const x = new Float32Array(Math.round(seconds * sampleRate));
  for (let i = 0; i < x.length; i++) x[i] = gauss();
  // A decaying ring: when it starts, how loud, its pitch and how fast it dies.
  const ring = (at: number, loud: number, hz: number, decay: number) => {
    const from = Math.max(0, Math.round(at * sampleRate));
    for (let k = 0; k < sampleRate * decay * 5 && from + k < x.length; k++) {
      x[from + k]! += loud * Math.exp(-k / (sampleRate * decay)) * Math.sin((2 * Math.PI * hz * k) / sampleRate);
    }
  };
  // One tick is three small strikes of the escapement; the last is the loudest.
  if (snr) for (const t of tickTimes(sim)) {
    ring(t, snr * 0.5, 6500, 0.0006);
    ring(t + 0.003, snr * 0.35, 5500, 0.0006);
    ring(t + 0.008, snr, 7000, 0.0009);
  }
  for (let k = 0; k < knocks; k++) ring(next() * seconds, (snr || 3) * 15, 3000, 0.02);
  return x;
}
