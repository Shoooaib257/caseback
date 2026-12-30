import { describe, expect, it } from 'vitest';
import { crownLessons } from '../lib/manuals/crown';

const page = (text: string) => [{ page: 1, order: 1, lines: text.trim().split('\n') }];

describe('crown procedures', () => {
  it('reads Miyota sections with positions and the warning, and leaves diagram labels out', () => {
    const [time, date] = crownLessons(page(`
A)DISPLAY
Hour hand
B) SETTING THE TIME
1. Pull the crown out to the 2nd position.
2. Turn the crown to set hour and minute hands.
3. When the crown is pushed back to the normal position,
second hand begins to run.
C) SETTING THE DATE
1. Pull the crown out to the 1st position.
2. Turn the crown counter-clockwise to set the date.
* If the date is set between the hours of around 9:00 PM and 1:00 AM, the date may
not change on the following day.
3. After the date has been set, push the crown back to the normal position.
1/2
Minute hand`));
    expect(time!.title).toBe('Set the time');
    expect(time!.steps.map((s) => [s.press, s.button, s.times])).toEqual([['pull', 'crown', 2], ['turn', 'crown', 1], ['push', 'crown', 1]]);
    expect(time!.steps[2]!.text).toBe('When the crown is pushed back to the normal position, second hand begins to run.');
    expect(time!.cautions).toBeUndefined();
    expect(date!.cautions!.map((c) => c.text)).toEqual(['If the date is set between the hours of around 9:00 PM and 1:00 AM, the date may not change on the following day.']);
    expect(date!.steps[2]!.text).toBe('After the date has been set, push the crown back to the normal position.');
  });
  it('tells a TMI section number from a step number', () => {
    const found = crownLessons(page(`
1.How to set the time
1) Pull out the crown to the second click position.
2) Push the crown back into the normal position.
3.To wind up the mainspring
Fully wound up by turning the crown.`));
    expect(found.map((l) => [l.title, l.steps.length])).toEqual([['Set the time', 2]]);
  });
  it('reads Citizen buttons and keeps what the watch does next', () => {
    const [lesson] = crownLessons(page(`
Setting the hour and date
1. Pull the crown out to position 2.
The second hand points 0 second.
2. Press and hold the upper right button A .
3. Press button A or B to move the hand.`));
    expect(lesson!.steps.map((s) => [s.press, s.button])).toEqual([['pull', 'crown'], ['hold', 'A'], ['none', null]]);
    expect(lesson!.steps[0]!.text).toBe('Pull the crown out to position 2. The second hand points 0 second.');
  });
  it('keeps a table or picture label out of a finished step', () => {
    const [lesson] = crownLessons(page(`
Checking the reception
1. Push the crown in to position 0.
2. Press and release the lower right button \u24b6 .
The previous result is indicated.
Indication Reception result
OK The reception succeeded.
3. Press and release button A or upper right button B to finish.`));
    expect(lesson!.steps.map((s) => s.text)[1]).toBe('Press and release the lower right button \u24b6 . The previous result is indicated.');
    expect(lesson!.steps.map((s) => s.button)).toEqual(['crown', 'A', null]);
  });
  it.each([
    ['a warning with another column in it', '1. Pull the crown out to position 1.\n• Do not set the date at night. crown back to the normal position.\n2. Turn the crown to set the time.'],
    ['a position number the text lost', '1. Pull the crown out to position\n2. Turn the crown to set the time.'],
    ['a pull that does not say how far', '1. Pull out the crown when the second hand is at the top.\n2. Turn the crown to set the time.'],
    ['a missing step', '1. Pull the crown out to position 1.\n3. Turn the crown to set the time.'],
    ['two columns run together', '1. Pull the crown out to position 1. 2.Turn the crown to\n2. Turn the crown to set the time.'],
    ['a sentence that stops short', '1. Pull the crown out to position 1.\n2. Turn the crown to set the'],
    ['a digit the font hid', '1. Pull the crown out to position 1.\n2. Turn the crown until \u0018 shows.'],
    ['a warning that stops short', '1. Pull the crown out to position 1.\n• Do not set the date between\n2. Turn the crown to set the time.'],
  ])('refuses %s', (_, steps) => { expect(crownLessons(page(`Setting the time\n${steps}`))).toEqual([]); });
});
