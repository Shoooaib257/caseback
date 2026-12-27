export type Position = 'Dial up' | 'Dial down' | 'Crown down';
export interface Entry { at: number; watch: string; position: Position; rate: number; margin: number; bph: number; beatError: number | null }
export type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const loadHistory = (_: Store): { entries: Entry[]; calibrations: Record<string, number> } => ({ entries: [], calibrations: {} });
export const addEntry = (_: Store, __: Entry) => true;
export const removeEntry = (_: Store, __: number) => true;
export const setCalibration = (_: Store, __: string, ___: number, ____: number) => true;
export const calibrationFor = (_: Store, __: string, ___: number): number | undefined => undefined;
