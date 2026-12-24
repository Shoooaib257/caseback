import 'server-only';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { bundled } from '@/data/watches';
import { Watch } from './schema';

const DIR = '.cache/watches';
const safeId = (id: string) => /^[a-z0-9-]{1,80}$/.test(id);

export async function getWatch(id: string): Promise<Watch | null> {
  const found = bundled.find((w) => w.id === id);
  if (found) return found;
  if (!safeId(id)) return null;
  try { return Watch.parse(JSON.parse(await readFile(`${DIR}/${id}.json`, 'utf8'))); } catch { return null; }
}

export async function listWatches(): Promise<Watch[]> {
  const files = await readdir(DIR).catch(() => [] as string[]);
  const cached = await Promise.all(files.filter((f) => f.endsWith('.json')).map((f) => getWatch(f.slice(0, -5))));
  return [...bundled, ...cached.filter((w): w is Watch => !!w && !bundled.some((b) => b.id === w.id))];
}

export async function saveWatch(watch: Watch) {
  if (!safeId(watch.id)) throw new Error('Bad watch id');
  await mkdir(DIR, { recursive: true });
  await writeFile(`${DIR}/${watch.id}.json`, JSON.stringify(watch));
}
