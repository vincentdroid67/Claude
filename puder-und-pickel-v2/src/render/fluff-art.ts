// What grows in a belly button out of old shirts: fluff with things in it, and a thread with a whole sweater on it.

import { circle, ellipse, polygonPath, smoothClosed, smoothOpen, type Pt } from './geom';
import { ribbon } from './face';
import { darken, lighten, mix, rgba } from '../game/color';
import { makeRng, pick, range } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

/** What you find in there. */
export const FINDS = ['knopf', 'keks', 'kaugummi', 'fliege', 'konfetti'] as const;
export type Find = (typeof FINDS)[number];

/** Room around a bit of fluff with radius 1, with all its hairs. */
export const SHAGGY = 1.6;

/** One bit of fluff around (0, 0), like felt. */
export function drawFluff(ctx: Ctx, r: number, seed: number, color: string, find: Find | null): void {
  const rng = makeRng(seed);
  const [dark, bright] = [darken(color, 0.45), lighten(color, 0.38)];
  const hair = (x: number, y: number, a: number, long: number, c: string, w: number, alpha: number) => {
    const bend = range(rng, -0.9, 0.9);
    ctx.strokeStyle = rgba(c, alpha);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * long * 0.6, y + Math.sin(a) * long * 0.6, x + Math.cos(a + bend) * long, y + Math.sin(a + bend) * long);
    ctx.stroke();
  };
  ctx.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const a = (i / 90) * Math.PI * 2 + range(rng, -0.1, 0.1);
    hair(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.62, a, r * range(rng, 0.3, 0.8), pick(rng, [dark, color, bright]), 0.7, 0.7);
  }
  const heaps = Array.from({ length: 15 }, (_, i) => {
    const [a, d] = [(i / 15) * Math.PI * 2 + range(rng, -0.4, 0.4), r * range(rng, 0.25, 0.62)];
    return { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.88, r: r * range(rng, 0.28, 0.44) };
  });
  const pass = (c: string, grow: number, dx: number, dy: number) => {
    ctx.fillStyle = c;
    ctx.fill(ellipse(dx, dy, r * 0.72 + grow, r * 0.64 + grow));
    for (const h of heaps) ctx.fill(circle(h.x + dx, h.y + dy, Math.max(0.5, h.r + grow)));
  };
  pass(dark, 1.2, 1.4, 2.4);
  pass(color, 0, 0, 0);
  pass(mix(color, bright, 0.5), -r * 0.17, -r * 0.1, -r * 0.14);
  for (let i = 0; i < 95; i++) {
    const [a, d] = [rng() * 6.28, Math.sqrt(rng()) * r * 0.82];
    hair(Math.cos(a) * d, Math.sin(a) * d * 0.9, rng() * 6.28, r * range(rng, 0.2, 0.5), i % 2 ? dark : bright, 0.6, range(rng, 0.3, 0.65));
  }
  if (find) {
    ctx.save();
    ctx.rotate(range(rng, -0.5, 0.5));
    FIND_ART[find](ctx);
    ctx.restore();
    // it grew into the fluff
    for (let i = 0; i < 9; i++) hair(range(rng, -11, 11), range(rng, 3, 9), range(rng, -2.4, -0.7), range(rng, 7, 13), pick(rng, [color, bright, dark]), 0.9, 0.9);
  }
  // crumbs and dandruff
  for (let i = 0; i < 12; i++) {
    const [a, d] = [rng() * 6.28, range(rng, 0.45, 0.9) * r];
    ctx.fillStyle = pick(rng, ['#FFF9EC', '#C99A52', '#F3E3B8', '#5A3A1C']);
    ctx.fill(ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.9, range(rng, 0.6, 1.7), range(rng, 0.5, 1.1), a));
  }
}

