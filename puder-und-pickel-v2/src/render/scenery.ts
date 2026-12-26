// Small helpers for the pictures of the other places.

import { mix, rgba } from '../game/color';
import { NIGHT_BLUE } from './window';

type Ctx = CanvasRenderingContext2D;

/** The same colour at night. */
export const at = (night: boolean, color: string, k = 0.58): string => (night ? mix(color, NIGHT_BLUE, k) : color);

export function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

export function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

export function shade(ctx: Ctx, y0: number, y1: number, stops: readonly (readonly [number, string])[], w: number): void {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, w, y1 - y0 + 1);
}

export function cloud(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [dx, dy, r] of [[-1.5, 0.12, 0.5], [-0.8, -0.2, 0.72], [0.1, -0.42, 0.9], [0.95, -0.12, 0.66], [1.6, 0.16, 0.44]]) {
    ctx.moveTo(x + dx * s + r * s, y + dy * s);
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
  }
  ctx.rect(x - 1.6 * s, y + 0.1 * s, 3.3 * s, 0.5 * s);
  ctx.fill();
}
