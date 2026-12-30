import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { PGlite } from '@electric-sql/pglite';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import f91w from '../data/watches/f91w';
vi.mock('server-only', () => ({}));
const { fileStore, neonStore, sha256 } = await import('../lib/store');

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

describe('manual store in Postgres', () => {
  const schema = readFileSync('db/schema.sql', 'utf8');
  const open = async (path?: string) => {
    const db = new PGlite(path);
    await db.exec(schema);
    const store = neonStore(async (query, ...values) => (await db.sql<Record<string, unknown>>(query, ...values)).rows, `${dir}/pdf`);
    return { db, store };
  };
  it('still has the guide after a restart, and running the setup again keeps it', async () => {
    const first = await open(`${dir}/db`);
    await first.store.put(saved);
    await first.store.put({ ...saved, link: 'dead' });
    await first.db.close();
    const { db, store } = await open(`${dir}/db`);
    expect(await store.get('test-1')).toEqual({ ...saved, link: 'dead' });
    expect((await store.list()).map((s) => s.watch.id)).toEqual(['test-1']);
    expect(await store.get('missing')).toBeNull();
    await db.close();
  });
  it('says so when a guide is damaged, keeps it, and still lists the rest', async () => {
    const { db, store } = await open();
    await store.put(saved);
    await db.exec(`insert into manuals values ('bad', '{"version":1}')`);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await store.list()).toHaveLength(1);
    expect(await store.get('bad')).toBeNull();
    expect(log).toHaveBeenCalledTimes(2);
    log.mockRestore();
    expect((await db.query('select saved from manuals where id = $1', ['bad'])).rows).toEqual([{ saved: { version: 1 } }]);
    await db.close();
  });
  it('refuses bad ids and guides before asking the database', async () => {
    const sql = vi.fn();
    const store = neonStore(sql, dir);
    expect(await store.get('../secret')).toBeNull();
    await expect(store.put({ ...saved, watch: { ...saved.watch, id: '../x' } })).rejects.toThrow();
    await expect(store.put({ ...saved, version: 2 as 1 })).rejects.toThrow();
    expect(sql).not.toHaveBeenCalled();
  });
  it('lists nothing when the database is down, but never claims to have saved', async () => {
    const store = neonStore(async () => { throw new Error('down'); }, dir);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await store.list()).toEqual([]);
    expect(log).toHaveBeenCalled();
    log.mockRestore();
    await expect(store.get('test-1')).rejects.toThrow('down');
    await expect(store.put(saved)).rejects.toThrow('down');
  });
  it('lets no other database user in', async () => {
    const { db, store } = await open();
    await store.put(saved);
    await db.exec('create role visitor; set role visitor');
    await expect(db.query('select * from manuals')).rejects.toThrow('permission denied');
    await db.close();
  });
});
