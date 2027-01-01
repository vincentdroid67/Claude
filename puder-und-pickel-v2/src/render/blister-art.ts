// What blisters look like: full, half empty, and the dead skin in your fingers.

import { blob } from './foot-art';
import { px } from './face';
import { circle, clamp, ellipse, lerp, polygonPath, smoothClosed, smoothOpen, type Pt } from './geom';
import { GOO_COLORS, type GooKind } from './goo';
import { darken, lighten, mix, rgba } from '../game/color';
import type { Bag } from './blisters';

type Ctx = CanvasRenderingContext2D;

/** Water that runs down the skin. */
export interface Stream {
  at: Pt;
  kind: GooKind;
  len: number;
  max: number;
  w: number;
  /** 1 wet .. 0 dry */
  left: number;
  seed: number;
  /** where it comes from */
  bag: Bag;
}

const WET = '#F7E9D2';

/** What shines through the skin of the bag. */
const inside = (kind: GooKind): { top: string; deep: string } => (kind === 'blood' ? { top: '#7E1230', deep: '#3A0616' } : { top: '#F6E2A6', deep: '#CF9440' });

const shapeOf = (b: Bag): Path2D => polygonPath([...b.outline]);

/** wave: how far it wobbles right now, -1 .. 1 */
export function drawBag(ctx: Ctx, b: Bag, skin: string, wave: number): void {
  const { x, y, r, water } = b;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1 + wave * 0.045, 1 - wave * 0.045);
  ctx.translate(-x, -y);
  // sore all around
  blob(ctx, x, y + r * 0.1, r * 1.75, r * 1.6, '#B01C28', 0.75);
  blob(ctx, x + r * 0.2, y + r * 0.34, r * 1.25, r * 1.1, '#3C0A0E', 0.5 * water);
  const shape = shapeOf(b);
  const dead = mix(lighten(skin, 0.45), WET, 0.6);
  ctx.save();
  ctx.clip(shape);
  // what is under the empty skin: pink, and always wet
  ctx.fillStyle = mix(dead, '#E58A7C', 0.34);
  ctx.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
  paintWater(ctx, b);
  paintSkin(ctx, b, dead);
  ctx.restore();
  paintRim(ctx, b, shape, dead);
  for (const hole of b.holes) drawHole(ctx, hole, b);
  ctx.restore();
}

/** The water stands in it like in a glass, and the level sinks. */
function paintWater(ctx: Ctx, { x, y, r, water, kind, seed }: Bag): void {
  if (!water) return;
  const { top, deep } = inside(kind);
  const level = y + r - 2 * r * water;
  const g = ctx.createLinearGradient(0, y - r, 0, y + r);
  g.addColorStop(0, rgba(lighten(top, 0.35), 0.9));
  g.addColorStop(0.45, rgba(top, 0.95));
  g.addColorStop(1, rgba(deep, 0.98));
  ctx.fillStyle = g;
  const tilt = Math.sin(seed) * r * 0.08;
  const wet = new Path2D();
  wet.moveTo(x - r * 1.3, level - tilt);
  wet.quadraticCurveTo(x, level + r * 0.12, x + r * 1.3, level + tilt);
  wet.lineTo(x + r * 1.3, y + r * 1.4);
  wet.lineTo(x - r * 1.3, y + r * 1.4);
  wet.closePath();
  ctx.fill(wet);
  if (water < 0.97) {
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 0.9;
    ctx.stroke(wet);
  }
  // it is round: darker at the edge, and something floats in it
  const ball = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.2, x, y, r * 1.1);
  ball.addColorStop(0, 'rgba(255,255,255,0.28)');
  ball.addColorStop(0.55, 'rgba(255,255,255,0)');
  ball.addColorStop(1, rgba(darken(deep, 0.35), 0.5 * water));
  ctx.fillStyle = ball;
  ctx.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
  for (let i = 0; i < 7; i++) {
    const a = seed * 3 + i * 2.1;
    const at: Pt = [x + Math.cos(a) * r * 0.6, y + Math.abs(Math.sin(a * 1.7)) * r * 0.7];
    if (at[1] < level + 3) continue;
    ctx.fillStyle = kind === 'blood' ? 'rgba(24,2,10,0.6)' : 'rgba(255,250,226,0.65)';
    ctx.fill(ellipse(...at, r * 0.05, r * 0.025, a));
  }
}

