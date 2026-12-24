import type { Watch } from '../../lib/schema';
import { c, fact, lcd, step } from './helpers';

const home = lcd('SU 30', '10:58', '50', 'none', ['PM']);

export default {
  id: 'casio-593', brand: 'Casio', model: 'F-91W', module: '593',
  alsoCalled: ['F91W', 'F-91', 'F-91W-1', 'F-91WM', 'F91'],
  kind: 'Digital',
  intro: 'A small resin digital watch with a daily alarm, hourly time signal, stopwatch, light and auto-calendar.',
  caveat: 'Turn the watch over and check that the caseback shows module 593.',
  face: 'digital', shape: 'square',
  features: ['Stopwatch', 'Daily alarm', 'Hourly time signal', '12/24-hour', 'Auto-calendar', 'Light'],
  source: { title: 'Casio Operation Guide, module 593', url: 'https://www.casio.com/content/dam/casio/global/support/manuals/watches/pdf/5/593/qw593_EN.pdf', textChecked: true },
  buttons: [
    { id: 'L', label: 'L', name: 'Light', side: 'left', at: 0.3, summary: 'Light, stop the alarm, move between settings, split and reset.', uses: [
      { when: 'Alarm ringing', does: 'Stops the buzzer.', cite: c(1, 'To stop the buzzer, press the L button') },
      { when: 'Alarm mode', does: 'Starts setting the alarm hour, then moves to minutes.', cite: c(1, 'Press L in the daily alarm mode to set hour') },
      { when: 'Time setting', does: 'Moves to the next value.', cite: c(1, 'Press L to move to the hour setting') },
    ] },
    { id: 'C', label: 'C', name: 'Mode', side: 'left', at: 0.7, summary: 'Cycles timekeeping, alarm, stopwatch and setting.', uses: [
      { when: 'Any mode', does: 'Moves to the next mode.', cite: c(1, 'Press C three times to change regular timekeeping mode') },
      { when: 'Setting', does: 'Finishes and returns to timekeeping.', cite: c(1, 'press C to complete') },
    ] },
    { id: 'A', label: 'A', name: 'Adjust', side: 'right', at: 0.7, summary: '12/24-hour format, change values, start and stop.', uses: [
      { when: 'Timekeeping', does: 'Switches between 12-hour and 24-hour.', cite: c(1, 'with every push of A, the display is switched between 12-hour and 24-hour formats') },
      { when: 'Setting', does: 'Increases the flashing value. Hold over 2 seconds to run quickly.', cite: c(1, 'When the A button is pressed for more than 2 seconds, the digit advances quickly') },
      { when: 'Alarm mode', does: 'Hold to hear the buzzer.', cite: c(1, 'Press and hold the A button in alarm mode to sound the buzzer') },
    ] },
  ],
  lessons: [
    { id: 'set-time', title: 'Set the time', group: 'Time', steps: [
      step('Press C three times to reach the time and calendar setting mode. The seconds flash.', 'C', 'tap', c(1, 'Press C three times to change regular timekeeping mode to time/calendar setting mode'), lcd('SU 30', '10:58', '50', 'small', ['PM']), 3),
      step('Press A to reset the seconds, on a time signal if you want it exact.', 'A', 'tap', c(1, 'Press A to adjust seconds'), lcd('SU 30', '10:59', '00', 'small', ['PM'])),
      step('Press L to move to the hour.', 'L', 'tap', c(1, 'Press L to move to the hour setting'), lcd('SU 30', '10:59', '00', 'main', ['PM'])),
      step('Press A until the hour is right.', 'A', 'tap', c(1, 'Press A to increase the number'), lcd('SU 30', '11:59', '00', 'main', ['PM'])),
      step('Press L to move to the minutes.', 'L', 'tap', c(1, 'Press L to move to the minute setting'), lcd('SU 30', '11:59', '00', 'main', ['PM'])),
      step('Press A until the minutes are right.', 'A', 'tap', c(1, 'Press A to increase the number'), lcd('SU 30', '11:05', '00', 'main', ['PM'])),
      step('Press C to finish.', 'C', 'tap', c(1, 'press C to complete'), lcd('SU 30', '11:05', '03', 'none', ['PM'])),
    ] },
    { id: 'set-date', title: 'Change the date', group: 'Time', steps: [
      step('Press C three times to reach the setting mode.', 'C', 'tap', c(1, 'Press C three times to change regular timekeeping mode'), lcd('SU 30', '10:58', '50', 'small'), 3),
      step('Press L three times to skip seconds, hour and minutes. The month flashes.', 'L', 'tap', c(1, 'can be skipped by pressing the L button repeatedly'), lcd('SU 30', '8', '', 'main'), 3),
      step('Press A until the month is right.', 'A', 'tap', c(1, 'Press L to move to the month setting. Press A to increase the number'), lcd('SU 30', '9', '', 'main')),
      step('Press L, then press A until the date is right.', 'L', 'tap', c(1, 'Press L to move to the date setting. Press A to increase the number'), lcd('SU 12', '9', '', 'top')),
      step('Press L, then press A to step through the days of the week.', 'L', 'tap', c(1, 'Press L to move to the day setting. Pressing A advances to the next day'), lcd('MO 12', '9', '', 'top')),
      step('Press C to finish.', 'C', 'tap', c(1, 'press C to complete'), lcd('MO 12', '10:59', '12')),
    ] },
    { id: 'hour-format', title: 'Switch 12/24-hour', group: 'Display', steps: [
      step('In normal timekeeping, press A. The display switches between 12-hour and 24-hour.', 'A', 'tap', c(1, 'with every push of A, the display is switched between 12-hour and 24-hour formats'), lcd('SU 30', '22:58', '50', 'none', ['24H'])),
    ] },
    { id: 'set-alarm', title: 'Set the alarm', group: 'Alarm', steps: [
      step('Press C once to reach the daily alarm mode (AL).', 'C', 'tap', c(1, 'Press C. Press C. Press C.'), lcd('AL', '8:30', '')),
      step('Press L. The hour flashes.', 'L', 'tap', c(1, 'Press L in the daily alarm mode to set hour'), lcd('AL', '8:30', '', 'main')),
      step('Press A to advance the hour.', 'A', 'tap', c(1, 'One hour advances with every push of A'), lcd('AL', '9:30', '', 'main')),
      step('Press L to move to the minutes.', 'L', 'tap', c(1, 'Press L to set minute digits'), lcd('AL', '9:30', '', 'main')),
      step('Press A to advance the minutes.', 'A', 'tap', c(1, 'One minute advances with every push of A'), lcd('AL', '9:35', '', 'main')),
      step('Press L to finish.', 'L', 'tap', c(1, 'Press L to complete'), lcd('AL', '9:35', '')),
    ] },
    { id: 'alarm-on-off', title: 'Turn the alarm and hourly beep on or off', group: 'Alarm', steps: [
      step('Press C once to reach the alarm mode.', 'C', 'tap', c(1, 'Press C. Press C. Press C.'), lcd('AL', '8:35', '')),
      step('Press A to cycle: alarm and hourly signal both on, both off, alarm only, signal only. The two marks show what is on.', 'A', 'tap', c(1, 'On or off setting of daily alarm and time signal'), lcd('AL', '8:35', '', 'none', ['ALM', 'SIG'])),
      step('Press C three times to get back to the time.', 'C', 'tap', c(1, 'Press C. Press C. Press C.'), home, 3),
    ] },
    { id: 'stopwatch', title: 'Time something with the stopwatch', group: 'Stopwatch', steps: [
      step('Press C twice to reach the stopwatch (ST).', 'C', 'tap', c(1, 'Press C. Press C. Press C.'), lcd('ST', '00:00', '00'), 2),
      step('Press A to start.', 'A', 'tap', c(1, 'Start Stop Re-start Stop Reset'), lcd('ST', '00:04', '18')),
      step('Press A to stop.', 'A', 'tap', c(1, 'Start Stop Re-start Stop Reset'), lcd('ST', '00:12', '73')),
      step('Press L to reset to zero.', 'L', 'tap', c(1, 'Start Stop Re-start Stop Reset'), lcd('ST', '00:00', '00')),
    ] },
    { id: 'split', title: 'Record a split time', group: 'Stopwatch', steps: [
      step('In stopwatch mode, press A to start.', 'A', 'tap', c(1, 'Split time measurement'), lcd('ST', '00:21', '05')),
      step('Press L to freeze a split. Timing continues underneath.', 'L', 'tap', c(1, 'Split release Stop'), lcd('ST', '00:45', '60', 'none', ['SPL'])),
      step('Press L again to release the split.', 'L', 'tap', c(1, 'Split release Stop'), lcd('ST', '00:52', '14')),
      step('Press A to stop, then L to reset.', 'A', 'tap', c(1, 'Split release Stop'), lcd('ST', '01:03', '30')),
    ] },
  ],
  symbols: [
    { symbol: 'PM', meaning: 'Afternoon, in 12-hour format.', cite: c(1, 'Mode indicator Day') },
    { symbol: 'AL', meaning: 'Daily alarm mode.', cite: c(1, 'Daily alarm mode') },
    { symbol: 'ST', meaning: 'Stopwatch mode.', cite: c(1, 'Stopwatch mode') },
    { symbol: 'Alarm-on mark', meaning: 'The daily alarm will sound.', cite: c(1, 'The daily alarm only sounds') },
    { symbol: 'Time-signal-on mark', meaning: 'The watch beeps every hour.', cite: c(1, 'The time signal only sounds') },
    { symbol: 'SU MO TU WE TH FR SA', meaning: 'Day of the week.', cite: c(1, 'SU: Sunday, MO: Monday, TU: Tuesday') },
  ],
  modes: [fact('Mode order', 'Press C to go from timekeeping to daily alarm, stopwatch, then time and calendar setting.', c(1, 'Reading the display'))],
  special: [
    fact('Daily alarm', 'Sounds for 20 seconds at the set time every day until you turn it off.', c(1, 'the buzzer sounds for 20 seconds at the preset time every day')),
    fact('Hourly time signal', 'Beeps every hour on the hour when switched on.', c(1, 'If the time signal is set, the watch sounds every hour on the hour')),
    fact('Auto-calendar', 'February is fixed at 28 days, so correct the date after 29 February.', c(1, 'Auto-calendar set at 28 days for February')),
    fact('Accuracy', 'Within 30 seconds a month at normal temperature.', c(1, '±30 seconds a month')),
  ],
  battery: [fact('CR2016 lithium cell', 'About 7 years with 20 seconds of alarm and 1 second of light a day. Module 1271 differs (BR2020, about 10 years).', c(1, 'Approx. 7 years operation on type CR-2016'))],
  water: [],
  troubleshooting: [
    { problem: 'The time or date is wrong', steps: [
      { text: 'Set it again, in order: seconds, hour, minutes, month, date, day.', cite: c(1, 'Setting sequence MUST BE FOLLOWED when making any new setting') },
    ] },
    { problem: 'The display shows something confusing', steps: [
      { text: 'This means buttons were pressed out of sequence. It cannot damage the watch. Follow the lesson again from the start.', cite: c(1, 'If confusing information appears on the display it means entry sequence was incorrect') },
    ] },
    { problem: 'The alarm is not working', steps: [
      { text: 'In alarm mode, press A until the alarm-on mark shows.', cite: c(1, 'On or off setting of daily alarm and time signal') },
      { text: 'Hold A in alarm mode to check the buzzer itself sounds.', cite: c(1, 'Press and hold the A button in alarm mode to sound the buzzer') },
    ] },
    { problem: 'The digits stopped blinking while I was setting', steps: [
      { text: 'After a few minutes without a press the watch returns to the time by itself. Start the setting again.', cite: c(1, 'If you do not operate any button for a few minutes while a selection is flashing') },
    ] },
  ],
} satisfies Watch;
