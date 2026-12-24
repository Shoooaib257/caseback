import 'server-only';
import { explain, extractManual, UserError } from '../ai';
import type { Watch } from '../schema';
import { getWatch, listWatches, saveWatch } from '../store';
import { casioManualUrl, fetchPdf } from './fetch';
import { pdfPages } from './pdf';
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

async function build(ask: Ask, id: string, say: (s: Stage) => void): Promise<string> {
  say('finding');
  const url = normalize(ask.brand) === 'casio' && ask.module ? casioManualUrl(ask.module) : null;
  if (url) say('downloading');
  const pdf = url ? await fetchPdf(url) : null;
  if (!pdf || !url) {
    throw new UserError(`No official PDF manual found for the ${ask.brand} ${ask.model}, so no instructions were made up. Check ${ask.brand}'s support site with the number on the caseback.`, 'no-manual', 404);
  }

  const pages = await pdfPages(pdf);
  if (pages.length > 120) throw new UserError('That manual is too long to read automatically.', 'too-long', 422);
  say('reading');
  const out = await extractManual(pdf, `${ask.brand} ${ask.model}${ask.module ? `, module ${ask.module}` : ''}`);
  if (!out.covers) throw new UserError('The document found is not for this watch, so it was not used.', 'no-manual', 404);

  say('checking');
  const textChecked = normalize(pages.join('')).length > 300;
  const manual = textChecked ? verify(out.manual, pages).manual : out.manual;
  if (!manual.lessons.length && !manual.buttons.length) throw new UserError('Nothing in that manual could be confirmed against its text.', 'no-manual', 422);

  const watch: Watch = {
    ...out.identity, ...manual, id,
    source: { title: `${out.identity.brand} official manual`, url, textChecked },
  };
  await saveWatch(watch);
  return id;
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
