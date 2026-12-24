import type { Watch } from '../../lib/schema';
import { c, fact, step } from './helpers';

export default {
  id: 'seiko-4r36', brand: 'Seiko', model: '5 Sports (cal. 4R36)', module: '4R36',
  alsoCalled: ['Seiko 5', 'SRPD', 'SRPD55', 'SRPE', '4R36 automatic'],
  kind: 'Automatic mechanical, day and date',
  intro: 'A mechanical Seiko with hour, minute and seconds hands plus day and date, wound by your wrist or by the crown.',
  caveat: 'Check the caseback begins with 4R36. This guide is for that movement, whatever the case looks like.',
  face: 'analog', shape: 'round',
  features: ['Day and date', 'Automatic winding', 'Hand winding', 'Hacking seconds'],
  source: { title: 'Seiko instructions, cal. 4R35 to 4R72', url: 'https://www.seikowatches.com/instructions/html/seiko_4r35_4r36_4r37_4r38_4r39_4r71_4r72_en/assets/pdf/JSY4RCC2_EN.pdf', textChecked: true },
  buttons: [
    { id: 'crown', label: 'Crown', name: 'Crown', side: 'right', at: 0.5, summary: 'The one control. Its position decides what turning it does.', uses: [
      { when: 'Pushed in', does: 'Winds the watch.', cite: c(4, 'Normal position (not locked): Wind up the watch') },
      { when: 'First click', does: 'Sets date and day.', cite: c(4, 'First click position: Date and day of the week setting') },
      { when: 'Second click', does: 'Sets the time.', cite: c(4, 'Second click position: Time setting') },
    ] },
  ],
  lessons: [
    { id: 'wind', title: 'Start a stopped watch', group: 'Other', steps: [
      step('If your crown screws down, unscrew it first. Otherwise skip this.', 'crown', 'turn', c(5, 'Unlock the crown before operating it')),
      step('With the crown in the normal position, turn it clockwise slowly, about 20 turns, until the seconds hand moves.', 'crown', 'turn', c(4, 'turn the crown 20 turns by hand to wind up the spring'), null, 20),
      step('Set the time and date, then wear it. If it screws down, screw the crown back in.', 'crown', 'push', c(6, 'please unlock the crown before operating it and be sure to lock the crown')),
    ] },
    { id: 'set-time', title: 'Set the time', group: 'Time', steps: [
      step('Wait until the seconds hand is at 12, then pull the crown to the second click. The seconds hand stops.', 'crown', 'pull', c(8, 'Pull out the crown to the second click when the seconds hand is at the 12 o’clock position'), null, 2),
      step('Turn the crown forward until the date changes. You are now in the a.m. half of the day.', 'crown', 'turn', c(8, 'Turn the crown to advance the hands until the date changes to the following date')),
      step('Advance to the correct time. To finish exactly, turn the minute hand a little behind, then advance it onto the minute.', 'crown', 'turn', c(8, 'be sure to turn back the minute hand a little behind the desired time and then advance it to the exact time')),
      step('Push the crown back on a time signal. The seconds hand starts at once.', 'crown', 'push', c(8, 'Push the crown back in to the normal position in accordance with a time signal')),
    ] },
    { id: 'set-date', title: 'Set the date and day', group: 'Time', steps: [
      step('Check the time on the watch is not between 9 p.m. and 4 a.m. Changing the date then can damage it.', null, 'none', c(7, 'Do not set the date or the day of the week between 9:00 p.m. and 4:00 a.m.')),
      step('Pull the crown out to the first click.', 'crown', 'pull', c(7, 'Pull out the crown to the first click')),
      step('Turn counterclockwise for the date and clockwise for the day. Stop on the previous day.', 'crown', 'turn', c(7, 'Turn the crown counterclockwise to set the date, and turn the crown clockwise to set the day of the week')),
      step('Push the crown in, then set the time so the day rolls over correctly.', 'crown', 'push', c(7, 'Turn it until the previous day’s date/day of the week appears')),
    ] },
    { id: 'month-end', title: 'Fix the date after a short month', group: 'Time', steps: [
      step('After February or a 30-day month, pull the crown to the first click.', 'crown', 'pull', c(8, 'It is necessary to adjust the date at the end of February and 30-day months')),
      step('Turn counterclockwise until the date reads 1.', 'crown', 'turn', c(8, 'Turn the crown counterclockwise to set the date to')),
      step('Push the crown back in.', 'crown', 'push', c(8, 'push the crown back in to the normal position')),
    ] },
  ],
  symbols: [],
  modes: [],
  special: [
    fact('Power reserve', 'Fully wound, it runs about 41 hours.', c(6, 'it operates for about 41 hours')),
    fact('Daily wear', 'Wear it more than 10 hours a day, or wind it fully each day.', c(6, 'wear the watch for more than 10 hours a day')),
    fact('Accuracy', 'Factory range is +45 to -35 seconds a day.', c(17, '+45 to -35 seconds at normal temperature range')),
    fact('Magnetism', 'Phones, bag clasps and speakers can make it gain or lose time.', c(12, 'a watch may temporarily gain or lose time or stop operating')),
  ],
  battery: [fact('No battery', 'It runs on a mainspring.', c(4, 'This is a mechanical watch powered by a spring'))],
  water: [
    fact('Read the caseback', 'Plain “Water Resistant” is not for swimming; 5 BAR is suitable for swimming; 10 or 20 BAR for diving without air cylinders.', c(12, 'The watch is suitable for diving not using an air cylinder')),
    fact('Crown when wet', 'Do not turn or pull the crown while the watch is wet.', c(3, 'Do not turn or pull out the crown when the watch is wet')),
  ],
  troubleshooting: [
    { problem: 'The watch stopped and the hands are not moving', steps: [
      { text: 'Wind it and set the time. If it still does not run, see your retailer.', cite: c(17, 'The mainspring has not been wound') },
    ] },
    { problem: 'The watch gains or loses time', steps: [
      { text: 'Extreme heat or cold affects it. Bring it to normal temperature and reset.', cite: c(17, 'Return the watch to a normal temperature so that it works accurately as usual') },
      { text: 'If it sat near a magnet it needs demagnetising by a retailer.', cite: c(17, 'Restoring the original accuracy requires demagnetization') },
    ] },
    { problem: 'The date changes at noon', steps: [
      { text: 'a.m. and p.m. are swapped. Advance the hands 12 hours.', cite: c(17, 'Advance the hands by 12 hours') },
    ] },
    { problem: 'The glass is fogged and stays that way', steps: [
      { text: 'Water has got inside. Take it to your retailer.', cite: c(17, 'A small amount of water has got inside the watch') },
    ] },
  ],
} satisfies Watch;
