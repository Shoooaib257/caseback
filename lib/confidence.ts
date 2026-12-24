import { normalize } from './manuals/verify';

export type Level = 'exact' | 'likely' | 'unsure';

/**
 * Confidence comes from evidence, never from how sure the vision model feels.
 * exact: the model or module number was actually read or typed. likely: looks match. unsure: the rest.
 */
export function confidence(c: { model: string; module: string | null; match: 'strong' | 'weak' }, readOrTyped: string): Level {
  const seen = normalize(readOrTyped);
  const found = [c.module, c.model].some((id) => {
    const n = normalize(id ?? '');
    return n.length >= 3 && /\d/.test(n) && seen.includes(n);
  });
  return found ? 'exact' : c.match === 'strong' ? 'likely' : 'unsure';
}
