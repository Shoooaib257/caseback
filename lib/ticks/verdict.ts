export interface Limits { fast: number; slow: number }
export function verdict(_: number, __: number, ___: Limits | undefined): 'inside' | 'outside' | 'borderline' | null { return null; }
export const inWords = (_: number, __: number) => '';
export function spread(_: { position: string; rate: number }[]): { from: string; to: string; difference: number } | null { return null; }
export const corrected = (r: { rate: number; margin: number }, _: number | undefined) => ({ rate: 0, margin: 0 });
