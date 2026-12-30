import { expect, it } from 'vitest';
import catalog from '../data/catalog.json';
import { movementIn, typical, type Calendar, type Power } from '../lib/families';
import { ModelLink } from '../lib/schema';

it('sends a type only to a movement whose guide has lessons', () => {
  const offered = (['quartz', 'automatic'] as Power[]).flatMap((p) => (['none', 'date', 'day'] as Calendar[]).flatMap((c) => [typical(p, c, false), typical(p, c, true)])).filter(Boolean);
  expect(offered.length).toBeGreaterThan(5);
  for (const calibre of offered) expect(catalog.find((e) => e.brand === 'Miyota' && e.module === calibre)?.lessons, calibre!).toBeGreaterThan(0);
  expect(typical('automatic', 'none', true)).toBeNull();
});
it('links a model to a movement only with proof', () => {
  const link = { brand: 'Titan', model: '1234', maker: 'Miyota', calibre: '2115', evidence: { kind: 'photo' as const, note: 'Owner photo shows 2115 on the movement' } };
  expect(ModelLink.safeParse({ ...link, evidence: undefined }).success).toBe(false);
  expect(ModelLink.safeParse({ ...link, evidence: { kind: 'photo', note: '' } }).success).toBe(false);
  expect(movementIn('titan', '1234', [link])).toMatchObject({ brand: 'Miyota', module: '2115' });
  expect(movementIn('Titan', '9999', [link])).toBeUndefined();
});
