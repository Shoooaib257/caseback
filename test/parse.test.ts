import { describe, expect, it } from 'vitest';
import { blocks } from '../lib/manuals/layout';
import { features, lessons, manualFrom } from '../lib/manuals/parse';

const page = (text: string) => [{ page: 1, order: 1, lines: text.trim().split('\n') }];

describe('manual parser', () => {
  it('reads numbered steps with their buttons and holds', () => {
    const [lesson] = lessons(page(`
To set the alarm time
1. Hold down A until the hour digits start to flash on
the display.
2. Press C to change the selection.
x This switches the alarm on.
3. Press A to return to the Alarm Mode.`));
    expect(lesson).toMatchObject({ title: 'Set the alarm time', group: 'Alarm' });
    expect(lesson!.steps.map((s) => [s.button, s.press])).toEqual([['A', 'hold'], ['C', 'tap'], ['A', 'tap']]);
    expect(lesson!.steps[0]!.text).toBe('Hold down A until the hour digits start to flash on the display.');
    expect(lesson!.steps[1]!.text).toBe('Press C to change the selection.');
  });
  it('drops a procedure with a missing step', () => {
    expect(lessons(page(`
To set the time
1. Press A while in the Timekeeping Mode.
3. Press A to finish setting.`))).toEqual([]);
  });
  it('leaves diagram labels out of a finished step', () => {
    const [lesson] = lessons(page(`
To set the time
1. Press C to change the selection in this order.
Seconds Hour
Minutes`));
    expect(lesson!.steps[0]!.text).toBe('Press C to change the selection in this order.');
  });
  it('does not invent a button', () => {
    const [lesson] = lessons(page(`
To charge the watch
1. Put the watch somewhere bright.`));
    expect(lesson!.steps[0]).toMatchObject({ button: null, press: 'none' });
    expect(manualFrom([lesson!]).buttons).toEqual([]);
  });
  it('finds a step hiding mid-line and ignores holding tips', () => {
    const [lesson] = lessons(page(`
To turn auto receive on and off
1. Press B to change the value. Holding down B is faster.
On/Off status 2. Press A to exit the setting screen.`));
    expect(lesson!.steps.map((s) => [s.button, s.press])).toEqual([['B', 'tap'], ['A', 'tap']]);
  });
  it('lists features the text names', () => {
    expect(features('Tough Solar, the World Time Mode and the alarm')).toEqual(['Solar', 'World time', 'Daily alarm']);
  });
});

describe('page layout', () => {
  it('orders small pages by their printed number and joins a line by position', () => {
    const at = (str: string, x: number, y: number) => ({ str, x, y, w: 20 });
    const out = blocks([{ width: 600, items: [
      at('second', 350, 500), at('E-7', 560, 400),
      at('1.', 25, 500), at('Press', 0, 500), at('E-6', 20, 400),
    ] }]);
    expect(out.map((b) => [b.order, b.lines])).toEqual([[6, ['Press 1.']], [7, ['second']]]);
  });
});
