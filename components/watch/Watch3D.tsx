'use client';
import { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import type { Button, Screen } from '@/lib/schema';
import { buildStudio, buildWatch, dispose, setTarget, type Look, type Model } from './model';
import { usePress, type DiagramProps } from './WatchDiagram';

export interface Watch3DProps extends DiagramProps {
  watch: Look;
  /** Extra turn in radians, read every frame. The page scroll writes it. */
  turn?: RefObject<number>;
  flipped?: boolean;
  onFail?: () => void;
}

const REST = -0.3;
const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
const two = (n: number) => String(n).padStart(2, '0');
/** With nothing to teach, the watch simply tells the time. */
const clock = (d: Date): Screen => ({
  top: `${DAYS[d.getDay()]} ${d.getDate()}`, main: `${d.getHours() % 12 || 12}:${two(d.getMinutes())}`, small: two(d.getSeconds()),
  marks: d.getHours() >= 12 ? ['PM'] : [], blink: 'none',
});

export default function Watch3D({ watch, screen, target, selected, onPress, crown = 0, turn, flipped, onFail }: Watch3DProps) {
  const box = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const pins = useRef(new Map<string, HTMLButtonElement>());
  const live = useRef({ screen, target, selected, crown, flipped });
  live.current = { screen, target, selected, crown, flipped };
  const pushed = useRef(new Map<string, number>());
  const drag = useRef({ x: 0, y: 0 }); // how far the visitor has turned it
  const [ready, setReady] = useState(false);
  const fail = useRef(onFail);
  fail.current = onFail;

  useEffect(() => {
    let gone = false, stop: (() => void) | undefined;
    buildWatch(watch)
      .then((model) => { if (gone) dispose(model); else stop = start(model); })
      .catch(() => { if (!gone) fail.current?.(); });
    return () => { gone = true; stop?.(); };

    function start(model: Model) {
    const el = box.current!;
    const studio = buildStudio(surface.current!);
    studio.scene.add(model.group);
    const { renderer, scene, camera } = studio;

    let dirty = true, visible = true, frame = 0, shown = '', marked = '', slow = 0, drawn = 0;
    const lit = () => document.documentElement.classList.contains('lit');
    const mood = () => { studio.mood(lit(), !model.setLit); model.setLit?.(lit()); shown = marked = ''; dirty = true; };
    mood();

    const resize = new ResizeObserver(() => {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      studio.size(el.clientWidth, el.clientHeight);
      dirty = true;
    });
    resize.observe(el);
    const watching = new IntersectionObserver(([e]) => { visible = !!e?.isIntersecting; if (visible && !frame) loop(); });
    watching.observe(el);
    // The browser may take the graphics card away; the flat drawing still works.
    surface.current!.addEventListener('webglcontextlost', () => { if (!gone) fail.current?.(); });
    const theme = new MutationObserver(mood);
    theme.observe(document.documentElement, { attributeFilter: ['class'] });
    void document.fonts?.ready.then(() => { shown = ''; });

    const angle = { x: 0.1, y: REST - 0.7 };
    const point = new THREE.Vector3();
    let stopped: Date | null = null;

    function loop() {
      if (!visible) { frame = 0; return; }
      frame = requestAnimationFrame(loop);
      const now = live.current;
      const wall = new Date();

      // Turn towards the button being taught, unless the visitor has taken hold.
      const taught = now.target ? model.pins.get(now.target)?.side : undefined;
      const goalY = (taught ? taught * -0.5 : REST) + (turn?.current ?? 0) + (now.flipped ? Math.PI - REST : 0) + drag.current.x;
      const goalX = 0.1 + drag.current.y;
      const dy = goalY - angle.y, dx = goalX - angle.x;
      if (Math.abs(dy) + Math.abs(dx) > 0.0005) { angle.y += dy * 0.11; angle.x += dx * 0.11; dirty = true; }
      model.group.rotation.set(angle.x, angle.y, 0);
      model.setTurn?.(angle.y);

      const s = now.screen ?? clock(wall);
      const on = s.blink === 'none' || wall.getMilliseconds() < 500;
      const text = JSON.stringify([s, on]);
      if (text !== shown) { shown = text; model.setScreen(s, on); dirty = true; }
      // Pulled to the second click, a hacking movement stops its hands.
      stopped = now.crown === 2 ? stopped ?? wall : null;
      if (watch.face !== 'digital') { model.setHands(stopped ?? wall); if (wall.getMilliseconds() < 40 || !drawn) dirty = true; }

      const hot = now.target ?? now.selected ?? '';
      if (hot !== marked) { marked = hot; setTarget(model, hot || null); dirty = true; }
      for (const [id, pin] of model.pins) {
        const since = performance.now() - (pushed.current.get(id) ?? -1e9);
        const inward = since < 160 ? 0.13 : 0;
        const pulled = id === 'crown' ? now.crown * 0.16 : 0;
        const x = pin.anchor.x + pin.out.x * (pulled - inward);
        if (Math.abs(pin.mesh.position.x - x) > 0.002) { pin.mesh.position.x += (x - pin.mesh.position.x) * 0.45; dirty = true; }
      }
      if (!dirty) return;
      dirty = false;

      const began = performance.now();
      renderer.render(scene, camera);
      slow += performance.now() - began;
      if (++drawn === 1) setReady(true);
      // A machine that needs this long per picture is better served by the drawing.
      if (drawn === 30 && slow / 30 > 45) { fail.current?.(); return; }

      const w = el.clientWidth, h = el.clientHeight;
      const facing = Math.cos(angle.y) > 0.25;
      for (const [id, pin] of model.pins) {
        const button = pins.current.get(id);
        if (!button) continue;
        point.copy(pin.anchor).addScaledVector(pin.out, 0.78).applyMatrix4(model.group.matrixWorld).project(camera);
        button.style.transform = `translate(${(point.x + 1) / 2 * w}px, ${(1 - point.y) / 2 * h}px) translate(-50%, -50%)`;
        button.style.opacity = facing ? '1' : '0';
        button.style.pointerEvents = facing ? '' : 'none';
      }
    }
    loop();

    return () => {
      cancelAnimationFrame(frame); visible = false;
      resize.disconnect(); watching.disconnect(); theme.disconnect();
      dispose(model); studio.dispose();
    };
    }
    // The model is rebuilt only for another watch; everything else is read from `live`.
  }, [watch, turn]);

  // Drag sideways to turn it. Vertical swipes still scroll the page.
  const grab = useRef<{ x: number; y: number; from: { x: number; y: number } } | null>(null);
  const press = (id: string, held: boolean) => { pushed.current.set(id, performance.now()); onPress?.(id, held); };

  return (
    <div ref={box} className={`stage3d ${ready ? 'is-ready' : ''}`}
      onPointerDown={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        grab.current = { x: e.clientX, y: e.clientY, from: { ...drag.current } };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!grab.current) return;
        drag.current.x = grab.current.from.x + (e.clientX - grab.current.x) / 130;
        drag.current.y = Math.max(-0.7, Math.min(0.7, grab.current.from.y + (e.clientY - grab.current.y) / 220));
      }}
      onPointerUp={() => { grab.current = null; }} onPointerCancel={() => { grab.current = null; }}
      onDoubleClick={() => { drag.current = { x: 0, y: 0 }; }}>
      <canvas ref={surface} role="img" aria-label={`${watch.brand} ${watch.model}, a 3D model you can turn`} />
      {watch.buttons.map((b) => (
        <PinButton key={b.id} button={b} hot={target === b.id} chosen={selected === b.id} onPress={press}
          bind={(el) => { if (el) pins.current.set(b.id, el); else pins.current.delete(b.id); }}
          // Reached by keyboard while the back is showing: bring the front round.
          onFocus={(el) => { if (el.style.opacity === '0') drag.current = { x: 0, y: 0 }; }} />
      ))}
    </div>
  );
}

function PinButton({ button: b, hot, chosen, onPress, bind, onFocus }: {
  button: Button; hot: boolean; chosen: boolean; onPress: (id: string, held: boolean) => void;
  bind: (el: HTMLButtonElement | null) => void; onFocus: (el: HTMLButtonElement) => void;
}) {
  const press = usePress(b.id, onPress);
  return (
    <button ref={bind} type="button" className={`pin ${hot ? 'pin-hot' : ''} ${chosen ? 'pin-chosen' : ''}`}
      aria-label={`${b.label} button: ${b.name}`} onFocus={(e) => onFocus(e.currentTarget)} {...press}>
      <span>{b.id === 'crown' ? 'Crown' : b.label}</span>
    </button>
  );
}
