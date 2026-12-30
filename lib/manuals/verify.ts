import type { Cite, Manual } from '../schema';

export const normalize = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Characters a PDF's fonts leave behind when they do not say what a glyph is. Often a lost digit. */
const LOST = /[\x00-\x08\x0b\x0c\x0e-\x1f\ufffd\ue000-\uf8ff]/;
const MARK = '\x01';
const marked = (s: string) => s.split(new RegExp(LOST, 'g')).map(normalize).join(MARK);

/** True when an instruction has lost a character, or stops where a crown position number belongs. */
export const damaged = (text: string) =>
  LOST.test(text) || /\bto position\s*(?:$|[.,;:()]|(?:and|for|in|to|until|when|while|with)\b)/i.test(text);

/**
 * A quote counts only if it is long enough to mean something and sits on the cited page.
 * 'picture' when it fits only by letting a lost character stand for one digit.
 */
function match(cite: Cite, pages: string[]): 'text' | 'picture' | null {
  const q = normalize(cite.quote);
  if (q.length < 10) return null;
  const page = marked(pages[cite.page - 1] ?? '');
  // "0-day month" is not what a page says when a lost digit sits right before it.
  const find = (body: string) => new RegExp(`${/^\p{N}/u.test(q) ? `(?<!${MARK})` : ''}${body}${/\p{N}$/u.test(q) ? `(?!${MARK})` : ''}`, 'u').test(page);
  if (find(q)) return 'text';
  return find(q.replace(/\d/g, (d) => `[${d}${MARK}]`)) ? 'picture' : null;
}
export const cited = (cite: Cite, pages: string[]) => match(cite, pages) !== null;

/** Drops every statement whose quote is not in the manual. Returns what was dropped, and marks quotes that needed the picture. */
export function verify<T extends Manual>(manual: T, pages: string[]) {
  const dropped: Cite[] = [];
  const ok = (x: { cite: Cite }) => {
    const how = match(x.cite, pages);
    if (!how) dropped.push(x.cite);
    if (how === 'picture') x.cite.picture = true;
    return how !== null;
  };
  const clean: T = {
    ...manual,
    buttons: manual.buttons.map((b) => ({ ...b, uses: b.uses.filter(ok) })),
    // A procedure with a missing step or a lost warning is worse than no procedure.
    lessons: manual.lessons.filter((l) => [...l.steps, ...(l.cautions ?? [])].map(ok).every(Boolean) && l.steps.length > 0),
    symbols: manual.symbols.filter(ok),
    modes: manual.modes.filter(ok), special: manual.special.filter(ok),
    battery: manual.battery.filter(ok), water: manual.water.filter(ok),
    troubleshooting: manual.troubleshooting
      .map((t) => ({ ...t, steps: t.steps.filter(ok) }))
      .filter((t) => t.steps.length > 0),
  };
  return { manual: clean, dropped };
}