/** Each of them around (0, 0), about 20 units wide. */
const FIND_ART: Record<Find, (ctx: Ctx) => void> = {
  knopf(ctx) {
    ctx.fillStyle = '#5E0A1E';
    ctx.fill(circle(0.8, 1.2, 10.4));
    ctx.fillStyle = '#C81E4A';
    ctx.fill(circle(0, 0, 10));
    ctx.strokeStyle = '#8C1232';
    ctx.lineWidth = 1.4;
    ctx.stroke(circle(0, 0, 7));
    ctx.fillStyle = '#3A0612';
    for (const [x, y] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) ctx.fill(circle(x, y, 1.3));
    ctx.strokeStyle = '#FFF2DC';
    ctx.lineWidth = 1;
    ctx.stroke(smoothOpen([[-2.4, -2.4], [2.4, 2.4], [8, 9]]));
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill(ellipse(-4.6, -6, 3, 1.4, -0.7));
  },
  keks(ctx) {
    const bite: Pt[] = [[-10, -3], [-5, -10], [4, -10], [10, -4], [9, 3], [5, 4], [3, 8], [-2, 7], [-4, 10], [-9, 6]];
    ctx.fillStyle = '#6E3F14';
    ctx.save();
    ctx.translate(0.9, 1.5);
    ctx.fill(smoothClosed(bite));
    ctx.restore();
    ctx.fillStyle = '#D69A4C';
    ctx.fill(smoothClosed(bite));
    ctx.fillStyle = 'rgba(255,226,160,0.6)';
    ctx.fill(ellipse(-3, -6, 5, 2, -0.3));
    ctx.fillStyle = '#3D1E0C';
    for (const [x, y, s] of [[-5, -2, 2.2], [2, -5, 1.9], [5, 0, 1.6], [-1, 3, 2], [-6, 5, 1.2]]) ctx.fill(ellipse(x, y, s, s * 0.8, x));
  },
  kaugummi(ctx) {
    const blobby: Pt[] = [[-10, 0], [-7, -7], [-1, -6], [4, -9], [10, -4], [8, 2], [10, 7], [3, 8], [-3, 6], [-8, 8]];
    ctx.fillStyle = '#A33A6C';
    ctx.save();
    ctx.translate(0.8, 1.6);
    ctx.fill(smoothClosed(blobby));
    ctx.restore();
    ctx.fillStyle = '#F58DB8';
    ctx.fill(smoothClosed(blobby));
    // teeth were here
    ctx.fillStyle = 'rgba(176,62,114,0.55)';
    for (const [x, y] of [[-5, -2], [0, -2.6], [5, -3], [-3, 3], [3, 3]]) ctx.fill(ellipse(x, y, 1.9, 1.3));
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill(ellipse(4, -6.4, 2.4, 0.9, 0.3));
  },
  fliege(ctx) {
    // on its back, all legs up
    ctx.fillStyle = 'rgba(206,220,232,0.85)';
    for (const side of [-1, 1]) ctx.fill(ellipse(side * 6, 3.4, 6.4, 3, side * 0.5));
    ctx.fillStyle = '#1F2B2A';
    ctx.fill(ellipse(0, 2, 4.6, 7.2));
    ctx.fillStyle = '#3F7F6A';
    ctx.fill(ellipse(-1.2, 3, 1.6, 4.2));
    ctx.fillStyle = '#16191C';
    ctx.fill(circle(0, -6.4, 3.8));
    ctx.fillStyle = '#B3123B';
    for (const side of [-1, 1]) ctx.fill(ellipse(side * 2.3, -7.2, 1.7, 2.1));
    ctx.strokeStyle = '#0E1012';
    ctx.lineWidth = 0.9;
    for (const side of [-1, 1]) for (const [y, up] of [[-2, -5], [1, -3], [4, -1]]) ctx.stroke(smoothOpen([[side * 1.4, y], [side * 5.4, y + up * 0.4], [side * 4, y + up - 2.4]]));
  },
  konfetti(ctx) {
    for (const [x, y, color, turn] of [[-6, -4, '#F2C14E', 0.2], [3, -7, '#3AA6B9', 0.9], [7, 0, '#E0446C', 0.1], [-3, 2, '#7AC74F', 0.6], [3, 5, '#8E63CE', 1.2], [-8, 5, '#F58D4E', 0.4]] as const) {
      ctx.fillStyle = 'rgba(30,14,20,0.45)';
      ctx.fill(ellipse(x + 0.7, y + 1, 3.4, 3, turn));
      ctx.fillStyle = color;
      ctx.fill(ellipse(x, y, 3.4, 3, turn));
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fill(ellipse(x - 1, y - 1, 1.3, 0.8, turn));
    }
  },
};

// ------------------------------------------------------------------ the thread

/** Twisted out of two. */
function strand(ctx: Ctx, way: Path2D, color: string): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [c, w, dash] of [[darken(color, 0.5), 5.2, []], [color, 3.6, []], [lighten(color, 0.45), 1.5, [2.4, 2.8]]] as [string, number, number[]][]) {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.setLineDash(dash);
    ctx.stroke(way);
  }
  ctx.setLineDash([]);
}

/** From the hole to the tweezers, tight. */
export const drawYarn = (ctx: Ctx, from: Pt, to: Pt, color: string, slack: number): void => strand(ctx, smoothOpen([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + slack], to]), color);

