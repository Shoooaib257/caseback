'use client';
import { useEffect, useRef, useState } from 'react';

/** One page of the maker's own manual, drawn to fit the space it is given. */
export function ManualPage({ id, url, page }: { id: string; url: string; page: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let gone = false;
    setFailed(false);
    const loading = (async () => {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();
      const task = pdfjs.getDocument({ url: `/api/source/${id}` });
      const doc = await task.promise;
      const sheet = await doc.getPage(Math.min(page, doc.numPages));
      const el = canvas.current;
      if (el && !gone) {
        const viewport = sheet.getViewport({ scale: 1400 / sheet.getViewport({ scale: 1 }).width });
        el.width = viewport.width;
        el.height = viewport.height;
        await sheet.render({ canvas: el, viewport }).promise;
      }
      await task.destroy();
    })();
    loading.catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; };
  }, [id, page]);

  return (
    <figure className="flex h-full flex-col">
      <div className="min-h-0 flex-1 overflow-auto rounded-2xl border border-line bg-white">
        <canvas ref={canvas} className="h-auto w-full" role="img" aria-label={`Official manual, page ${page}`} />
      </div>
      <figcaption className="py-2 text-center text-sm text-muted">
        {failed ? 'The maker’s site did not answer. ' : `The maker’s own page ${page}. `}
        <a className="underline underline-offset-4" href={`${url}#page=${page}`} target="_blank" rel="noreferrer">Open the manual</a>
      </figcaption>
    </figure>
  );
}
