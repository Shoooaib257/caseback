import type { Cite, Fact, Screen, Step } from '../../lib/schema';

export const c = (page: number, quote: string): Cite => ({ page, quote });
export const fact = (title: string, text: string, cite: Cite): Fact => ({ title, text, cite });
export const lcd = (top: string, main: string, small = '', blink: Screen['blink'] = 'none', marks: string[] = []): Screen =>
  ({ top, main, small, blink, marks });
export const step = (
  text: string, button: string | null, press: Step['press'], cite: Cite,
  screen: Screen | null = null, times = 1,
): Step => ({ text, button, press, cite, screen, times });
