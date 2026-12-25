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
  image: z.string().url().optional(),
  price: z.number().optional(), currency: z.string().optional(),
  india: z.boolean().optional(),
});
export type Entry = z.infer<typeof Entry>;

let cached: Entry[] | null = null;

export async function catalog(): Promise<Entry[]> {
  if (cached) return cached;
  try { cached = z.array(Entry).parse(JSON.parse(await readFile('data/catalog.json', 'utf8'))); } catch { return []; }
  return cached;
}
