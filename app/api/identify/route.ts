import { z } from 'zod';
import { explain, identify } from '@/lib/ai';
import { confidence, type Level } from '@/lib/confidence';
import { known } from '@/lib/manuals/resolve';
import { matchTyped } from '@/lib/match';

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
    // With AI off or worn out, typed words can still find a manual.
    if (e.code === 'no-key' || e.code === 'busy') {
      const candidates = await matchTyped(description);
      if (candidates.length) return Response.json({ candidates, problem: null, question: null, wantPhoto: null, buttons: [], local: true } satisfies IdentifyResult);
    }
    return Response.json({ error: e.message, code: e.code }, { status: e.status });
  }
}
