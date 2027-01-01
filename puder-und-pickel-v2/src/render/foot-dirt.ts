// What nobody wants to see on a foot: hard skin, a corn with its root, cheese between the toes, and the board where it all ends up.

import { circle, clamp, ellipse, lerp, smoothClosed, type Pt } from './geom';
import { ribbon } from './face';
import { darken, lighten, mix, rgba } from '../game/color';
import { makeRng, range, type Rng } from '../game/rng';
import { drawHam } from './blister-art';
import { HeldUp } from './leftovers';
import { SPLINTER, drawSplinter } from './toe-art';
import type { FeetKind } from '../game/customer';

type Ctx = CanvasRenderingContext2D;

const HORN = ['#E9CC8C', '#D6B165', '#C3984A', '#F3E2B0', '#B7873C'];

/** Hard skin on `shape`: thick plates that peel off, with cracks down to the flesh. */
export function paintCrust(ctx: Ctx, shape: Path2D, box: { x: number; y: number; w: number; h: number }, cracks: Pt[][], r: Rng): void {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // thick: you see its edge at the bottom
  ctx.save();
  ctx.translate(1.4, 3.4);
  ctx.fillStyle = 'rgba(78,46,12,0.85)';
  ctx.fill(shape);
  ctx.restore();
  const base = ctx.createLinearGradient(box.x, box.y, box.x + box.w * 0.4, box.y + box.h);
  base.addColorStop(0, '#E4C688');
  base.addColorStop(0.55, '#CCA557');
  base.addColorStop(1, '#A97C35');
  ctx.fillStyle = base;
  ctx.fill(shape);
  ctx.clip(shape);
  // lines like on a finger, only thick
  const [cx, cy] = [box.x + box.w * 0.5, box.y + box.h * 0.3];
  for (let i = 0; i < 26; i++) {
    const d = 8 + i * 5.2;
    ctx.strokeStyle = i % 2 ? 'rgba(255,238,190,0.32)' : 'rgba(120,76,24,0.26)';
    ctx.lineWidth = range(r, 1, 2.4);
    ctx.stroke(ellipse(cx + range(r, -3, 3), cy + range(r, -2, 2), d * (box.w / box.h) ** 0.7, d, 0));
  }
  // one plate over the other
  const plate = (x: number, y: number, size: number, corners: number): Path2D => {
    const turn = r() * 6.28;
    return smoothClosed(
      Array.from({ length: corners }, (_, k): Pt => {
        const a = turn + (k / corners) * Math.PI * 2;
        const d = size * range(r, 0.55, 1.15);
        return [x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.8];
      }),
      0.7,
    );
  };
  for (let i = 0; i < 120; i++) {
    const path = plate(box.x + r() * box.w, box.y + r() * box.h, range(r, 5, 17) * (1 - i / 260), 7);
    ctx.save();
    ctx.translate(0.5, 1.2);
    ctx.fillStyle = 'rgba(96,58,16,0.3)';
    ctx.fill(path);
    ctx.restore();
    ctx.fillStyle = rgba(HORN[Math.floor(r() * HORN.length)], range(r, 0.3, 0.75));
    ctx.fill(path);
  }
  // some already stand up
  for (let i = 0; i < 22; i++) {
    const path = plate(box.x + r() * box.w, box.y + r() * box.h, range(r, 4, 8.5), 5);
    ctx.save();
    ctx.translate(1.4, 2.6);
    ctx.fillStyle = 'rgba(70,40,10,0.5)';
    ctx.fill(path);
    ctx.restore();
    ctx.fillStyle = '#F8E9BE';
    ctx.fill(path);
    ctx.strokeStyle = 'rgba(160,110,44,0.6)';
    ctx.lineWidth = 0.7;
    ctx.stroke(path);
  }
  // dirt in the pores
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(70,40,14,0.5)' : 'rgba(255,248,220,0.6)';
    ctx.fill(ellipse(box.x + r() * box.w, box.y + r() * box.h, range(r, 0.4, 1.5), range(r, 0.3, 0.8), r() * 3));
  }
  for (const way of cracks) {
    const w = (k: number) => way.map((_, i) => k * Math.max(0.12, 1 - i / (way.length - 0.6)));
    ctx.save();
    ctx.translate(-0.9, -1.3);
    ctx.fillStyle = 'rgba(255,240,200,0.9)';
    ctx.fill(ribbon(way, w(6.4)));
    ctx.restore();
    ctx.fillStyle = '#3E1C0E';
    ctx.fill(ribbon(way, w(5.6)));
    ctx.fillStyle = '#A32430';
    ctx.fill(ribbon(way, w(2.6)));
  }
  ctx.strokeStyle = 'rgba(255,242,206,0.75)';
  ctx.lineWidth = 2;
  ctx.stroke(shape);
  ctx.restore();
}

