export interface Envelope { values: Float32Array; rate: number }
export function createEnvelope(_: number) { return { push(_: Float32Array) {}, get: (): Envelope => ({ values: new Float32Array(), rate: 0 }) }; }
export const listen = (_: Float32Array, __: number): Envelope => ({ values: new Float32Array(), rate: 0 });
export const clean = (v: Float32Array) => v;
