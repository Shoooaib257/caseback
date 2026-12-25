'use client';
import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import type { Watch3DProps } from './Watch3D';
import { WatchDiagram } from './WatchDiagram';

const Watch3D = dynamic(() => import('./Watch3D'), { ssr: false });

function can3D() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

/** The 3D watch where it will run well, the drawing everywhere else. */
export function WatchView({ onFlat, ...props }: Omit<Watch3DProps, 'onFail'> & { onFlat?: () => void }) {
  const [mode, setMode] = useState<'wait' | '3d' | 'flat'>('wait');
  useEffect(() => { setMode(can3D() ? '3d' : 'flat'); }, []);
  useEffect(() => { if (mode === 'flat') onFlat?.(); }, [mode, onFlat]);
  if (mode === '3d') return <Watch3D {...props} onFail={() => setMode('flat')} />;
  if (mode === 'wait') return <div className="stage3d" />;
  const { turn: _turn, flipped: _flipped, ...flat } = props;
  return <div className="grid h-full place-items-center"><div className="aspect-square h-full max-h-[30rem] max-w-full"><WatchDiagram {...flat} /></div></div>;
}
