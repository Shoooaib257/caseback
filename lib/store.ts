import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import { bundled } from '../data/watches';
import { Watch } from './schema';

/** One manual we have read, with enough about the maker's PDF to notice when it changes. */
export const Saved = z.object({
  version: z.literal(1),
  watch: Watch,
  readBy: z.enum(['parser', 'ai']),
  parser: z.number().int(),
  sha256: z.string(),
  readAt: z.string(),
  checkedAt: z.string(),
  link: z.enum(['ok', 'changed', 'dead']),
});
export type Saved = z.infer<typeof Saved>;

const safeId = (id: string) => /^[a-z0-9-]{1,80}$/.test(id);
export const sha256 = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

/** Written beside the target and then renamed, so a crash never leaves half a file. */
async function write(dir: string, name: string, data: string | Uint8Array) {
  await mkdir(dir, { recursive: true });
  const draft = `${dir}/.${name}.${randomUUID()}`;
  await writeFile(draft, data);
  await rename(draft, `${dir}/${name}`);
}

/** Guides are kept for good; PDFs are the makers' and only a disposable local copy. */
export function fileStore(guides: string, pdfs: string) {
  const check = (id: string) => { if (!safeId(id)) throw new Error('Bad watch id'); };
  const store = {
    async get(id: string): Promise<Saved | null> {
      if (!safeId(id)) return null;
      const text = await readFile(`${guides}/${id}.json`, 'utf8').catch((e: NodeJS.ErrnoException) => { if (e.code === 'ENOENT') return null; throw e; });
      if (text === null) return null;
      try { return Saved.parse(JSON.parse(text)); } catch (e) { console.error(`${guides}/${id}.json is damaged and was skipped`, e); return null; }
    },
    async list(): Promise<Saved[]> {
      const files = await readdir(guides).catch(() => [] as string[]);
      const all = await Promise.all(files.filter((f) => f.endsWith('.json') && !f.startsWith('.')).map((f) => store.get(f.slice(0, -5))));
      return all.filter((s): s is Saved => !!s);
    },
    async put(saved: Saved) { check(saved.watch.id); await write(guides, `${saved.watch.id}.json`, `${JSON.stringify(Saved.parse(saved), null, 1)}\n`); },
    async getPdf(id: string): Promise<Uint8Array | null> { return safeId(id) ? readFile(`${pdfs}/${id}.pdf`).catch(() => null) : null; },
    async putPdf(id: string, bytes: Uint8Array) { check(id); await write(pdfs, `${id}.pdf`, bytes); },
  };
  return store;
}
export type ManualStore = ReturnType<typeof fileStore>;

export const manuals: ManualStore = fileStore('data/manuals', '.cache/pdf');

const shown = ({ watch, link }: Saved): Watch => ({ ...watch, source: { ...watch.source, link } });

export async function getWatch(id: string): Promise<Watch | null> {
  const found = bundled.find((w) => w.id === id);
  if (found) return found;
  const saved = await manuals.get(id);
  return saved && shown(saved);
}

export async function listWatches(): Promise<Watch[]> {
  const saved = await manuals.list();
  return [...bundled, ...saved.map(shown).filter((w) => !bundled.some((b) => b.id === w.id))];
}
