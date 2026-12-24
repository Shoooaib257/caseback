import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fetchPdf } from '@/lib/manuals/fetch';
import { getWatch } from '@/lib/store';

/** The maker's PDF, same-origin so the page fan can draw it. Kept only as a local cache. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const watch = await getWatch((await params).id);
  if (!watch) return new Response('Not found', { status: 404 });
  const path = `.cache/pdf/${watch.id}.pdf`;
  let pdf: Uint8Array | null = await readFile(path).catch(() => null);
  if (!pdf && (pdf = await fetchPdf(watch.source.url).catch(() => null))) {
    await mkdir('.cache/pdf', { recursive: true });
    await writeFile(path, pdf);
  }
  if (!pdf) return new Response('The maker’s site did not answer', { status: 502 });
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf' } });
}
