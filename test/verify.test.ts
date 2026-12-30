import { describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { bundled } from '../data/watches';
import { pdfPages } from '../lib/manuals/pdf';
import { cited, damaged, verify } from '../lib/manuals/verify';
import { Watch, type Lesson } from '../lib/schema';

const FILES: Record<string, string> = { 'casio-593': 'casio-593', 'casio-3229': 'casio-3229', 'casio-5611': 'casio-5611', 'seiko-4r36': 'seiko-4r36' };

async function pagesFor(id: string, url: string) {
  const path = `.cache/pdf/${FILES[id]}.pdf`;
  if (!existsSync(path)) {
    mkdirSync('.cache/pdf', { recursive: true });
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!res.ok) throw new Error(`Could not download ${url}: ${res.status}`);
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
  it('does not pass a number whose digit the text layer lost', () => {
    const lost = ['On the first day after a \u00180-day month, pull the crown.'];
    expect(cited({ page: 1, quote: '0-day month, pull the crown' }, lost)).toBe(false);
    expect(cited({ page: 1, quote: 'after a 0-day month' }, lost)).toBe(false);
    const lesson = (quote: string): Lesson => ({ id: 'a', title: 'a', group: 'Time', steps: [{ text: 'a', button: null, press: 'none', times: 1, screen: null, cite: { page: 1, quote } }] });
    const empty = { buttons: [], symbols: [], modes: [], special: [], battery: [], water: [], troubleshooting: [] };
    const { manual } = verify({ ...empty, lessons: [lesson('after a 30-day month')] }, lost);
    expect(manual.lessons[0]!.steps[0]!.cite.picture).toBe(true);
    const warned = { ...lesson('pull the crown'), cautions: [{ text: 'x', cite: { page: 1, quote: 'Never do this at night' } }] };
    expect(verify({ ...empty, lessons: [warned] }, lost).manual.lessons).toEqual([]);
  });
  it('spots a step that lost its number', () => {
    expect(damaged('Push the crown in to position in accordance with a time signal.')).toBe(true);
    expect(damaged('Push the crown in to position.')).toBe(true);
    expect(damaged('Turn until \u0018 appears.')).toBe(true);
    for (const fine of ['Push the crown in to position 0.', 'Turn the crown to position the hands.', 'Push it back to the normal position.']) expect(damaged(fine), fine).toBe(false);
  });
  it('rejects the wrong page and tiny quotes', () => {
    expect(cited({ page: 2, quote: 'Press A to adjust seconds' }, pages)).toBe(false);
    expect(cited({ page: 1, quote: 'Press' }, pages)).toBe(false);
  });
});