/** Under the crust: smooth, but still yellow. */
export function paintCallus(ctx: Ctx, shape: Path2D, box: { x: number; y: number; w: number; h: number }, r: Rng): void {
  ctx.save();
  ctx.fillStyle = 'rgba(240,214,150,0.92)';
  ctx.fill(shape);
  ctx.clip(shape);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [box.x + r() * box.w, box.y + r() * box.h];
    ctx.fillStyle = i % 2 ? 'rgba(255,246,214,0.55)' : 'rgba(196,150,74,0.35)';
    ctx.fill(ellipse(x, y, range(r, 6, 17), range(r, 0.7, 2), range(r, -0.25, 0.25)));
  }
  ctx.restore();
}

/** One shaving, like from a hard cheese. */
export function drawFlake(ctx: Ctx, size: number, seed: number): void {
  const bend = (((seed * 7) % 10) / 10 - 0.5) * size * 0.8;
  const color = HORN[seed % HORN.length];
  const strip = ribbon([[-size, bend * 0.3], [-size * 0.35, -bend * 0.25], [size * 0.4, -bend * 0.2], [size, bend * 0.4]], [size * 0.42, size * 0.7, size * 0.78, size * 0.34]);
  ctx.save();
  ctx.translate(size * 0.07, size * 0.16);
  ctx.fillStyle = darken(color, 0.42);
  ctx.fill(strip);
  ctx.restore();
  ctx.fillStyle = lighten(color, 0.24);
  ctx.fill(strip);
  ctx.fillStyle = 'rgba(255,253,238,0.8)';
  ctx.fill(ellipse(-size * 0.2, -bend * 0.5 - size * 0.12, size * 0.4, size * 0.08, 0.1));
}

// ------------------------------------------------------------------ the corn

export const CORN_R = 17;
const ROOT = 58;

/** The hole it leaves, or the sore ring around it. */
export function drawHole(ctx: Ctx, size: number): void {
  if (size <= 0) return;
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, CORN_R * 0.95 * size);
  g.addColorStop(0, '#3A0A12');
  g.addColorStop(0.55, '#8E1F30');
  g.addColorStop(0.85, '#D86A6A');
  g.addColorStop(1, 'rgba(216,106,106,0)');
  ctx.fillStyle = g;
  ctx.fill(circle(0, 0, CORN_R * 0.95 * size));
}

