import type { Cite, Manual } from '../schema';

export const normalize = (s: string) => s.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** A quote counts only if it is long enough to mean something and sits on the cited page. */
export function cited(cite: Cite, pages: string[]) {
  const q = normalize(cite.quote);
  return q.length >= 10 && normalize(pages[cite.page - 1] ?? '').includes(q);
}

/** Drops every statement whose quote is not in the manual. Returns what was dropped. */
export function verify<T extends Manual>(manual: T, pages: string[]) {
  const dropped: Cite[] = [];
  const ok = (x: { cite: Cite }) => cited(x.cite, pages) || (dropped.push(x.cite), false);
  const clean: T = {
    ...manual,
    buttons: manual.buttons.map((b) => ({ ...b, uses: b.uses.filter(ok) })),
    // A procedure with a missing step is worse than no procedure.
    lessons: manual.lessons.filter((l) => l.steps.map(ok).every(Boolean) && l.steps.length > 0),
    symbols: manual.symbols.filter(ok),
    modes: manual.modes.filter(ok), special: manual.special.filter(ok),
    battery: manual.battery.filter(ok), water: manual.water.filter(ok),
    troubleshooting: manual.troubleshooting
      .map((t) => ({ ...t, steps: t.steps.filter(ok) }))
      .filter((t) => t.steps.length > 0),
  };
  return { manual: clean, dropped };
}
