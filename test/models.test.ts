import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { covers, manualFor } from '../lib/calibres';
import f91w from '../data/watches/f91w';
vi.mock('server-only', () => ({}));

const home = process.cwd();
const now = '2026-12-30T00:00:00.000Z';
const entry = { brand: 'Seiko', name: 'Calibre 6R31/6R35/6R38', module: '6R31/6R35/6R38', features: [], kind: 'manual', url: 'https://www.seikowatches.com/a.pdf', text: true };
const save = (id: string, module: string) => writeFileSync(`data/manuals/${id}.json`, JSON.stringify({ version: 1, watch: { ...f91w, id, brand: 'Seiko', model: `Calibre ${module}`, module, alsoCalled: [], lessons: [] }, readBy: 'parser', parser: 99, sha256: '', readAt: now, checkedAt: now, link: 'ok' }));
beforeEach(() => {
  const dir = mkdtempSync(`${tmpdir()}/caseback-`);
  mkdirSync(`${dir}/data/manuals`, { recursive: true });
  writeFileSync(`${dir}/data/catalog.json`, JSON.stringify([entry]));
  writeFileSync(`${dir}/data/models.json`, JSON.stringify([
    { brand: 'Seiko', model: 'SPB211J1', calibre: '6R35', url: 'https://www.seikowatches.com/spb211j1' },
    { brand: 'Seiko', model: 'SRPK89', calibre: '4R36', url: 'https://www.seikowatches.com/srpk89' },
    { brand: 'Citizen', model: 'BI5070-57L', url: 'https://citizenwatch.eu/en/p/bi5070-57l/' },
  ]));
  process.chdir(dir);
  vi.resetModules();
});
afterEach(() => { process.chdir(home); vi.unstubAllGlobals(); });

describe('a model number', () => {
  it('is found with or without the country ending, and never by part of it', async () => {
    const { modelNamed } = await import('../lib/catalog');
    expect((await modelNamed('spb211'))?.calibre).toBe('6R35');
    expect((await modelNamed('SPB211K1', 'Seiko'))?.calibre).toBe('6R35');
    expect(await modelNamed('SPB21')).toBeUndefined();
    expect(await modelNamed('SPB211', 'Citizen')).toBeUndefined();
  });
  it('opens the guide its movement shares with other models', async () => {
    save('seiko-6r31-6r35-6r38', '6R31/6R35/6R38'); save('seiko-4r36', '4R36');
    const fetched = vi.fn(); vi.stubGlobal('fetch', fetched);
    const { resolveManual } = await import('../lib/manuals/resolve');
    expect(await resolveManual({ brand: 'Seiko', model: 'SPB211', module: null }, () => {})).toBe('seiko-6r31-6r35-6r38');
    expect(await resolveManual({ brand: 'Seiko', model: 'SRPK89', module: '4R36' }, () => {})).toBe('seiko-4r36');
    expect(fetched).not.toHaveBeenCalled();
  });
  it('is searchable, and links to the maker when no manual covers it', async () => {
    const { find } = await import('../lib/find');
    const ask = async (q: string) => (await find(q)).entries;
    expect(await ask('spb211')).toMatchObject([{ name: 'SPB211J1', module: '6R35', kind: 'manual' }]);
    expect(await ask('bi5070')).toMatchObject([{ name: 'BI5070-57L', kind: 'card' }]);
  });
  it('is recognised when typed, even if the maker does not name its movement', async () => {
    const { matchTyped } = await import('../lib/match');
    expect(await matchTyped('Model or number: BI5070-57L')).toMatchObject([{ model: 'BI5070-57L', module: null, level: 'exact' }]);
  });
  it('gives the maker\'s link when no guide can open here', async () => {
    const { resolveManual } = await import('../lib/manuals/resolve');
    await expect(resolveManual({ brand: 'Citizen', model: 'BI5070-57L', module: null }, () => {})).rejects.toThrow('https://citizenwatch.eu/en/p/bi5070-57l/');
  });
  it('offers a typed Casio module unchecked, and only when it can be one', async () => {
    const fetched = vi.fn(); vi.stubGlobal('fetch', fetched);
    const { find } = await import('../lib/find');
    const casio = [{ brand: 'Casio', name: 'Module 3230', module: '3230', kind: 'manual', features: ['Not checked yet'] }];
    for (const q of ['3230', 'casio 3230', 'G-Shock module 3230']) expect((await find(q)).entries).toMatchObject(casio);
    for (const q of ['casio', 'seiko 3230', 'casio 32', 'casio 3230 3231']) expect((await find(q)).entries).toEqual([]);
    writeFileSync('data/manuals/casio-3230.json', JSON.stringify({ version: 1, watch: { ...f91w, id: 'casio-3230', module: '3230' }, readBy: 'parser', parser: 99, sha256: '', readAt: now, checkedAt: now, link: 'ok' }));
    expect((await find('casio 3230')).entries).toEqual([]); // the library shows it now
    expect(fetched).not.toHaveBeenCalled();
  });
});

it('does not take the X in a Seiko calibre for any digit', () => {
  expect(covers('5X53', '5153')).toBe(false);
  expect(covers('5X53', '5X53')).toBe(true);
  expect(manualFor([entry], 'Seiko', '6R35')?.url).toBe(entry.url);
  expect(manualFor([entry], 'Citizen', '6R35')).toBeUndefined();
});
