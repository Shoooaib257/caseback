import type { Watch } from './schema';

const STOP = new Set(['the', 'is', 'my', 'a', 'an', 'not', 'it', 'on', 'of', 'to', 'and', 'watch', 'are', 'does', 'doesnt', 'wont', 'was', 'with', 'showing', 'working']);
const SAME: Record<string, string> = { blinking: 'flashing', blink: 'flashing', hand: 'hands', moving: 'moving', ringing: 'alarm', ring: 'alarm', sound: 'alarm', beep: 'alarm', dead: 'blank', off: 'wrong', battery: 'blank', fog: 'fogging', foggy: 'fogging', stopped: 'stopped', button: 'buttons' };
const words = (s: string) => s.toLowerCase().replace(/'/g, '').split(/[^a-z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => SAME[w] ?? w);

/** Keyword ranking over the problems this watch's manual covers. */
export function matchProblems(list: Watch['troubleshooting'], query: string) {
  const q = words(query);
  if (!query.trim()) return list;
  return list
    .map((t) => {
      const hay = new Set(words(`${t.problem} ${t.steps.map((s) => s.text).join(' ')}`));
      const title = new Set(words(t.problem));
      return { t, score: q.reduce((n, w) => n + (title.has(w) ? 3 : hay.has(w) ? 1 : 0), 0) };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.t);
}
