/** Readers for makers' own model lists. They keep a model number, a calibre and a link, nothing else. */

export interface Listed { model: string; calibre?: string; url: string }

const ORIENT = 'https://watch-dl1.epson.biz/orient-watch';

/** Orient's guide index. Straps have no calibre and are left out. */
export function orientModels(js: string): Listed[] {
  const found = new Map<string, Listed>();
  for (const line of js.split('\n')) {
    const row = Object.fromEntries([...line.matchAll(/(\w+):\s*'([^']*)'/g)].map((m) => [m[1]!, m[2]!]));
    const pdf = row.PDFMulti || row.PDF;
    if (row.Lang !== '英語' || !row.ProductCode || !row.Caribre || !(row.HTML || pdf)) continue;
    found.set(row.ProductCode, {
      model: row.ProductCode,
      // Older watches list a two-letter family code, which does not name one movement.
      ...(/^[A-Z0-9]{4,5}$/.test(row.Caribre) && { calibre: row.Caribre }),
      url: row.HTML ? `${ORIENT}/en/usersguide/HTML/${row.HTML}/index.html` : `${ORIENT}/PDF/${encodeURIComponent(pdf!)}`,
    });
  }
  return [...found.values()];
}

/** One group on Timex's manuals page: the models it covers and its guide. Timex does not name the movement. */
export function timexModels(html: string): Listed[] {
  const pdf = /href="([^"?]+\.pdf)[^"]*"/.exec(html)?.[1];
  if (!pdf) return [];
  const url = new URL(pdf, 'https://timex.com').href;
  const skus = /data-legacy-skus="([^"]*)"/.exec(html)?.[1]?.split(',') ?? [];
  return [...new Set(skus.map((s) => s.trim().toUpperCase()))].filter((s) => /^T[A-Z0-9]{5,8}$/.test(s)).map((model) => ({ model, url }));
}

/** Timex groups whose guide is for another watch: read on 30 December 2026, none describes the function in the group's name. */
export const MISFILED = new Set(['expedition-digital-compass', 'expedition-tide-compass-iq-copy', '3-hand-quartz-analog-copy',
  'gmt-quartz-analog-with-date', 'ufc-champ-3-hand-quartz-analog'].map((g) => `product-manual-${g}`));

/** Each model once. One filed under two different guides is left out, because we cannot tell which is right. */
export function oneGuide<T extends { model: string; url: string }>(rows: T[]): T[] {
  const urls = new Map<string, Set<string>>();
  for (const r of rows) urls.set(r.model, (urls.get(r.model) ?? new Set()).add(r.url));
  return [...new Map(rows.map((r) => [r.model, r])).values()].filter((r) => urls.get(r.model)!.size === 1);
}
