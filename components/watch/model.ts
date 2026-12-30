/** A generic watch in three.js, built from the few facts a manual gives us: face, shape and buttons. */
import * as THREE from 'three';
import type { Button, Screen, Watch } from '@/lib/schema';
import { PATHS, SEG, width } from './Lcd';

export type Look = Pick<Watch, 'brand' | 'model' | 'module' | 'face' | 'shape'> & { buttons: Button[] };

// The flat diagram draws on a 400 × 400 sheet. The model uses the same sheet, 50 units to one.
const X = (x: number) => (x - 200) / 50;
const Y = (y: number) => (200 - y) / 50;
const OUTLINE: Record<'square' | 'octagon', [number, number][]> = {
  square: [[92, 40], [308, 40], [342, 80], [342, 320], [308, 360], [92, 360], [58, 320], [58, 80]],
  octagon: [[130, 40], [270, 40], [350, 120], [350, 280], [270, 360], [130, 360], [50, 280], [50, 120]],
};
const ROUND = 3.24;
const FACE_Z = 0.62;

export const css = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

function outline(shape: Watch['shape'], scale: number) {
  const s = new THREE.Shape();
  if (shape === 'round') { s.absarc(0, 0, ROUND * scale, 0, Math.PI * 2); return s; }
  return corners(s, OUTLINE[shape].map(([x, y]) => new THREE.Vector2(X(x) * scale, Y(y) * scale)), 0.28);
}

function corners<T extends THREE.Path>(path: T, points: THREE.Vector2[], radius: number): T {
  points.forEach((p, i) => {
    const before = points.at(i - 1)!, after = points[(i + 1) % points.length]!;
    const from = p.clone().add(before.clone().sub(p).setLength(radius));
    const to = p.clone().add(after.clone().sub(p).setLength(radius));
    if (i) path.lineTo(from.x, from.y); else path.moveTo(from.x, from.y);
    path.quadraticCurveTo(p.x, p.y, to.x, to.y);
  });
  path.closePath();
  return path;
}

const box = (w: number, h: number) => [[-w, -h], [w, -h], [w, h], [-w, h]].map(([x, y]) => new THREE.Vector2(x! / 2, y! / 2));

function solid(shape: THREE.Shape, depth: number, bevel: number) {
  return new THREE.ExtrudeGeometry(shape, { depth, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 5, curveSegments: 64 });
}

function canvas(w: number, h: number) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  const texture = new THREE.CanvasTexture(el);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { ctx: el.getContext('2d')!, texture };
}

const font = (size: number, weight = 700) => `${weight} ${size}px 'Archivo Variable', system-ui, sans-serif`;
const paths = Object.fromEntries(Object.entries(PATHS).map(([k, d]) => [k, typeof Path2D === 'undefined' ? null : new Path2D(d)]));

function digits(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, height: number) {
  const scale = height / 20;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.transform(1, 0, Math.tan(-4 * Math.PI / 180), 1, 0, 0);
  for (const ch of text) {
    if (ch === ':') { ctx.fillRect(0, 5, 3, 3); ctx.fillRect(0, 12, 3, 3); ctx.translate(6, 0); continue; }
    const alpha = ctx.globalAlpha;
    for (const s of 'abcdefg') { ctx.globalAlpha = SEG[ch]?.includes(s) ? alpha : alpha * 0.06; ctx.fill(paths[s]!); }
    ctx.globalAlpha = alpha;
    ctx.translate(15, 0);
  }
  ctx.restore();
}

/** The same display as Lcd.tsx, on a canvas, with the faint shadow real liquid crystal throws. */
function drawLcd(ctx: CanvasRenderingContext2D, { top, main, small, marks, blink }: Screen, on: boolean) {
  const k = ctx.canvas.width / 200;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  ctx.fillStyle = css('--lcd');
  ctx.fillRect(0, 0, 200, 120);
  ctx.fillStyle = css('--lcd-ink');
  const show = (part: Screen['blink']) => on || blink !== part;
  const size = Math.min(48, (136 / Math.max(width(main), 1)) * 20);
  for (const [dx, alpha] of [[1.4, 0.14], [0, 1]] as const) {
    ctx.globalAlpha = alpha;
    ctx.font = font(21);
    if (show('top')) ctx.fillText(top, 14 + dx, 28 + dx);
    ctx.font = font(9);
    ctx.fillText(marks.join('   '), 14 + dx, 111 + dx);
    ctx.font = font(46);
    if (show('main')) {
      if (/^[\d: -]*$/.test(main)) digits(ctx, main, 12 + dx, 90 - size + dx, size);
      else ctx.fillText(main, 14 + dx, 90 + dx);
    }
    if (small && show('small')) digits(ctx, small, 158 + dx, 66 + dx, 24);
  }
  ctx.globalAlpha = 1;
}

