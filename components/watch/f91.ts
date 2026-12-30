/**
 * The F-91W itself, not a generic watch. The shapes and face print come from a model by zachernuk,
 * based on one by ivan_fragio (CC BY 4.0, credited in the page footer). The display, light and materials are ours.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Screen } from '@/lib/schema';
import { PATHS, SEG } from './Lcd';
import type { Look, Model, Pin } from './model';

function sheet(w: number, h: number, colour = true) {
  const el = document.createElement('canvas');
  el.width = w; el.height = h;
  const texture = new THREE.CanvasTexture(el);
  if (colour) texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return { ctx: el.getContext('2d')!, texture };
}

/** The same noise every time, so two pictures of the watch match. */
function random(seed: number) {
  return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}

function grain() {
  const { ctx, texture } = sheet(256, 256, false);
  const next = random(91), image = ctx.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) image.data.fill(150 + next() * 105, i, i + 3).fill(255, i + 3, i + 4);
  ctx.putImageData(image, 0, 0);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/** Text squeezed to exact edges and height, the way print is measured off a photograph. */
function put(ctx: CanvasRenderingContext2D, text: string, x0: number, x1: number, base: number, cap: number, weight = 700, slant = 0) {
  ctx.save();
  ctx.font = `${weight} 100px 'Archivo Variable', system-ui, sans-serif`;
  ctx.textAlign = 'left';
  const m = ctx.measureText(text);
  ctx.translate(x0, base);
  ctx.transform((x1 - x0) / m.width, 0, -slant, cap / 70, 0, 0);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

const shapes = Object.fromEntries(Object.entries(PATHS).map(([k, d]) => [k, typeof Path2D === 'undefined' ? null : new Path2D(d)]));
// The weekday cells have a few more segments than the digits: two uprights in the middle and a leg.
const extra = typeof Path2D === 'undefined' ? {} : { i: new Path2D('M5 2.6h2v6.6H5z'), j: new Path2D('M5 10.8h2v6.6H5z'), k: new Path2D('M6 11h2.4l3.4 8H9.6z') } as Record<string, Path2D>;
const LETTERS: Record<string, string> = { S: 'afgcd', U: 'bcdef', M: 'abcefi', O: 'abcdef', T: 'aij', W: 'bcdefj', E: 'adefg', H: 'bcefg', F: 'aefg', R: 'abefgk', A: 'abcefg', L: 'def' };

function cell(ctx: CanvasRenderingContext2D, on: string, x: number, y: number, w: number, h: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.transform(w / 12, 0, -0.045 * (h / 20), h / 20, 0.045 * h, 0);
  for (const s of on) ctx.fill(shapes[s] ?? extra[s]!);
  ctx.restore();
}

/** Only the ink; the glass behind it is a separate layer, so the ink can throw a real shadow. */
function ink(ctx: CanvasRenderingContext2D, { top, main, small, marks, blink }: Screen, on: boolean) {
  const k = ctx.canvas.width / 487;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(k, 0, 0, k, -318 * k, -403 * k);
  ctx.fillStyle = ctx.strokeStyle = '#10160f';
  const show = (part: Screen['blink']) => on || blink !== part;
  if (show('top')) {
    const [name = '', date = ''] = top.split(' ');
    [...name].forEach((c, i) => cell(ctx, LETTERS[c] ?? '', 490 + i * 50, 428, 35, 47));
    [...date.padStart(2)].forEach((c, i) => cell(ctx, SEG[c] ?? '', 693 + i * 50, 428, 37, 54));
  }
  if (show('main')) {
    const [left = '', right = ''] = main.includes(':') ? main.split(':') : ['', main];
    [...left.padStart(2)].forEach((c, i) => cell(ctx, SEG[c] ?? '', 333 + i * 80, 504, 56, 110));
    [...right.padStart(2)].forEach((c, i) => cell(ctx, SEG[c] ?? '', 520 + i * 81, 504, 56, 110));
    if (main.includes(':')) for (const y of [537, 583]) { ctx.beginPath(); ctx.arc(497, y, 7, 0, 7); ctx.fill(); }
  }
  if (small && show('small')) [...small.padStart(2)].forEach((c, i) => cell(ctx, SEG[c] ?? '', 684 + i * 57, 531, 45, 83));
  if (marks.includes('ALM')) {
    ctx.fillRect(345, 428, 8, 17);
    ctx.lineWidth = 3.4;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(336 + i * 9, 436.5, 20, -0.42, 0.42); ctx.stroke(); }
  }
  if (marks.includes('SIG')) {
    ctx.beginPath(); ctx.moveTo(417, 444); ctx.quadraticCurveTo(421, 440, 421, 434); ctx.arc(428, 434, 7, Math.PI, 0); ctx.quadraticCurveTo(435, 440, 439, 444); ctx.closePath();
    ctx.lineWidth = 3; ctx.stroke(); ctx.fillRect(425, 446, 6, 4); ctx.fillRect(426.5, 422, 3, 5);
  }
  if (marks.includes('24H')) put(ctx, '24H', 400, 454, 484, 17, 760);
  if (marks.includes('PM')) put(ctx, 'PM', 345, 380, 484, 17, 760);
  if (marks.includes('SPL')) put(ctx, 'SPL', 345, 392, 484, 17, 760);
}