/** The less water, the more folds. */
function paintSkin(ctx: Ctx, { x, y, r, water, seed }: Bag, dead: string): void {
  const loose = 1 - water;
  ctx.fillStyle = rgba(dead, 0.12 + 0.62 * loose);
  ctx.fillRect(x - r * 1.3, y - r * 1.3, r * 2.6, r * 2.6);
  if (loose < 0.08) return;
  ctx.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const k = (i - 5) / 5;
    const bow = Math.sin(seed + i * 2.3);
    const pts: Pt[] = [
      [x - r * (0.95 - Math.abs(k) * 0.35), y + r * (k * 0.9 + 0.06 * bow)],
      [x - r * 0.35, y + r * (k * 0.74 + 0.14 * bow)],
      [x + r * 0.2, y + r * (k * 0.82 - 0.15 * bow)],
      [x + r * (0.92 - Math.abs(k) * 0.4), y + r * (k * 0.86 + 0.08 * bow)],
    ];
    ctx.strokeStyle = `rgba(150,74,58,${0.44 * loose})`;
    ctx.lineWidth = r * 0.055;
    ctx.stroke(smoothOpen(pts));
    ctx.strokeStyle = `rgba(255,252,244,${0.85 * loose})`;
    ctx.lineWidth = r * 0.04;
    ctx.stroke(smoothOpen(pts.map(([a, b]): Pt => [a, b - r * 0.05])));
  }
}

/** The edge, and the light on tight wet skin. */
function paintRim(ctx: Ctx, { x, y, r, water, kind }: Bag, shape: Path2D, dead: string): void {
  ctx.strokeStyle = rgba(darken(inside(kind).deep, 0.3), 0.55);
  ctx.lineWidth = 1.5;
  ctx.stroke(shape);
  ctx.strokeStyle = rgba(lighten(dead, 0.5), 0.8);
  ctx.lineWidth = 0.7;
  ctx.stroke(shape);
  const shine = 0.35 + 0.65 * water;
  ctx.fillStyle = `rgba(255,255,255,${0.95 * shine})`;
  ctx.fill(ellipse(x - r * 0.42, y - r * 0.46, r * 0.25, r * 0.13, -0.7));
  ctx.fill(circle(x - r * 0.64, y - r * 0.12, r * 0.05));
  ctx.strokeStyle = `rgba(255,255,255,${0.55 * shine})`;
  ctx.lineWidth = r * 0.05;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(x, y, r * 0.78, 0.3, 1.35);
  ctx.stroke();
}

function drawHole(ctx: Ctx, [x, y]: Pt, { water, kind }: Bag): void {
  ctx.fillStyle = 'rgba(70,10,14,0.9)';
  ctx.fill(circle(x, y, 1.5));
  if (!water) return;
  const c = GOO_COLORS[kind];
  ctx.strokeStyle = rgba(c.light, 0.9);
  ctx.lineWidth = 0.8;
  ctx.stroke(circle(x, y, 2.6));
}

/** Water, or blood, that runs over the skin. Under the drop it is darker, on it there is light. */
export function drawStreams(ctx: Ctx, streams: readonly Stream[]): void {
  ctx.lineCap = 'round';
  for (const { at: [x, y], kind, len, w, left, seed } of streams) {
    const c = GOO_COLORS[kind];
    const blood = kind === 'blood';
    const path: Pt[] = Array.from({ length: 6 }, (_, i): Pt => [x + Math.sin(seed + i * 1.3) * 2.4 * Math.min(1, i), y + (len * i) / 5]);
    const end = path[path.length - 1];
    ctx.save();
    ctx.globalAlpha *= clamp(left, 0, 1);
    for (const [color, width, dx] of [[blood ? c.dark : 'rgba(96,40,24,0.35)', w * 1.5, 0.5], [blood ? c.base : 'rgba(248,240,214,0.62)', w, 0], ['rgba(255,255,255,0.85)', w * 0.28, -w * 0.22]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.stroke(smoothOpen(path.map(([a, b]): Pt => [a + dx, b])));
    }
    ctx.fillStyle = blood ? c.base : 'rgba(250,243,220,0.85)';
    ctx.fill(ellipse(end[0], end[1] + w * 0.3, w * 0.95, w * 1.25));
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill(circle(end[0] - w * 0.3, end[1], w * 0.25));
    ctx.restore();
  }
}

/** Under it: pink, wet and sore. fresh: 1 just now .. 0 healed */
export function drawRaw(ctx: Ctx, b: Bag, fresh: number): void {
  const { x, y, r, seed } = b;
  const shape = shapeOf(b);
  ctx.save();
  ctx.globalAlpha *= clamp(fresh * 1.5, 0, 1);
  blob(ctx, x, y, r * 1.5, r * 1.4, '#C22A32', 0.6);
  const g = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r * 1.08);
  g.addColorStop(0, '#F59A90');
  g.addColorStop(0.65, '#E2665F');
  g.addColorStop(1, '#B42F36');
  ctx.fillStyle = g;
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  for (let i = 0; i < 26; i++) {
    const a = seed + i * 2.4;
    const d = r * Math.sqrt((i + 0.5) / 26);
    ctx.fillStyle = i % 3 ? 'rgba(168,24,34,0.5)' : 'rgba(255,214,206,0.6)';
    ctx.fill(circle(x + Math.cos(a) * d, y + Math.sin(a) * d, r * (i % 3 ? 0.03 : 0.022)));
  }
  // wet
  blob(ctx, x - r * 0.34, y - r * 0.4, r * 0.5, r * 0.3, '#FFFFFF', 0.6, -0.5);
  blob(ctx, x + r * 0.36, y + r * 0.42, r * 0.34, r * 0.18, '#FFFFFF', 0.4, -0.5);
  ctx.restore();
  // a torn edge of old skin stays
  ctx.strokeStyle = 'rgba(255,240,222,0.9)';
  ctx.lineWidth = 1.3;
  ctx.lineJoin = 'round';
  const edge = b.outline.flatMap(([a, c], i): Pt[] => [[a, c], [lerp(x, a, 1 - 0.05 * (1 + Math.sin(seed + i * 4.1))), lerp(y, c, 1 - 0.05 * (1 + Math.sin(seed + i * 4.1)))]]);
  ctx.stroke(polygonPath(edge));
  ctx.restore();
}

