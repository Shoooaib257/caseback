import { normalize } from './manuals/verify';

/** Citizen lists one manual for many calibres: "B020/B030", "B110～B119", "051x (excluding 0510)". A capital X is a letter. */
export function covers(listed: string, asked: string) {
  const id = asked.trim().toUpperCase();
  if (!/^[A-Z0-9]{3,5}$/.test(id)) return false;
  const [main = '', without = ''] = listed.split(/[(（]/);
  if (without.toUpperCase().includes(id)) return false;
  return main.split(/[/,、]/).map((part) => part.trim()).some((part) => {
    const [from = '', to] = part.split(/\s*[～~]\s*/);
    if (to) return id.length === from.length && id.length === to.length && id >= from && id <= to;
    return part.length === id.length && [...part].every((c, i) => c === id[i] || (c === 'x' && /\d/.test(id[i]!)));
  });
}

/** The manual that covers a calibre: listed for it alone first, then as one of a group. */
export function manualFor<T extends { brand: string; module: string; kind: string }>(entries: T[], brand: string, calibre: string): T | undefined {
  const ours = entries.filter((e) => e.kind === 'manual' && normalize(e.brand) === normalize(brand));
  return ours.find((e) => normalize(e.module) === normalize(calibre)) ?? ours.find((e) => covers(e.module, calibre));
}
