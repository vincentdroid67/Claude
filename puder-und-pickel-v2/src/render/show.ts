// The stage for a contest: a heavy curtain, two lamps and a floor of boards. In the colours of the place.

import { darken, lighten, rgba } from '../game/color';
import { makeRng, range } from '../game/rng';
import { SHAPES, type StarShape } from '../data/star-shapes';

type Ctx = CanvasRenderingContext2D;

export interface Show {
  curtain: readonly [cloth: string, fringe: string];
  /** sewn onto the middle of it */
  star: StarShape;
}

/** Where the boards begin (share of the height). */
const FLOOR = 0.9;

/** Cloth that hangs down: every fold is light on one side and dark on the other. */
function folds(ctx: Ctx, x0: number, x1: number, y0: number, y1: number, cloth: string, wide: number, seed: number): void {
  const r = makeRng(seed);
  for (let x = x0; x < x1; ) {
    const fold = wide * range(r, 0.75, 1.3);
    const g = ctx.createLinearGradient(x, 0, x + fold, 0);
    g.addColorStop(0, darken(cloth, 0.52));
    g.addColorStop(0.3, cloth);
    g.addColorStop(0.46, lighten(cloth, 0.16));
    g.addColorStop(0.68, darken(cloth, 0.12));
    g.addColorStop(1, darken(cloth, 0.55));
    ctx.fillStyle = g;
    ctx.fillRect(x, y0, Math.min(fold, x1 - x) + 0.5, y1 - y0);
    x += fold;
  }
}

function boards(ctx: Ctx, w: number, h: number): void {
  const top = h * FLOOR;
  const g = ctx.createLinearGradient(0, top, 0, h);
  g.addColorStop(0, '#6E4426');
  g.addColorStop(1, '#A8713F');
  ctx.fillStyle = g;
  ctx.fillRect(0, top, w, h - top);
  ctx.strokeStyle = 'rgba(40,20,10,0.5)';
  ctx.lineWidth = Math.max(1, w * 0.004);
  ctx.beginPath();
  for (let i = -6; i <= 6; i++) {
    ctx.moveTo(w * (0.5 + i * 0.1), top);
    ctx.lineTo(w * (0.5 + i * 0.16), h);
  }
  ctx.stroke();
  // the shadow of the curtain
  const s = ctx.createLinearGradient(0, top, 0, top + (h - top) * 0.6);
  s.addColorStop(0, 'rgba(20,8,8,0.6)');
  s.addColorStop(1, 'rgba(20,8,8,0)');
  ctx.fillStyle = s;
  ctx.fillRect(0, top, w, h - top);
}

/** The short piece along the top: it hangs in arches and has a fringe. */
function valance(ctx: Ctx, w: number, h: number, { curtain: [cloth, fringe], star }: Show): void {
  const n = 3;
  const span = w / n;
  const [high, deep] = [h * 0.07, h * 0.075];
  const arch = (i: number): Path2D => {
    const p = new Path2D();
    p.moveTo(i * span, 0);
    p.lineTo(i * span, high);
    p.quadraticCurveTo((i + 0.5) * span, high + deep * 2, (i + 1) * span, high);
    p.lineTo((i + 1) * span, 0);
    return p;
  };
  for (let i = 0; i < n; i++) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = h * 0.03;
    ctx.shadowOffsetY = h * 0.012;
    ctx.fillStyle = cloth;
    ctx.fill(arch(i));
    ctx.restore();
    ctx.save();
    ctx.clip(arch(i));
    const g = ctx.createLinearGradient(0, 0, 0, high + deep);
    g.addColorStop(0, darken(cloth, 0.45));
    g.addColorStop(1, lighten(cloth, 0.08));
    ctx.fillStyle = g;
    ctx.fillRect(i * span, 0, span, high + deep);
    ctx.strokeStyle = rgba(darken(cloth, 0.6), 0.5);
    ctx.lineWidth = Math.max(1, w * 0.007);
    for (let k = 1; k < 4; k++) {
      ctx.beginPath();
      ctx.moveTo(i * span, high * (1 - k * 0.3));
      ctx.quadraticCurveTo((i + 0.5) * span, high * (1 - k * 0.3) + deep * 2 * (1 - k * 0.2), (i + 1) * span, high * (1 - k * 0.3));
      ctx.stroke();
    }
    ctx.restore();
    // the fringe
    ctx.strokeStyle = fringe;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(1.2, w * 0.007);
    ctx.beginPath();
    for (let k = 0; k <= 22; k++) {
      const t = k / 22;
      const [x, y] = [(i + t) * span, high + deep * 4 * t * (1 - t)];
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + h * 0.022);
    }
    ctx.stroke();
    ctx.lineWidth = Math.max(1.6, w * 0.011);
    ctx.beginPath();
    ctx.moveTo(i * span, high);
    ctx.quadraticCurveTo((i + 0.5) * span, high + deep * 2, (i + 1) * span, high);
    ctx.stroke();
  }
  const k = (h * 0.085) / 24;
  ctx.save();
  ctx.translate(w / 2 - 12 * k, h * 0.034);
  ctx.scale(k, k);
  const badge = new Path2D(SHAPES[star].path);
  ctx.fillStyle = fringe;
  ctx.fill(badge);
  ctx.strokeStyle = darken(cloth, 0.5);
  ctx.lineWidth = 1.1;
  ctx.stroke(badge);
  ctx.restore();
}

