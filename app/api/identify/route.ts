import { z } from 'zod';
import { explain, identify } from '@/lib/ai';
import { confidence, type Level } from '@/lib/confidence';
import { known } from '@/lib/manuals/resolve';
import { searchWatches, summarize } from '@/lib/search';
import { listWatches } from '@/lib/store';

export const maxDuration = 120;

const Body = z.object({
  images: z.array(z.object({
    data: z.string().max(4_000_000).regex(/^\/9j\/[A-Za-z0-9+/]+=*$/, 'Not a JPEG'),
    width: z.number().int().positive().max(2000), height: z.number().int().positive().max(2000),
    view: z.enum(['front', 'back', 'side']),
  })).max(3),
  description: z.string().max(2000),
});

export interface Candidate { brand: string; model: string; module: string | null; level: Level; evidence: string[]; id: string | null }
export interface IdentifyResult {
  candidates: Candidate[]; problem: string | null; question: string | null; wantPhoto: string | null;
  buttons: { label: string; x: number; y: number }[]; local?: boolean;
}

export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success || (!body.data.images.length && !body.data.description.trim())) {
    return Response.json({ error: 'Add a photo or a description first.' }, { status: 400 });
  }
  const { images, description } = body.data;
  try {
    const found = await identify(images, description);
    const candidates = await Promise.all(found.candidates.slice(0, 3).map(async (c): Promise<Candidate> => ({
      brand: c.brand, model: c.model, module: c.module, evidence: c.evidence,
      level: confidence(c, `${found.textRead} ${description}`),
      id: (await known(c))?.id ?? null,
    })));
    const front = images[0];
    return Response.json({
      candidates,
      problem: found.isWatch ? found.problem : 'That does not look like a watch. Try a photo of the dial or the caseback.',
      question: found.question, wantPhoto: found.wantPhoto,
      buttons: front ? found.buttons.map((b) => ({ label: b.label, x: b.x / front.width, y: b.y / front.height }))
        .filter((b) => b.x >= 0 && b.x <= 1 && b.y >= 0 && b.y <= 1) : [],
    } satisfies IdentifyResult);
  } catch (error) {
    const e = explain(error);
    // Without a key, a description can still be matched against the manuals already loaded.
    if (e.code === 'no-key' && !images.length) {
      const watches = (await listWatches()).map(summarize);
      const tokens = description.split(/[\s,.]+/).filter((t) => t.length > 1);
      const hits = watches.map((w) => ({ w, score: tokens.filter((t) => searchWatches([w], t).length).length }))
        .filter((h) => h.score > 0).sort((a, b) => b.score - a.score).slice(0, 3);
      if (hits.length) {
        const matches: Candidate[] = hits.map(({ w }) => ({
            brand: w.brand, model: w.model, module: w.module, id: w.id,
            level: confidence({ model: w.alsoCalled.find((a) => confidence({ model: a, module: null, match: 'weak' }, description) === 'exact') ?? w.model, module: w.module, match: 'weak' }, description),
            evidence: ['Matched your words against the manuals already loaded'],
          }));
        const exact = matches.filter((m) => m.level === 'exact');
        return Response.json({
          candidates: exact.length ? exact : matches,
          problem: null, question: null, wantPhoto: null, buttons: [], local: true,
        } satisfies IdentifyResult);
      }
    }
    return Response.json({ error: e.message, code: e.code }, { status: e.status });
  }
}
