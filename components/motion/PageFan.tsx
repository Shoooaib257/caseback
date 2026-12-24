'use client';
import { useEffect, useRef } from 'react';

/** The first pages of the real manual, rendered and fanned out. Silent if the maker is unreachable. */
export function PageFan({ id, url }: { id: string; url: string }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let stop = false;
    (async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
      const task = pdfjs.getDocument({ url: `/api/source/${id}` });
      const doc = await task.promise;
      for (let n = 1; n <= Math.min(doc.numPages, 3) && !stop; n++) {
        const page = await doc.getPage(n);
        const viewport = page.getViewport({ scale: 216 / page.getViewport({ scale: 1 }).width });
        const canvas = document.createElement('canvas');
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        await page.render({ canvas, viewport }).promise;
        if (stop) break;
        const link = document.createElement('a');
        link.href = `${url}#page=${n}`;
        link.target = '_blank';
        link.rel = 'noreferrer';
        link.setAttribute('aria-label', `Original manual, page ${n}`);
        link.style.animationDelay = `${n * 90}ms`;
        link.append(canvas);
        box.current?.append(link);
      }
      await task.destroy();
    })().catch(() => {});
    const el = box.current;
    return () => { stop = true; el?.replaceChildren(); };
  }, [id, url]);
  return <div ref={box} className="fan no-print flex min-h-2 gap-3 overflow-x-auto py-2" />;
}
