export interface Sim { bph: number; seconds: number; rate?: number; beatError?: number; jitter?: number; drop?: number; knocks?: number; snr?: number; sampleRate?: number; seed?: number }
export function tickTimes(_: Sim): number[] { return []; }
export function simulate(_: Sim): Float32Array { return new Float32Array(); }
