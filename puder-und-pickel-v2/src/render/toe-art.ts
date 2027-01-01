// What an ingrown nail looks like: thick red skin beside it, the hole, the long piece of nail, and the pliers.

import { blob } from './foot-art';
import { px, ribbon } from './face';
import { circle, clamp, ellipse, lerp, smoothClosed, smoothOpen, type Pt } from './geom';
import { darken, mix, rgba } from '../game/color';

type Ctx = CanvasRenderingContext2D;

/** The swollen skin. thick: 1 full of pus .. 0 flat, beat: -1 .. 1, it throbs */
export function drawFold(ctx: Ctx, [x, y]: Pt, skin: string, thick: number, beat: number): void {
  if (thick <= 0) return;
  const red = mix(skin, '#C4202E', 0.62);
  const k = 1 + beat * 0.025;
  blob(ctx, x + 10, y, 42, 46, '#C4202E', 0.6 * thick);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.14);
  ctx.scale((0.55 + 0.45 * thick) * k, (0.8 + 0.2 * thick) * k);
  const bulge = smoothClosed([[2, -29], [9, -18], [12, 0], [10, 16], [3, 27], [-7, 24], [-13, 8], [-13, -10], [-7, -24]]);
  ctx.save();
  ctx.shadowColor = 'rgba(40,6,10,0.5)';
  ctx.shadowBlur = px(5);
  ctx.shadowOffsetX = px(1.5);
  ctx.shadowOffsetY = px(2);
  ctx.fillStyle = red;
  ctx.fill(bulge);
  ctx.restore();
  ctx.save();
  ctx.clip(bulge);
  blob(ctx, 8, 4, 12, 30, darken(red, 0.5), 0.75);
  blob(ctx, -3, -4, 9, 20, mix(red, '#FFB7A6', 0.55), 0.85);
  // the pus shines through along the nail
  blob(ctx, 5, 1, 7, 20, '#F0DC8A', 0.85 * thick);
  blob(ctx, -5, -12, 3, 7, '#FFFFFF', 0.75, 0.2);
  blob(ctx, -6, 12, 2, 5, '#FFFFFF', 0.45, 0.1);
  ctx.restore();
  ctx.strokeStyle = rgba(darken(red, 0.55), 0.6);
  ctx.lineWidth = 1;
  ctx.stroke(bulge);
  ctx.restore();
}

/** Where the nail comes out. fresh: 1 .. 0 healed */
export function drawWound(ctx: Ctx, [x, y]: Pt, fresh: number): void {
  const slit = ellipse(x + 1, y + 1, 4.6, 8.2, 0.16);
  ctx.save();
  ctx.globalAlpha *= clamp(fresh * 1.4, 0, 1);
  ctx.fillStyle = '#D9A04A';
  ctx.fill(ellipse(x + 1, y + 1, 6.4, 10.4, 0.16));
  ctx.fillStyle = '#9C1626';
  ctx.fill(ellipse(x + 1, y + 1, 5.6, 9.4, 0.16));
  ctx.fillStyle = '#33050C';
  ctx.fill(slit);
  ctx.restore();
}

/** So long is the whole piece. The whole nail of this toe is 46 long. */
export const SPLINTER = 112;

/** How wide the piece is, by how far from its tip. At its end it is a thin thorn. */
function wide(s: number): number {
  if (s < 0.12) return lerp(6.5, 9.5, s / 0.12);
  if (s < 0.6) return lerp(9.5, 8.2, (s - 0.12) / 0.48);
  return lerp(8.2, 1.6, ((s - 0.6) / 0.4) ** 1.4);
}

