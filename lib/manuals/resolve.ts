import 'server-only';
import { explain, UserError } from '../ai';
import type { Watch } from '../schema';
import { getWatch, listWatches, manuals, sha256, type Saved } from '../store';
import { movementIn } from '../families';
import { covers, manualFor } from '../calibres';
import { catalog, modelNamed } from '../catalog';
import { blocks } from './layout';
import { casioManualUrl, fetchPdf } from './fetch';
import { brand } from './brands';
import { features, manualFrom } from './parse';
import { sheets } from './pdf';
import { normalize, verify } from './verify';

export interface Ask { brand: string; model: string; module: string | null }
export type Stage = 'finding' | 'downloading' | 'reading' | 'checking';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Raise when a parser improves, so guides it read thinly are read again. */
const PARSER = 3;

/** A guide the parser found little in, now that a newer parser could do better. */
async function weak(id: string) {
  const saved = await manuals.get(id);
  return saved?.readBy === 'parser' && saved.watch.lessons.length < brand(saved.watch.brand).enough && saved.parser < PARSER;
}

const running = new Map<string, Promise<string>>();

/** A manual we already have, matched on module number or exact model name. */
export async function known({ brand: maker, model, module }: Ask) {
  const ours = (await listWatches()).filter((w) => normalize(w.brand) === normalize(maker));
  return ours.find((w) => (module && normalize(w.module) === normalize(module)) || [w.model, ...w.alsoCalled].some((n) => normalize(n) === normalize(model)))
    ?? ours.find((w) => module && covers(w.module, module));
}

/** Every model with the same movement shares one guide, so a guide is named after the manual, not the model asked for. */
async function byManual(ask: Ask): Promise<Ask> {
  const entry = ask.module && manualFor(await catalog(), ask.brand, ask.module);
  return entry ? { brand: entry.brand, model: entry.name, module: entry.module } : ask;
}

/** The official PDF for this watch: from the catalogue, or Casio's filing by module number. */
async function manualUrl({ brand, module }: Ask) {
  if (!module) return null;
  return manualFor(await catalog(), brand, module)?.url ?? (normalize(brand) === 'casio' ? casioManualUrl(module) : null);
}

async function build(ask: Ask, id: string, say: (s: Stage) => void): Promise<string> {
  say('finding');
  const url = await manualUrl(ask);
  if (url) say('downloading');
  const pdf = url ? await fetchPdf(url) : null;
  if (!pdf || !url) {
    const page = (await modelNamed(ask.model, ask.brand))?.url;
    throw new UserError(`No official PDF manual we can open here for the ${ask.brand} ${ask.model}, so no instructions were made up. ${page ? `The maker's own page for it: ${page}` : `Check ${ask.brand}'s support site with the number on the caseback.`}`, 'no-manual', 404);
  }
  const { watch, readBy } = await readManual(ask, id, url, pdf, say);
  // The page view draws from this copy, so the maker is asked only once.
  await manuals.putPdf(id, pdf);
  const now = new Date().toISOString();
  await manuals.put({ version: 1, watch, readBy, parser: PARSER, sha256: sha256(pdf), readAt: now, checkedAt: now, link: 'ok' });
  return id;
}

/** Turns a manual into a guide by its own numbering. With no lessons found, it opens as original pages. */
export async function readManual(ask: Ask, id: string, url: string, pdf: Uint8Array, say: (s: Stage) => void): Promise<Pick<Saved, 'watch' | 'readBy'>> {
  say('reading');
  const raw = await sheets(pdf);
  if (raw.length > 120) throw new UserError('That manual is too long to read automatically.', 'too-long', 422);
  const layout = blocks(raw);
  const text = layout.flatMap((b) => b.lines).join('\n');
  const { lessons, look } = brand(ask.brand);
  const found = lessons?.(layout, raw) ?? [];

  say('checking');
  const pages = raw.map((_, i) => layout.filter((b) => b.page === i + 1).flatMap((b) => b.lines).join('\n'));
  const { manual } = verify(manualFrom(found), pages);
  const searchable = normalize(text).length > 300;
  const watch: Watch = {
    ...manual, id, brand: ask.brand, model: ask.model, module: ask.module ?? '', alsoCalled: [],
    kind: 'From the official manual', ...look(text), unplaced: true, features: features(text),
    intro: manual.lessons.length ? `${manual.lessons.length} ${manual.lessons.length === 1 ? 'procedure' : 'procedures'}, read from the maker's own manual.`
      : searchable ? 'This manual opens as its original pages.' : 'This manual is scanned pictures, so it opens as its original pages.',
    caveat: `Check that the back of your watch shows ${ask.module || ask.model}.`,
    source: { title: `${ask.brand} official manual`, url, textChecked: searchable },
  };
  return { watch, readBy: 'parser' };
}

export async function resolveManual(asked: Ask, say: (s: Stage) => void): Promise<string> {
  const exact = movementIn(asked.brand, asked.model)
    ?? { ...asked, module: asked.module || ((await modelNamed(asked.model, asked.brand))?.calibre ?? null) };
  const have = await known(exact);
  if (have && !(await weak(have.id))) return have.id;
  const ask = await byManual(exact);
  const id = have?.id ?? slug(`${ask.brand} ${ask.module || ask.model}`).slice(0, 80);
  if (!id) throw new UserError('Tell us the brand and model first.', 'bad-input', 400);
  if (!have && await getWatch(id) && !(await weak(id))) return id;
  // Two tabs asking for the same manual share one extraction.
  let job = running.get(id);
  if (!job) {
    job = build(ask, id, say).catch((e) => {
      // A second try at a thin guide must not cost the owner the one they had.
      if (have) { console.error(e); return have.id; }
      throw explain(e);
    }).finally(() => running.delete(id));
    running.set(id, job);
  }
  return job;
}
