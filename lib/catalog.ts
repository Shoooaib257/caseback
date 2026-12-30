/** Every watch we know of, whether or not its manual has been opened yet. */
import 'server-only';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';

export const Entry = z.object({
  brand: z.string(), name: z.string(), module: z.string(),
  features: z.array(z.string()),
  /** 'manual' opens a guide here; 'card' only links to the maker. */
  kind: z.enum(['manual', 'card']),
  url: z.string().url(),
  text: z.boolean(),
  /** How many step-by-step lessons our parser found. Absent when the manual has not been read. */
  lessons: z.number().optional(),
  image: z.string().url().optional(),
  price: z.number().optional(), currency: z.string().optional(),
  india: z.boolean().optional(),
});
export type Entry = z.infer<typeof Entry>;

/** Citizen lists one manual for many calibres: "B020/B030", "B110～B119", "051x (excluding 0510)". */
export function covers(listed: string, asked: string) {
  const id = asked.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,5}$/.test(id)) return false;
  const [main = '', without = ''] = listed.toUpperCase().split(/[(（]/);
  if (without.includes(id)) return false;
  return main.split(/[/,、]/).map((part) => part.trim()).some((part) => {
    const [from = '', to] = part.split(/\s*[～~]\s*/);
    if (to) return id.length === from.length && id.length === to.length && id >= from && id <= to;
    return part.length === id.length && [...part].every((c, i) => c === id[i] || (c === 'X' && /\d/.test(id[i]!)));
  });
}

let cached: Entry[] | null = null;

export async function catalog(): Promise<Entry[]> {
  if (cached) return cached;
  try { cached = z.array(Entry).parse(JSON.parse(await readFile('data/catalog.json', 'utf8'))); } catch { return []; }
  return cached;
}
