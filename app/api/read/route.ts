import { z } from 'zod';
import { explain, readDisplay } from '@/lib/ai';
import { SIMS } from '@/lib/sim';
import { getWatch } from '@/lib/store';

export const maxDuration = 60;

const Body = z.object({ id: z.string(), image: z.string().max(4_000_000).regex(/^\/9j\/[A-Za-z0-9+/]+=*$/, 'Not a JPEG') });

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  const sim = body.success ? SIMS[body.data.id] : undefined;
  const watch = body.success && sim ? await getWatch(body.data.id) : null;
  if (!body.success || !sim || !watch) return Response.json({ error: 'Add a photo of a supported watch.' }, { status: 400 });
  try {
    return Response.json(await readDisplay(
      body.data.image, `${watch.brand} ${watch.model}`,
      Object.entries(sim.screens).map(([key, s]) => [key, s.text]), watch.buttons.map((b) => b.label),
    ));
  } catch (error) {
    const e = explain(error);
    return Response.json({ error: e.message, code: e.code }, { status: e.status });
  }
}
