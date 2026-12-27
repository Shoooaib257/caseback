import { describe, expect, it, vi } from 'vitest';
import { listen } from '../lib/ticks/envelope';
import { openMic, type Deps } from '../lib/ticks/mic';
import { createStream } from '../lib/ticks/stream';

function fake(over: { fail?: string; captureFails?: boolean; processed?: boolean } = {}) {
  const track = Object.assign(new EventTarget(), {
    label: 'Built-in Microphone', stop: vi.fn(), getSettings: () => ({ noiseSuppression: !!over.processed }),
  });
  const context = { sampleRate: 48000, close: vi.fn(async () => {}) };
  const stopCapture = vi.fn();
  const getUserMedia = vi.fn(async (_: unknown) => {
    if (over.fail) throw Object.assign(new Error(over.fail), { name: over.fail });
    return { getTracks: () => [track], getAudioTracks: () => [track] };
  });
  const deps = {
    getUserMedia, context: () => context,
    capture: vi.fn(async () => { if (over.captureFails) throw new Error('no worklet'); return stopCapture; }),
  } as unknown as Deps;
  return { deps, track, context, stopCapture, getUserMedia };
}
const nothing = { onChunk: () => {}, onEnd: () => {} };

describe('microphone', () => {
  it('asks for untouched sound and names the device', async () => {
    const f = fake();
    const mic = await openMic(f.deps, nothing);
    expect(f.getUserMedia).toHaveBeenCalledWith({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    expect(mic).toMatchObject({ ok: true, device: 'Built-in Microphone', sampleRate: 48000, processed: false });
  });
  it('says when the browser cleans the sound anyway', async () => {
    expect(await openMic(fake({ processed: true }).deps, nothing)).toMatchObject({ processed: true });
  });
  it.each([['NotAllowedError', 'refused'], ['NotFoundError', 'missing'], ['NotReadableError', 'failed']])('%s is reported as %s', async (fail, reason) => {
    expect(await openMic(fake({ fail }).deps, nothing)).toEqual({ ok: false, reason });
  });
  it('lets go of everything when stopped, once', async () => {
    const f = fake();
    const mic = await openMic(f.deps, nothing);
    if (mic.ok) { mic.stop(); mic.stop(); }
    expect(f.track.stop).toHaveBeenCalledTimes(1);
    expect(f.stopCapture).toHaveBeenCalledTimes(1);
    expect(f.context.close).toHaveBeenCalledTimes(1);
  });
  it('lets go and says so when the microphone is unplugged', async () => {
    const f = fake(), onEnd = vi.fn();
    await openMic(f.deps, { ...nothing, onEnd });
    f.track.dispatchEvent(new Event('ended'));
    expect(onEnd).toHaveBeenCalled();
    expect(f.context.close).toHaveBeenCalled();
  });
  it('lets go if listening cannot start', async () => {
    const f = fake({ captureFails: true });
    expect(await openMic(f.deps, nothing)).toEqual({ ok: false, reason: 'failed' });
    expect(f.track.stop).toHaveBeenCalled();
    expect(f.context.close).toHaveBeenCalled();
  });
  it('lets go if the visitor left while the browser was still asking', async () => {
    const f = fake(), leave = new AbortController();
    const opening = openMic(f.deps, nothing, leave.signal);
    leave.abort();
    expect(await opening).toEqual({ ok: false, reason: 'left' });
    expect(f.track.stop).toHaveBeenCalled();
  });
});

describe('stream', () => {
  const chunk = (n: number) => Float32Array.from({ length: 128 }, (_, i) => Math.sin(i + n));
  it('builds the same curve as hearing it all at once', () => {
    const stream = createStream(48000);
    const all = new Float32Array(128 * 40);
    for (let n = 0; n < 40; n++) { stream.push(chunk(n), n * 128); all.set(chunk(n), n * 128); }
    expect(stream.envelope().values).toEqual(listen(all, 48000).values);
  });
  it('starts over when sound goes missing, rather than bending the rate', () => {
    const stream = createStream(48000);
    for (let n = 0; n < 40; n++) stream.push(chunk(n), n * 128);
    expect(stream.push(chunk(0), 1_000_000)).toBe(true);
    expect(stream.envelope().values.length).toBeLessThan(30);
  });
  it('keeps only the last two minutes', () => {
    const stream = createStream(8000);
    const second = new Float32Array(8000);
    for (let n = 0; n < 150; n++) stream.push(second, n * 8000);
    const { values, rate } = stream.envelope();
    expect(values.length).toBe(120 * rate);
  });
});
