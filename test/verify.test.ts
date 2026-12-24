import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { bundled } from '../data/watches';
import { pdfPages } from '../lib/manuals/pdf';
import { cited, verify } from '../lib/manuals/verify';
import { Watch } from '../lib/schema';

const FILES: Record<string, string> = { 'casio-593': 'casio-593', 'casio-3229': 'casio-3229', 'casio-5611': 'casio-5611', 'seiko-4r36': 'seiko-4r36' };

async function pagesFor(id: string, url: string) {
  const path = `.cache/pdf/${FILES[id]}.pdf`;
  if (!existsSync(path)) {
    mkdirSync('.cache/pdf', { recursive: true });
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    writeFileSync(path, Buffer.from(await res.arrayBuffer()));
  }
  return pdfPages(new Uint8Array(readFileSync(path)));
}

describe.each(bundled.map((w) => [w.model, w] as const))('%s', (_, watch) => {
  it('matches the schema', () => { Watch.parse(watch); });
  it('quotes only what its manual says', async () => {
    const { dropped } = verify(watch, await pagesFor(watch.id, watch.source.url));
    expect(dropped).toEqual([]);
  });
  it('points every step at a real button', () => {
    const ids = new Set(watch.buttons.map((b) => b.id));
    for (const lesson of watch.lessons) for (const s of lesson.steps) if (s.button) expect(ids).toContain(s.button);
  });
});

describe('quote checker', () => {
  const pages = ['Press A to adjust\nseconds.*'];
  it('accepts a real quote across line breaks', () => expect(cited({ page: 1, quote: 'Press A to adjust seconds' }, pages)).toBe(true));
  it('rejects an invented instruction', () => expect(cited({ page: 1, quote: 'Press A to start the heart monitor' }, pages)).toBe(false));
  it('rejects the wrong page and tiny quotes', () => {
    expect(cited({ page: 2, quote: 'Press A to adjust seconds' }, pages)).toBe(false);
    expect(cited({ page: 1, quote: 'Press' }, pages)).toBe(false);
  });
});