/** A band that leaves the case flat and curls away behind it, as if around a wrist. */
function band(sign: 1 | -1, metal: boolean) {
  const length = 7.2, radius = 3.7;
  const g = new THREE.BoxGeometry(1, length, 0.34, 8, 120, 1);
  const p = g.attributes.position!;
  for (let i = 0; i < p.count; i++) {
    const along = p.getY(i) + length / 2;
    const angle = Math.max(0, along - 0.7) / radius;
    const half = 1.42 - Math.min(along / length, 1) * 0.34;
    // Grooves across the outside only.
    const groove = p.getZ(i) > 0 && along > 1 && along % 0.72 < 0.1 ? -0.1 : 0;
    const r = radius + p.getZ(i) + groove;
    p.setXYZ(i, p.getX(i) * 2 * half * sign, sign * (2.75 + Math.min(along, 0.7) + r * Math.sin(angle)), r * Math.cos(angle) - radius - 0.12);
  }
  g.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial(metal
    ? { color: '#b9c0c5', metalness: 1, roughness: 0.34 } : { color: '#23282c', roughness: 0.62 });
  return new THREE.Mesh(g, material);
}

export interface Pin { mesh: THREE.Object3D; anchor: THREE.Vector3; out: THREE.Vector3; side: 1 | -1 }
export interface Model {
  group: THREE.Group;
  pins: Map<string, Pin>;
  setScreen(screen: Screen, blinkOn: boolean): void;
  setHands(date: Date): void;
  /** Present on a watch that lights its own display; the studio lights the others. */
  setLit?(lit: boolean): void;
  /** Told how far the watch is turned, in radians, before each picture. */
  setTurn?(angle: number): void;
  /** What a button looks like when it is not being pointed at. */
  steel: string;
}

/** Points out a button by colour. */
export function setTarget({ pins, steel }: Model, id: string | null) {
  for (const [key, pin] of pins) {
    const material = (pin.mesh as THREE.Mesh).material as THREE.MeshStandardMaterial;
    material.color.set(key === id ? css('--accent') : steel);
    material.metalness = key === id ? 0.2 : 0.95;
    material.emissive.set(key === id ? css('--accent') : '#000');
    material.emissiveIntensity = 0.35;
  }
}

export function dispose({ group }: Model) {
  group.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    const m = o.material as THREE.MeshStandardMaterial;
    for (const map of [m.map, m.bumpMap, m.roughnessMap, m.emissiveMap]) map?.dispose();
    m.dispose();
  });
}

export const buildWatch = async (watch: Look): Promise<Model> => (watch.module === '593' ? (await import('./f91')).buildF91(watch) : buildGeneric(watch));

