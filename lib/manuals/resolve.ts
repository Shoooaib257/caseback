import 'server-only';
import { mkdir, writeFile } from 'node:fs/promises';
import { explain, extractManual, UserError } from '../ai';
import type { Watch } from '../schema';
import { getWatch, listWatches, saveWatch } from '../store';
import { catalog } from '../catalog';
import { blocks } from './layout';
import { casioManualUrl, fetchPdf } from './fetch';
import { features, lessons, manualFrom } from './parse';
import { pdfPages, sheets } from './pdf';
import { normalize, verify } from './verify';

export interface Ask { brand: string; model: string; module: string | null }
export type Stage = 'finding' | 'downloading' | 'reading' | 'checking';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const running = new Map<string, Promise<string>>();

/** A manual we already have, matched on module number or exact model name. */
export async function known({ brand, model, module }: Ask) {
  return (await listWatches()).find((w) => normalize(w.brand) === normalize(brand) && (
    (module && normalize(w.module) === normalize(module)) || [w.model, ...w.alsoCalled].some((n) => normalize(n) === normalize(model))
  ));
}

/** The official PDF for this watch: from the catalogue, or Casio's filing by module number. */
async function manualUrl({ brand, module }: Ask) {
  if (!module) return null;
  const listed = (await catalog()).find((e) => e.url && normalize(e.brand) === normalize(brand) && normalize(e.module) === normalize(module));
  return listed?.url ?? (normalize(brand) === 'casio' ? casioManualUrl(module) : null);
}

async function build(ask: Ask, id: string, say: (s: Stage) => void): Promise<string> {
  say('finding');
  const url = await manualUrl(ask);
  if (url) say('downloading');
  const pdf = url ? await fetchPdf(url) : null;
  if (!pdf || !url) {
    throw new UserError(`No official PDF manual found for the ${ask.brand} ${ask.model}, so no instructions were made up. Check ${ask.brand}'s support site with the number on the caseback.`, 'no-manual', 404);
  }
  await saveWatch(await readManual(ask, id, url, pdf, say));
  // The page view draws from this copy, so the maker is asked only once.
  await mkdir('.cache/pdf', { recursive: true });
  await writeFile(`.cache/pdf/${id}.pdf`, pdf);
  return id;
}

/** Turns a manual into a guide: by its own numbering first, with AI only when that finds too little. */
export async function readManual(ask: Ask, id: string, url: string, pdf: Uint8Array, say: (s: Stage) => void): Promise<Watch> {
  say('reading');
  const raw = await sheets(pdf);
  if (raw.length > 120) throw new UserError('That manual is too long to read automatically.', 'too-long', 422);
  const layout = blocks(raw);
  const text = layout.flatMap((b) => b.lines).join('\n');
  // The parser knows how Casio lays out a procedure. On other makers' tables it reads nonsense.
  const found = normalize(ask.brand) === 'casio' ? lessons(layout) : [];

  if (found.length < 2 && process.env.GEMINI_API_KEY) {
    try { return await readWithAi(ask, id, url, pdf, say); }
    catch (error) { console.error(error); }
  }

  say('checking');
  const pages = raw.map((_, i) => layout.filter((b) => b.page === i + 1).flatMap((b) => b.lines).join('\n'));
  const { manual } = verify(manualFrom(found), pages);
  const searchable = normalize(text).length > 300;
  return {
    ...manual, id, brand: ask.brand, model: ask.model, module: ask.module ?? '', alsoCalled: [],
    kind: 'From the official manual', face: 'digital', shape: 'square', unplaced: true, features: features(text),
    intro: manual.lessons.length ? `${manual.lessons.length} ${manual.lessons.length === 1 ? 'procedure' : 'procedures'}, read from the maker's own manual.`
      : searchable ? 'This manual opens as its original pages.' : 'This manual is scanned pictures, so it opens as its original pages.',
    caveat: `Check that the back of your watch shows ${ask.module || ask.model}.`,
    source: { title: `${ask.brand} official manual`, url, textChecked: searchable },
  };
}

async function readWithAi(ask: Ask, id: string, url: string, pdf: Uint8Array, say: (s: Stage) => void): Promise<Watch> {
  const pages = await pdfPages(pdf);
  const out = await extractManual(pdf, `${ask.brand} ${ask.model}${ask.module ? `, module ${ask.module}` : ''}`);
  if (!out.covers) throw new UserError('The document found is not for this watch, so it was not used.', 'no-manual', 404);
  say('checking');
  const textChecked = normalize(pages.join('')).length > 300;
  const manual = textChecked ? verify(out.manual, pages).manual : out.manual;
  if (!manual.lessons.length && !manual.buttons.length) throw new UserError('Nothing in that manual could be confirmed against its text.', 'no-manual', 422);
  return { ...out.identity, ...manual, id, source: { title: `${out.identity.brand} official manual`, url, textChecked } };
}

export async function resolveManual(ask: Ask, say: (s: Stage) => void): Promise<string> {
  const have = await known(ask);
  if (have) return have.id;
  const id = slug(`${ask.brand} ${ask.module || ask.model}`).slice(0, 80);
  if (!id) throw new UserError('Tell us the brand and model first.', 'bad-input', 400);
  if (await getWatch(id)) return id;
  // Two tabs asking for the same manual share one extraction.
  let job = running.get(id);
  if (!job) {
    job = build(ask, id, say).catch((e) => { throw explain(e); }).finally(() => running.delete(id));
    running.set(id, job);
  }
  return job;
}