/** Around (0, 0) seen from the front. out: 0 deep in the skin .. 1 only the tip of the root still holds. turn: how far you turned it. Returns where its cap is now. */
export function drawCorn(ctx: Ctx, out: number, turn: number): Pt {
  const lift = out * out * ROOT;
  // it leans to one side, so you see the root
  const [hx, hy] = [-lift * 0.42, -lift * 0.86];
  if (lift > 1) {
    const n = 14;
    for (const [grow, color] of [[1.4, '#8A5E2A'], [0, '#F4E4B4']] as const)
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        // thin in the hole, thick under the cap
        const r = CORN_R * lerp(0.62 - out * 0.42, 0.93, k) + grow;
        ctx.fillStyle = grow ? color : mix('#E2B9A0', color, clamp(k * 1.6, 0, 1));
        ctx.fill(ellipse(hx * k + grow * 0.5, hy * k + grow * 0.6, r, r * 0.9));
      }
    // tiny veins hold on to it
    ctx.strokeStyle = 'rgba(178,40,52,0.85)';
    ctx.lineWidth = 1.1;
    ctx.lineCap = 'round';
    for (const s of [-0.5, 0.05, 0.55]) {
      ctx.beginPath();
      ctx.moveTo(s * CORN_R * 0.7, 2);
      ctx.quadraticCurveTo(hx * 0.4 + s * CORN_R * 1.1, hy * 0.35, hx * 0.62 + s * CORN_R * 0.9, hy * 0.66);
      ctx.stroke();
    }
  }
  ctx.save();
  ctx.translate(hx, hy);
  ctx.save();
  ctx.translate(1.5 + out * 3, 2.6 + out * 4);
  ctx.fillStyle = 'rgba(70,34,10,0.5)';
  ctx.fill(circle(0, 0, CORN_R * 1.04));
  ctx.restore();
  drawCap(ctx, turn);
  ctx.restore();
  return [hx, hy];
}

/** Rings like in an eye. That is where the German name comes from. */
function drawCap(ctx: Ctx, turn: number): void {
  const R = CORN_R;
  const ring = ctx.createRadialGradient(-R * 0.3, -R * 0.35, R * 0.1, 0, 0, R);
  ring.addColorStop(0, '#FBEFC8');
  ring.addColorStop(0.6, '#E6C67C');
  ring.addColorStop(1, '#B98A3E');
  ctx.fillStyle = ring;
  ctx.fill(circle(0, 0, R));
  ctx.save();
  ctx.rotate(turn);
  // cracks show how it turns
  ctx.strokeStyle = 'rgba(120,76,24,0.6)';
  ctx.lineWidth = 1;
  ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const [p, q] = [R * (0.66 + (i % 3) * 0.05), R * (0.9 + (i % 2) * 0.05)];
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * p, Math.sin(a) * p);
    ctx.lineTo(Math.cos(a + 0.16) * q, Math.sin(a + 0.16) * q);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,246,214,0.8)';
  ctx.fill(circle(0, 0, R * 0.58));
  const core = ctx.createRadialGradient(-R * 0.1, -R * 0.12, 0, 0, 0, R * 0.42);
  core.addColorStop(0, '#A8763A');
  core.addColorStop(0.7, '#6B431C');
  core.addColorStop(1, '#4A2A10');
  ctx.fillStyle = core;
  ctx.fill(circle(0, 0, R * 0.4));
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill(ellipse(-R * 0.14, -R * 0.16, R * 0.12, R * 0.07, -0.5));
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fill(ellipse(-R * 0.5, -R * 0.56, R * 0.24, R * 0.09, -0.75));
}

