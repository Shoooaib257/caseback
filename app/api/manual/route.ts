import { z } from 'zod';
import { explain } from '@/lib/ai';
import { resolveManual } from '@/lib/manuals/resolve';

export const maxDuration = 300;

const Body = z.object({ brand: z.string().min(1).max(60), model: z.string().min(1).max(100), module: z.string().max(120).nullable() });

/** Streams one JSON object per line as each real stage starts. */
export async function POST(request: Request) {
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) return Response.json({ error: 'Tell us the brand and model first.' }, { status: 400 });
  const encoder = new TextEncoder();
  return new Response(new ReadableStream({
    async start(controller) {
      // The reader may leave; the extraction still finishes and is cached.
      const send = (o: object) => { try { controller.enqueue(encoder.encode(`${JSON.stringify(o)}\n`)); } catch {} };
      try {
        send({ id: await resolveManual(body.data, (stage) => send({ stage })) });
      } catch (error) {
        const e = explain(error);
        send({ error: e.message, code: e.code });
      }
      try { controller.close(); } catch {}
    },
  }), { headers: { 'Content-Type': 'application/x-ndjson' } });
}
