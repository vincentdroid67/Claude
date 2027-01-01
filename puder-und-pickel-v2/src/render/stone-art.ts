// What a throat gives away: yellow stones that stink, slime from the tongue, and green air.

import { clamp, ellipse, smoothClosed, type Pt } from './geom';
import { ribbon } from './face';
import { blob } from './foot-art';
import { drawStink } from './foot-dirt';
import { drawLump } from './wax';
import { rgba } from '../game/color';
import { makeRng, range } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

const STONE = { dark: '#8F7B2B', base: '#E4D27A', light: '#FFF8D4', shine: '#FFFFF0', specks: ['#FFFDEB', '#A99A3C', '#C98F3A', '#7F8C34'] };

/** the threads they pull */
export const slimeColor = (bright: boolean): string => (bright ? '#FBF3C0' : '#CFC06A');

/** Around (0, 0). It looks like popcorn. It is not popcorn. */
export const drawStone = (ctx: Ctx, r: number, seed: number): void => drawLump(ctx, r, seed, STONE);

/** The hole a stone sits in. press: 0 .. 1, how hard the swab pushes beside it. sore: 1 .. 0, as long as it bleeds */
export function drawCrypt(ctx: Ctx, s: { x: number; y: number; r: number; seed: number; out: number; gone: boolean }, press: number, sore: number): void {
  const { x, y, r, out, gone } = s;
  blob(ctx, x, y, r * 2, r * 1.9, '#7A0A1C', 0.55);
  if (press) blob(ctx, x, y + r * 0.9, r * (1.3 + press), r * (0.8 + press * 0.7), '#4E0210', 0.35 + press * 0.55);
  // the edge is swollen
  ctx.fillStyle = '#F0939B';
  ctx.fill(ellipse(x - 0.6, y - 0.8, r * 1.12, r * 1.02));
  ctx.fillStyle = '#A62C3C';
  ctx.fill(ellipse(x, y + 0.6, r * 1.04, r * 0.94));
  ctx.fillStyle = '#3A030B';
  ctx.fill(ellipse(x, y + 0.4, r * 0.86, r * 0.76));
  // it comes out with pus
  const pus = gone ? 0.55 * sore : clamp(out * 1.3 + press * 0.2, 0, 1);
  if (!pus) return;
  const rng = makeRng(s.seed + 1);
  ctx.fillStyle = '#D9C97A';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + rng();
    ctx.fill(ellipse(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.76, r * range(rng, 0.16, 0.34) * pus, r * range(rng, 0.14, 0.28) * pus, a));
  }
  ctx.fillStyle = 'rgba(255,253,226,0.9)';
  ctx.fill(ellipse(x - r * 0.5, y + r * 0.62, r * 0.24 * pus, r * 0.1 * pus, -0.3));
  if (!gone) return;
  ctx.fillStyle = `rgba(168,10,28,${0.85 * sore})`;
  ctx.fill(ellipse(x + r * 0.2, y + r * 0.5, r * 0.3, r * 0.16, 0.2));
}

/** It hangs in the middle and swings. tight: 0 .. 1, while she gags. snot: 0 .. 1 */
export function drawUvula(ctx: Ctx, sway: number, tight: number, snot: number): void {
  const end = 220 - tight * 13;
  ctx.save();
  // the further down the more it swings
  const at = (x: number, y: number): Pt => [200 + x + sway * clamp((y - 160) / 60, 0, 1) ** 1.6, y];
  const body = smoothClosed([at(-24, 158), at(-10, 170), at(-8, 188), at(-11.5, end - 17), at(-9, end - 4), at(0, end), at(9, end - 4), at(11.5, end - 17), at(8, 188), at(10, 170), at(24, 158), at(0, 152)]);
  ctx.save();
  ctx.translate(2, 5);
  ctx.fillStyle = 'rgba(40,2,10,0.5)';
  ctx.fill(body);
  ctx.restore();
  const g = ctx.createLinearGradient(0, 152, 0, end);
  g.addColorStop(0, '#D0636F');
  g.addColorStop(0.55, '#DC6E7B');
  g.addColorStop(1, '#F08F98');
  ctx.fillStyle = g;
  ctx.fill(body);
  const [x, y] = at(0, end - 12);
  blob(ctx, x + 5, y + 2, 8, 12, '#8E1C2E', 0.5);
  ctx.fillStyle = 'rgba(255,240,238,0.85)';
  ctx.fill(ellipse(x - 4, y - 3, 1.9, 4.6, 0.15));
  // a drop that does not fall
  ctx.globalAlpha *= snot;
  ctx.fillStyle = 'rgba(206,198,104,0.92)';
  ctx.fill(ribbon([[x - 2, end - 8], [x, end + 2], [x + sway * 0.1, end + 9]], [9, 6, 5]));
  ctx.fillStyle = 'rgba(255,255,236,0.9)';
  ctx.fill(ellipse(x - 1, end + 6, 0.9, 1.7));
  ctx.restore();
}

