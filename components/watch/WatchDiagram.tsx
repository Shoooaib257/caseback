'use client';
import { useRef } from 'react';
import type { Button, Screen, Watch } from '@/lib/schema';
import { Lcd } from './Lcd';

export interface DiagramProps {
  watch: Pick<Watch, 'brand' | 'model' | 'face' | 'shape' | 'buttons'>;
  screen: Screen | null;
  target?: string | null; // button the lesson wants pressed
  selected?: string | null;
  onPress?: (id: string, held: boolean) => void;
  crown?: 0 | 1 | 2;
  lit?: boolean;
}

const BODY: Record<Watch['shape'], string> = {
  square: 'M92 40h216l34 40v240l-34 40H92l-34-40V80z',
  octagon: 'M130 40h140l80 80v160l-80 80H130l-80-80V120z',
  round: 'M200 38a162 162 0 1 1 0 324 162 162 0 1 1 0-324z',
};

export function WatchDiagram({ watch, screen, target, selected, onPress, crown = 0, lit }: DiagramProps) {
  const lcd = screen ?? { top: '', main: '10:08', small: '', marks: [], blink: 'none' as const };

  const hands = (
    <g>
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x="197" y="86" width="6" height={i % 3 ? 14 : 24} rx="2" fill="var(--dial-ink)" transform={`rotate(${i * 30} 200 200)`} />
      ))}
      <line x1="200" y1="200" x2="140" y2="165" stroke="var(--dial-ink)" strokeWidth="11" strokeLinecap="round" />
      <line x1="200" y1="200" x2="284" y2="152" stroke="var(--dial-ink)" strokeWidth="7" strokeLinecap="round" />
      <circle cx="200" cy="200" r="8" fill="var(--dial-ink)" />
    </g>
  );

  return (
    <div className="relative aspect-square w-full select-none">
      <svg viewBox="0 0 400 400" className="h-full w-full" aria-label={`${watch.brand} ${watch.model} diagram`}>
        <path d="M130 0h140l6 70H124zM124 330h152l-6 70H130z" fill="var(--strap)" />
        <path d={BODY[watch.shape]} fill="var(--case)" stroke="var(--case-edge)" strokeWidth="3" />
        {watch.face === 'digital' ? (
          <>
            <rect x="80" y="92" width="240" height="216" rx="18" fill="var(--bezel)" />
            <text x="200" y="120" textAnchor="middle" fill="var(--bezel-ink)" fontSize="19" fontWeight="800" letterSpacing="4">{watch.brand.toUpperCase()}</text>
            <svg x="100" y="134" width="200" height="120" overflow="visible"><Lcd screen={lcd} lit={lit} /></svg>
            <text x="200" y="286" textAnchor="middle" fill="var(--bezel-ink)" fontSize="13" letterSpacing="3">{watch.model.toUpperCase().replace('G-SHOCK ', '')}</text>
          </>
        ) : (
          <>
            <circle cx="200" cy="200" r="128" fill="var(--dial)" stroke="var(--case-edge)" strokeWidth="4" />
            <text x="200" y="138" textAnchor="middle" fill="var(--dial-ink)" fontSize="16" fontWeight="800" letterSpacing="3">{watch.brand.toUpperCase()}</text>
            {watch.face === 'anadigi' && <svg x="180" y="232" width="100" height="60"><Lcd screen={lcd} lit={lit} /></svg>}
            {watch.face === 'analog' && (
              <g>
                <rect x="169" y="250" width="62" height="24" rx="3" fill="var(--lcd)" />
                <text x="200" y="267" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--lcd-ink)">MON 12</text>
              </g>
            )}
            {hands}
          </>
        )}
      </svg>
      {watch.buttons.map((b) => (
        <Pusher key={b.id} button={b} face={watch.face} crown={crown} target={target === b.id} selected={selected === b.id}
          onPress={onPress} />
      ))}
    </div>
  );
}

/** Tells a tap from a hold. A keyboard activation (detail 0) cannot be held, so it counts as a hold. */
export function usePress(id: string, onPress: DiagramProps['onPress']) {
  const timer = useRef<number | undefined>(undefined);
  const held = useRef(false);
  const up = () => window.clearTimeout(timer.current);
  return {
    onPointerDown: () => {
      held.current = false;
      timer.current = window.setTimeout(() => { held.current = true; onPress?.(id, true); }, 600);
    },
    onPointerUp: up, onPointerLeave: up,
    onClick: (e: React.MouseEvent) => { if (!held.current) onPress?.(id, e.detail === 0); held.current = false; },
  };
}

function Pusher({ button: b, face, crown, target, selected, onPress }: {
  button: Button; face: Watch['face']; crown: number; target: boolean; selected: boolean; onPress: DiagramProps['onPress'];
}) {
  const press = usePress(b.id, onPress);
  const isCrown = face === 'analog' && b.id === 'crown';
  const offset = isCrown ? 88 + crown * 3 : 89;
  return (
    <button
      type="button"
      className={`pusher ${target ? 'pusher-target' : ''} ${selected ? 'pusher-selected' : ''} ${isCrown ? 'pusher-crown' : ''}`}
      style={{ top: `${b.at * 100}%`, left: b.side === 'left' ? `${100 - offset - 4}%` : `${offset + 4}%` }}
      aria-label={`${b.label} button: ${b.name}`}
      {...press}
    >
      {isCrown ? '' : b.label}
    </button>
  );
}
