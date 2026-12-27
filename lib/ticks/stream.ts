import type { Envelope } from './envelope';
export function createStream(_: number) { return { push(_: Float32Array, __: number) { return false; }, envelope: (): Envelope => ({ values: new Float32Array(), rate: 0 }) }; }