/** So many puffs, and so many seconds from the tongue to the roof. */
const [PUFFS, RISE] = [7, 5.2];

/** It steams out of the deep. */
export function drawFumes(ctx: Ctx, t: number, strength: number): void {
  for (let i = 0; i < PUFFS; i++) {
    const k = (t / RISE + i / PUFFS) % 1;
    const size = 20 + 34 * k;
    blob(ctx, 200 + Math.sin(i * 2.4) * 46 + Math.sin(t * 1.1 + i) * 7, 318 - k * 200, size, size * 0.8, '#A8D63C', 0.42 * strength * Math.sin(k * Math.PI));
  }
}

/** So many clouds leave her mouth one after the other, and so much of its way each goes in a second. */
const [CLOUDS, AWAY] = [5, 0.2];

/** On the whole face, out of her closed mouth at y. */
export function drawBreath(ctx: Ctx, y: number, t: number): void {
  for (const [turn, tall, dy] of [[1.12, 118, 1], [1.5, 132, 4], [1.86, 104, 7]]) {
    ctx.save();
    ctx.translate(226, y + dy);
    ctx.rotate(turn);
    drawStink(ctx, 0, 0, tall, t + turn * 3, 0.95);
    ctx.restore();
  }
  for (let i = 0; i < CLOUDS; i++) {
    const k = (t * AWAY + (i + 0.4) / CLOUDS) % 1;
    const size = 9 + 30 * k;
    blob(ctx, 224 + k * 128, y + 4 + Math.sin(k * 6 + i * 2) * 9, size * 1.15, size * 0.85, '#8FC236', 0.78 * Math.sin((0.12 + k * 0.88) * Math.PI));
  }
}

/** What hangs on the scraper, around (0, 0). size: 0 .. 1 */
export function drawRoll(ctx: Ctx, size: number): void {
  const k = Math.sqrt(size);
  const rng = makeRng(77);
  const thick = 4 + 13 * k;
  ctx.save();
  ctx.rotate(-0.62);
  const lumps = Array.from({ length: 13 }, (_, i) => ({ x: -24 + i * 4, y: range(rng, -2, 3) * k, r: thick * range(rng, 0.6, 1) * (1 - Math.abs(i - 6) * 0.055) }));
  const pass = (color: string, grow: number, dx: number, dy: number) => {
    ctx.fillStyle = color;
    for (const l of lumps) ctx.fill(ellipse(l.x + dx, l.y + dy, Math.max(0.4, l.r * 0.72 + grow), Math.max(0.4, l.r * 0.62 + grow)));
  };
  // it hangs down in strings
  for (const [x, long] of [[-15, 22], [-2, 34], [13, 26]]) {
    const end = long * k + thick * 0.5;
    ctx.fillStyle = '#C9B860';
    ctx.fill(ribbon([[x, 0], [x + 1.5, end * 0.55], [x + 4, end]], [7 * k + 1, 2.6, 5 * k + 1.2]));
    ctx.fillStyle = 'rgba(255,253,222,0.85)';
    ctx.fill(ellipse(x + 3.2, end - 1.5, 0.8, 1.5 * k));
  }
  pass('#8E7B2E', 1.1, 1, 1.8);
  pass('#D9C873', 0, 0, 0);
  pass('#F3E8AE', -1.6, -1, -1.6);
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = rgba(['#FFFDE6', '#8A7F2C', '#FFF8CC'][i % 3], 0.85);
    ctx.fill(ellipse(range(rng, -24, 24), range(rng, -0.5, 0.5) * thick, range(rng, 0.8, 2.8) * k, range(rng, 0.6, 1.4) * k, range(rng, 0, 3)));
  }
  ctx.restore();
}
