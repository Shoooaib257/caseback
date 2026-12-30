/**
 * Reads Seiko's current guides, with no AI. Four small pages share a sheet, and the size of
 * the letters says what each line is: a section title, a step number, the step, or a warning.
 */
import type { Lesson } from '../schema';
import { DONE, mixed, quote, titled, toStep, unclear } from './crown';
import type { Item, Sheet } from './layout';
import { groupOf, slug } from './parse';
import { damaged } from './verify';

/** One run of words on one line. */
interface Run { text: string; x: number; y: number; h: number; page: number; end: number; /** A symbol drawn as a picture is missing from the middle. */ hole?: boolean }
interface Part { text: string; first: string; page: number }
interface Section { title: string; /** Boxed warnings, which hold for every part of the section. */ boxed: Part[]; steps: (Part & { n: number })[]; cautions: Part[]; bad: string }

const LABEL = /^EN\s?(\d{1,3})$/;
const height = (i: Item) => i.h ?? 0;

/** Words that sit next to each other. A gap means a picture's label or another column. */
function runs(items: Item[], page: number): Run[] {
  const rows: Item[][] = [];
  for (const it of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.at(-1);
    if (row && Math.abs(row[0]!.y - it.y) < 2) row.push(it); else rows.push([it]);
  }
  return rows.flatMap((row) => {
    const out: Run[] = [];
    for (const it of row.sort((a, b) => a.x - b.x)) {
      const last = out.at(-1);
      const gap = last ? it.x - last.end : Infinity;
      // The chapter number in the margin can touch a title, but it is another size.
      if (last && gap < 12 && (Math.abs(last.h - height(it)) < 0.5 || Math.max(last.h, height(it)) < 9)) {
        last.text += (gap > 1 ? ' ' : '') + it.str;
        last.end = it.x + it.w;
        last.hole ||= gap > 5;
      } else out.push({ text: it.str, x: it.x, y: it.y, h: height(it), page, end: it.x + it.w });
    }
    return out.map((r) => ({ ...r, text: r.text.replace(/\s+/g, ' ').trim() }));
  });
}

interface Panel { runs: Run[]; /** Some guides name the calibre a chapter is for only in the margin. */ calibre: string }

/** The small pages in reading order, or null when one with steps does not say where it belongs. */
function panels(sheets: Sheet[]): Panel[] | null {
  const found: (Panel & { order: number })[] = [];
  for (const [index, sheet] of sheets.entries()) {
    for (const right of [false, true]) {
      let rest = sheet.items.filter((i) => (i.x >= sheet.width / 2) === right);
      for (const mark of rest.filter((i) => LABEL.test(i.str.trim())).sort((a, b) => b.y - a.y)) {
        // The running title in the margin is smaller than anything that instructs.
        const inside = rest.filter((i) => i.y > mark.y + 2 && height(i) > 6);
        const margin = rest.filter((i) => i.y > mark.y + 2 && height(i) <= 6).map((i) => i.str).join(' ');
        rest = rest.filter((i) => i.y < mark.y - 2);
        found.push({
          order: Number(LABEL.exec(mark.str.trim())![1]), runs: runs(inside, index + 1),
          calibre: [...new Set(margin.match(/\b(?=\w*\d)[0-9A-Z]{2}\d[0-9A-Z]\b/g))].join(' / '),
        });
      }
      if (rest.some((i) => height(i) >= 18 && /^\d{1,2}$/.test(i.str.trim()))) return null;
    }
  }
  return found.sort((a, b) => a.order - b.order);
}

/** A time range on a line of its own ends there. */
const join = (lines: Run[]) => lines.map((l) => l.text.replace(/: \d[\d: apm.]+ to [\d: ]+[ap]m$/i, '$&.')).join(' ').replace(/(\w)- (\w)/g, '$1-$2');
const words = (text: string) => text.split(' ').filter((w) => /^[a-z]{2,}/.test(w)).length;

