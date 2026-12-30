import { describe, expect, it } from 'vitest';
import type { Sheet } from '../lib/manuals/layout';
import { seikoLessons } from '../lib/manuals/seiko';

type Row = [x: number, y: number, h: number, str: string];
/** One sheet of Seiko's booklet, at the places and sizes its own text sits. */
const sheet = (rows: Row[]): Sheet => ({ width: 842, items: rows.map(([x, y, h, str]) => ({ str, x, y, h, w: str.length * h * 0.5 })) });

// 4R35 guide, booklet pages 18 to 20.
const TITLE: Row[] = [
  [42, 278, 11.6, '1'], [107, 277, 13.9, 'How to set the time and date (4R35)'],
  [201, 212, 9.3, 'b'], [208, 211, 9.3, 'CAUTION'],
  [73, 195, 8.1, 'Do not set the date between 9:00 p.m. and 1:00 a.m.'],
  [73, 185, 8.1, 'Amending the date during this time period may cause problems such as the date failing'],
  [73, 176, 8.1, 'to change the next day.'], [56, 66, 5.8, 'EN 18'],
];
const FIRST: Row[] = [
  [656, 265, 8.1, 'Pull out the crown to the first'], [656, 256, 8.1, 'click'],
  [454, 274, 18.6, '1'], [468, 280, 8.1, 'Pull out the crown to the first'], [468, 271, 8.1, 'click.'],
  [469, 262, 6.4, '* For models with screw down crown,'], [474, 255, 6.4, 'please unlock the crown before operating'], [474, 247, 6.4, 'it.'],
  [454, 224, 18.6, '2'], [468, 230, 8.1, 'The date can be set by turning the crown.'],
  [468, 217, 7, 'Turn it until the previous day’s date appears.'], [764, 66, 5.8, 'EN 19'],
];
const LAST: Row[] = [
  [68, 544, 18.6, '3'], [81, 550, 8.1, 'Pull out the crown to the second click and set'], [81, 540, 8.1, 'the time.'],
  [81, 531, 7, 'Pull out the crown to the second click when the seconds'], [81, 523, 7, 'hand is at the 12 o’clock position; the seconds hand stops'], [81, 514, 7, 'on the spot.'],
  [68, 472, 18.6, '4'], [81, 478, 8.1, 'Push the crown back in to the normal position in accordance with a time signal.'],
  [56, 336, 5.8, 'EN 20'],
];
const without = (rows: Row[], text: string) => rows.filter((r) => !r[3].startsWith(text));
const swap = (rows: Row[], from: string, to: string): Row[] => rows.map((r) => [r[0], r[1], r[2], r[3].replace(from, to)]);

