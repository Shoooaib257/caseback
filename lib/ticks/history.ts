/** Past readings and clock corrections, kept in this browser only. */
export type Position = 'Dial up' | 'Dial down' | 'Crown down';
export interface Entry { at: number; watch: string; position: Position; rate: number; margin: number; bph: number; beatError: number | null }
export type Store = Pick<Storage, 'getItem' | 'setItem'>;
interface History { entries: Entry[]; calibrations: Record<string, number> }

const KEY = 'caseback-doctor';
const num = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
const sound = (e: Entry | null) => !!e && num(e.at) && num(e.rate) && num(e.margin) && num(e.bph) && typeof e.watch === 'string' && typeof e.position === 'string';

export function loadHistory(store: Store): History {
  try {
    const v = JSON.parse(store.getItem(KEY) ?? '{}');
    return {
      entries: Array.isArray(v.entries) ? v.entries.filter(sound) : [],
      calibrations: Object.fromEntries(Object.entries<unknown>(v.calibrations ?? {}).filter(([, x]) => num(x))) as Record<string, number>,
    };
  } catch { return { entries: [], calibrations: {} }; }
}

/** False when the browser refuses to save. */
function change(store: Store, edit: (h: History) => History) {
  try { store.setItem(KEY, JSON.stringify(edit(loadHistory(store)))); return true; } catch { return false; }
}
export const addEntry = (store: Store, entry: Entry) => change(store, (h) => ({ ...h, entries: [...h.entries, entry] }));
export const removeEntry = (store: Store, at: number) => change(store, (h) => ({ ...h, entries: h.entries.filter((e) => e.at !== at) }));
export const setCalibration = (store: Store, device: string, sampleRate: number, value: number) =>
  change(store, (h) => ({ ...h, calibrations: { ...h.calibrations, [`${device}@${sampleRate}`]: value } }));
export const calibrationFor = (store: Store, device: string, sampleRate: number): number | undefined =>
  loadHistory(store).calibrations[`${device}@${sampleRate}`];
