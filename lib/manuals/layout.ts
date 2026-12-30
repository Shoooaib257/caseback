/**
 * Puts a booklet sheet back into reading order. A sheet carries several small
 * pages ("E-6", "E-7"…) side by side, and the raw text stream mixes them.
 */
/** `h` is the height of the letters. */
export interface Item { str: string; x: number; y: number; w: number; h?: number }
export interface Sheet { width: number; items: Item[] }
/** One small page: its lines, and the PDF page it was printed on. */
export interface Block { page: number; order: number; lines: string[] }

const LABEL = /^E-(\d{1,3})$/;

function lines(items: Item[]) {
  const rows: { y: number; items: Item[] }[] = [];
  for (const it of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.at(-1);
    if (row && row.y - it.y < 3) row.items.push(it); else rows.push({ y: it.y, items: [it] });
  }
  return rows.map((r) => r.items.sort((a, b) => a.x - b.x)
    .reduce((text, it, i, all) => {
      const before = all[i - 1];
      const gap = before ? it.x - (before.x + before.w) > 1 : false;
      return text + (gap && !/\s$/.test(text) ? ' ' : '') + it.str;
    }, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
}

export function blocks(sheets: Sheet[]): Block[] {
  const found: Block[] = [];
  sheets.forEach((sheet, index) => {
    const half = sheet.width / 2;
    for (const [side, column] of [sheet.items.filter((i) => i.x < half), sheet.items.filter((i) => i.x >= half)].entries()) {
      // Page numbers sit at the foot of each small page, so they mark where one ends.
      const marks = column.filter((i) => LABEL.test(i.str.trim())).sort((a, b) => b.y - a.y);
      let top = Infinity;
      for (const mark of marks) {
        const inside = column.filter((i) => i !== mark && i.y < top && i.y >= mark.y - 2 && !LABEL.test(i.str.trim()));
        found.push({ page: index + 1, order: Number(LABEL.exec(mark.str.trim())![1]), lines: lines(inside) });
        top = mark.y - 2;
      }
      if (!marks.length) found.push({ page: index + 1, order: 1000 + index * 2 + side, lines: lines(column) });
    }
  });
  return found.sort((a, b) => a.order - b.order);
}