/** The long piece of nail from its tip back to the hole. dir: from the hole to the tip. long: how much of it you see */
export function drawSplinter(ctx: Ctx, [x, y]: Pt, [dx, dy]: Pt, long: number): void {
  const all = SPLINTER;
  const n = 20;
  /** bent like a claw, always the same way */
  const bow = (s: number): number => Math.sin(Math.min(1, s / all) * Math.PI * 0.9) * 9;
  const end = bow(long);
  const pts = Array.from({ length: n + 1 }, (_, i): Pt => {
    const s = (i / n) * long;
    const off = bow(s) - (long < all ? (end * s) / long : 0);
    return [x - dx * s - dy * off, y - dy * s + dx * off];
  });
  const at = (k: number): number => wide((k * long) / all);
  const widths = pts.map((_, i) => at(i / n));
  const body = ribbon(pts, widths);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.shadowColor = 'rgba(30,10,6,0.55)';
  ctx.shadowBlur = px(5);
  ctx.shadowOffsetX = px(2);
  ctx.shadowOffsetY = px(3.5);
  ctx.fillStyle = '#B98D3C';
  ctx.fill(body);
  ctx.restore();
  // horn: yellow, a little see-through, with ridges along it
  ctx.fillStyle = '#E2C581';
  ctx.fill(ribbon(pts, widths.map((w) => w * 0.72)));
  const line = (off: number, color: string, w: number): void => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke(smoothOpen(pts.map(([a, b], i): Pt => [a - dy * off * widths[i], b + dx * off * widths[i]])));
  };
  line(0.2, 'rgba(122,86,26,0.55)', 0.8);
  line(0.02, 'rgba(122,86,26,0.35)', 0.6);
  line(-0.2, 'rgba(255,250,224,0.95)', 1.3);
  ctx.strokeStyle = 'rgba(92,58,16,0.75)';
  ctx.lineWidth = 0.9;
  ctx.stroke(body);
  // what was deep inside is full of blood and pus
  const wet = pts.flatMap((p, i) => ((i / n) * long) / all > 0.55 ? [{ p, w: widths[i] }] : []);
  if (wet.length > 2) {
    ctx.fillStyle = 'rgba(158,20,36,0.72)';
    ctx.fill(ribbon(wet.map((o) => o.p), wet.map((o, i) => o.w * (0.5 + 0.55 * Math.min(1, i / 4)))));
    for (const [i, { p, w }] of wet.entries()) {
      if (i % 3) continue;
      ctx.fillStyle = '#E8D27C';
      ctx.fill(circle(p[0] + dy * w * 0.3, p[1] - dx * w * 0.3, 1.1 + w * 0.16));
    }
  }
  // the old edge at the tip is black
  ctx.strokeStyle = '#2A1B10';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - dy * 3, y + dx * 3);
  ctx.lineTo(x + dy * 3, y - dx * 3);
  ctx.stroke();
  ctx.restore();
}

/** The pliers hold the tip. dir: the way you pull */
export function drawPliers(ctx: Ctx, [x, y]: Pt, [dx, dy]: Pt, open = 0): void {
  ctx.save();
  ctx.translate(x, y);
  // the handles point to your hand
  ctx.rotate(Math.atan2(-dx, dy));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const steel = ctx.createLinearGradient(-9, 0, 9, 0);
  steel.addColorStop(0, '#F3F6F8');
  steel.addColorStop(0.5, '#B4BDC6');
  steel.addColorStop(1, '#69737D');
  ctx.shadowColor = 'rgba(30,10,6,0.45)';
  ctx.shadowBlur = px(5);
  ctx.shadowOffsetX = px(2);
  ctx.shadowOffsetY = px(3);
  for (const side of [-1, 1] as const) {
    ctx.save();
    ctx.translate(0, 17);
    ctx.rotate(side * (0.03 + open * 0.16));
    ctx.translate(0, -17);
    // the handle with its rubber
    ctx.strokeStyle = '#8D0F2E';
    ctx.lineWidth = 7.4;
    ctx.stroke(smoothOpen([[side * 4, 26], [side * 11, 42], [side * 11.5, 62], [side * 8.5, 84]]));
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#C81E48';
    ctx.lineWidth = 4.6;
    ctx.stroke(smoothOpen([[side * 4 - 0.8, 26], [side * 11 - 0.8, 42], [side * 11.5 - 0.8, 62], [side * 8.5 - 0.8, 84]]));
    ctx.strokeStyle = 'rgba(255,214,224,0.7)';
    ctx.lineWidth = 1.1;
    ctx.stroke(smoothOpen([[side * 4.6 - 2, 30], [side * 10.6 - 2, 44], [side * 11 - 2, 62]]));
    // the jaw
    const jaw = smoothClosed([[side * 0.3, -3.4], [side * 2.6, -2.6], [side * 7.6, 6], [side * 8, 16], [side * 4, 25], [side * -1, 24], [side * 0.6, 8]]);
    ctx.fillStyle = steel;
    ctx.fill(jaw);
    ctx.strokeStyle = 'rgba(52,60,68,0.7)';
    ctx.lineWidth = 0.8;
    ctx.stroke(jaw);
    ctx.restore();
  }
  ctx.fillStyle = '#7B858F';
  ctx.fill(circle(0, 18, 3.4));
  ctx.fillStyle = '#E8EDF1';
  ctx.fill(circle(-0.8, 17.2, 1.3));
  ctx.restore();
}