function buildGeneric(watch: Look): Model {
  const group = new THREE.Group();
  const steel = watch.face === 'analog';
  const add = <T extends THREE.Object3D>(o: T, z = 0): T => { o.position.z += z; group.add(o); return o; };

  const caseMaterial = new THREE.MeshStandardMaterial(steel
    ? { color: '#c9cfd3', metalness: 1, roughness: 0.24 } : { color: '#34393e', roughness: 0.46, metalness: 0.1 });
  const bezelMaterial = new THREE.MeshStandardMaterial(steel
    ? { color: '#dfe3e6', metalness: 1, roughness: 0.14 } : { color: '#1b1f23', roughness: 0.34, metalness: 0.15 });

  add(new THREE.Mesh(solid(outline(watch.shape, 0.96), 0.66, 0.13), caseMaterial), -0.36);

  const digital = watch.face === 'digital';
  const bezel = outline(watch.shape, 0.9);
  const hole = new THREE.Path();
  if (digital) corners(hole, box(4.55, 4.1).reverse(), 0.3); else hole.absarc(0, 0, 2.52, 0, Math.PI * 2, true);
  bezel.holes.push(hole);
  add(new THREE.Mesh(solid(bezel, 0.3, 0.09), bezelMaterial), 0.45);

  // Face, display and glass.
  const lcd = canvas(1000, 600);
  const lcdMaterial = new THREE.MeshBasicMaterial({ map: lcd.texture, toneMapped: false });
  const face = canvas(1024, 1024);
  const f = face.ctx;
  f.scale(1024 / 400, 1024 / 400);
  f.textAlign = 'center';
  f.letterSpacing = '4px';
  if (digital) {
    f.fillStyle = '#14181b'; f.fillRect(0, 0, 400, 400);
    f.fillStyle = '#e3e8eb'; f.font = font(19, 800); f.fillText(watch.brand.toUpperCase(), 202, 122);
    f.letterSpacing = '3px'; f.fillStyle = '#aab3b9'; f.font = font(12, 600);
    f.fillText(watch.model.toUpperCase().replace('G-SHOCK ', ''), 201, 284);
    f.strokeStyle = '#ffffff30'; f.lineWidth = 1.5; f.strokeRect(97, 131, 206, 126);
  } else {
    f.fillStyle = steel ? '#17222d' : '#15191c'; f.fillRect(0, 0, 400, 400);
    f.fillStyle = '#e8edf0'; f.font = font(15, 800); f.fillText(watch.brand.toUpperCase(), 202, 140);
    f.strokeStyle = '#e8edf0'; f.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      const a = i * Math.PI / 30;
      f.beginPath(); f.moveTo(200 + 122 * Math.sin(a), 200 - 122 * Math.cos(a)); f.lineTo(200 + 117 * Math.sin(a), 200 - 117 * Math.cos(a)); f.stroke();
    }
  }
  const faceMaterial = new THREE.MeshStandardMaterial({ map: face.texture, roughness: 0.7 });
  const faceMesh = add(new THREE.Mesh(digital ? new THREE.PlaneGeometry(4.8, 4.4) : new THREE.CircleGeometry(2.7, 96), faceMaterial), FACE_Z);
  // The sheet is 8 units across; show the part of it this face covers.
  const uv = faceMesh.geometry.attributes.uv!, pos = faceMesh.geometry.attributes.position!;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / 8 + 0.5, pos.getY(i) / 8 + 0.5);

  if (watch.face !== 'analog') {
    const [w, h, x, y] = digital ? [4, 2.4, 0, Y(194)] : [2, 1.2, X(230), Y(262)];
    add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), lcdMaterial), FACE_Z + 0.012).position.set(x!, y!, FACE_Z + 0.012);
  }

  const hands: THREE.Mesh[] = [];
  if (!digital) {
    const bright = new THREE.MeshStandardMaterial({ color: '#f2f5f6', roughness: 0.3, metalness: 0.4 });
    for (let i = 0; i < 12; i++) {
      const mark = new THREE.Mesh(new THREE.BoxGeometry(0.13, i % 3 ? 0.32 : 0.52, 0.06), bright);
      const a = i * Math.PI / 6, r = i % 3 ? 2.08 : 1.98;
      mark.position.set(r * Math.sin(a), r * Math.cos(a), FACE_Z + 0.03);
      mark.rotation.z = -a;
      group.add(mark);
    }
    for (const [w, l, z] of [[0.2, 1.25, 0.08], [0.14, 1.85, 0.12], [0.045, 2.05, 0.16]] as const) {
      const g = new THREE.BoxGeometry(w, l, 0.03).translate(0, l / 2 - 0.25, 0);
      hands.push(add(new THREE.Mesh(g, bright), FACE_Z + z));
    }
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.12, 32).rotateX(Math.PI / 2), bright), FACE_Z + 0.15);
  }

  const glass = new THREE.MeshPhysicalMaterial({ color: '#fff', transparent: true, opacity: 0.1, roughness: 0.04, metalness: 0, clearcoat: 1, envMapIntensity: 1.2, depthWrite: false });
  const glassMesh = add(new THREE.Mesh(digital ? new THREE.PlaneGeometry(4.6, 4.15) : new THREE.CircleGeometry(2.55, 96), glass), FACE_Z + 0.2);

  // Caseback, with the number the manual is filed under.
  const back = canvas(1024, 1024);
  const b = back.ctx;
  b.fillStyle = '#c4cace'; b.fillRect(0, 0, 1024, 1024);
  b.strokeStyle = '#7d868c'; b.lineWidth = 5;
  for (const r of [490, 372]) { b.beginPath(); b.arc(512, 512, r, 0, Math.PI * 2); b.stroke(); }
  b.fillStyle = '#2b3237'; b.textAlign = 'center'; b.textBaseline = 'middle';
  b.font = font(watch.module.length > 4 ? 170 : 240, 700); b.fillText(watch.module, 512, 520);
  b.font = font(48, 600); b.letterSpacing = '6px'; b.fillText(watch.brand.toUpperCase(), 512, 330);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.6, 0.16, 96).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c4cace', metalness: 1, roughness: 0.3 }));
  add(plate, -0.55);
  const engraving = new THREE.Mesh(new THREE.CircleGeometry(2.46, 96), new THREE.MeshStandardMaterial({ map: back.texture, metalness: 0.55, roughness: 0.42 }));
  engraving.rotation.y = Math.PI;
  add(engraving, -0.635);

  group.add(band(1, steel), band(-1, steel));

  // Buttons, where the manual's illustration puts them.
  const pins = new Map<string, Pin>();
  for (const button of watch.buttons) {
    const side = button.side === 'left' ? -1 : 1;
    const y = (0.5 - button.at) * 8;
    const half = watch.shape === 'round' ? Math.sqrt(Math.max(0, (ROUND * 0.96) ** 2 - y * y))
      : watch.shape === 'square' ? 2.75 : Math.min(2.9, 4.4 - Math.abs(y));
    const crown = button.id === 'crown';
    const material = new THREE.MeshStandardMaterial({ color: '#c2c9ce', metalness: 0.95, roughness: 0.3 });
    const g = crown ? new THREE.CylinderGeometry(0.42, 0.42, 0.5, 28).rotateZ(Math.PI / 2)
      : solid(corners(new THREE.Shape(), box(0.44, 0.74), 0.12), 0.24, 0.05).translate(0, 0, -0.12);
    const mesh = new THREE.Mesh(g, material);
    if (crown) mesh.material.flatShading = true;
    mesh.position.set(side * (half + 0.2), y, 0.05);
    group.add(mesh);
    pins.set(button.id, { mesh, anchor: mesh.position.clone(), out: new THREE.Vector3(side, 0, 0), side });
  }

  group.traverse((o) => { if (o instanceof THREE.Mesh && o !== glassMesh) { o.castShadow = true; o.receiveShadow = true; } });

  return {
    group, pins, steel: '#c2c9ce',
    setScreen(screen, on) { if (steel) return; drawLcd(lcd.ctx, screen, on); lcd.texture.needsUpdate = true; },
    setHands(d) {
      const s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60;
      [h / 12, m / 60, s / 60].forEach((part, i) => { if (hands[i]) hands[i].rotation.z = -part * Math.PI * 2; });
    },
  };
}

