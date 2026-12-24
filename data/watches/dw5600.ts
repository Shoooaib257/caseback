import type { Watch } from '../../lib/schema';
import { c, fact, lcd, step } from './helpers';

const home = lcd('WE 6-30', '10:58', '50', 'none', ['PM']);

export default {
  id: 'casio-3229', brand: 'Casio', model: 'G-Shock DW-5600E', module: '3229',
  alsoCalled: ['DW5600', 'DW-5600', 'DW-5600E-1V', 'square G-Shock', '3229'],
  kind: 'Digital, shock resistant',
  intro: 'The square digital G-Shock with multi-function alarm, countdown timer, stopwatch and backlight.',
  caveat: 'Many square G-Shocks look alike. Check the caseback shows module 3229 (also 3421 or 3489).',
  face: 'digital', shape: 'square',
  features: ['Stopwatch', 'Countdown timer', 'Alarm', 'Hourly time signal', '12/24-hour', 'Flash Alert', 'Backlight'],
  source: { title: 'Casio Operation Guide, modules 3229/3421/3489', url: 'https://www.casio.com/content/dam/casio/global/support/manuals/watches/pdf/32/3229/qw3229_EN.pdf', textChecked: true },
  buttons: [
    { id: 'A', label: 'A', name: 'Adjust', side: 'left', at: 0.3, summary: 'Starts and ends setting; resets the stopwatch and takes splits.', uses: [
      { when: 'Timekeeping', does: 'Starts time and date setting. Press again to finish.', cite: c(1, 'Press A while in the Timekeeping Mode') },
      { when: 'Stopwatch', does: 'Splits, then clears.', cite: c(2, 'Press A to clear the stopwatch to all zeros') },
    ] },
    { id: 'B', label: 'B', name: 'Start', side: 'right', at: 0.3, summary: 'Changes values, starts and stops timers.', uses: [
      { when: 'Setting', does: 'Increases the flashing value; hold to run fast.', cite: c(1, 'Holding down B changes the number at high speed') },
      { when: 'Stopwatch and timer', does: 'Starts and stops.', cite: c(2, 'Press B to start the stopwatch') },
      { when: 'Timekeeping, held', does: 'Turns Flash Alert on or off.', cite: c(1, 'hold down B for about two seconds to toggle Flash Alert') },
    ] },
    { id: 'C', label: 'C', name: 'Mode', side: 'left', at: 0.7, summary: 'Changes mode and moves between settings.', uses: [
      { when: 'Any mode', does: 'Moves to the next mode.', cite: c(1, 'Press C to change from mode to mode') },
      { when: 'Setting', does: 'Selects the next value to change.', cite: c(1, 'Press C to change the selection in the following sequence') },
    ] },
    { id: 'D', label: 'D', name: 'Light', side: 'right', at: 0.7, summary: 'Lights the display.', uses: [
      { when: 'Any mode', does: 'Lights the display.', cite: c(1, 'D in any mode to illuminate the display') },
      { when: 'Setting', does: 'Switches 12-hour and 24-hour.', cite: c(1, 'To switch between the 12-hour and 24-hour formats, press D') },
    ] },
  ],
  lessons: [
    { id: 'set-time', title: 'Set the time and date', group: 'Time', steps: [
      step('In timekeeping mode, press A. The seconds flash.', 'A', 'tap', c(1, 'Press A while in the Timekeeping Mode'), lcd('WE 6-30', '10:58', '50', 'small', ['PM'])),
      step('Press B to reset the seconds to 00. From 30 to 59 it also adds a minute.', 'B', 'tap', c(1, 'press B to reset the seconds to'), lcd('WE 6-30', '10:59', '00', 'small', ['PM'])),
      step('Press C to move on: seconds, hour, minutes, year, month, day.', 'C', 'tap', c(1, 'Press C to change the selection in the following sequence'), lcd('WE 6-30', '10:59', '00', 'main', ['PM'])),
      step('Press B to increase the flashing value. Hold to go faster.', 'B', 'tap', c(1, 'While any other digits (besides seconds) are selected (flashing), press B to increase the number'), lcd('WE 6-30', '11:59', '00', 'main', ['PM'])),
      step('Press A to return to timekeeping. The day of the week sets itself.', 'A', 'tap', c(1, 'press A to return to the Timekeeping Mode'), lcd('WE 6-30', '11:59', '05', 'none', ['PM'])),
    ] },
    { id: 'hour-format', title: 'Switch 12/24-hour', group: 'Display', steps: [
      step('In timekeeping mode, press A so that digits flash.', 'A', 'tap', c(1, 'Press A while in the Timekeeping Mode'), lcd('WE 6-30', '10:58', '50', 'small', ['PM'])),
      step('While something is flashing, press D to switch between 12-hour and 24-hour.', 'D', 'tap', c(1, 'To switch between the 12-hour and 24-hour formats, press'), lcd('WE 6-30', '22:58', '50', 'small', ['24H'])),
      step('Press A to finish.', 'A', 'tap', c(1, 'press A to return to the Timekeeping Mode'), lcd('WE 6-30', '22:58', '55')),
    ] },
    { id: 'set-alarm', title: 'Set the alarm', group: 'Alarm', steps: [
      step('Press C once to reach the alarm mode.', 'C', 'tap', c(1, 'Press C to change from mode to mode'), lcd('AL ----', '12:00', '')),
      step('Press A until the hour flashes. This also switches the alarm on.', 'A', 'hold', c(2, 'Press A while in the Alarm Mode until the hour digits start to flash'), lcd('AL ----', '12:00', '', 'main', ['ALM'])),
      step('Press B to change the hour.', 'B', 'tap', c(2, 'Press B to increase the selected digits'), lcd('AL ----', '7:00', '', 'main', ['ALM'])),
      step('Press C to move to the minutes.', 'C', 'tap', c(2, 'Press C to change the selection in the following sequence'), lcd('AL ----', '7:00', '', 'main', ['ALM'])),
      step('Press B to change the minutes.', 'B', 'tap', c(2, 'Press B to increase the selected digits'), lcd('AL ----', '7:30', '', 'main', ['ALM'])),
      step('Leave month and day as dashes for an alarm every day, and press A to finish.', 'A', 'tap', c(2, 'This type of setting causes the alarm to sound every day at the time you set'), lcd('AL ----', '7:30', '', 'none', ['ALM'])),
    ] },
    { id: 'alarm-on-off', title: 'Turn the alarm and hourly beep on or off', group: 'Alarm', steps: [
      step('Press C once to reach the alarm mode.', 'C', 'tap', c(1, 'Press C to change from mode to mode'), lcd('AL ----', '7:30', '')),
      step('Press B to cycle: both off, alarm only, hourly signal only, both on.', 'B', 'tap', c(2, 'Press B while in the Alarm Mode to change the status of an alarm'), lcd('AL ----', '7:30', '', 'none', ['ALM', 'SIG'])),
    ] },
    { id: 'timer', title: 'Set and run the countdown timer', group: 'Timer', steps: [
      step('Press C twice to reach countdown timer mode.', 'C', 'tap', c(1, 'Press C to change from mode to mode'), lcd('TR 10:58', '0:00', '00'), 2),
      step('Press A. The hours flash.', 'A', 'tap', c(2, 'Press A while in the Countdown Timer Mode'), lcd('TR 10:58', '0:00', '00', 'main')),
      step('Press C to pick hours, minutes or seconds, and B to increase it.', 'B', 'tap', c(2, 'Press B to increase the selected number'), lcd('TR 10:58', '0:05', '00', 'main')),
      step('Press A to confirm.', 'A', 'tap', c(2, 'After you set the countdown time, press A to return to the Countdown Timer Mode'), lcd('TR 10:58', '0:05', '00')),
      step('Press B to start. Press B again to pause.', 'B', 'tap', c(2, 'Press B while in the Countdown Timer Mode to start the countdown timer'), lcd('TR 10:59', '0:04', '57')),
    ] },
    { id: 'stopwatch', title: 'Time something with the stopwatch', group: 'Stopwatch', steps: [
      step('Press C three times to reach stopwatch mode.', 'C', 'tap', c(1, 'Press C to change from mode to mode'), lcd('ST 10:58', '00:00', '00'), 3),
      step('Press B to start.', 'B', 'tap', c(2, 'Press B to start the stopwatch'), lcd('ST 10:58', '00:04', '18')),
      step('Press B to stop.', 'B', 'tap', c(2, 'Press B to stop the stopwatch'), lcd('ST 10:58', '00:12', '73')),
      step('Press A to clear.', 'A', 'tap', c(2, 'Press A to clear the stopwatch to all zeros'), lcd('ST 10:58', '00:00', '00')),
    ] },
  ],
  symbols: [
    { symbol: 'PM', meaning: 'Afternoon, in 12-hour format.', cite: c(1, 'PM indicator') },
    { symbol: 'Flash Alert', meaning: 'The backlight flashes with alarms and signals.', cite: c(1, 'The Flash Alert indicator is shown in all modes until you disable Flash Alert') },
    { symbol: 'Alarm on', meaning: 'The alarm is set to sound.', cite: c(2, 'Alarm on indicator') },
    { symbol: 'Hourly time signal', meaning: 'The watch beeps on the hour.', cite: c(2, 'Hourly time signal on indicator') },
    { symbol: 'Auto repeat', meaning: 'The countdown restarts by itself.', cite: c(2, 'Auto repeat on indicator') },
  ],
  modes: [fact('Mode order', 'C steps through Timekeeping, Alarm, Countdown Timer and Stopwatch.', c(1, 'Press C to change from mode to mode'))],
  special: [
    fact('Flash Alert', 'Hold B for about two seconds in timekeeping mode to switch it.', c(1, 'hold down B for about two seconds to toggle Flash Alert')),
    fact('Alarm types', 'Daily, date, one-month or monthly, depending on what you fill in.', c(2, 'The types of alarm you get depends on the information you set')),
    fact('Auto repeat', 'In timer setting, press D to make the countdown restart at zero.', c(2, 'Press D to switch auto repeat on and off')),
    fact('Backlight', 'An electro-luminescent light; frequent use shortens battery life.', c(1, 'Frequent use of the backlight shortens battery life')),
  ],
  battery: [
    fact('CR2016 lithium cell', 'About 2 years (modules 3229/3421). Module 3489 uses a CR1616.', c(3, 'Approximately 2 years on type CR2016')),
    fact('Low battery signs', 'Large time errors, a dim display or a blank display.', c(4, 'Low battery power is indicated by large timekeeping error')),
    fact('Replacing it', 'Leave it to a retailer or authorised Casio service centre.', c(4, 'Leave battery replacement up to your original retailer')),
  ],
  water: [
    fact('Know your rating', 'The back cover shows 5, 10 or 20 BAR. 20 BAR covers skin diving; none cover scuba diving.', c(3, 'Do not use your watch for scuba diving')),
    fact('Keep buttons alone when wet', 'Do not operate buttons while the watch is wet or under water.', c(3, 'Do not operate the crown or buttons while your watch is submersed in water or wet')),
    fact('Gaskets', 'Have them replaced every two or three years.', c(3, 'have the gaskets of your watch replaced periodically')),
  ],
  troubleshooting: [
    { problem: 'The time is wrong or the watch is losing time', steps: [
      { text: 'Check the battery: large time errors are a low-battery sign.', cite: c(4, 'Low battery power is indicated by large timekeeping error') },
      { text: 'Keep it away from strong static electricity, which can upset the time.', cite: c(3, 'Exposure to very strong electrostatic charge can cause your watch to display the wrong time') },
    ] },
    { problem: 'The display is blank or dim', steps: [
      { text: 'Have the battery replaced.', cite: c(4, 'Replace the battery as soon as possible') },
    ] },
    { problem: 'The alarm does not sound', steps: [
      { text: 'In alarm mode, press B until the alarm on indicator shows.', cite: c(2, 'Press B while in the Alarm Mode to change the status of an alarm') },
    ] },
    { problem: 'Digits stopped flashing while setting', steps: [
      { text: 'After a few idle minutes the watch leaves setting. Start again with A.', cite: c(1, 'If you do not operate any button for a few minutes while a selection is flashing') },
    ] },
    { problem: 'The glass is fogging up', steps: [
      { text: 'Brief fog after a temperature drop is normal. If moisture stays, stop using it and take it to service.', cite: c(3, 'If glass fogging does not clear up or if you notice moisture inside of the glass') },
    ] },
  ],
} satisfies Watch;