describe('Seiko guides', () => {
  it('follows the small pages, and keeps the warning and the calibre', () => {
    const [lesson, ...more] = seikoLessons([sheet([...TITLE, ...FIRST]), sheet(LAST)]);
    expect(more).toEqual([]);
    expect(lesson!.title).toBe('Set the time and date (4R35)');
    expect(lesson!.steps.map((s) => [s.press, s.button, s.times, s.cite.page])).toEqual([['pull', 'crown', 1, 1], ['none', null, 1, 1], ['pull', 'crown', 2, 2], ['push', 'crown', 1, 2]]);
    expect(lesson!.steps[0]!.text).toBe('Pull out the crown to the first click. * For models with screw down crown, please unlock the crown before operating it.');
    expect(lesson!.cautions!.map((c) => c.text)).toEqual(['Do not set the date between 9:00 p.m. and 1:00 a.m. Amending the date during this time period may cause problems such as the date failing to change the next day.']);
  });
  it.each([
    ['a step is missing', [...TITLE, ...without(FIRST, '2')], LAST],
    ['the warning is cut short', [...without(TITLE, 'to change'), ...FIRST], LAST],
    ['a character is lost', [...TITLE, ...FIRST], swap(LAST, '12 o’clock', '\x01 o’clock')],
    ['the crown position is not given', [...TITLE, ...swap(without(FIRST, 'click.'), 'Pull out the crown to the first', 'Pull out the crown.')], LAST],
    ['a small page has no number', [...TITLE, ...FIRST], without(LAST, 'EN')],
  ])('gives no lesson when %s', (_, one, two) => {
    expect(seikoLessons([sheet(one as Row[]), sheet(two as Row[])])).toEqual([]);
  });
  it('gives no lesson when a symbol in the middle of a line is missing', () => {
    // 6L37 guide: "so that the ▽ mark aligned with the minute hand", where the mark is a drawing.
    expect(seikoLessons([sheet([
      [107, 277, 13.9, 'How to use the rotating bezel'],
      [68, 224, 18.6, '1'], [81, 230, 8.1, 'Rotate the bezel so that the'], [215, 230, 8.1, 'aligned with the minute hand.'],
      [68, 174, 18.6, '2'], [81, 180, 8.1, 'Read the number on the bezel.'], [56, 66, 5.8, 'EN 23'],
    ])])).toEqual([]);
  });
  it('drops a section whose steps carry on under the next heading', () => {
    // V175 guide: steps 6 and 7 come under "If you own model V175 or V176".
    expect(seikoLessons([sheet([
      [107, 277, 13.9, 'How to set the time and date'],
      [68, 254, 18.6, '1'], [81, 260, 8.1, 'Pull out the crown to the first click.'], [68, 234, 18.6, '2'], [81, 240, 8.1, 'Turn the crown to set the date.'],
      [68, 200, 11.6, '■ If you own model V175 or V176:'], [68, 174, 18.6, '3'], [81, 180, 8.1, 'Press button A to set the hand.'], [56, 66, 5.8, 'EN 17'],
    ])])).toEqual([]);
  });
  it('is not put off by an unreadable section that follows', () => {
    // 6L37 guide: the bezel section after the time is dropped for its missing symbol, and only that one.
    const bezel: Row[] = [[493, 545, 13.9, 'How to use the rotating bezel'], [454, 514, 18.6, '1'], [468, 520, 8.1, 'Rotate the bezel so that the'], [602, 520, 8.1, 'aligned with the minute hand.'],
      [454, 474, 18.6, '2'], [468, 480, 8.1, 'Read the number on the bezel.'], [764, 336, 5.8, 'EN 21']];
    expect(seikoLessons([sheet([...TITLE, ...FIRST]), sheet([...LAST, ...bezel])]).map((l) => l.title)).toEqual(['Set the time and date (4R35)']);
  });
  it('keeps a note about one calibre, and takes the calibre from the margin', () => {
    // 6R20 guide for the note, 5R65 guide for the margin.
    const [lesson] = seikoLessons([sheet([
      [40, 200, 5.8, '5R66 (A model with a 24-hour hand)'], [107, 277, 13.9, 'How to set the date'],
      [68, 262, 6.4, '* For 6R27, procedure 2 (setting the day of the week) is not necessary.'],
      [68, 234, 18.6, '1'], [81, 240, 8.1, 'Pull out the crown to the first click.'],
      [68, 204, 18.6, '2'], [81, 210, 8.1, 'Turn the crown clockwise to set the day hand.'], [56, 66, 5.8, 'EN 19'],
    ])]);
    expect(lesson!.title).toBe('Set the date (5R66)');
    expect(lesson!.cautions![0]!.text).toBe('For 6R27, procedure 2 (setting the day of the week) is not necessary.');
  });
  it('leaves the older booklets alone', () => {
    // 7S26 puts steps side by side; 6R15 lost the digits of its step numbers.
    expect(seikoLessons([sheet([[60, 200, 9, 'TIME/CALENDAR SETTING (4R16/7S26/7S36)'], [60, 180, 7, 'Unlock the'], [120, 180, 7, 'Pull out the'], [60, 172, 9, '1'], [70, 172, 7, 'crown by'], [110, 172, 9, '2'], [120, 172, 7, 'crown to the']])])).toEqual([]);
    expect(seikoLessons([sheet([[60, 200, 9, 'HOW TO SET THE TIME AND DATE'], [60, 180, 7, '1. Pull out the crown to the first click.'], [60, 172, 7, '. The date can be set by turning the crown counterclockwise.']])])).toEqual([]);
  });
});