/** A lamp in each corner. Both shine on the middle. */
function lamps(ctx: Ctx, w: number, h: number): void {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const side of [-1, 1]) {
    const [x, y] = [w * (0.5 + side * 0.44), h * 0.13];
    const g = ctx.createRadialGradient(x, y, 0, x, y, h * 0.85);
    g.addColorStop(0, 'rgba(255,228,170,0.34)');
    g.addColorStop(1, 'rgba(255,228,170,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.02, y);
    ctx.lineTo(x + w * 0.02, y);
    ctx.lineTo(w * (0.5 - side * 0.42), h);
    ctx.lineTo(w * (0.5 + side * 0.22), h);
    ctx.fill();
  }
  const spot = ctx.createRadialGradient(w / 2, h * 0.5, 0, w / 2, h * 0.5, Math.max(w * 0.55, h * 0.4));
  spot.addColorStop(0, 'rgba(255,226,172,0.34)');
  spot.addColorStop(0.75, 'rgba(255,226,172,0.14)');
  spot.addColorStop(1, 'rgba(255,226,172,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(w * (0.5 + side * 0.44), h * 0.13);
    ctx.rotate(side * 0.6);
    const u = Math.min(w, h) * 0.034;
    ctx.fillStyle = '#2A2228';
    ctx.beginPath();
    ctx.roundRect(-u, -u * 2.1, u * 2, u * 2.4, u * 0.4);
    ctx.fill();
    ctx.fillStyle = '#FFF4D2';
    ctx.beginPath();
    ctx.ellipse(0, u * 0.3, u * 0.95, u * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

export function drawShow(ctx: Ctx, w: number, h: number, show: Show): void {
  const [cloth, fringe] = show.curtain;
  const wide = Math.min(w, h) * 0.13;
  folds(ctx, 0, w, 0, h * FLOOR, darken(cloth, 0.12), wide, 5);
  boards(ctx, w, h);
  // in front of it at both sides: the open half, tied with a cord
  for (const side of [-1, 1]) {
    ctx.save();
    if (side > 0) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    const drape = new Path2D();
    drape.moveTo(0, 0);
    drape.lineTo(w * 0.24, 0);
    drape.quadraticCurveTo(w * 0.21, h * 0.42, w * 0.055, h * 0.6);
    drape.quadraticCurveTo(w * 0.12, h * 0.78, w * 0.13, h);
    drape.lineTo(0, h);
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = w * 0.05;
    ctx.fillStyle = cloth;
    ctx.fill(drape);
    ctx.shadowColor = 'transparent';
    ctx.clip(drape);
    folds(ctx, 0, w * 0.26, 0, h, cloth, wide * 0.62, 8);
    ctx.strokeStyle = fringe;
    ctx.lineWidth = Math.max(3, w * 0.018);
    ctx.beginPath();
    ctx.moveTo(-2, h * 0.585);
    ctx.quadraticCurveTo(w * 0.03, h * 0.625, w * 0.07, h * 0.595);
    ctx.stroke();
    ctx.restore();
  }
  valance(ctx, w, h, show);
  lamps(ctx, w, h);
}