/** The steel back: brushed plate, stamped lettering. Drawn in the rear photograph's pixels. */
function back(number: string) {
  const size = 1024;
  const colour = sheet(size, size), bump = sheet(size, size, false);
  const next = random(593);
  colour.ctx.fillStyle = '#a19c92'; colour.ctx.fillRect(0, 0, size, size);
  bump.ctx.fillStyle = '#808080'; bump.ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 5200; i++) {
    const y = next() * size, x = next() * size - 200, w = 80 + next() * 420, light = next() > 0.5;
    colour.ctx.fillStyle = light ? '#ffffff0d' : '#0000000f'; colour.ctx.fillRect(x, y, w, 1);
    bump.ctx.fillStyle = light ? '#ffffff16' : '#00000016'; bump.ctx.fillRect(x, y, w, 1);
  }
  // Stamped letters catch light on one edge and hold shadow on the other.
  for (const [ctx, style, shift] of [[colour.ctx, '#1f1d19', 1.6], [colour.ctx, '#ffffff', 0], [bump.ctx, '#000', 0]] as const) {
    ctx.fillStyle = ctx.strokeStyle = style;
    // A little larger than life, so the number the page talks about can be read.
    const k = (size / 657) * 1.28;
    ctx.setTransform(k, 0, 0, k, size / 2 - (545 - shift) * k, size / 2 - (535 - shift) * k);
    put(ctx, 'CASIO', 478, 612, 472, 21, 600);
    put(ctx, number, 441, 489, 512, 20, 520);
    ctx.lineWidth = 2; for (const x of [434, 497]) { ctx.beginPath(); ctx.moveTo(x, 486); ctx.lineTo(x, 517); ctx.stroke(); }
    put(ctx, 'F-91W', 543, 656, 512, 19, 460);
    put(ctx, 'STAINLESS STEEL BACK', 397, 693, 550, 19, 420);
    put(ctx, 'WATER RESISTANT', 430, 658, 584, 18, 420);
  }
  return { map: colour.texture, bumpMap: bump.texture };
}

/** Height of the lower pair of buttons. */
const LOWER = -0.74;
const STEEL = '#cfccc5';
// The file is in its own units. Ours put the case at the centre, 5.84 wide.
const PLACE = new THREE.Matrix4().makeScale(2.035, 2.035, 2.035).multiply(new THREE.Matrix4().makeTranslation(0.015, -0.03, -2.4));
/** The display's opening: where it sits on the watch, and in the face picture, in pixels. */
const WINDOW = { x: -0.013, y: 0.012, w: 3.369, h: 1.641 };
const CUT = [234, 416, 1079, 519, 40] as const;
const PICTURE = [1574, 1326] as const;

/** The file's print is faded. Brings the red, gold and blue back to those of the watch. */
function ripen(ctx: CanvasRenderingContext2D) {
  const image = ctx.getImageData(0, 0, ...PICTURE), d = image.data;
  for (let i = 0; i < d.length; i += 4) {
    const [r, g, b] = [d[i]!, d[i + 1]!, d[i + 2]!];
    if (Math.max(r, g, b) - Math.min(r, g, b) < 24) continue;
    const [kr, kg, kb] = b > r ? [0.2, 0.78, 0.95] : g > r * 0.65 ? [1.2, 1.12, 0.6] : [2, 0.6, 1];
    d[i] = r * kr; d[i + 1] = g * kg; d[i + 2] = b * kb;
  }
  ctx.putImageData(image, 0, 0);
}

