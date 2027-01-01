// A pimple that was squeezed perfectly swells up before it bursts: its skin gets as tight as a balloon.

import { lighten, rgba } from '../game/color';
import { circle, ellipse, smoothOpen, type Pt } from './geom';
import type { GooColor } from './goo';

type Ctx = CanvasRenderingContext2D;

/** Around (x, y). r: how big it is now, k: 0 .. 1 how close it is to bursting, t: seconds, for the trembling */
export function drawTight(ctx: Ctx, x: number, y: number, r: number, k: number, c: GooColor, t: number): void {
  ctx.save();
  ctx.translate(x, y);
  // what is inside shines through the thin skin
  const glow = ctx.createRadialGradient(0, r * 0.1, r * 0.1, 0, 0, r);
  glow.addColorStop(0, rgba(c.light, 0.9 * k));
  glow.addColorStop(0.55, rgba(c.base, 0.75 * k));
  glow.addColorStop(0.9, rgba(c.dark, 0.3 * k));
  glow.addColorStop(1, rgba(c.dark, 0));
  ctx.fillStyle = glow;
  ctx.fill(circle(0, 0, r));
  drawCracks(ctx, r, k, t);
  drawSwirls(ctx, r, k, c, t);
  // light on a balloon
  ctx.fillStyle = `rgba(255,255,255,${0.85 * k})`;
  ctx.fill(ellipse(-r * 0.42, -r * 0.5, r * 0.24, r * 0.1, -0.7));
  ctx.fill(circle(-r * 0.63, -r * 0.24, r * 0.05));
  ctx.strokeStyle = rgba(lighten(c.light, 0.5), 0.5 * k);
  ctx.lineWidth = r * 0.04;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.86, 0.25, 1.25);
  ctx.stroke();
  ctx.restore();
}

/** Veins that are about to tear. */
function drawCracks(ctx: Ctx, r: number, k: number, t: number): void {
  ctx.strokeStyle = rgba('#9A1626', 0.7 * k);
  ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.4;
    const from = r * (0.97 - 0.34 * k - 0.06 * Math.sin(i * 2.3));
    const at = (d: number, turn: number): Pt => [Math.cos(a + turn) * d, Math.sin(a + turn) * d];
    const wobble = Math.sin(t * 30 + i) * 0.02;
    ctx.lineWidth = r * 0.035;
    ctx.stroke(smoothOpen([at(r * 0.99, 0), at((r + from) / 2, 0.09 + wobble), at(from, -0.03)]));
    ctx.lineWidth = r * 0.02;
    ctx.stroke(smoothOpen([at((r + from) / 2, 0.09 + wobble), at(from * 1.02, 0.2)]));
  }
}

/** It boils in there. */
function drawSwirls(ctx: Ctx, r: number, k: number, c: GooColor, t: number): void {
  for (let i = 0; i < 6; i++) {
    const a = i * 1.9 + t * (i % 2 ? 2.6 : -2.1);
    const d = r * (0.18 + 0.08 * i);
    ctx.fillStyle = rgba(i % 2 ? c.dark : lighten(c.light, 0.4), 0.38 * k);
    ctx.fill(ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.9, r * 0.15, r * 0.09, a));
  }
}
