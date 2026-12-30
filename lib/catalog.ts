/** Every watch we know of, whether or not its manual has been opened yet. */
import 'server-only';
import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { normalize } from './manuals/verify';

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

/** One model, and the movement its maker says is inside. No calibre means the maker does not say. */
export const Model = z.object({ brand: z.string(), model: z.string(), calibre: z.string().optional(), url: z.string().url() });
export type Model = z.infer<typeof Model>;

function list<T>(file: string, schema: z.ZodType<T>) {
  let cached: T[] | null = null;
  return async (): Promise<T[]> => {
    if (cached) return cached;
    try { cached = z.array(schema).parse(JSON.parse(await readFile(file, 'utf8'))); } catch { return []; }
    return cached;
  };
}
export const catalog = list('data/catalog.json', Entry);
export const models = list('data/models.json', Model);

/** The model with this reference. Seiko's last letter and digit only say which country it was made for. */
export async function modelNamed(ref: string, brand?: string) {
  const plain = (s: string) => normalize(s).replace(/^([a-z]{2,5}\d{2,4})[a-z]\d$/, '$1');
  return (await models()).find((m) => (!brand || normalize(m.brand) === normalize(brand)) && plain(m.model) === plain(ref));
}
