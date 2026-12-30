import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { movements } from '../data/movements';
import { cited } from '../lib/manuals/verify';

const limit = (n: number) => String(Math.abs(n));

describe('makers’ limits', () => {
  it('lists the calibres the manuals give figures for', () => {
    expect(movements.map((m) => m.calibre).sort()).toEqual(['4R15', '4R16', '4R36', '6R15', '6S28', '6S37', '7S26', '7S35', '7S36', '8R28', '8R39']);
  });
  it('has the beat and limits inside the quote it cites', () => {
    for (const m of movements) {
      const text = `${m.beatCite.quote} ${m.limitCite?.quote ?? ''}`.replace(/[\s,]/g, '');
      expect(text, m.calibre).toContain(String(m.bph));
      if (m.limits) for (const n of [m.limits.fast, m.limits.slow]) expect(text, m.calibre).toContain(limit(n));
      expect(!!m.limits, m.calibre).toBe(!!m.limitCite);
    }
  });
  // The manuals are the makers' and are not committed; this runs where they have been fetched.
  it.for(movements)('$calibre: every quote is on its page', (m, { skip }) => {
    const file = `.cache/pdf/${m.pages}.txt.json`;
    if (!existsSync(file)) skip(`${file} has not been fetched`);
    const pages = JSON.parse(readFileSync(file, 'utf8')) as string[];
    for (const c of [m.beatCite, m.limitCite]) if (c) expect(cited(c, pages), c.quote).toBe(true);
  });
});
