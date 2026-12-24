import type { Watch } from '../../lib/schema';
import { c, fact, lcd, step } from './helpers';

export default {
  id: 'casio-5611', brand: 'Casio', model: 'G-Shock GA-2100', module: '5611',
  alsoCalled: ['GA2100', 'CasiOak', 'GA-2100-1A1', '5611'],
  kind: 'Analog and digital, shock resistant',
  intro: 'The octagonal hybrid G-Shock: hands plus a digital window, with 48-city world time, five alarms, stopwatch and timer.',
  caveat: 'Check the caseback shows module 5611. GM-2100 and GMA-S2100 are different watches that may share it.',
  face: 'anadigi', shape: 'octagon',
  features: ['World time', 'Stopwatch', 'Countdown timer', '5 alarms', 'Hourly time signal', '12/24-hour', 'LED light', 'Auto-calendar'],
  source: { title: 'Casio Operation Guide, module 5611', url: 'https://www.casio.com/content/dam/casio/global/support/manuals/watches/pdf/56/5611/qw5611_EN.pdf', textChecked: true },
  buttons: [
    { id: 'A', label: 'A', name: 'Adjust', side: 'left', at: 0.3, summary: 'Hold to set; press to finish or reset.', uses: [
      { when: 'Timekeeping, held', does: 'Opens the settings.', cite: c(2, 'In the Timekeeping Mode, hold down A until the flashing SET indicator disappears') },
      { when: 'Setting', does: 'Exits.', cite: c(3, 'Press A to exit the setting mode') },
    ] },
    { id: 'B', label: 'B', name: 'Light', side: 'right', at: 0.3, summary: 'Light, and minus when setting.', uses: [
      { when: 'Any mode', does: 'Turns on the light.', cite: c(4, 'Press B in any mode to illuminate the display') },
    ] },
    { id: 'C', label: 'C', name: 'Mode', side: 'left', at: 0.7, summary: 'Changes mode and moves between settings.', uses: [
      { when: 'Any mode', does: 'Cycles modes. Hold 2 seconds to jump back to the time.', cite: c(2, 'To return to the Timekeeping Mode from any other mode, hold down C for at least two seconds') },
      { when: 'Setting', does: 'Moves the flashing to the next item.', cite: c(3, 'Press C to move the flashing in the sequence shown below') },
    ] },
    { id: 'D', label: 'D', name: 'Forward', side: 'right', at: 0.7, summary: 'Plus, start and stop, change view.', uses: [
      { when: 'Timekeeping', does: 'Changes what the digital window shows.', cite: c(2, 'Each time you press D, the display will change') },
      { when: 'Alarm mode', does: 'Scrolls through alarms.', cite: c(4, 'In the Alarm Mode, use D to display the alarm') },
    ] },
  ],
  lessons: [
    { id: 'home-city', title: 'Set your home city', group: 'Time', steps: [
      step('In timekeeping mode, hold A until the city code shows.', 'A', 'hold', c(2, 'This indicates the Home City setting mode'), lcd('', 'DEL', '', 'main')),
      step('Use D and B to scroll to your city.', 'D', 'tap', c(2, 'Use D (+) and B (–) to scroll through city codes'), lcd('', 'DXB', '', 'main')),
      step('Press A to finish.', 'A', 'tap', c(2, 'After the setting is the way you want, press A to return to the Timekeeping Mode'), lcd('6-30', '10:58', '36')),
    ] },
    { id: 'set-time', title: 'Set the digital time and date', group: 'Time', steps: [
      step('In timekeeping mode, hold A until the city code shows.', 'A', 'hold', c(2, 'hold down A until the flashing SET indicator disappears from the display and the currently selected city code appears'), lcd('', 'DEL', '', 'main')),
      step('Press C to move through DST, 12/24-hour, seconds, hour, minute, year, month and day.', 'C', 'tap', c(3, 'Press C to move the flashing in the sequence shown below'), lcd('', '10:58', '', 'main')),
      step('While the seconds flash, press D to reset them to 00.', 'D', 'tap', c(3, 'Reset the seconds to 00 Press D'), lcd('', '10:59', '00', 'small')),
      step('For hour, minute, year, month or day, use D (+) and B (-).', 'D', 'tap', c(3, 'Change the hour or minute Use D (+) and B (–)'), lcd('', '11:05', '00', 'main')),
      step('Press A to finish. The hands follow the digital time.', 'A', 'tap', c(3, 'Press A to exit the setting mode'), lcd('6-30', '11:05', '03')),
    ] },
    { id: 'world-time', title: 'See the time in another city', group: 'Time', steps: [
      step('Press C once to reach world time.', 'C', 'tap', c(3, 'Use C to select the World Time Mode'), lcd('TYO', '14:28', '')),
      step('Press D to change the city.', 'D', 'tap', c(3, 'In the World Time Mode, use D to change the city code'), lcd('LON', '05:28', '')),
      step('Hold A for two seconds to switch daylight saving for that city.', 'A', 'hold', c(3, 'Hold down A for at least two seconds'), lcd('LON', '06:28', '', 'none', ['DST'])),
    ] },
    { id: 'set-alarm', title: 'Set an alarm', group: 'Alarm', steps: [
      step('Press C until the alarm mode (AL1 to AL5) shows.', 'C', 'tap', c(4, 'Use C to select the Alarm Mode'), lcd('AL1', '12:00', ''), 4),
      step('Press D to choose which alarm.', 'D', 'tap', c(4, 'In the Alarm Mode, use D to display the alarm whose settings you want to change'), lcd('AL2', '12:00', '')),
      step('Hold A until the hour flashes, then release.', 'A', 'hold', c(4, 'Release A after the digits start to flash'), lcd('AL2', '12:00', '', 'main', ['ALM'])),
      step('Use D and B to set the hour. Press C for minutes.', 'D', 'tap', c(4, 'Use D (+) and B (–) to change the hour and minute settings'), lcd('AL2', '07:30', '', 'main', ['ALM'])),
      step('Press A to finish.', 'A', 'tap', c(4, 'Press A to exit the setting mode'), lcd('AL2', '07:30', '', 'none', ['ALM'])),
    ] },
    { id: 'timer', title: 'Set and run the countdown timer', group: 'Timer', steps: [
      step('Press C until countdown timer mode shows.', 'C', 'tap', c(4, 'Use C to select the Countdown Timer Mode'), lcd('TMR', '0:00', '00'), 3),
      step('Hold A until the hours flash, then release.', 'A', 'hold', c(4, 'hold down A until the flashing SET indicator disappears from the display and the hour digits start'), lcd('TMR', '0:00', '00', 'main')),
      step('Press C to pick hours, minutes or seconds; D and B to change. Press A to finish.', 'D', 'tap', c(4, 'Use D (+) and B (–) to change the currently flashing value'), lcd('TMR', '0:05', '00', 'main')),
      step('Press D to start. D again stops; A resets.', 'D', 'tap', c(4, 'To perform a countdown timer operation'), lcd('TMR', '0:04', '57')),
    ] },
    { id: 'stopwatch', title: 'Time something with the stopwatch', group: 'Stopwatch', steps: [
      step('Press C until stopwatch mode shows.', 'C', 'tap', c(3, 'Use C to select the Stopwatch Mode'), lcd('STW', '00:00', '00'), 2),
      step('Press D to start.', 'D', 'tap', c(3, 'Start Stop (Resume) (Stop) Reset'), lcd('STW', '00:04', '18')),
      step('Press D to stop.', 'D', 'tap', c(3, 'Start Stop (Resume) (Stop) Reset'), lcd('STW', '00:12', '73')),
      step('Press A to reset.', 'A', 'tap', c(3, 'Start Stop (Resume) (Stop) Reset'), lcd('STW', '00:00', '00')),
    ] },
    { id: 'align-hands', title: 'Fix hands that disagree with the digital time', group: 'Other', steps: [
      step('In timekeeping mode, hold A for at least five seconds until SUB flashes, then release.', 'A', 'hold', c(4, 'hold down A for at least five seconds until SUB starts to flash'), lcd('SUB', '', '', 'top')),
      step('Use D and B to move the small day hand to SU.', 'D', 'tap', c(4, 'If the day of the week hand is not pointed at the'), lcd('SUB', '', '')),
      step('Press C. 0:00 flashes: now you are adjusting the hour and minute hands.', 'C', 'tap', c(5, 'This causes 0:00 to flash to indicate the hour and minute hand adjustment mode'), lcd('', '0:00', '', 'main')),
      step('Use D and B until both hands point at 12.', 'D', 'tap', c(5, 'to adjust them until they are'), lcd('', '0:00', '', 'main')),
      step('Press A to finish, then check the hands match the digital time.', 'A', 'tap', c(5, 'Press A to return to the Timekeeping Mode'), lcd('6-30', '10:58', '36')),
    ] },
  ],
  symbols: [
    { symbol: 'P', meaning: 'Afternoon, in 12-hour format.', cite: c(3, 'a P indicator will appear for times from noon') },
    { symbol: 'DST', meaning: 'Daylight saving time is on.', cite: c(2, 'The DST indicator appears to indicate that Daylight Saving Time is turned on') },
    { symbol: 'MUTE', meaning: 'Button tones are off.', cite: c(5, 'The mute indicator is displayed in all modes when the button operation tone is disabled') },
    { symbol: 'Alarm on', meaning: 'At least one alarm is on.', cite: c(4, 'The alarm on indicator (when any alarm is on)') },
    { symbol: 'Split (SPL)', meaning: 'A split time is frozen on screen.', cite: c(3, 'SPL flashing') },
  ],
  modes: [fact('Mode order', 'C cycles Timekeeping, World Time, Stopwatch, Countdown Timer and Alarm.', c(2, 'Press C to cycle between the modes'))],
  special: [
    fact('Move hands out of the way', 'Press B and C together to see the digital display clearly.', c(2, 'This will cause the hour and minute hands to move to a location where they do not block your view')),
    fact('World time', '48 cities in 31 time zones.', c(3, 'view the current time in one of 31 time zones (48 cities)')),
    fact('Light duration', 'Choose 1.5 or 3 seconds in the settings.', c(4, 'to toggle the illumination duration between three seconds')),
    fact('Button tone', 'Can be switched off in the settings; alarms still sound.', c(5, 'Even if you turn off the button operation tone, alarms')),
  ],
  battery: [
    fact('Two SR726W silver oxide cells', 'About 3 years with 10 seconds of alarm and one light a day.', c(5, 'Two silver oxide batteries (Type: SR726W)')),
    fact('Low battery signs', 'Large time errors, a dim display or a blank display.', c(7, 'Low battery power is indicated by large timekeeping error')),
  ],
  water: [
    fact('Know your rating', 'Check the BAR mark on the watch. No rating covers diving with air tanks.', c(5, 'Do not use your watch for scuba diving')),
    fact('Keep buttons alone when wet', 'Do not operate buttons while the watch is wet or under water.', c(6, 'Do not operate the crown or buttons while your watch is submersed in water or wet')),
    fact('Gaskets', 'Have them replaced every two or three years.', c(6, 'have the gaskets of your watch replaced periodically')),
  ],
  troubleshooting: [
    { problem: 'The hands show a different time from the digital display', steps: [
      { text: 'Magnetism or impact can knock the hands out. Run the hand alignment lesson.', cite: c(5, 'This could indicate that the watch has been exposed to strong magnetism or impact') },
    ] },
    { problem: 'The time is off by hours', steps: [
      { text: 'Check your home city setting.', cite: c(5, 'Your Home City setting may be wrong') },
    ] },
    { problem: 'The time is off by exactly one hour', steps: [
      { text: 'Change the daylight saving setting.', cite: c(5, 'You may need to change your Home City’s standard time/daylight saving time') },
    ] },
    { problem: 'World time is wrong', steps: [
      { text: 'Check standard or daylight time for that city.', cite: c(5, 'This could be due to incorrect switching between standard time and daylight saving time') },
    ] },
    { problem: 'The display is blank or dim', steps: [
      { text: 'Replace the batteries.', cite: c(7, 'Replace the batteries as soon as possible') },
    ] },
  ],
} satisfies Watch;
