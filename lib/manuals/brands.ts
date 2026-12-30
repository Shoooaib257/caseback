import type { Lesson, Watch } from '../schema';
import { crownLessons } from './crown';
import type { Block, Sheet } from './layout';
import { lessons } from './parse';
import { seikoLessons } from './seiko';
import { normalize } from './verify';

interface Brand {
  /** Absent when we have no parser that reads this maker's layout correctly. */
  lessons?: (pages: Block[], sheets: Sheet[]) => Lesson[];
  /** Fewer lessons than this and the manual is worth another try. Many crown watches only tell the time. */
  enough: number;
  look: (text: string) => Pick<Watch, 'face' | 'shape'>;
}
const analog = () => ({ face: 'analog', shape: 'round' }) as const;
const byText: Brand['look'] = (text) => (/digital display|\bLCD\b/i.test(text) ? { face: 'digital', shape: 'square' } : analog());

const BRANDS: Record<string, Brand> = {
  casio: { lessons, enough: 2, look: () => ({ face: 'digital', shape: 'square' }) },
  citizen: { lessons: crownLessons, enough: 1, look: analog },
  miyota: { lessons: crownLessons, enough: 1, look: analog },
  seiko: { lessons: (_, sheets) => seikoLessons(sheets), enough: 1, look: byText },
  seikotmi: { lessons: crownLessons, enough: 1, look: analog },
};

export const brand = (name: string): Brand => BRANDS[normalize(name)] ?? {
  enough: 1,
  look: byText,
};
