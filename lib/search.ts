import type { Watch } from './schema';
import { normalize } from './manuals/verify';

export type Summary = Pick<Watch, 'id' | 'brand' | 'model' | 'module' | 'alsoCalled' | 'kind'>;
export const summarize = ({ id, brand, model, module, alsoCalled, kind }: Watch): Summary => ({ id, brand, model, module, alsoCalled, kind });

export function searchWatches(list: Summary[], query: string) {
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  if (!words.length) return list;
  return list.filter((w) => {
    const hay = normalize([w.brand, w.model, w.module, ...w.alsoCalled].join(' '));
    return words.every((x) => hay.includes(x));
  });
}
