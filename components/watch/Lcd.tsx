import type { Screen } from '@/lib/schema';

// segments: a top, b top-right, c bottom-right, d bottom, e bottom-left, f top-left, g middle
export const SEG: Record<string, string> = {
  '0': 'abcdef', '1': 'bc', '2': 'abged', '3': 'abgcd', '4': 'fgbc', '5': 'afgcd',
  '6': 'afgedc', '7': 'abc', '8': 'abcdefg', '9': 'abcdfg', '-': 'g', ' ': '',
};
export const PATHS: Record<string, string> = {
  a: 'M2 0h8l-2 2H4z', b: 'M12 1v8l-1 1-1-1V3z', c: 'M12 11v8l-2-2v-6l1-1z', d: 'M2 20h8l-2-2H4z',
  e: 'M0 11l1-1 1 1v6l-2 2z', f: 'M0 1l2 2v6l-1 1-1-1z', g: 'M2 10l1-1h6l1 1-1 1H3z',
};

function Digits({ text, x, y, height }: { text: string; x: number; y: number; height: number }) {
  const scale = height / 20;
  let cursor = 0;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) skewX(-4)`}>
      {[...text].map((ch, i) => {
        const at = cursor;
        cursor += ch === ':' ? 6 : 15;
        if (ch === ':') return <g key={i} transform={`translate(${at})`}><path d="M0 5h3v3H0zM0 12h3v3H0z" /></g>;
        return (
          <g key={i} transform={`translate(${at})`}>
            {[...'abcdefg'].map((s) => <path key={s} d={PATHS[s]} opacity={SEG[ch]?.includes(s) ? 1 : 0.07} />)}
          </g>
        );
      })}
    </g>
  );
}

export const width = (t: string) => [...t].reduce((n, c) => n + (c === ':' ? 6 : 15), -3);

export function Lcd({ screen, lit }: { screen: Screen; lit?: boolean }) {
  const { top, main, small, marks, blink } = screen;
  const numeric = /^[\d: -]*$/.test(main);
  const mainH = Math.min(48, (136 / Math.max(width(main), 1)) * 20);
  const cls = (part: Screen['blink']) => (blink === part ? 'blink' : undefined);
  return (
    <svg viewBox="0 0 200 120" role="img" aria-label={`Display: ${[top, main, small, ...marks].filter(Boolean).join(' ')}`}>
      <rect width="200" height="120" rx="6" fill={lit ? 'var(--lcd-lit)' : 'var(--lcd)'} />
      <g fill="var(--lcd-ink)">
        <text x="14" y="28" className={cls('top')} fontSize="21" fontWeight="700" letterSpacing="2">{top}</text>
        <text x="14" y="111" fontSize="9" fontWeight="700" letterSpacing="1.5">{marks.join('  ')}</text>
        <g className={cls('main')}>
          {numeric
            ? <Digits text={main} x={12} y={90 - mainH} height={mainH} />
            : <text x="14" y="90" fontSize="46" fontWeight="700">{main}</text>}
        </g>
        <g className={cls('small')}>{small && <Digits text={small} x={158} y={66} height={24} />}</g>
      </g>
    </svg>
  );
}
