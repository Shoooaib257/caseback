import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import f91w from '../data/watches/f91w';
vi.mock('server-only', () => ({}));
const { fileStore, sha256 } = await import('../lib/store');

const now = '2026-12-30T00:00:00.000Z';
const saved = { version: 1 as const, watch: { ...f91w, id: 'test-1' }, readBy: 'parser' as const, parser: 1, sha256: 'x', readAt: now, checkedAt: now, link: 'ok' as const };
let dir = '';
beforeEach(() => { dir = mkdtempSync(`${tmpdir()}/caseback-`); });

describe('manual store', () => {
  it('gives back what it was given and leaves no drafts', async () => {
    const store = fileStore(`${dir}/guides`, `${dir}/pdf`);
    await store.put(saved);
    expect(await store.get('test-1')).toEqual(saved);
    expect((await store.list()).map((s) => s.watch.id)).toEqual(['test-1']);
    expect(readdirSync(`${dir}/guides`)).toEqual(['test-1.json']);
    const pdf = new TextEncoder().encode('%PDF-1');
    await store.putPdf('test-1', pdf);
    expect(sha256((await store.getPdf('test-1'))!)).toBe(sha256(pdf));
  });
  it('says so when a guide is damaged, and still lists the rest', async () => {
    const store = fileStore(dir, dir);
    await store.put(saved);
    writeFileSync(`${dir}/bad.json`, '{"version":1');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await store.list()).toHaveLength(1);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
    expect(readFileSync(`${dir}/bad.json`, 'utf8')).toBe('{"version":1');
  });
  it('refuses ids that reach outside its folder', async () => {
    const store = fileStore(dir, dir);
    expect(await store.get('../secret')).toBeNull();
    expect(await store.getPdf('../secret')).toBeNull();
    await expect(store.putPdf('../x', new Uint8Array())).rejects.toThrow();
  });
});