type Parts = Record<string, THREE.BufferGeometry>;

/** Lays a texture over a part from the front, leaning by depth so it does not smear down the walls. */
function drape(g: THREE.BufferGeometry, place: (x: number, y: number, z: number) => [number, number]) {
  const p = g.attributes.position!, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set(place(p.getX(i), p.getY(i), p.getZ(i)), i * 2);
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Lets a material dissolve with depth behind the case. At 0 it is solid; at 1 the far side of the loop is gone. */
function fading(m: THREE.Material) {
  const away = { value: 0 };
  m.onBeforeCompile = (shader) => {
    shader.uniforms.away = away;
    shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying float vDepth;\nvoid main() {\n  vDepth = position.z;');
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float away;\nvarying float vDepth;\nvoid main() {')
      .replace('#include <alphamap_fragment>', '#include <alphamap_fragment>\n  diffuseColor.a *= mix(1.0, smoothstep(-3.6, -1.2, vDepth), away);\n  if (diffuseColor.a < 0.01) discard;');
  };
  return away;
}

async function read() {
  const { scene } = await new GLTFLoader().loadAsync('/models/f91w.glb');
  scene.updateMatrixWorld(true);
  const parts: Parts = {};
  let face: CanvasImageSource | undefined;
  scene.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    parts[o.name] = o.geometry.clone().applyMatrix4(o.matrixWorld).applyMatrix4(PLACE);
    if (o.name === 'case003') face = (o.material as THREE.MeshStandardMaterial).map?.image as CanvasImageSource;
  });
  if (!face) throw new Error('The watch model has no face');
  for (const name of ['case001', 'case004', 'top_band', 'bottom_band', 'grip_loop', 'clasp-outer', 'clasp_tooth']) drape(parts[name]!, (x, y, z) => [x + z * 0.7, y + z * 0.7]);
  drape(parts.backplate!, (x, y) => [0.5 - x / 5.4, 0.5 + y / 5.4]);
  return { parts, face };
}
let file: ReturnType<typeof read> | null = null;
// A failed download is forgotten, so the next visit to a watch tries again.
const load = () => (file ??= read().catch((e: unknown) => { file = null; throw e; }));

export async function buildF91(watch: Look): Promise<Model> {
  const { parts, face } = await load();
  const group = new THREE.Group();
  const add = (g: THREE.BufferGeometry, m: THREE.Material, z = 0) => { const mesh = new THREE.Mesh(g, m); mesh.position.z = z; mesh.castShadow = mesh.receiveShadow = true; group.add(mesh); return mesh; };
  const part = (name: string, m: THREE.Material) => add(parts[name]!, m);

  const noise = grain();
  noise.repeat.set(1.6, 1.6);
  const resin = (roughness: number, color = '#1d1f20') => new THREE.MeshPhysicalMaterial({ color, roughness, metalness: 0, bumpMap: noise, bumpScale: 0.35, roughnessMap: noise, side: THREE.DoubleSide });
  part('case001', resin(0.6));
  part('case004', resin(0.6));
  const strap = resin(0.7);
  const away = fading(strap);
  const loop = ['top_band', 'bottom_band', 'grip_loop', 'clasp-outer', 'clasp_tooth', 'clasp_axel'].map((name) => part(name, strap));

  // The print, with the display cut out so the crystal sits behind it.
  const art = sheet(...PICTURE);
  art.ctx.drawImage(face, 0, 0, ...PICTURE);
  ripen(art.ctx);
  art.ctx.globalCompositeOperation = 'destination-out';
  art.ctx.beginPath(); art.ctx.roundRect(...CUT); art.ctx.fill();
  art.texture.flipY = false;
  part('case003', new THREE.MeshStandardMaterial({ map: art.texture, roughness: 0.5, alphaTest: 0.5 })).castShadow = false;

  const plane = (w: number, h: number, m: THREE.Material, z: number) => {
    const mesh = add(new THREE.PlaneGeometry(w, h), m, z);
    mesh.position.x = WINDOW.x; mesh.position.y = WINDOW.y;
    mesh.castShadow = false;
    return mesh;
  };
  plane(WINDOW.w + 0.4, WINDOW.h + 0.4, new THREE.MeshStandardMaterial({ color: '#0b0c0d', roughness: 0.8 }), 0.45);
  const panel = sheet(256, 118), led = sheet(256, 118);
  const shade = panel.ctx.createLinearGradient(0, 0, 0, 118);
  shade.addColorStop(0, '#b9bda4'); shade.addColorStop(0.25, '#d3d6bd'); shade.addColorStop(1, '#dbdec6');
  panel.ctx.fillStyle = shade; panel.ctx.fillRect(0, 0, 256, 118);
  // One small green light at the left edge, spreading and fading.
  led.ctx.fillStyle = '#23291a'; led.ctx.fillRect(0, 0, 256, 118);
  const spread = led.ctx.createRadialGradient(-20, 60, 10, -20, 60, 215);
  for (const [at, c] of [[0, '#4dff5a'], [0.2, '#25f03a'], [0.42, '#1f9a2c'], [0.7, '#2f4a22'], [1, '#23291a']] as const) spread.addColorStop(at, c);
  led.ctx.fillStyle = spread; led.ctx.fillRect(0, 0, 256, 118);
  const lcd = new THREE.MeshStandardMaterial({ map: panel.texture, roughness: 0.7, emissive: '#fff', emissiveMap: led.texture, emissiveIntensity: 0 });
  plane(WINDOW.w + 0.06, WINDOW.h + 0.06, lcd, 0.46);
  const drawn = sheet(1461, 675);
  for (const [opacity, z, order] of [[0.2, 0.465, 1], [0.94, 0.5, 2]] as const) {
    const mesh = plane(WINDOW.w, WINDOW.h, new THREE.MeshBasicMaterial({ map: drawn.texture, transparent: true, opacity, depthWrite: false, toneMapped: false }), z);
    mesh.receiveShadow = false;
    mesh.renderOrder = order;
  }
  // Reflections are added on top at full strength, so clear glass still shines.
  const glass = part('case005', new THREE.MeshPhysicalMaterial({ color: '#000', roughness: 0.04, metalness: 0, ior: 1.49, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  glass.castShadow = glass.receiveShadow = false;
  glass.renderOrder = 3;

  part('backplate', new THREE.MeshPhysicalMaterial({ ...back(watch.module), bumpScale: 0.7, metalness: 1, roughness: 0.36, anisotropy: 0.6 }));
  part('screws', new THREE.MeshStandardMaterial({ color: '#d4d2cc', metalness: 1, roughness: 0.25 }));

  const pins = new Map<string, Pin>();
  for (const [id, name, side] of [['L', 'button_tl', -1], ['C', 'button_bl', -1], ['A', 'button_tr', 1]] as const) {
    const g = parts[name]!.clone();
    const anchor = new THREE.Box3().setFromBufferAttribute(g.attributes.position as THREE.BufferAttribute).getCenter(new THREE.Vector3());
    g.translate(-anchor.x, -anchor.y, -anchor.z);
    // The file has the right button at the top; on the watch it is level with the lower left one.
    if (id === 'A') {
      add(new THREE.CylinderGeometry(0.21, 0.21, 0.2, 32).rotateZ(Math.PI / 2), resin(0.6)).position.set(anchor.x - 0.13, anchor.y, anchor.z);
      anchor.y = LOWER;
    }
    const mesh = add(g, new THREE.MeshStandardMaterial({ color: STEEL, metalness: 1, roughness: 0.22 }));
    mesh.position.copy(anchor);
    if (watch.buttons.some((b) => b.id === id)) pins.set(id, { mesh, anchor, out: new THREE.Vector3(side, 0, 0), side });
  }

  return {
    group, pins, steel: STEEL,
    setScreen(screen, on) { ink(drawn.ctx, screen, on); drawn.texture.needsUpdate = true; },
    setHands() {},
    setLit(lit) { lcd.emissiveIntensity = lit ? 1.15 : 0; lcd.color.set(lit ? '#5f6656' : '#fff'); },
    setTurn(angle) {
      // The loop swings out behind the case; sliding the other way keeps both in frame.
      group.position.x = Math.sin(angle) * 1.2;
      // Seen from the side the loop would leave the frame; from behind it would hide the number.
      away.value = 1 - THREE.MathUtils.smoothstep(Math.cos(angle), 0.65, 0.95);
      strap.transparent = away.value > 0;
      for (const mesh of loop) mesh.castShadow = away.value < 0.5;
    },
  };
}
