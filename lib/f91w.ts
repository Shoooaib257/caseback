/** The F-91W as its operation guide describes it. Pure: (state, button, now) → state. */
import type { Screen } from './schema';

export type Btn = 'L' | 'C' | 'A';
type Mode = 'time' | 'alarm' | 'stopwatch' | 'set';
const FIELDS = ['second', 'hour', 'minute', 'month', 'date', 'day'] as const;

export interface F91 {
  mode: Mode;
  h24: boolean;
  field: number; // setting mode: index into FIELDS
  alarmField: 0 | 1 | 2; // 0 none, 1 hour, 2 minute
  alarm: { h: number; m: number };
  signals: 0 | 1 | 2 | 3; // both off, both on, alarm only, hourly only
  shift: number; // ms between the watch and the real clock
  dayShift: number;
  sw: { since: number | null; total: number; split: number | null };
}

export const initialF91 = (): F91 => ({
  mode: 'time', h24: false, field: 0, alarmField: 0, alarm: { h: 7, m: 0 },
  signals: 0, shift: 0, dayShift: 0, sw: { since: null, total: 0, split: null },
});

const elapsed = (sw: F91['sw'], now: number) => sw.total + (sw.since === null ? 0 : now - sw.since);

function bump(s: F91, now: number): F91 {
  const field = FIELDS[s.field]!;
  if (field === 'day') return { ...s, dayShift: (s.dayShift + 1) % 7 };
  const d = new Date(now + s.shift);
  const before = d.getTime();
  if (field === 'second') d.setSeconds(0, 0);
  if (field === 'hour') d.setHours((d.getHours() + 1) % 24);
  if (field === 'minute') d.setMinutes((d.getMinutes() + 1) % 60);
  if (field === 'month') {
    // Clamp the date so the 31st cannot spill into the month after.
    const month = (d.getMonth() + 1) % 12;
    d.setMonth(month, Math.min(d.getDate(), new Date(d.getFullYear(), month + 1, 0).getDate()));
  }
  if (field === 'date') {
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(d.getDate() >= last ? 1 : d.getDate() + 1);
  }
  return { ...s, shift: s.shift + d.getTime() - before };
}

export function pressF91(s: F91, button: Btn, now: number): F91 {
  if (button === 'C') {
    if (s.mode === 'alarm' && s.alarmField) return { ...s, mode: 'time', alarmField: 0 };
    const order: Mode[] = ['time', 'alarm', 'stopwatch', 'set'];
    return { ...s, mode: order[(order.indexOf(s.mode) + 1) % 4]!, field: 0 };
  }
  if (s.mode === 'time') return button === 'A' ? { ...s, h24: !s.h24 } : s;
  if (s.mode === 'set') return button === 'L' ? { ...s, field: (s.field + 1) % FIELDS.length } : bump(s, now);
  if (s.mode === 'alarm') {
    if (button === 'L') return { ...s, alarmField: ((s.alarmField + 1) % 3) as F91['alarmField'] };
    if (s.alarmField === 1) return { ...s, alarm: { ...s.alarm, h: (s.alarm.h + 1) % 24 } };
    if (s.alarmField === 2) return { ...s, alarm: { ...s.alarm, m: (s.alarm.m + 1) % 60 } };
    // Manual cycle: both → off → alarm only → hourly only → both.
    return { ...s, signals: ([2, 0, 3, 1] as const)[s.signals] };
  }
  const { sw } = s;
  if (button === 'A') {
    return sw.since === null
      ? { ...s, sw: { ...sw, since: now } }
      : { ...s, sw: { ...sw, since: null, total: elapsed(sw, now) } };
  }
  if (sw.split !== null) return { ...s, sw: { ...sw, split: null } };
  if (sw.since !== null) return { ...s, sw: { ...sw, split: elapsed(sw, now) } };
  return { ...s, sw: { since: null, total: 0, split: null } };
}

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const two = (n: number) => String(n).padStart(2, '0');
const hour = (h: number, h24: boolean) => String(h24 ? h : h % 12 || 12);

export function screenF91(s: F91, now: number): Screen {
  const d = new Date(now + s.shift);
  const day = DAYS[(d.getDay() + s.dayShift) % 7]!;
  const marks = [
    s.signals === 1 || s.signals === 2 ? 'ALM' : '',
    s.signals === 1 || s.signals === 3 ? 'SIG' : '',
    s.h24 ? '24H' : '',
  ].filter(Boolean);
  const pm = (h: number) => (!s.h24 && h >= 12 ? ['PM'] : []);
  const time = `${hour(d.getHours(), s.h24)}:${two(d.getMinutes())}`;

  if (s.mode === 'alarm') {
    return {
      top: 'AL', main: `${hour(s.alarm.h, s.h24)}:${two(s.alarm.m)}`, small: '',
      blink: s.alarmField ? 'main' : 'none', marks: [...marks, ...pm(s.alarm.h)],
    };
  }
  if (s.mode === 'stopwatch') {
    const t = s.sw.split ?? elapsed(s.sw, now);
    return {
      top: 'ST', main: `${two(Math.floor(t / 60000) % 60)}:${two(Math.floor(t / 1000) % 60)}`,
      small: two(Math.floor(t / 10) % 100), blink: 'none', marks: s.sw.split === null ? marks : [...marks, 'SPL'],
    };
  }
  const field = s.mode === 'set' ? FIELDS[s.field]! : null;
  // The guide's figures: while setting the calendar, the big digits hold the month.
  if (field === 'month' || field === 'date' || field === 'day') {
    return { top: `${day} ${d.getDate()}`, main: String(d.getMonth() + 1), small: '', marks, blink: field === 'month' ? 'main' : 'top' };
  }
  return {
    top: `${day} ${d.getDate()}`,
    main: time, small: two(d.getSeconds()), marks: [...marks, ...pm(d.getHours())],
    blink: field === null ? 'none' : field === 'second' ? 'small' : 'main',
  };
}
