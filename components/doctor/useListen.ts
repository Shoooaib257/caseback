'use client';
/** Microphone, recording or pretend watch: each becomes the same stream of loudness, read once a second. */
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Result } from '@/lib/ticks/analyse';
import { listen, type Envelope } from '@/lib/ticks/envelope';
import { openMic, type Deps } from '@/lib/ticks/mic';
import { simulate } from '@/lib/ticks/simulate';
import { createStream } from '@/lib/ticks/stream';
import type { Dot } from '@/lib/ticks/trace';

export type Source = 'mic' | 'file' | 'demo';
export const DEMO = { bph: 21600, rate: 12, beatError: 0.6 };
const LONGEST = 300; // seconds of a recording

// Collects the microphone's samples on the audio thread, with their position so a hole shows.
const TAP = `registerProcessor('tap', class extends AudioWorkletProcessor {
  process(inputs) { const c = inputs[0][0]; if (c) this.port.postMessage({ samples: c.slice(), frame: currentFrame }); return true; }
});`;

const browser = (): Deps => ({
  getUserMedia: (c) => navigator.mediaDevices.getUserMedia(c),
  context: () => new AudioContext(),
  async capture(context, stream, onChunk) {
    const url = URL.createObjectURL(new Blob([TAP], { type: 'text/javascript' }));
    try { await context.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    await context.resume();
    const input = context.createMediaStreamSource(stream);
    const tap = new AudioWorkletNode(context, 'tap', { numberOfOutputs: 0 });
    tap.port.onmessage = (e) => onChunk(e.data.samples, e.data.frame);
    input.connect(tap);
    return () => { tap.port.onmessage = null; input.disconnect(); };
  },
});

const PROBLEMS = {
  refused: 'The microphone was not allowed. Allow it in the address bar, or use a recording.',
  missing: 'No microphone was found. Use a recording instead.',
  failed: 'The microphone would not start. Close other apps using it, or use a recording.',
};

export function useListen() {
  const [source, setSource] = useState<Source | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [dots, setDots] = useState<Dot[]>([]);
  const [device, setDevice] = useState<{ name: string; sampleRate: number; processed: boolean } | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [note, setNote] = useState('');
  /** Where the reading on screen came from; it outlasts `source` when listening stops. */
  const [from, setFrom] = useState<Source | null>(null);
  const quit = useRef<() => void>(() => {});

  const stop = useCallback(() => { quit.current(); quit.current = () => {}; setSource(null); }, []);
  useEffect(() => () => quit.current(), []);
  const clear = useCallback(() => { setResult(null); setDots([]); setFrom(null); }, []);

  const start = useCallback(async (kind: Source, quartz: boolean, file?: File) => {
    quit.current();
    setSource(kind); setFrom(kind); setResult(null); setDots([]); setDevice(null); setSeconds(0); setNote('');
    const leave = new AbortController();
    let worker: Worker;
    try { worker = new Worker(new URL('./analyse.worker.ts', import.meta.url), { type: 'module' }); }
    catch { setNote('This browser cannot analyse sound.'); setSource(null); return; }
    let timer = 0, feeding = 0, busy = false, id = 0, bph: number | undefined, release = () => {};
    quit.current = () => { leave.abort(); release(); window.clearInterval(timer); window.clearInterval(feeding); worker.terminate(); };
    worker.onmessage = (e: MessageEvent<{ id: number; result: Result; dots: Dot[] }>) => {
      busy = false;
      if (e.data.id !== id) return; // sound went missing since this was asked
      // A beat that stops fitting is searched for afresh.
      bph = e.data.result.ok ? e.data.result.bph : undefined;
      setResult(e.data.result); setDots(e.data.dots);
    };
    worker.onerror = () => { setNote('The analysis stopped working. Reload the page.'); stop(); };
    const ask = (env: Envelope) => {
      setSeconds(Math.round(env.values.length / env.rate));
      busy = true;
      worker.postMessage({ id, values: env.values, rate: env.rate, options: { quartz, bph } });
    };
    const follow = (sampleRate: number) => {
      const stream = createStream(sampleRate);
      timer = window.setInterval(() => { if (!busy) ask(stream.envelope()); }, 1000);
      return (samples: Float32Array, frame: number) => {
        if (!stream.push(samples, frame)) return;
        id++; bph = undefined; setResult(null); setDots([]);
        setNote('Some sound was lost, so the reading started again.');
      };
    };

    if (kind === 'demo') {
      const rate = 24000, sound = simulate({ ...DEMO, ...(quartz && { bph: 3600, rate: 3 }), seconds: LONGEST, sampleRate: rate, snr: 4 });
      const push = follow(rate);
      let at = 0;
      feeding = window.setInterval(() => { if (at < sound.length) { push(sound.subarray(at, at + rate / 4), at); at += rate / 4; } }, 250);
    } else if (kind === 'mic') {
      let push: ((s: Float32Array, f: number) => void) | null = null;
      const early: [Float32Array, number][] = [];
      const mic = await openMic(browser(), {
        onChunk: (s, f) => { if (push) push(s, f); else early.push([s, f]); },
        onEnd: () => { setNote('The microphone was disconnected.'); stop(); },
      }, leave.signal);
      if (!mic.ok) {
        if (mic.reason !== 'left') { setNote(PROBLEMS[mic.reason]); stop(); }
        return;
      }
      release = mic.stop;
      setDevice({ name: mic.device, sampleRate: mic.sampleRate, processed: mic.processed });
      push = follow(mic.sampleRate);
      early.forEach(([s, f]) => push!(s, f));
    } else {
      const context = new AudioContext();
      try {
        const audio = await context.decodeAudioData(await file!.arrayBuffer());
        if (leave.signal.aborted) return;
        if (audio.duration > LONGEST) setNote('Only the first 5 minutes were read.');
        ask(listen(audio.getChannelData(0).subarray(0, LONGEST * audio.sampleRate), audio.sampleRate));
      } catch {
        if (!leave.signal.aborted) { setNote('That file could not be read as sound. Try an m4a, mp3 or wav recording.'); stop(); }
      } finally { void context.close(); }
    }
  }, [stop]);

  return { source, from, result, dots, device, seconds, note, start, stop, clear };
}
