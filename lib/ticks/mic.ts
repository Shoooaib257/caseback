export interface Deps {
  getUserMedia(c: MediaStreamConstraints): Promise<MediaStream>;
  context(): AudioContext;
  capture(context: AudioContext, stream: MediaStream, onChunk: (samples: Float32Array, frame: number) => void): Promise<() => void>;
}
export interface Hooks { onChunk(samples: Float32Array, frame: number): void; onEnd(): void }
export type Mic =
  | { ok: true; device: string; sampleRate: number; processed: boolean; stop(): void }
  | { ok: false; reason: 'refused' | 'missing' | 'failed' | 'left' };
export async function openMic(_: Deps, __: Hooks, ___?: AbortSignal): Promise<Mic> { return { ok: false, reason: 'failed' }; }
