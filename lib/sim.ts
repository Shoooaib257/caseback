/** What the guide, the solver and the game need to know about a watch. */
import type { Screen } from './schema';
import { initialF91, pressF91, screenF91, type Btn, type F91 } from './f91w';
import { initialDw, pressDw, screenDw, type Dw, type DwPress } from './dw5600';

export interface SimState {
  mode: string;
  field: number; // in mode 'set': 0 seconds, 1 hour, 2 minutes, then the calendar
  h24: boolean;
  signals: 0 | 1 | 2 | 3; // both off, both on, alarm only, hourly only
  alarm: { h: number; m: number };
  shift: number;
}

/** What the owner can be looking at, and which value can be read off it. */
export interface SeenScreen<S> { text: string; state: Partial<S>; shows?: 'clock' | 'alarm' }

export interface Sim<S extends SimState = SimState> {
  initial(): S;
  press(s: S, press: string, now: number): S;
  screen(s: S, now: number): Screen;
  /** Everything the solver may try. A trailing 'h' means hold the button. */
  presses: readonly string[];
  /** Parts of the state the search must tell apart, beyond SimState. */
  key(s: S): unknown[];
  /** False when a press changed something no goal is about. */
  keeps(prev: S, next: S): boolean;
  screens: Record<string, SeenScreen<S>>;
  /** The button that zeroes the seconds, and what to say after it. */
  reset: string;
  resetNote: string;
}

const f91: Sim<F91> = {
  initial: initialF91,
  press: (s, b, now) => pressF91(s, b.replace('h', '') as Btn, now),
  screen: screenF91,
  presses: ['L', 'C', 'A'],
  key: (s) => [s.alarmField],
  keeps: (a, b) => a.dayShift === b.dayShift && a.sw === b.sw,
  screens: {
    time: { text: 'The time', state: { mode: 'time' }, shows: 'clock' },
    alarm: { text: 'Alarm (AL), nothing flashing', state: { mode: 'alarm' }, shows: 'alarm' },
    alarmHour: { text: 'Alarm (AL), hour flashing', state: { mode: 'alarm', alarmField: 1 }, shows: 'alarm' },
    alarmMinute: { text: 'Alarm (AL), minutes flashing', state: { mode: 'alarm', alarmField: 2 }, shows: 'alarm' },
    stopwatch: { text: 'Stopwatch (ST)', state: { mode: 'stopwatch' } },
    second: { text: 'Setting, seconds flashing', state: { mode: 'set', field: 0 }, shows: 'clock' },
    hour: { text: 'Setting, hour flashing', state: { mode: 'set', field: 1 }, shows: 'clock' },
    minute: { text: 'Setting, minutes flashing', state: { mode: 'set', field: 2 }, shows: 'clock' },
    month: { text: 'Setting, month flashing', state: { mode: 'set', field: 3 } },
    date: { text: 'Setting, date flashing', state: { mode: 'set', field: 4 } },
    day: { text: 'Setting, day flashing', state: { mode: 'set', field: 5 } },
  },
  reset: 'A',
  resetNote: 'The manual does not say whether that reset moves the minute, so enter what your watch reads now.',
};

const dw: Sim<Dw> = {
  initial: initialDw,
  press: (s, b, now) => pressDw(s, b as DwPress, now),
  screen: screenDw,
  presses: ['A', 'Ah', 'B', 'C', 'D'],
  key: (s) => [s.used],
  keeps: (a, b) => a.sw === b.sw && a.timer === b.timer && a.alarmDate === b.alarmDate,
  screens: {
    time: { text: 'The time', state: { mode: 'time' }, shows: 'clock' },
    alarm: { text: 'Alarm (AL), nothing flashing', state: { mode: 'alarm' }, shows: 'alarm' },
    alarmHour: { text: 'Alarm (AL), hour flashing', state: { mode: 'alarmSet', field: 0, used: true }, shows: 'alarm' },
    alarmMinute: { text: 'Alarm (AL), minutes flashing', state: { mode: 'alarmSet', field: 1, used: true }, shows: 'alarm' },
    timer: { text: 'Countdown timer (TR)', state: { mode: 'timer' } },
    stopwatch: { text: 'Stopwatch (ST)', state: { mode: 'stopwatch' } },
    second: { text: 'Setting, seconds flashing', state: { mode: 'set', field: 0 }, shows: 'clock' },
    hour: { text: 'Setting, hour flashing', state: { mode: 'set', field: 1 }, shows: 'clock' },
    minute: { text: 'Setting, minutes flashing', state: { mode: 'set', field: 2 }, shows: 'clock' },
    year: { text: 'Setting, year flashing', state: { mode: 'set', field: 3 } },
    month: { text: 'Setting, month flashing', state: { mode: 'set', field: 4 } },
    day: { text: 'Setting, day flashing', state: { mode: 'set', field: 5 } },
  },
  reset: 'B',
  resetNote: 'Good. Now enter what your watch reads.',
};

export const SIMS: Partial<Record<string, Sim>> = {
  'casio-593': f91 as unknown as Sim,
  'casio-3229': dw as unknown as Sim,
};

export const buttonOf = (press: string) => press.replace('h', '');
/** "A", or "Hold A" for a long press. */
export const pressName = (press: string) => (press.endsWith('h') ? `Hold ${buttonOf(press)}` : `Press ${press}`);