/** The whole thing from the side, root down. Its cap is around (0, 0). */
export function drawPulledCorn(ctx: Ctx): void {
  const R = CORN_R;
  const root = smoothClosed([[-R * 0.92, 0], [-R * 0.8, R * 0.9], [-R * 0.46, R * 1.9], [-R * 0.2, R * 2.9], [R * 0.02, R * 3.6], [R * 0.2, R * 2.8], [R * 0.5, R * 1.8], [R * 0.84, R * 0.8], [R * 0.92, 0]], 0.9);
  ctx.save();
  ctx.translate(1.6, 1.6);
  ctx.fillStyle = '#7C5224';
  ctx.fill(root);
  ctx.restore();
  const g = ctx.createLinearGradient(0, 0, 0, R * 3.6);
  g.addColorStop(0, '#E9CC88');
  g.addColorStop(0.45, '#F8EBC6');
  g.addColorStop(1, '#E9A79A');
  ctx.fillStyle = g;
  ctx.fill(root);
  ctx.save();
  ctx.clip(root);
  ctx.strokeStyle = 'rgba(150,104,42,0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i < 9; i++) ctx.stroke(ellipse(0, i * R * 0.4 - R * 0.3, R * 1.1, R * 0.34));
  ctx.strokeStyle = 'rgba(176,36,50,0.9)';
  ctx.lineCap = 'round';
  for (const [s, l] of [[-0.42, 2.5], [0.02, 3.1], [0.4, 2.3]]) {
    ctx.beginPath();
    ctx.moveTo(s * R * 0.2, R * 3.5);
    ctx.bezierCurveTo(s * R, R * 3, s * R * 0.4, R * (l - 0.8), s * R * 1.3, R * (l - 1.4));
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fill(ribbon([[-R * 0.62, R * 0.5], [-R * 0.42, R * 1.4], [-R * 0.18, R * 2.4]], [2, 4.4, 1]));
  ctx.restore();
  // a drop of blood hangs at the tip
  ctx.fillStyle = '#A01428';
  ctx.fill(ellipse(R * 0.02, R * 3.72, 2.3, 3.4));
  ctx.save();
  ctx.scale(1, 0.5);
  drawCap(ctx, 0);
  ctx.restore();
}

// ------------------------------------------------------------------ the cheese

const CURD = { dark: '#8F7426', base: '#E3C95E', light: '#FBF1B4' };
const LINT = ['#3E6FB8', '#C04A78', '#3B3B46'];
export const cheeseThread = (light: boolean): string => (light ? CURD.light : CURD.base);

/** A lump from between two toes, with holes and lint from the sock. */
export function drawCheese(ctx: Ctx, r: number, seed: number): void {
  const rng = makeRng(seed);
  const lobes = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 + range(rng, -0.4, 0.4);
    const d = r * range(rng, 0.42, 0.8);
    return { x: Math.cos(a) * d * 0.92, y: Math.sin(a) * d * 1.12, r: r * range(rng, 0.22, 0.42) };
  });
  const heap = (dx: number, dy: number, grow: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(dx, dy, r * 0.68 + grow, r * 0.86 + grow, 0, 0, Math.PI * 2);
    for (const l of lobes) {
      ctx.moveTo(l.x + dx + l.r + grow, l.y + dy);
      ctx.arc(l.x + dx, l.y + dy, Math.max(0.1, l.r + grow), 0, Math.PI * 2);
    }
    ctx.fill();
  };
  heap(r * 0.08, r * 0.14, r * 0.08, CURD.dark);
  heap(0, 0, 0, CURD.base);
  heap(-r * 0.08, -r * 0.1, -r * 0.14, mix(CURD.base, CURD.light, 0.6));
  // holes, like in the shop
  for (let i = 0; i < 5; i++) {
    const [a, d, s] = [range(rng, 0, 6.28), r * range(rng, 0.12, 0.62), r * range(rng, 0.09, 0.19)];
    const [x, y] = [Math.cos(a) * d, Math.sin(a) * d];
    ctx.fillStyle = darken(CURD.base, 0.42);
    ctx.fill(ellipse(x, y, s, s * 0.82));
    ctx.fillStyle = darken(CURD.base, 0.18);
    ctx.fill(ellipse(x + s * 0.16, y + s * 0.26, s * 0.74, s * 0.5));
  }
  // green mould
  for (let i = 0; i < 9; i++) {
    const [a, d] = [range(rng, 0, 1.9) + seed, r * range(rng, 0.45, 0.85)];
    ctx.fillStyle = rgba(i % 3 ? '#6E9A52' : '#3F7268', 0.75);
    ctx.fill(ellipse(Math.cos(a) * d * 0.9, Math.sin(a) * d, r * range(rng, 0.05, 0.13), r * range(rng, 0.04, 0.09), a));
  }
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(0.6, r * 0.075);
  for (let i = 0; i < 3; i++) {
    const [a, b] = [range(rng, 0, 6.28), range(rng, 0.7, 1.4)];
    ctx.strokeStyle = LINT[(i + seed) % 3];
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
    ctx.bezierCurveTo(Math.cos(a + b) * r * 1.2, Math.sin(a + b) * r * 1.1, Math.cos(a - b) * r * 0.6, Math.sin(a - b) * r * 0.8, Math.cos(a + 0.3) * r * 1.35, Math.sin(a + 0.3) * r * 1.3);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill(ellipse(-r * 0.3, -r * 0.42, r * 0.22, r * 0.09, -0.5));
}

