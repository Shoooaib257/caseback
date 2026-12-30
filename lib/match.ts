import 'server-only';
import type { Candidate } from '@/app/api/identify/route';
import { covers } from './calibres';
import { catalog, modelNamed } from './catalog';
import { confidence } from './confidence';
import { normalize } from './manuals/verify';
import { searchWatches, summarize } from './search';
import { listWatches } from './store';

/** Finds a watch from typed words alone: guides already loaded, the catalogue, then Casio's numbering. */
export async function matchTyped(description: string): Promise<Candidate[]> {
  const words = description.split(/[\s,.:]+/).filter((t) => t.length > 1);
  const loaded = (await listWatches()).map(summarize)
    .map((w) => ({ w, score: words.filter((t) => searchWatches([w], t).length).length }))
    .filter((h) => h.score > 0).sort((a, b) => b.score - a.score).slice(0, 3)
    .map(({ w }): Candidate => ({
      brand: w.brand, model: w.model, module: w.module, id: w.id,
      level: confidence({ model: w.alsoCalled.find((a) => confidence({ model: a, module: null, match: 'weak' }, description) === 'exact') ?? w.model, module: w.module, match: 'weak' }, description),
      evidence: ['Matched your words against the manuals already loaded'],
    }));
  const exact = loaded.filter((c) => c.level === 'exact');
  if (exact.length) return exact;

  const numbers = words.filter((w) => /\d/.test(w) && w.length >= 3);
  let unnamed: Candidate | undefined;
  for (const ref of numbers.filter((n) => n.length >= 5)) {
    const m = await modelNamed(ref);
    if (m && !m.calibre) unnamed ??= { brand: m.brand, model: m.model, module: null, id: null, level: 'exact', evidence: [`${m.brand} lists this model, but not its movement`] };
    if (m?.calibre) return [{ brand: m.brand, model: m.model, module: m.calibre, id: null, level: 'exact', evidence: [`${m.brand} says this model uses calibre ${m.calibre}`] }];
  }
  const entries = (await catalog()).filter((e) => e.kind === 'manual' && numbers.some((n) => normalize(e.module) === normalize(n) || covers(e.module, n)));
  const said = normalize(description);
  const named = entries.filter((e) => said.includes(normalize(e.brand)));
  const listed = (named.length ? named : entries).slice(0, 3).map((e): Candidate => ({
    brand: e.brand, model: e.name, module: e.module, id: null, level: named.length ? 'exact' : 'unsure', evidence: [`${e.brand} lists a manual for this number`],
  }));
  if (listed.length) return listed;
  if (unnamed) return [unnamed];

  const casio = said.includes('casio') && numbers.find((n) => /^\d{3,4}$/.test(n));
  if (casio) return [{ brand: 'Casio', model: `Module ${casio}`, module: casio, id: null, level: 'unsure', evidence: ['Casio files its manuals by the number in the box on the back. Check it is that one, not the model name'] }];
  return loaded;
}