/** True when a line stops for a picture and then goes on. Bullets and stars stand apart on purpose. */
const holed = (own: Run[], all: Run[]) => own.some((r) => (r.hole && !/^[•*]/.test(r.text))
  || all.some((o) => o !== r && Math.abs(o.y - r.y) < 2 && Math.abs(o.h - r.h) < 0.5 && o.x > r.end && o.x - r.end < 40));

/** Warnings and notes, one per bullet or star. */
function notes(section: Section, lines: Run[]) {
  const left = Math.min(...lines.map((r) => r.x));
  const parts: Run[][] = [];
  for (const r of lines.filter((l) => l.x - left < 30)) if (!parts.length || /^[•*]/.test(r.text)) parts.push([r]); else parts.at(-1)!.push(r);
  if (!parts.length) section.bad = 'empty warning';
  if (holed(parts.flat(), lines)) section.bad = 'a symbol is missing from a warning';
  for (const p of parts) section.cautions.push({ text: join(p).replace(/^[•*]\s*/, ''), first: p[0]!.text.replace(/^[•*]\s*/, ''), page: p[0]!.page });
}

/** Notes between a title and its first step, such as "For 6R27, procedure 2 is not necessary". */
function intro(section: Section | null, lines: Run[]) {
  const from = lines.findIndex((l) => /^[•*]/.test(l.text));
  if (section && from >= 0) notes(section, lines.slice(from));
}

function sections(pages: Panel[]): Section[] {
  const found: Section[] = [];
  let main: Section | null = null;
  let open: Section | null = null;
  const start = (title: string, cautions: Part[] = []) => {
    open = { title, steps: [], boxed: [], cautions: [...cautions], bad: '' };
    found.push(open);
    return open;
  };
  let current = '';
  for (const { runs: page, calibre } of pages) {
    // Another calibre's chapter without a title of its own: whatever follows belongs to neither.
    if (calibre !== current) { current = calibre; main = open = null; }
    // The second line of a part's title has no mark of its own.
    const second = (r: Run) => r.h >= 9 && /[a-z]{2}/i.test(r.text) && page.some((p) => /^[■●]/.test(p.text) && Math.abs(p.h - r.h) < 0.5 && p.y - r.y > 2 && p.y - r.y < 16);
    const heads = page.filter((r) => (r.h >= 18 && /^\d{1,2}$/.test(r.text)) || (r.h >= 13 && r.h < 18) || (r.h >= 9 && /^[■●]|^b*\s?CAUTION$/.test(r.text)) || second(r))
      // A step's own words start a little above the foot of its number.
      .map((r) => ({ ...r, top: r.h >= 18 ? r.y + 8 : r.y + 1 })).sort((a, b) => b.top - a.top);
    const text = page.filter((r) => !heads.some((h) => h.x === r.x && h.y === r.y) && r.h < 9);
    for (const [i, head] of heads.entries()) {
      const below = text.filter((r) => r.y <= head.top && r.y > (heads[i + 1]?.top ?? -Infinity));
      const step = head.h >= 18;
      if (!step && head.h >= 13) {
        // A long title runs on to a second line of the same size.
        const before = heads[i - 1];
        if (main && before && before.h === head.h && before.y - head.y < 20 && !open!.steps.length) main.title = open!.title = `${open!.title} ${head.text}`;
        else main = start(calibre && !head.text.includes(calibre) ? `${head.text} (${calibre})` : head.text);
        intro(open, below);
      } else if (!step && !/^[■●]|^b*\s?CAUTION$/.test(head.text)) {
        if (open) (open as Section).title = `${(open as Section).title} ${head.text}`.replace(/(\w)- (\w)/g, '$1-$2');
      } else if (/^[■●]/.test(head.text)) {
        // What the section warns about before its first part holds for every part.
        const part = head.text.replace(/^[■●]\s*/, '');
        if (main) start(part === main.title.replace(/ \([^()]*\)$/, '') ? main.title : `${main.title} — ${part}`, main.steps.length ? [] : main.boxed);
        intro(open, below);
      } else if (open && step) {
        const mine = below.filter((r) => r.x - head.x > 8 && r.x - head.x < 32);
        // A note that starts at the margin is about the whole section.
        const from = below.findIndex((r) => r.x - head.x <= 8 && (r.text.startsWith('*') || words(r.text) > 7));
        const note = from < 0 ? [] : below.slice(from);
        const own = mine.filter((r) => !note.includes(r));
        const stray = below.find((r) => !own.includes(r) && !note.includes(r) && words(r.text) > 7);
        if (note.length) notes(open, note);
        if (!own.length || own[0]!.h < 7.5) (open as Section).bad = `nothing beside ${head.text}`;
        else if (holed(own, below)) (open as Section).bad = 'a symbol is missing';
        else if (stray) (open as Section).bad = `unplaced: ${stray.text}`;
        // Kept even when bad, so the section is still seen to start at its own first step.
        (open as Section).steps.push({ n: Number(head.text), text: own.length ? spoken(own) : '', first: own[0]?.text ?? '', page: head.page });
      } else if (open) {
        const before = (open as Section).cautions.length;
        notes(open, below);
        (open as Section).boxed.push(...(open as Section).cautions.slice(before));
      }
    }
  }
  return found;
}