/** The back of the dead skin: thin, wet and pink. */
export function drawDeadSkin(ctx: Ctx, b: Bag, shade: CanvasGradient): void {
  const { x, y, r, seed, kind } = b;
  const shape = shapeOf(b);
  const tone = kind === 'blood' ? '#D98C86' : '#F3CDB4';
  ctx.save();
  ctx.shadowColor = 'rgba(60,10,10,0.45)';
  ctx.shadowBlur = px(7);
  ctx.shadowOffsetY = px(4);
  ctx.fillStyle = rgba(tone, 0.86);
  ctx.fill(shape);
  ctx.restore();
  ctx.save();
  ctx.clip(shape);
  ctx.lineCap = 'round';
  // veins and folds
  for (let i = 0; i < 9; i++) {
    const a = seed + i * 0.7;
    const [cx, cy] = [Math.cos(a), Math.sin(a)];
    ctx.strokeStyle = i % 2 ? 'rgba(196,64,60,0.45)' : 'rgba(255,255,250,0.75)';
    ctx.lineWidth = r * (i % 2 ? 0.03 : 0.05);
    ctx.stroke(smoothOpen([[x - cx * r, y - cy * r], [x - cx * r * 0.2 + cy * r * 0.2, y - cy * r * 0.3], [x + cx * r * 0.5, y + cy * r * 0.5 + cx * r * 0.2], [x + cx * r, y + cy * r]]));
  }
  for (let i = 0; i < 12; i++) {
    const a = seed * 2 + i * 1.9;
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill(circle(x + Math.cos(a) * r * 0.66, y + Math.sin(a * 1.3) * r * 0.66, r * 0.035));
  }
  ctx.restore();
  ctx.fillStyle = shade;
  ctx.fill(shape);
  ctx.strokeStyle = 'rgba(255,250,238,0.95)';
  ctx.lineWidth = 1.2;
  ctx.stroke(shape);
}

/** Three slices of it on the cheese board. It looks like ham. */
export function drawHam(ctx: Ctx): void {
  for (const [i, [x, y, turn]] of ([[6, -2.5, -0.25], [26, -3, 0.3], [16, -4.5, 0.05]] as const).entries()) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    const slice = smoothClosed([[-9, 1], [-7, -4.6], [-1, -6], [6, -5], [9.4, 0], [7, 4.2], [0, 5.2], [-6, 4.4]]);
    ctx.fillStyle = 'rgba(70,38,12,0.35)';
    ctx.fill(ellipse(0.8, 3.4, 9, 4));
    ctx.fillStyle = i === 1 ? '#C9696A' : '#EDB19F';
    ctx.fill(slice);
    ctx.save();
    ctx.clip(slice);
    ctx.lineCap = 'round';
    for (let k = -2; k <= 2; k++) {
      ctx.strokeStyle = k % 2 ? 'rgba(178,58,58,0.5)' : 'rgba(255,250,240,0.8)';
      ctx.lineWidth = k % 2 ? 0.5 : 0.9;
      ctx.stroke(smoothOpen([[-10, k * 2.1], [-3, k * 2.4 + 1], [3, k * 1.8 - 1], [10, k * 2.2]]));
    }
    ctx.restore();
    ctx.strokeStyle = '#FFF3E0';
    ctx.lineWidth = 0.9;
    ctx.stroke(slice);
    ctx.restore();
  }
}
