/** Many brands use another maker's movement, whose own manual teaches the crown. Which one is never guessed. */
import { z } from 'zod';
import links from '../data/model-links.json';
import { normalize } from './manuals/verify';
import { ModelLink } from './schema';

const known = z.array(ModelLink).parse(links);

/** The movement inside a model, when a maker's statement or a photo proves it. */
export function movementIn(brand: string, model: string, list = known) {
  const link = list.find((l) => normalize(l.brand) === normalize(brand) && normalize(l.model) === normalize(model));
  return link && { brand: link.maker, model: `Calibre ${link.calibre}`, module: link.calibre };
}

export type Power = 'quartz' | 'automatic';
export type Calendar = 'none' | 'date' | 'day';

/** One typical movement for each kind of watch. It shows how the kind works, not what is inside. */
const TYPICAL: Record<string, string> = {
  'quartz none': '2035', 'quartz date': '2115', 'quartz day': '2105',
  'quartz none stopwatch': 'JS00', 'quartz date stopwatch': '0S10',
  'automatic date': '8215', 'automatic day': '8205', 'automatic none': '8N24',
};
export const typical = (power: Power, calendar: Calendar, stopwatch: boolean): string | null =>
  TYPICAL[[power, calendar, stopwatch && 'stopwatch'].filter(Boolean).join(' ')] ?? null;
