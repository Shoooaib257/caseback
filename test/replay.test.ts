import { describe, expect, it } from 'vitest';
import f91w from '../data/watches/f91w';
import dw5600 from '../data/watches/dw5600';
import { SIMS } from '../lib/sim';
import type { Screen } from '../lib/schema';

const NOW = new Date(2026, 11, 24, 10, 58, 50).getTime();
const mode = (s: Screen) => ['AL', 'ST', 'TR'].find((m) => s.top.startsWith(m)) ?? 'time';
// Lessons that begin somewhere other than timekeeping.
const START: Record<string, string> = { 'casio-593/split': 'CC' };

// Example digits in the lessons are illustrative; the screen and what blinks must agree.
describe.each([f91w, dw5600])('$model lessons replayed on the simulator', (watch) => {
  const sim = SIMS[watch.id]!;
  it.each(watch.lessons.map((l) => [l.id, l] as const))('%s', (id, lesson) => {
    let state = [...(START[`${watch.id}/${id}`] ?? '')].reduce((s, b) => sim.press(s, b, NOW), sim.initial());
    lesson.steps.forEach((step, i) => {
      const press = step.press === 'hold' ? `${step.button}h` : step.button!;
      for (let n = 0; n < step.times; n++) state = sim.press(state, press, NOW);
      if (!step.screen) return;
      const got = sim.screen(state, NOW);
      expect([i + 1, mode(got), got.blink]).toEqual([i + 1, mode(step.screen), step.screen.blink]);
    });
  });
});
