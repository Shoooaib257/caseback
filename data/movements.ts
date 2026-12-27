/** Beat rates and daily limits as Seiko's manuals state them, each with where it says so. */
import type { Cite } from '@/lib/schema';

export interface Movement {
  calibre: string; bph: number;
  /** Absent when the manual gives none. */
  limits?: { fast: number; slow: number };
  beatCite: Cite; limitCite?: Cite;
  /** Name of the cached page text the quotes are checked against. */
  pages: string; url: string;
}

export const movements: Movement[] = [
  { calibre: '4R36', bph: 21600, pages: 'seiko-4r36', url: 'https://www.seikowatches.com/instructions/html/seiko_4r35_4r36_4r37_4r38_4r39_4r71_4r72_en/assets/pdf/JSY4RCC2_EN.pdf',
    beatCite: { page: 17, quote: 'Vibrations per hour 21,600 vibrations/hour' },
    limits: { fast: 45, slow: -35 }, limitCite: { page: 17, quote: 'Loss/gain (daily rate) +45 to -35 seconds' } },
  { calibre: '6R15', bph: 21600, pages: 'seiko-6r15', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/6/6R15/6R15.pdf',
    beatCite: { page: 11, quote: 'Vibrations per hour.... 21,600' },
    limits: { fast: 25, slow: -15 }, limitCite: { page: 11, quote: 'Loss/gain (daily rate) .... +25 \u2013 15 seconds' } },
  { calibre: '6S28', bph: 28800, pages: 'seiko-6s28', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/6/6S28/6S28_2.pdf',
    beatCite: { page: 16, quote: 'Vibrations per hour.... 28,800' },
    limits: { fast: 25, slow: -15 }, limitCite: { page: 16, quote: '6S28 .... Between +25 and -15 seconds' } },
  { calibre: '6S37', bph: 28800, pages: 'seiko-6s37', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/6/6S28/6S28.pdf',
    beatCite: { page: 16, quote: 'Vibrations per hour.... 28,800' },
    limits: { fast: 15, slow: -10 }, limitCite: { page: 16, quote: '6S37 .... Between +15 and -10 seconds' } },
  { calibre: '8R28', bph: 28800, pages: 'seiko-8r28', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/8/8R28/8R28.pdf',
    beatCite: { page: 12, quote: 'Vibrations per hour .... 28,800' },
    limits: { fast: 25, slow: -15 }, limitCite: { page: 12, quote: 'Between +25 and -15 seconds at normal' } },
  { calibre: '8R39', bph: 28800, pages: 'seiko-8r39', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/8/8R39/8R39.pdf',
    beatCite: { page: 14, quote: 'Vibrations per hour .... 28,800' },
    limits: { fast: 25, slow: -15 }, limitCite: { page: 14, quote: 'Between +25 and -15 seconds at normal' } },
  { calibre: '4R15', bph: 21600, pages: 'seiko-4r15', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/4/4R15/4R15.pdf',
    beatCite: { page: 10, quote: '1 Vibrations per hour ..................... 21,600' } },
  { calibre: '4R16', bph: 21600, pages: 'seiko-4r15', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/4/4R15/4R15.pdf',
    beatCite: { page: 10, quote: '1 Vibrations per hour ..................... 21,600' } },
  { calibre: '7S26', bph: 21600, pages: 'seiko-4r15', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/4/4R15/4R15.pdf',
    beatCite: { page: 10, quote: '1 Vibrations per hour ..................... 21,600' } },
  { calibre: '7S35', bph: 21600, pages: 'seiko-4r15', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/4/4R15/4R15.pdf',
    beatCite: { page: 10, quote: '1 Vibrations per hour ..................... 21,600' } },
  { calibre: '7S36', bph: 21600, pages: 'seiko-4r15', url: 'https://www.seikowatches.com/us-en/-/media/Files/Common/Seiko/instructions/English/4/4R15/4R15.pdf',
    beatCite: { page: 10, quote: '1 Vibrations per hour ..................... 21,600' } },
];
