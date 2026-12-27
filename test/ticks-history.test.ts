import { describe, expect, it } from 'vitest';
import { addEntry, calibrationFor, loadHistory, removeEntry, setCalibration, type Entry } from '../lib/ticks/history';

function storage(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}
const entry: Entry = { at: 1, watch: '4R36', position: 'Dial up', rate: 4, margin: 2, bph: 21600, beatError: null };

describe('history', () => {
  it('starts empty, keeps readings and deletes them', () => {
    const s = storage();
    expect(loadHistory(s).entries).toEqual([]);
    addEntry(s, entry);
    addEntry(s, { ...entry, at: 2 });
    removeEntry(s, 1);
    expect(loadHistory(s).entries).toEqual([{ ...entry, at: 2 }]);
  });
  it.each(['not json', 'null', '{"entries":5}', '{"entries":[{"at":"x"},null]}'])('survives damaged storage: %s', (raw) => {
    expect(loadHistory(storage({ 'caseback-doctor': raw }))).toEqual({ entries: [], calibrations: {} });
  });
  it('reports when the browser will not save, without losing anything', () => {
    const broken = { getItem: () => null, setItem: () => { throw new Error('full'); } };
    expect(addEntry(broken, entry)).toBe(false);
  });
  it('keeps a correction to the device and sound rate it was measured on', () => {
    const s = storage();
    setCalibration(s, 'Built-in Microphone', 48000, 3.5);
    expect(calibrationFor(s, 'Built-in Microphone', 48000)).toBe(3.5);
    expect(calibrationFor(s, 'Built-in Microphone', 44100)).toBeUndefined();
    expect(calibrationFor(s, 'USB mic', 48000)).toBeUndefined();
  });
});
