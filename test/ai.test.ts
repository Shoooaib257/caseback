import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));

const answer = { isWatch: true, problem: null, textRead: '593', candidates: [], question: null, wantPhoto: null, buttons: [] };
const groq = (content: string) => Response.json({ choices: [{ finish_reason: 'stop', message: { content } }] });
const photos = ['front', 'back', 'side'].map((view) => ({ data: '/9j/', width: 100, height: 100, view }));

let bodies: string[] = [];
/** A fresh module each time, so Groq is not still resting from the last test. */
async function setup(key: string, reply: () => Response) {
  vi.resetModules();
  vi.stubEnv('GROQ_API_KEY', key);
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => { bodies.push(String(init.body)); return reply(); });
  return (await import('../lib/ai')).identify;
}
beforeEach(() => { bodies = []; vi.spyOn(console, 'error').mockImplementation(() => {}); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('photo recognition', () => {
  it('sends no more photos than the free limit takes', async () => {
    const identify = await setup('a', () => groq(JSON.stringify(answer)));
    expect((await identify(photos, '')).textRead).toBe('593');
    expect(bodies[0]!.match(/data:image\/jpeg/g)).toHaveLength(2);
  });
  it.each([
    ['an outage', () => new Response('', { status: 503 })],
    ['broken JSON', () => groq('{"isWatch":')],
    ['an answer of the wrong shape', () => groq('{}')],
    ['a timeout', () => { throw new DOMException('late', 'TimeoutError'); }],
  ])('says busy after %s, and asks again next time', async (_, fail) => {
    const identify = await setup('a', fail);
    await expect(identify([], 'x')).rejects.toMatchObject({ code: 'busy', status: 502 });
    await expect(identify([], 'x')).rejects.toMatchObject({ code: 'busy' });
    expect(bodies).toHaveLength(2);
  });
  it('leaves Groq alone for a while after a rate limit', async () => {
    const identify = await setup('a', () => new Response('', { status: 429, headers: { 'retry-after': '120' } }));
    await expect(identify([], 'x')).rejects.toMatchObject({ code: 'busy', status: 429 });
    await expect(identify([], 'x')).rejects.toMatchObject({ code: 'busy', status: 429 });
    expect(bodies).toHaveLength(1);
  });
  it('is off without a key', async () => {
    await expect((await setup('', () => groq('')))([], 'x')).rejects.toMatchObject({ code: 'no-key' });
    expect(bodies).toHaveLength(0);
  });
});