/** A dark room with a few large lights, as in a product photograph. Watches reflect only this. */
function softboxes() {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#2a2d31');
  for (const [w, h, x, y, z, strength] of [[9, 5, 0, 8, 3, 7], [2.2, 10, -8, 1, 3, 9], [2.2, 10, 8, 0, 1, 5], [7, 3, 2, 5, 10, 3], [8, 5, -2, 3, -9, 5], [13, 9, -1, 1, 12, 0.85], [10, 6, 0, -8, 2, 0.8]] as const) {
    const light = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(strength, strength, strength), side: THREE.DoubleSide }));
    light.position.set(x, y, z);
    light.lookAt(0, 0, 0);
    room.add(light);
  }
  return room;
}

/** Renderer, lights and camera, shared by the live watch and the still pictures. */
export function buildStudio(target?: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas: target, alpha: true, antialias: true, preserveDrawingBuffer: !target });
  // Keeps printed colours true; the film curve washed them out.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = softboxes();
  const environment = pmrem.fromScene(room, 0.02);
  scene.environment = environment.texture;
  room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  pmrem.dispose();
  const key = new THREE.DirectionalLight('#fff', 2.6);
  key.position.set(-5, 8, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 2, far: 26 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.03;
  const rim = new THREE.DirectionalLight('#dff3ff', 0);
  rim.position.set(6, 3, -7);
  const glow = new THREE.PointLight('#8ff0c4', 0, 14);
  glow.position.set(0, 0, 2.6);
  scene.add(key, rim, glow);
  const camera = new THREE.PerspectiveCamera(26, 1, 1, 80);

  return {
    renderer, scene, camera,
    /** Night: the room goes down, an edge light picks out the case and the display lights it. */
    mood(lit: boolean, glowing = true) {
      scene.environmentIntensity = lit ? 0.38 : 0.95;
      key.intensity = lit ? 0.7 : 2.6;
      rim.intensity = lit ? 5 : 1;
      glow.intensity = lit && glowing ? 9 : 0;
    },
    size(w: number, h: number, tall = 8.6, wide = 8.4) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const reach = Math.tan((camera.fov * Math.PI) / 360) * 2;
      camera.position.set(0, 0, Math.max(tall / reach, wide / (reach * camera.aspect)));
      camera.updateProjectionMatrix();
    },
    dispose() { environment.dispose(); renderer.dispose(); },
  };
}

let studio: ReturnType<typeof buildStudio> | null = null;
/** One picture of a watch, for tiles. Reuses a single hidden renderer. */
export async function still(watch: Look, screen: Screen, lit: boolean, w = 480, h = 600) {
  const model = await buildWatch(watch);
  studio ??= buildStudio();
  studio.size(w, h, 8.8, 7.6);
  studio.mood(lit, !model.setLit);
  model.setLit?.(lit);
  model.setScreen(screen, true);
  model.setHands(new Date(2026, 0, 1, 10, 8, 36));
  model.group.rotation.set(0.12, -0.42, 0);
  studio.scene.add(model.group);
  studio.renderer.render(studio.scene, studio.camera);
  const url = studio.renderer.domElement.toDataURL('image/webp', 0.9);
  studio.scene.remove(model.group);
  dispose(model);
  return url;
}
