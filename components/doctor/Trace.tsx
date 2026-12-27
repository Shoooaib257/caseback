'use client';
import { useEffect, useRef } from 'react';
import type { Dot } from '@/lib/ticks/trace';

const TALL = 20; // milliseconds from the bottom of the strip to the top; dots wrap round
const SHOWN = 30; // seconds across

/** The paper strip of a watchmaker's timing machine: level is on time, climbing is fast. */
export function Trace({ dots }: { dots: Dot[] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const el = canvas.current!;
    const draw = () => {
      const scale = window.devicePixelRatio || 1;
      const w = el.clientWidth, h = el.clientHeight;
      el.width = w * scale; el.height = h * scale;
      const g = el.getContext('2d');
      if (!g) return;
      g.scale(scale, scale);
      const css = getComputedStyle(el);
      g.fillStyle = css.getPropertyValue('--line');
      for (let i = 1; i < 8; i++) g.fillRect(0, (h * i) / 8, w, 1);
      for (let i = 1; i < 6; i++) g.fillRect((w * i) / 6, 0, 1, h);
      g.fillStyle = css.getPropertyValue('--ink');
      const last = dots.at(-1)?.t ?? 0, from = Math.max(0, last - SHOWN);
      // Start the line in the middle of the strip.
      const zero = dots.find((d) => d.t >= from)?.fast ?? 0;
      for (const d of dots) {
        if (d.t < from) continue;
        const y = (((d.fast - zero + TALL / 2) % TALL) + TALL) % TALL;
        g.beginPath();
        g.arc(((d.t - from) / SHOWN) * w, h - (y / TALL) * h, 2.5, 0, 2 * Math.PI);
        g.fill();
      }
    };
    const size = new ResizeObserver(draw);
    size.observe(el);
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    draw();
    return () => { size.disconnect(); theme.disconnect(); };
  }, [dots]);

  return <canvas ref={canvas} className="min-h-0 w-full flex-1 rounded-2xl" style={{ background: 'var(--surface)' }} role="img"
    aria-label={dots.length ? `Paper strip of ${dots.length} ticks. The reading beside it says what the line means.` : 'Empty paper strip'} />;
}
