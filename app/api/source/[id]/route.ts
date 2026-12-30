import { fetchPdf } from '@/lib/manuals/fetch';
import { getWatch, manuals } from '@/lib/store';

/** The maker's PDF, same-origin so the page fan can draw it. Kept only as a local cache. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const watch = await getWatch((await params).id);
  if (!watch) return new Response('Not found', { status: 404 });
  let pdf = await manuals.getPdf(watch.id);
  if (!pdf && (pdf = await fetchPdf(watch.source.url).catch(() => null))) await manuals.putPdf(watch.id, pdf);
  if (!pdf) return new Response('The maker’s site did not answer', { status: 502 });
  return new Response(new Uint8Array(pdf), { headers: { 'Content-Type': 'application/pdf' } });
}