/** The smell, going up. t moves it. */
export function drawStink(ctx: Ctx, x: number, y: number, tall: number, t: number, strength = 1): void {
  ctx.lineCap = 'round';
  for (const [w, a] of [[7, 0.22], [3, 0.6]]) {
    ctx.strokeStyle = `rgba(150,196,62,${a * strength})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    for (let i = 0; i <= 16; i++) {
      const k = i / 16;
      const [px0, py] = [x + Math.sin(k * 8 - t * 2.4) * 5.5 * (0.4 + k), y - k * tall];
      if (i) ctx.lineTo(px0, py);
      else ctx.moveTo(px0, py);
    }
    ctx.stroke();
  }
}

/** A fly that found its happiness. Around (0, 0). */
export function drawFly(ctx: Ctx, t: number): void {
  const flap = 0.55 + Math.abs(Math.sin(t * 40)) * 0.45;
  ctx.fillStyle = 'rgba(214,228,238,0.8)';
  for (const side of [-1, 1]) ctx.fill(ellipse(side * 3.6, -1.6, 4.2 * flap, 2.2, side * 0.6));
  ctx.fillStyle = '#26222B';
  ctx.fill(ellipse(0, 0.6, 2.5, 3.8));
  ctx.fill(circle(0, -3.4, 2.1));
  ctx.fillStyle = '#4F8E64';
  ctx.fill(ellipse(-0.6, 0.8, 0.9, 2));
  ctx.fillStyle = '#B3123B';
  ctx.fill(circle(-1.2, -4, 0.95));
  ctx.fill(circle(1.2, -4, 0.95));
}

/** A cheese board with everything from this foot. Somebody made an effort. */
export class CheeseBoard extends HeldUp {
  private shavings: { x: number; y: number; size: number; turn: number; seed: number }[];

  /** Only what really came off lies on it. */
  constructor(
    private lumps: readonly { r: number; seed: number }[],
    private more: { shavings: boolean; extra: FeetKind | null },
    calm: boolean,
  ) {
    super(calm);
    this.shavings = Array.from({ length: 74 }, (_, i) => {
      const k = i / 74;
      // a heap: wide at the bottom
      return { x: -17 + (Math.random() - 0.5) * 34 * (1 - k * 0.85), y: 6 - k * 19 + (Math.random() - 0.5) * 3, size: range(Math.random, 1.9, 3.4), turn: Math.random() * 6.28, seed: Math.floor(Math.random() * 100) };
    });
  }

  /** The piece of nail is long enough for a lump of cheese. */
  private paintNail(ctx: Ctx): void {
    ctx.save();
    ctx.scale(0.28, 0.28);
    drawSplinter(ctx, [0, 44], [0, 1], SPLINTER);
    ctx.restore();
    ctx.translate(0, -3);
    drawCheese(ctx, 5.4, 7);
  }

  /** With a little flag, like at a party. */
  private paintStick(ctx: Ctx): void {
    ctx.strokeStyle = '#E8CF9E';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(0, 13);
    ctx.stroke();
    ctx.fillStyle = '#B3123B';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(9, -14.6);
    ctx.lineTo(0, -11.6);
    ctx.fill();
    ctx.translate(0, -6);
    ctx.scale(0.27, 0.27);
    if (this.more.extra === 'corn') drawPulledCorn(ctx);
  }

  protected paint(ctx: Ctx): void {
    const { t, calm } = this;
    // the board
    const wood = ctx.createLinearGradient(-38, -14, 34, 18);
    wood.addColorStop(0, '#D9A469');
    wood.addColorStop(0.5, '#BF8346');
    wood.addColorStop(1, '#8F5A2B');
    const board = new Path2D();
    board.roundRect(-37, -9, 74, 27, 7);
    ctx.fillStyle = '#6E421D';
    ctx.save();
    ctx.translate(0, 3);
    ctx.fill(board);
    ctx.restore();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = wood;
    ctx.fill(board);
    ctx.save();
    ctx.clip(board);
    ctx.strokeStyle = 'rgba(100,58,22,0.35)';
    ctx.lineWidth = 0.6;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(-38, -5 + i * 4.4);
      ctx.bezierCurveTo(-14, -8 + i * 4.8, 10, -1 + i * 4, 38, -5 + i * 4.6);
      ctx.stroke();
    }
    ctx.restore();
    // hard skin, freshly grated
    if (this.more.shavings) {
      ctx.fillStyle = 'rgba(70,38,12,0.35)';
      ctx.fill(ellipse(-16, 7.5, 18, 4));
      for (const s of this.shavings) {
        ctx.save();
        ctx.translate(s.x, s.y);
        ctx.rotate(s.turn);
        drawFlake(ctx, s.size, s.seed);
        ctx.restore();
      }
    }
    if (this.more.extra === 'blisters') drawHam(ctx);
    // soft cheese in front
    this.lumps.forEach((l, i) => {
      const [x, y] = ([[5, 9], [16, 12], [27, 10], [11, 2], [22, 3]] as Pt[])[i % 5];
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(70,38,12,0.35)';
      ctx.fill(ellipse(0.6, 3.6, 5, 1.8));
      ctx.rotate(i * 1.1);
      drawCheese(ctx, 5, l.seed);
      ctx.restore();
    });
    // the corn on a stick, like an olive. The stick may be a piece of nail
    ctx.save();
    ctx.translate(29, -8);
    ctx.rotate(0.14);
    if (this.more.extra === 'ingrown') this.paintNail(ctx);
    else this.paintStick(ctx);
    ctx.restore();
    for (const [x, tall, k] of [[-22, 17, 0], [-6, 21, 1.4], [13, 18, 2.6]]) {
      ctx.save();
      ctx.scale(0.42, 0.42);
      drawStink(ctx, x / 0.42, -11 / 0.42, tall / 0.42, calm ? k : t * 1.4 + k, 0.9);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(-3 + (calm ? 0 : Math.sin(t * 3.1) * 14), -20 + (calm ? 0 : Math.cos(t * 4.3) * 5));
    ctx.scale(0.72, 0.72);
    drawFly(ctx, calm ? 0 : t);
    ctx.restore();
  }
}

/** Black from walking barefoot. It fades while you rasp. */
export function paintGrime(ctx: Ctx, r: () => number): void {
  const smudge = (x: number, y: number, rx: number, ry: number, a: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(52,40,30,${a})`);
    g.addColorStop(0.6, `rgba(52,40,30,${a * 0.6})`);
    g.addColorStop(1, 'rgba(52,40,30,0)');
    ctx.fillStyle = g;
    ctx.fill(circle(0, 0, rx));
    ctx.restore();
  };
  for (const [x, y, s] of [[146, 74, 27], [198, 60, 15], [234, 67, 14], [267, 83, 13], [297, 108, 12]]) smudge(x, y, s, s * 1.15, 0.6);
  smudge(204, 182, 92, 56, 0.5);
  smudge(204, 436, 60, 60, 0.5);
  smudge(256, 300, 22, 90, 0.42);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [range(r, 124, 280), range(r, 130, 480)];
    ctx.fillStyle = `rgba(40,30,22,${range(r, 0.15, 0.5)})`;
    ctx.fill(ellipse(x, y, range(r, 0.6, 2.4), range(r, 0.5, 1.3), r() * 3));
  }
}
