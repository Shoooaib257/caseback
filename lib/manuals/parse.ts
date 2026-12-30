/** Reads "To set the time … 1. Press A" procedures out of a manual, with no AI. */
import type { Lesson, Manual, Step } from '../schema';
import type { Block } from './layout';
import { damaged } from './verify';

const HEADING = /^To [a-z][^.]{4,70}$/;
const STEP = /^(\d{1,2})\.\s*(.*)$/;
// Bullets print as a stray "x" or a dot, and end whatever step came before.
const BULLET = /^(x\s|x(?=[A-Z])|[•●*]|Note\b|Important)/;
const BUTTON = /\b(?:[Pp]ress(?:ing)?|[Hh]old(?:ing)?(?: down)?|[Uu]se)\s+(?:and hold\s+)?\(?([A-FL])\)?(?![\w-])/;
const TIMES: Record<string, number> = { twice: 2, 'two times': 2, 'three times': 3, 'four times': 4 };

const GROUPS: [RegExp, Lesson['group']][] = [
  [/alarm|signal/i, 'Alarm'], [/stopwatch|split|lap|elapsed|finish/i, 'Stopwatch'], [/timer|countdown/i, 'Timer'],
  [/illuminat|light|display|tone/i, 'Display'], [/time|date|city|dst|summer/i, 'Time'],
];

export const groupOf = (title: string): Lesson['group'] => GROUPS.find(([match]) => match.test(title))?.[1] ?? 'Other';

interface Raw { title: string; steps: { n: number; text: string; first: string; page: number }[] }

// Real prose has several lower-case words; a flowchart's labels ("Hours Seconds C C") have none.
const sentence = (line: string) => /^[A-Z(]/.test(line) && line.split(' ').filter((w) => /^[a-z]{2,}/.test(w)).length >= 3;
// Two columns can land on one line, hiding the next step's number in the middle of it.
const split = (line: string) => line.split(/\s(?=\d{1,2}\. [A-Z])/);

function procedures(pages: Block[]) {
  const found: Raw[] = [];
  let open: Raw | null = null;
  let taking = false; // inside a step, so following lines may belong to it
  for (const block of pages) {
    for (const line of block.lines.flatMap(split)) {
      const step = STEP.exec(line);
      if (HEADING.test(line)) {
        open = { title: line, steps: [] };
        found.push(open);
        taking = false;
      } else if (step && open) {
        open.steps.push({ n: Number(step[1]), text: step[2]!, first: step[2]!, page: block.page });
        taking = true;
      } else if (BULLET.test(line)) {
        taking = false;
      } else if (taking && open) {
        const last = open.steps.at(-1)!;
        // Short fragments after a finished sentence are diagram labels, not instructions.
        if (!/[.:]$/.test(last.text) || sentence(line)) last.text = `${last.text} ${line}`.replace(/(\w)- (\w)/g, '$1$2').trim();
        else taking = false;
      }
    }
  }
  return found;
}

function toStep(raw: Raw['steps'][number]): Step {
  // Tables follow some steps; their cells are not part of the instruction.
  const text = raw.text.replace(/\s(?:Screen )?To do this:.*$/, '');
  const button = BUTTON.exec(text)?.[1] ?? null;
  // Only the instruction itself: "Holding down B goes faster" is a tip, not the press.
  const held = /\bhold (?:down )?[A-FL]\b|press and hold/i.test(text.split(/\.\s/)[0]!);
  const times = Object.entries(TIMES).find(([word]) => text.includes(word))?.[1] ?? 1;
  return {
    text, button, times, screen: null,
    press: !button ? 'none' : held ? 'hold' : 'tap',
    cite: { page: raw.page, quote: raw.first.split(' ').slice(0, 14).join(' ') },
  };
}

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

export function lessons(pages: Block[]): Lesson[] {
  const seen = new Set<string>();
  return procedures(pages).flatMap(({ title, steps }) => {
    // A procedure with a missing or out-of-order step is worse than no procedure.
    const whole = steps.length > 0 && steps.every((s, i) => s.n === i + 1 && s.text.length >= 10 && s.text.length <= 700 && !damaged(s.text));
    const name = title.replace(/^To /, '').replace(/^./, (c) => c.toUpperCase());
    if (!whole || seen.has(slug(name))) return [];
    seen.add(slug(name));
    return [{ id: slug(name), title: name, group: groupOf(name), steps: steps.map(toStep) }];
  });
}

/** What the manual's buttons are used for, taken from the lessons. Where they sit is not in the text. */
export function manualFrom(found: Lesson[]): Manual {
  const ids = [...new Set(found.flatMap((l) => l.steps.map((s) => s.button)).filter((b): b is string => !!b))].sort();
  return {
    lessons: found,
    buttons: ids.map((id) => {
      const uses = found.flatMap((l) => {
        const step = l.steps.find((s) => s.button === id);
        return step ? [{ when: l.title, does: step.text, cite: step.cite }] : [];
      });
      return { id, label: id === 'crown' ? 'Crown' : id, name: id === 'crown' ? 'Crown' : `Button ${id}`, side: 'left' as const, at: 0.5, summary: `Used in ${uses.length} of the procedures below.`, uses: uses.slice(0, 4) };
    }),
    symbols: [], modes: [], special: [], battery: [], water: [], troubleshooting: [],
  };
}

const FEATURES: [string, RegExp][] = [
  ['Solar', /tough solar|solar (cell|panel|powered)|charging the battery with light/i],
  ['Radio time', /radio[- ]controlled|time calibration signal|atomic timekeeping/i],
  ['Bluetooth', /bluetooth/i], ['World time', /world time/i], ['Tide graph', /tide graph|tidal/i],
  ['Moon phase', /moon (data|phase|age)/i], ['Compass', /digital compass|bearing memory|compass mode/i],
  ['Altimeter', /altimeter/i], ['Barometer', /barometer|barometric/i], ['Thermometer', /thermometer mode|temperature measurement/i],
  ['Step counter', /step count|pedometer/i], ['Calculator', /calculator mode/i], ['Data bank', /data ?bank/i],
  ['Stopwatch', /stopwatch/i], ['Countdown timer', /countdown timer/i], ['Daily alarm', /\balarm\b/i],
  ['Light', /backlight|illuminat|led light/i],
];
export const features = (text: string) => FEATURES.filter(([, match]) => match.test(text)).map(([name]) => name);
