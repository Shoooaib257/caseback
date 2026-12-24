import { describe, expect, it } from 'vitest';
import { initialF91, pressF91, screenF91, type Btn, type F91 } from '../lib/f91w';

const NOW = new Date(2026, 11, 24, 10, 58, 50).getTime();
const run = (keys: string, s: F91 = initialF91(), t = NOW) => [...keys].reduce((a, k) => pressF91(a, k as Btn, t), s);
const screen = (s: F91, t = NOW) => screenF91(s, t);

describe('F-91W', () => {
  it('cycles time → alarm → stopwatch → set → time with C', () => {
    expect([1, 2, 3, 4].map((n) => run('C'.repeat(n)).mode)).toEqual(['alarm', 'stopwatch', 'set', 'time']);
  });
  it('toggles 12/24 hour with A', () => {
    const late = new Date(2026, 11, 24, 22, 5).getTime();
    expect(screen(initialF91(), late)).toMatchObject({ main: '10:05', marks: ['PM'] });
    expect(screen(run('A'), late)).toMatchObject({ main: '22:05', marks: ['24H'] });
  });
  it('sets seconds, hour, minute in the manual order', () => {
    expect(screen(run('CCCA'))).toMatchObject({ small: '00', blink: 'small' });
    expect(screen(run('CCCLA')).main).toBe('11:58');
    expect(screen(run('CCCLLAA')).main).toBe('10:00');
  });
  it('sets the alarm and leaves with C', () => {
    const s = run('CLALAA');
    expect(s.alarm).toEqual({ h: 8, m: 2 });
    expect(run('C', s).mode).toBe('time');
  });
  it('cycles alarm marks: off, alarm, signal, both, off', () => {
    expect([1, 2, 3, 4].map((n) => screen(run('C' + 'A'.repeat(n))).marks)).toEqual([['ALM'], ['SIG'], ['ALM', 'SIG'], []]);
  });
  it('runs, splits and resets the stopwatch', () => {
    let s = run('CCA');
    s = pressF91(s, 'L', NOW + 5000);
    expect(screen(s, NOW + 9000)).toMatchObject({ main: '00:05' });
    s = pressF91(s, 'L', NOW + 9000);
    s = pressF91(s, 'A', NOW + 12000);
    expect(screen(s, NOW + 99000).main).toBe('00:12');
    expect(screen(pressF91(s, 'L', NOW + 99000), NOW + 99000).main).toBe('00:00');
  });
});

it('does not skip a month when advancing from the 31st', () => {
  const t = new Date(2026, 0, 31, 10, 0).getTime();
  expect(screen(run('CCCLLLA', initialF91(), t), t).main).toBe('2');
});
