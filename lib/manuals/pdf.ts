import type { Sheet } from './layout';

/** Text of each page of a PDF, server or test side. */
export async function pdfPages(bytes: Uint8Array): Promise<string[]> {
  const { getDocument } = await import(/* webpackIgnore: true */ 'pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const pages: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const content = await (await doc.getPage(i)).getTextContent();
    pages.push(content.items.map((t) => ('str' in t ? t.str + (t.hasEOL ? '\n' : '') : '')).join(''));
  }
  await doc.loadingTask.destroy();
  return pages;
}

/** Each page's text with where it sits, for putting booklet sheets back in order. */
export async function sheets(bytes: Uint8Array): Promise<Sheet[]> {
  const { getDocument } = await import(/* webpackIgnore: true */ 'pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const out: Sheet[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    out.push({
      width: page.getViewport({ scale: 1 }).width,
      items: content.items.flatMap((t) => ('str' in t && t.str.trim() ? [{ str: t.str, x: t.transform[4] as number, y: t.transform[5] as number, w: t.width, h: t.height }] : [])),
    });
  }
  await doc.loadingTask.destroy();
  return out;
}
