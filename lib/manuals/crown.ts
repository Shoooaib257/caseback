/** Reads "SETTING THE DATE … 1. Pull the crown out" procedures, with no AI. Anything doubtful is left out. */
import type { Lesson, Step } from '../schema';
import type { Block } from './layout';
import { groupOf, slug } from './parse';
import { damaged } from './verify';

// Miyota: "B) SETTING THE TIME". TMI: "1.How to set the time", "DATE SETTING". Citizen: "Setting the time and calendar".
const HEADINGS = [/^[A-Z]\)\s*(.{4,80})$/, /^\d{1,2}\.\s*(How to .{4,80}|(?:Time|Date|Day)[^.:]{0,20} setting)$/i, /^((?:TIME|DATE|DAY)\b[A-Z &]{0,20} SETTING\b.{0,40})$/, /^((?:Setting|Adjusting|Using|Checking|Correcting|Receiving|Starting|Resetting|Switching|Changing)\s[^.:]{3,70})$/];
const STEP = /^(\d{1,2})\s?([.)])\s*(\D.*)$/;
const NOTE = /^[*•●■※(]\s*/;
const END = /^(?:\d+\s?\/\s?\d+|These specifications|Specifications\b|Cal\.)/i;
const WARNING = /\bdo not\b|\bnever\b|\bmay not\b|\bmalfunction|\bdamage|\botherwise\b|\bavoid\b/i;
export const DONE = /[.!:)]$/;
// What may follow a finished instruction. Tables and diagram labels sit in the same place, so only plain openings count.
const MORE = /^(?:The|It|This|When|If|Otherwise|Once|Please|Doing|In this case|Be sure|A|All|Water|\()\b.*\s.*\s|^\([A-Z]/;

interface Line { text: string; first: string; page: number; /** Where the instruction itself ends, and how many lines followed it. */ whole?: string; extra?: number }
interface Raw { title: string; mark: string; steps: (Line & { n: number })[]; notes: Line[] }

function procedures(pages: Block[]) {
  const found: Raw[] = [];
  let open: Raw | null = null;
  let last: Line | null = null; // what a following line would belong to
  for (const block of pages) {
    // A sentence cut by the edge of a column cannot be trusted to carry on in the next one.
    last = null;
    for (const line of block.lines) {
      const heading = HEADINGS.map((h) => h.exec(line)?.[1]).find(Boolean);
      const step = STEP.exec(line);
      if (heading) {
        open = { title: heading, mark: '', steps: [], notes: [] };
        found.push(open);
        last = null;
      } else if (!open) {
        continue;
      } else if (END.test(line)) {
        last = null;
      } else if (step) {
        // "3.To wind up" after "2) Turn" starts the next section, not step 3.
        if (open.mark && open.mark !== step[2]) { open = last = null; continue; }
        open.mark = step[2]!;
        const next = { n: Number(step[1]), text: step[3]!, first: step[3]!, page: block.page };
        open.steps.push(next);
        last = next;
      } else if (NOTE.test(line)) {
        const text = line.replace(/^[*•●■※]\s*/, '');
        const note = { text, first: text, page: block.page };
        open.notes.push(note);
        last = note;
      } else if (last && (!DONE.test(last.text) || MORE.test(line))) {
        if (!last.whole && DONE.test(last.text)) last.whole = last.text;
        if (last.whole) last.extra = (last.extra ?? 0) + 1;
        last.text = `${last.text} ${line}`.replace(/(\w)- (\w)/g, '$1-$2');
      } else {
        last = null;
      }
    }
  }
  return found;
}

/** Lines from a neighbouring column or picture ended up inside this one. */
export const mixed = (text: string) => /(?<!\b[ap]\.?m|\betc|\bCal|\bNo)\.\s+[a-z]{2,}/i.test(text.replace(/\.\s+[A-Z]/g, ' '))
  || text.split('(').length !== text.split(')').length || /\b\d+ (?:the|their|its)\b/.test(text);

/** Keeps what the watch does next when it reads cleanly, otherwise just the instruction. */
function tidy<T extends Line>(line: T, most: number): T {
  const keep = !line.whole || ((line.extra ?? 0) <= most && DONE.test(line.text) && !mixed(line.text));
  return keep ? line : { ...line, text: line.whole! };
}

/** Two columns run together, or a crown pulled out without saying how far. */
export const unclear = (text: string) => /(?:^|\s)\d{1,2}\s?[.)]\s*(?:Pull|Push|Turn|Rotate|Press|Unscrew|Keep)\b/i.test(text)
  || (/^(?:unscrew.*)?pull\b.*\bcrown\b/i.test(text) && !/\b(?:click|position \d|(?:1st|2nd|first|second) position|all the way)\b/i.test(text));

export const quote = (line: Pick<Line, 'first' | 'page'>) => ({ page: line.page, quote: line.first.split(' ').slice(0, 14).join(' ') });

export function toStep(raw: Pick<Line, 'text' | 'first' | 'page'>): Step {
  const act = raw.text.normalize('NFKC').split(/\.\s/)[0]!;
  const at = (pattern: RegExp) => { const i = act.search(pattern); return i < 0 ? Infinity : i; };
  // "Button A or B" is a choice, so neither is marked as the one to press.
  const named = new Set([...act.matchAll(/\bbuttons?\W{0,3}([A-Z])\b|(?:\b(?:or|and)|[,&])\s*\W?([A-H])\b/g)].map((m) => m[1] ?? m[2]!));
  const button = named.size === 1 ? [...named][0]! : null;
  const acts: [Step['press'], number][] = [
    ['pull', at(/\bpull(?:ed)?\b/i)], ['push', at(/\bpush(?:ed)?\b(?=.*\b(?:crown|it)\b)|\bcrown\b.*\bpushed\b/i)],
    ['turn', at(/\b(?:turn|rotate)\b(?=.*\bcrown\b)/i)],
    [/\bpress and hold\b|\bkeep pressing\b/i.test(act) ? 'hold' : 'tap', button ? at(/\bpress/i) : Infinity],
  ];
  const [press, where] = acts.sort((a, b) => a[1] - b[1])[0]!;
  const none = where === Infinity || (press === 'pull' && !/crown/i.test(act));
  const crown = press === 'pull' || press === 'push' || press === 'turn';
  return {
    text: raw.text, screen: null, press: none ? 'none' : press, button: none ? null : crown ? 'crown' : button,
    times: press === 'pull' && /\b(?:2nd|second)\s+(?:click|position)|\bposition 2\b/i.test(act) ? 2 : 1,
    cite: quote(raw),
  };
}

const VERBS: Record<string, string> = { setting: 'Set', adjusting: 'Adjust', using: 'Use', checking: 'Check', correcting: 'Correct', receiving: 'Receive', starting: 'Start', resetting: 'Reset', switching: 'Switch', changing: 'Change' };

export function titled(raw: string) {
  const text = (raw === raw.toUpperCase() ? raw.toLowerCase() : raw).replace(/^how to /i, '').replace(/\s+Video$/, '').trim();
  const thing = /^((?:time|date|day)\b.*?) setting\b(.*)$/i.exec(text);
  if (thing) return `Set the ${thing[1]!.toLowerCase()}${thing[2]}`;
  if (/^\w+ing and \w+ing\b/i.test(text)) return text[0]!.toUpperCase() + text.slice(1);
  return text.replace(/^\w+/, (w) => VERBS[w.toLowerCase()] ?? w[0]!.toUpperCase() + w.slice(1));
}

export function crownLessons(pages: Block[]): Lesson[] {
  const seen = new Set<string>();
  return procedures(pages).flatMap(({ title, steps: raw, notes }) => {
    const steps = raw.map((s) => tidy(s, 2));
    const cautions = notes.filter((n) => WARNING.test(n.text)).map((n) => tidy(n, 5));
    // One bad line spoils the procedure: a missing step, a cut sentence or a lost number.
    const whole = steps.length > 1 && steps.every((s, i) => s.n === i + 1)
      && [...steps, ...cautions].every((l) => l.text.length >= 10 && l.text.length <= 700 && DONE.test(l.text) && !damaged(l.text) && !mixed(l.text))
      && !steps.some((s) => unclear(s.text)) && steps.some((s) => /\bcrown\b|\bbutton\b/i.test(s.text));
    const name = titled(title);
    const id = slug(name);
    if (!whole || seen.has(id)) return [];
    seen.add(id);
    return [{
      id, title: name, group: groupOf(name), steps: steps.map(toStep),
      ...(cautions.length && { cautions: cautions.map((c) => ({ text: c.text, cite: quote(c) })) }),
    }];
  });
}
