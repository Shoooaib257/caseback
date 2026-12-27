import type { Cite } from '@/lib/schema';
export interface Movement { calibre: string; bph: number; limits?: { fast: number; slow: number }; beatCite: Cite; limitCite?: Cite; pages: string; url: string }
export const movements: Movement[] = [];
