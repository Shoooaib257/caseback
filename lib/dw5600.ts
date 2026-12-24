/** The DW-5600 (module 3229) as its operation guide describes it. Pure: (state, press, now) → state. */
import type { Screen } from './schema';

/** 'Ah' is A held down; only the alarm screen treats it differently from a tap. */
export type DwPress = 'A' | 'Ah' | 'B' | 'C' | 'D';
type Mode = 'time' | 'alarm' | 'timer' | 'stopwatch' | 'set' | 'alarmSet' | 'timerSet';

export interface Dw {
  mode: Mode;
  field: number; // set: sec hour min year month day · alarmSet: hour min month day · timerSet: hour min sec
  used: boolean; // after an operation, C goes straight back to the time
  h24: boolean;
  signals: 0 | 1 | 2 | 3; // both off, both on, alarm only, hourly only
  alarm: { h: number; m: number };
  alarmDate: { month: number; day: number }; // 0 shows as dashes
  shift: number;
  timer: { set: number; left: number; since: number | null; auto: boolean };
  sw: { since: number | null; total: number; split: number | null };
}

export const initialDw = (): Dw => ({
  mode: 'time', field: 0, used: false, h24: false, signals: 0, alarm: { h: 12, m: 0 }, alarmDate: { month: 0, day: 0 },
  shift: 0, timer: { set: 0, left: 0, since: null, auto: false }, sw: { since: null, total: 0, split: null },
});

const elapsed = (sw: Dw['sw'], now: number) => sw.total + (sw.since === null ? 0 : now - sw.since);
const remaining = (t: Dw['timer'], now: number) => Math.max(0, t.left - (t.since === null ? 0 : now - t.since));
const daysIn = (year: number, month: number) => new Date(year, month + 1, 0).getDate();

function bumpClock(s: Dw, now: number): Dw {
  const d = new Date(now + s.shift);
  const before = d.getTime();
  // From 30 to 59 seconds the reset also adds a minute.
  if (s.field === 0) d.setSeconds(d.getSeconds() >= 30 ? 60 : 0, 0);
  if (s.field === 1) d.setHours((d.getHours() + 1) % 24);
  if (s.field === 2) d.setMinutes((d.getMinutes() + 1) % 60);
  if (s.field === 3 || s.field === 4) {
    const year = s.field === 3 ? 2000 + ((d.getFullYear() - 1999) % 100) : d.getFullYear();
    const month = s.field === 4 ? (d.getMonth() + 1) % 12 : d.getMonth();
    d.setFullYear(year, month, Math.min(d.getDate(), daysIn(year, month)));
  }
  if (s.field === 5) d.setDate(d.getDate() >= daysIn(d.getFullYear(), d.getMonth()) ? 1 : d.getDate() + 1);
  return { ...s, shift: s.shift + d.getTime() - before };
}

const NEXT: Partial<Record<Mode, Mode>> = { time: 'alarm', alarm: 'timer', timer: 'stopwatch', stopwatch: 'time' };

