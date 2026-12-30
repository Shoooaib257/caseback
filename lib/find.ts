import 'server-only';
import { covers, manualFor } from './calibres';
import { catalog, models, type Entry } from './catalog';
import { casioManualUrl } from './manuals/fetch';
import { normalize } from './manuals/verify';
import { listWatches } from './store';

const SHOWN = 24;

/** Casio publishes no list of its modules and refuses to be scanned, so a typed number is offered unchecked. */
function casioModule(words: string[], others: boolean): Entry | null {
  const [module, ...more] = words.filter((w) => /^\d{3,4}$/.test(w));
  const rest = words.filter((w) => w !== module);
  const url = module && !more.length && rest.every((w) => /^(casio|gshock|module)$/.test(w)) && (rest.length || !others) && casioManualUrl(module);
  return url ? { brand: 'Casio', name: `Module ${module}`, module: module!, url, kind: 'manual', text: false, features: ['Not checked yet'] } : null;
}

/** Searches every listed manual and model. "india" finds Indian makers. */
export async function find(query: string): Promise<{ total: number; entries: Entry[] }> {
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  const entries = await catalog();
  if (!words.length) return { total: entries.length + (await models()).length, entries: [] };
  const matches = (hay: string, module: string) => words.every((w) => hay.includes(w) || covers(module, w));
  const manuals = entries.filter((e) => matches(normalize([e.brand, e.name, e.module, ...e.features, e.india ? 'made in india' : ''].join(' ')), e.module));
  const named = (await models()).filter((m) => matches(normalize(`${m.brand} ${m.model} ${m.calibre ?? ''}`), m.calibre ?? ''));

  const guides = await listWatches();
  const asEntry = (m: (typeof named)[number]): Entry => {
    const manual = m.calibre ? manualFor(entries, m.brand, m.calibre) : undefined;
    const guide = guides.find((w) => normalize(w.brand) === normalize(m.brand) && w.module === m.calibre);
    return {
      brand: m.brand, name: m.model, module: m.calibre ?? '', url: m.url, text: manual?.text ?? false,
      kind: manual || guide ? 'manual' : 'card', features: m.calibre ? [`Calibre ${m.calibre}`] : [],
      ...(guide ? { lessons: guide.lessons.length } : manual && { lessons: manual.lessons }),
    };
  };
  const typed = casioModule(words, manuals.length + named.length > 0);
  const casio = typed && !guides.some((w) => normalize(w.brand) === 'casio' && w.module === typed.module) ? [typed] : [];
  const found = [...casio, ...manuals, ...named.slice(0, SHOWN).map(asEntry)];
  return { total: casio.length + manuals.length + named.length, entries: found.slice(0, SHOWN) };
}
