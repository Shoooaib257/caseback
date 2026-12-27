/** Opens the microphone for tick listening and is sure to let it go again. The browser parts are passed in. */
export interface Deps {
  getUserMedia(c: MediaStreamConstraints): Promise<MediaStream>;
  context(): AudioContext;
  capture(context: AudioContext, stream: MediaStream, onChunk: Hooks['onChunk']): Promise<() => void>;
}
export interface Hooks {
  /** `frame` counts samples since listening began, so a hole in the sound shows up. */
  onChunk(samples: Float32Array, frame: number): void;
  onEnd(): void;
}
export type Mic =
  | { ok: true; device: string; sampleRate: number; processed: boolean; stop(): void }
  | { ok: false; reason: 'refused' | 'missing' | 'failed' | 'left' };

// Each of these treats a tick as noise and removes it.
const UNTOUCHED = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

export async function openMic(deps: Deps, hooks: Hooks, signal?: AbortSignal): Promise<Mic> {
  let stream: MediaStream;
  try {
    stream = await deps.getUserMedia({ audio: UNTOUCHED });
  } catch (error) {
    const name = (error as Error).name;
    return { ok: false, reason: name === 'NotAllowedError' ? 'refused' : name === 'NotFoundError' ? 'missing' : 'failed' };
  }
  let context: AudioContext | undefined, stopCapture: (() => void) | undefined, stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    stopCapture?.();
    stream.getTracks().forEach((t) => t.stop());
    void context?.close();
  };
  // The visitor may have left while the permission question was still up.
  if (signal?.aborted) { stop(); return { ok: false, reason: 'left' }; }
  try {
    context = deps.context();
    stopCapture = await deps.capture(context, stream, hooks.onChunk);
  } catch {
    stop();
    return { ok: false, reason: 'failed' };
  }
  if (signal?.aborted) { stop(); return { ok: false, reason: 'left' }; }
  const track = stream.getAudioTracks()[0]!;
  track.addEventListener('ended', () => { stop(); hooks.onEnd(); });
  const settings = track.getSettings();
  return {
    ok: true, device: track.label, sampleRate: context.sampleRate, stop,
    processed: !!(settings.echoCancellation || settings.noiseSuppression || settings.autoGainControl),
  };
}