/** The bold line, then its details. The details often open by saying the bold line again. */
function spoken(lines: Run[]) {
  const bold = lines.findIndex((l) => l.h < 7.5);
  const lead = join(bold < 0 ? lines : lines.slice(0, bold)).replace(/\.$/, '');
  const rest = bold < 0 ? '' : join(lines.slice(bold));
  return rest.startsWith(lead) ? rest : `${lead}${lead.endsWith('.)') ? '' : '.'}${rest && ` ${rest}`}`;
}

/** "“Crown” → P.9" sends the reader to another page. */
const PAGE = /→ P\.\s?\d+$/;

/** Why a section cannot be trusted, or nothing when it can. One bad line spoils it. */
function fault({ bad, steps, cautions }: Section) {
  if (bad) return bad;
  if (steps.length < 2 || steps.some((s, i) => s.n !== i + 1)) return `steps ${steps.map((s) => s.n)}`;
  for (const { text } of [...steps, ...cautions]) {
    if (text.length < 10 || text.length > 900) return `length: ${text}`;
    if (!DONE.test(text) && !PAGE.test(text)) return `cut: ${text}`;
    if (damaged(text)) return `damaged: ${text}`;
    if (mixed(text.replace(/\bEx\.\s?:?\s?\)/g, ''))) return `mixed: ${text}`;
  }
  const vague = steps.find((s) => unclear(s.text));
  return vague ? `unclear: ${vague.text}` : '';
}

export function seikoLessons(sheets: Sheet[]): Lesson[] {
  const pages = panels(sheets);
  if (!pages) return [];
  // A checklist is not something to follow in order.
  const all = sections(pages).filter((s) => s.steps.length && !/^Precautions/.test(s.title));
  const titles = all.map((s) => s.title.split(' — ').map(titled).join(': '));
  const ids = titles.map((t) => slug(t.split(': ').reverse().join(' ')));
  return all.flatMap((s, i) => {
    // The same title twice means we cannot tell which watch each is for.
    const alone = ids.filter((id) => id === ids[i]).length === 1;
    // Steps that go on under the next heading leave this one unfinished.
    const more = (all[i + 1]?.steps[0]?.n ?? 1) > 1;
    if (!alone || more || fault(s)) return [];
    return [{
      id: ids[i]!, title: titles[i]!, group: groupOf(titles[i]!.replace(/\(.*?\)|radio signal/gi, '')), steps: s.steps.map(toStep),
      ...(s.cautions.length && { cautions: s.cautions.map((c) => ({ text: c.text, cite: quote(c) })) }),
    }];
  });
}
