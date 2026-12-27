import { describe, expect, it } from 'vitest';
import { corrected, inWords, spread, verdict } from '../lib/ticks/verdict';

const limits = { fast: 45, slow: -35 };

describe('verdict', () => {
  it.each([[44, 'inside'], [45, 'inside'], [46, 'outside'], [-34, 'inside'], [-35, 'inside'], [-36, 'outside']])('%i s/day is %s', (rate, expected) => {
    expect(verdict(rate as number, 0, limits)).toBe(expected);
  });
  it('will not call it either way when the margin crosses a limit', () => {
    expect(verdict(45, 2, limits)).toBe('borderline');
    expect(verdict(-36, 2, limits)).toBe('borderline');
    expect(verdict(48, 2, limits)).toBe('outside');
  });
  it('says nothing without the maker’s limits', () => {
    expect(verdict(500, 1, undefined)).toBeNull();
  });
});

describe('plain words', () => {
  it('counts the days until it is a minute out', () => {
    expect(inWords(12, 1)).toBe('At this rate it will be a minute fast in 5 days.');
    expect(inWords(-60, 1)).toBe('At this rate it will be a minute slow in 1 day.');
    expect(inWords(200, 1)).toBe('At this rate it will be a minute fast in under a day.');
  });
  it('claims no drift it cannot see', () => {
    expect(inWords(0.5, 2)).toBe('Too close to on time to say which way it drifts.');
  });
});

describe('positions', () => {
  it('finds the biggest difference between them', () => {
    expect(spread([{ position: 'Dial up', rate: 4 }, { position: 'Dial down', rate: -2 }, { position: 'Crown down', rate: 9 }]))
      .toEqual({ from: 'Dial down', to: 'Crown down', difference: 11 });
    expect(spread([{ position: 'Dial up', rate: 4 }])).toBeNull();
  });
});

describe('clock correction', () => {
  it('takes away what this computer added to a quartz watch', () => {
    // The quartz watch read +3: this clock makes everything look 3 s/day fast.
    expect(corrected({ rate: 10, margin: 1 }, 3)).toEqual({ rate: 7, margin: 2 });
  });
  it('widens the margin when the clock was never checked', () => {
    expect(corrected({ rate: 10, margin: 1 }, undefined)).toEqual({ rate: 10, margin: 6 });
  });
});