/** So many bends has the heap when all of it is out. */
const BENDS = 72;

/** The way the thread lies on her belly, from the hole down. */
export function heapWay(from: Pt, seed: number): Pt[] {
  const r = makeRng(seed);
  const middle: Pt = [from[0] + 6, from[1] + 112];
  const bends = Array.from({ length: BENDS }, (_, i): Pt => {
    const a = i * 2.05 + range(r, -0.35, 0.35);
    const k = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.61));
    return [middle[0] + Math.cos(a) * 74 * k, middle[1] + Math.sin(a) * 25 * k - i * 0.16];
  });
  return [from, [from[0] + 3, from[1] + 40], [from[0] + 9, from[1] + 78], ...bends];
}

/** share: 0 .. 1, so much of it is out. hand: there the tweezers hold it. */
export function drawHeap(ctx: Ctx, way: readonly Pt[], share: number, color: string, hand: Pt | null): void {
  const n = Math.max(2, Math.round(3 + (way.length - 3) * share));
  if (hand) {
    const low = way[Math.min(n, way.length) - 1];
    strand(ctx, smoothOpen([hand, [(hand[0] + low[0]) / 2, Math.max(hand[1], low[1]) + 14], low]), color);
  }
  ctx.save();
  ctx.translate(2, 4);
  ctx.strokeStyle = 'rgba(40,12,10,0.3)';
  ctx.lineWidth = 6;
  const pts = way.slice(hand ? 3 : 0, n) as Pt[];
  if (pts.length < 2) return ctx.restore();
  ctx.stroke(smoothOpen(pts));
  ctx.restore();
  // what came later lies on top
  for (let i = 0; i < pts.length - 1; i += 9) strand(ctx, smoothOpen(pts.slice(i, i + 10)), color);
}

/** As big as a hand, with everything a sweater needs. It hangs at its collar, at (0, 0). */
export function drawSweater(ctx: Ctx, color: string): void {
  const [dark, bright] = [darken(color, 0.42), lighten(color, 0.3)];
  const body: Pt[] = [[-10, 0], [-22, 4], [-25, 20], [-24, 52], [24, 52], [25, 20], [22, 4], [10, 0]];
  const sleeve = (side: number): Path2D => smoothClosed([[side * 18, 2], [side * 28, 10], [side * 41, 38], [side * 31, 43], [side * 22, 26]], 0.7);
  const cloth = polygonPath(body);
  ctx.save();
  ctx.translate(1.5, 3);
  ctx.fillStyle = 'rgba(30,8,10,0.4)';
  for (const p of [cloth, sleeve(-1), sleeve(1)]) ctx.fill(p);
  ctx.restore();
  for (const side of [-1, 1]) {
    const arm = sleeve(side);
    ctx.fillStyle = mix(color, dark, side > 0 ? 0.35 : 0.12);
    ctx.fill(arm);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 1;
    ctx.stroke(arm);
    ctx.fillStyle = dark;
    ctx.fill(ribbon([[side * 30, 44], [side * 42, 38]], [5.4, 5.4]));
  }
  ctx.fillStyle = color;
  ctx.fill(cloth);
  ctx.save();
  ctx.clip(cloth);
  // every stitch is a small v
  ctx.lineWidth = 0.9;
  for (let y = 6; y < 47; y += 4.2)
    for (let x = -24; x < 25; x += 4.6) {
      const white = y > 17 && y < 29 && Math.abs(((x + 60) % 18.4) - 9.2) < Math.abs(y - 17);
      ctx.strokeStyle = white ? '#FFF6E4' : bright;
      ctx.lineWidth = white ? 1.7 : 0.9;
      ctx.beginPath();
      ctx.moveTo(x - 1.8, y - 1.6);
      ctx.lineTo(x, y + 1.2);
      ctx.lineTo(x + 1.8, y - 1.6);
      ctx.stroke();
    }
  ctx.fillStyle = dark;
  ctx.fillRect(-26, 46, 52, 7);
  ctx.strokeStyle = bright;
  ctx.lineWidth = 0.8;
  for (let x = -24; x < 26; x += 3.2) {
    ctx.beginPath();
    ctx.moveTo(x, 46);
    ctx.lineTo(x, 53);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = darken(color, 0.65);
  ctx.fill(ellipse(0, 1.5, 9.5, 4));
  ctx.strokeStyle = bright;
  ctx.lineWidth = 2.6;
  ctx.stroke(ellipse(0, 1.5, 9.5, 4));
  ctx.strokeStyle = dark;
  ctx.lineWidth = 0.9;
  ctx.stroke(cloth);
}
