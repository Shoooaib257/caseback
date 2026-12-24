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
