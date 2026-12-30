import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import f91w from '../data/watches/f91w';
vi.mock('server-only', () => ({}));

const home = process.cwd();
const now = '2026-12-30T00:00:00.000Z';
beforeEach(() => {
  const dir = mkdtempSync(`${tmpdir()}/caseback-`);
  mkdirSync(`${dir}/data/manuals`, { recursive: true });
  writeFileSync(`${dir}/data/catalog.json`, JSON.stringify([{ brand: 'Seiko', name: 'Calibre 7T62', module: '7T62', features: [], kind: 'manual', url: 'https://www.seikowatches.com/a.pdf', text: true }]));
  writeFileSync(`${dir}/data/manuals/seiko-7t62.json`, JSON.stringify({ version: 1, watch: { ...f91w, id: 'seiko-7t62', brand: 'Seiko', model: 'Calibre 7T62', module: '7T62', alsoCalled: [], lessons: [] }, readBy: 'parser', parser: 3, sha256: '', readAt: now, checkedAt: now, link: 'ok' }));
  process.chdir(dir);
  vi.resetModules();
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => { process.chdir(home); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('a guide the parser found little in', () => {
  const ask = { brand: 'Seiko', model: 'Calibre 7T62', module: '7T62' };
  it('is opened as it is while the parser has not improved', async () => {
    const fetched = vi.fn(); vi.stubGlobal('fetch', fetched);
    const { resolveManual } = await import('../lib/manuals/resolve');
    expect(await resolveManual(ask, () => {})).toBe('seiko-7t62');
    expect(fetched).not.toHaveBeenCalled();
  });
  it('is tried again by a newer parser, and kept if that fails', async () => {
    const file = 'data/manuals/seiko-7t62.json';
    writeFileSync(file, readFileSync(file, 'utf8').replace('"parser":3', '"parser":2'));
    const fetched = vi.fn(async () => new Response('', { status: 500 })); vi.stubGlobal('fetch', fetched);
    const before = readFileSync('data/manuals/seiko-7t62.json', 'utf8');
    const { resolveManual } = await import('../lib/manuals/resolve');
    expect(await resolveManual(ask, () => {})).toBe('seiko-7t62');
    expect(fetched).toHaveBeenCalled();
    expect(readFileSync('data/manuals/seiko-7t62.json', 'utf8')).toBe(before);
  });
});