export function pressDw(s: Dw, press: DwPress, now: number): Dw {
  const b = press === 'Ah' && s.mode !== 'alarm' ? 'A' : press;

  if (s.mode === 'set') {
    if (b === 'A') return { ...s, mode: 'time', field: 0 };
    if (b === 'C') return { ...s, field: (s.field + 1) % 6 };
    if (b === 'D') return { ...s, h24: !s.h24 };
    return bumpClock(s, now);
  }
  if (s.mode === 'alarmSet') {
    if (b === 'A') return { ...s, mode: 'alarm', field: 0 };
    if (b === 'C') return { ...s, field: (s.field + 1) % 4 };
    if (b !== 'B') return s;
    if (s.field === 0) return { ...s, alarm: { ...s.alarm, h: (s.alarm.h + 1) % 24 } };
    if (s.field === 1) return { ...s, alarm: { ...s.alarm, m: (s.alarm.m + 1) % 60 } };
    const { month, day } = s.alarmDate;
    return { ...s, alarmDate: s.field === 2 ? { month: (month + 1) % 13, day } : { month, day: (day + 1) % 32 } };
  }
  if (s.mode === 'timerSet') {
    if (b === 'A') return { ...s, mode: 'timer', field: 0 };
    if (b === 'C') return { ...s, field: (s.field + 1) % 3 };
    if (b === 'D') return { ...s, timer: { ...s.timer, auto: !s.timer.auto } };
    const unit = [3600000, 60000, 1000][s.field]!;
    const size = s.field === 0 ? 24 : 60;
    const value = Math.floor(s.timer.set / unit) % size;
    const set = s.timer.set + (((value + 1) % size) - value) * unit;
    return { ...s, timer: { ...s.timer, set, left: set, since: null } };
  }

  if (b === 'C') return { ...s, mode: s.used ? 'time' : NEXT[s.mode]!, used: false };
  if (b === 'D') return s;
  if (s.mode === 'time') return b === 'A' ? { ...s, mode: 'set', field: 0 } : s;
  if (s.mode === 'alarm') {
    // Starting to set the alarm also switches it on.
    if (b === 'Ah') return { ...s, mode: 'alarmSet', field: 0, used: true, signals: s.signals === 0 ? 2 : s.signals === 3 ? 1 : s.signals };
    // Manual cycle: both off → alarm only → hourly only → both on.
    return b === 'B' ? { ...s, used: true, signals: ([2, 0, 3, 1] as const)[s.signals] } : s;
  }
  if (s.mode === 'timer') {
    const t = s.timer;
    if (b === 'B') {
      return { ...s, used: true, timer: t.since === null ? { ...t, since: now } : { ...t, since: null, left: remaining(t, now) } };
    }
    if (t.since !== null) return s;
    // A resets a paused countdown; on a reset one it opens the setting.
    return t.left !== t.set ? { ...s, used: true, timer: { ...t, left: t.set } } : { ...s, mode: 'timerSet', field: 0, used: true };
  }
  const { sw } = s;
  if (b === 'B') {
    return { ...s, used: true, sw: sw.since === null ? { ...sw, since: now } : { ...sw, since: null, total: elapsed(sw, now) } };
  }
  if (sw.split !== null) return { ...s, used: true, sw: { ...sw, split: null } };
  if (sw.since !== null) return { ...s, used: true, sw: { ...sw, split: elapsed(sw, now) } };
  return { ...s, used: true, sw: { since: null, total: 0, split: null } };
}

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const two = (n: number) => String(n).padStart(2, '0');

export function screenDw(s: Dw, now: number): Screen {
  const d = new Date(now + s.shift);
  const signals = [
    s.signals === 1 || s.signals === 2 ? 'ALM' : '',
    s.signals === 1 || s.signals === 3 ? 'SIG' : '',
    s.h24 ? '24H' : '',
  ].filter(Boolean);
  const pm = (h: number) => (!s.h24 && h >= 12 ? ['PM'] : []);
  const hm = (h: number, m: number) => `${s.h24 ? h : h % 12 || 12}:${two(m)}`;

  if (s.mode === 'alarm' || s.mode === 'alarmSet') {
    const { month, day } = s.alarmDate;
    const onDate = s.mode === 'alarmSet' && s.field >= 2;
    return {
      top: `AL ${month || '--'}-${day || '--'}`, main: hm(s.alarm.h, s.alarm.m), small: '',
      blink: s.mode !== 'alarmSet' ? 'none' : onDate ? 'top' : 'main', marks: [...signals, ...pm(s.alarm.h)],
    };
  }
  if (s.mode === 'timer' || s.mode === 'timerSet') {
    const t = Math.ceil((s.mode === 'timer' ? remaining(s.timer, now) : s.timer.set) / 1000);
    return {
      top: 'TR', main: `${Math.floor(t / 3600)}:${two(Math.floor(t / 60) % 60)}`, small: two(t % 60),
      blink: s.mode !== 'timerSet' ? 'none' : s.field === 2 ? 'small' : 'main',
      marks: s.timer.auto ? [...signals, 'AUTO'] : signals,
    };
  }
  if (s.mode === 'stopwatch') {
    const t = s.sw.split ?? elapsed(s.sw, now);
    return {
      top: 'ST', main: `${two(Math.floor(t / 60000) % 60)}:${two(Math.floor(t / 1000) % 60)}`,
      small: two(Math.floor(t / 10) % 100), blink: 'none', marks: s.sw.split === null ? signals : [...signals, 'SPL'],
    };
  }
  const field = s.mode === 'set' ? s.field : -1;
  return {
    top: field === 3 ? String(d.getFullYear()) : `${DAYS[d.getDay()]} ${d.getMonth() + 1}-${d.getDate()}`,
    main: hm(d.getHours(), d.getMinutes()), small: two(d.getSeconds()), marks: [...signals, ...pm(d.getHours())],
    blink: field < 0 ? 'none' : field === 0 ? 'small' : field <= 2 ? 'main' : 'top',
  };
}
