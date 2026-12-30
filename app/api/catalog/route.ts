import { catalog, covers } from '@/lib/catalog';
import { normalize } from '@/lib/manuals/verify';

/** Searches every listed watch. "india" finds Indian makers. */
export async function GET(request: Request) {
  const words = (new URL(request.url).searchParams.get('q') ?? '').slice(0, 80).split(/\s+/).map(normalize).filter(Boolean);
  if (!words.length) return Response.json({ total: (await catalog()).length, entries: [] });
  const found = (await catalog()).filter((e) => {
    const hay = normalize([e.brand, e.name, e.module, ...e.features, e.india ? 'made in india' : ''].join(' '));
    return words.every((w) => hay.includes(w) || covers(e.module, w));
  });
  return Response.json({ total: found.length, entries: found.slice(0, 24) });
}
