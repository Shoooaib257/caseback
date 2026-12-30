/**
 * Asks each maker whether a manual we have read is still there and still the same.
 * A guide is never rewritten here: it is only marked, so a person can look.
 *
 *   npx tsx --conditions=react-server scripts/check-manuals.ts
 */
import { fetchPdf } from '../lib/manuals/fetch';
import { blocks } from '../lib/manuals/layout';
import { sheets } from '../lib/manuals/pdf';
import { verify } from '../lib/manuals/verify';
import { manuals, sha256 } from '../lib/store';

for (const saved of await manuals.list()) {
  const { id, source } = saved.watch;
  let pdf: Uint8Array | null;
  try { pdf = await fetchPdf(source.url); } catch (e) {
    // No answer today is not a dead link.
    console.warn(`${id}: could not be reached, left as it was (${(e as Error).message})`);
    continue;
  }
  // Only "it is gone" counts as dead. A refusal or an outage is not.
  if (!pdf) {
    const status = await fetch(source.url, { method: 'HEAD', signal: AbortSignal.timeout(30_000) }).then((r) => r.status, () => 0);
    if (status !== 404 && status !== 410) { console.warn(`${id}: answered ${status}, left as it was`); continue; }
  }
  let link: typeof saved.link = 'dead', note = '';
  if (pdf) {
    const hash = sha256(pdf);
    link = !saved.sha256 || saved.sha256 === hash ? 'ok' : 'changed';
    if (!saved.sha256) saved.sha256 = hash;
    if (link === 'changed') {
      const raw = await sheets(pdf), layout = blocks(raw);
      const pages = raw.map((_, i) => layout.filter((b) => b.page === i + 1).flatMap((b) => b.lines).join('\n'));
      note = `, ${verify(structuredClone(saved.watch), pages).dropped.length} quotes no longer found`;
    }
  }
  await manuals.put({ ...saved, link, checkedAt: new Date().toISOString() });
  console.log(`${id}: ${link}${note}`);
  await new Promise((r) => setTimeout(r, 800));
}
