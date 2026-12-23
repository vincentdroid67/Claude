// A runny nose: snot that runs to the lip, a bubble that grows with every breath,
// and a booger on a long slimy string. (x, y) is always the nostril it hangs in.

import { rgba } from '../game/color';
import { circle, ellipse, lerp, smoothOpen, type Pt } from './geom';
import { GOO_COLORS } from './goo';
import { ribbon } from './face';

const SNOT = GOO_COLORS.rotz;
const CRUST = ['#6B5A22', '#8A7A2C', '#57481C', '#9C9138'];

/** A dry, lumpy booger. */
function lump(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number): void {
  const blobs = (k: number, dx: number, dy: number) => {
    for (let i = 0; i < 6; i++) {
      const a = turn + i * 1.13;
      const d = i ? r * 0.62 : 0;
      ctx.fill(circle(x + Math.cos(a) * d + dx, y + Math.sin(a) * d * 0.9 + dy, r * (i ? 0.42 + 0.16 * Math.sin(i * 2.7 + turn) : 0.7) * k));
    }
  };
  ctx.fillStyle = '#3B3110';
  blobs(1.16, r * 0.05, r * 0.1);
  for (let i = 0; i < 6; i++) {
    const a = turn + i * 1.13;
    const d = i ? r * 0.62 : 0;
    ctx.fillStyle = CRUST[i % CRUST.length];
    ctx.fill(circle(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9, r * (i ? 0.42 + 0.16 * Math.sin(i * 2.7 + turn) : 0.7)));
  }
  ctx.fillStyle = rgba('#D8CF7A', 0.8);
  for (let i = 0; i < 3; i++) ctx.fill(circle(x + Math.cos(turn + i * 2.1) * r * 0.45 - r * 0.1, y + Math.sin(turn + i * 2.1) * r * 0.4 - r * 0.18, r * 0.11));
}

/** Snot between the nose and the lip. It is sniffed up a little, then it runs again. */
function drawRunny(ctx: CanvasRenderingContext2D, x: number, y: number, side: number, down: number, t: number): void {
  const len = down * (0.86 + 0.14 * Math.sin(t * 1.9));
  const pts: Pt[] = [0, 0.16, 0.34, 0.5, 0.68, 0.84, 1].map((k) => [x + side * (0.4 + Math.sin(k * 5.2) * 1.1), y + k * len]);
  const widths = [3.4, 4.2, 2.7, 3.7, 2.4, 3, 3.6];
  const [ex, ey] = pts[6];
  const shape = (dx: number, dy: number, k: number, color: string) => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = color;
    ctx.fill(ribbon(pts, widths.map((w) => w * k)));
    ctx.fill(ellipse(ex, ey, 2.7 * k, 3.3 * k));
    ctx.restore();
  };
  shape(0.35, 0.5, 1.14, SNOT.dark);
  shape(0, 0, 1, SNOT.base);
  shape(-0.35, -0.3, 0.5, rgba(SNOT.light, 0.45));
  ctx.fillStyle = rgba('#7C7A2E', 0.7);
  for (const i of [1, 3, 5]) ctx.fill(ellipse(pts[i][0] + 0.7, pts[i][1] + 0.6, 0.7, 0.45, i));
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fill(ellipse(ex - 1, ey - 1, 0.95, 0.5, -0.6));
  for (const i of [1, 3]) ctx.fill(ellipse(pts[i][0] - 1, pts[i][1] - 0.6, 0.4, 0.95, 0.1));
}

/** A bubble in the other nostril. */
function drawBubble(ctx: CanvasRenderingContext2D, x: number, y: number, side: number, t: number): void {
  const breath = 0.5 - 0.5 * Math.cos((t * Math.PI * 2) / 3.4);
  const r = 1.4 + 5.6 * breath ** 1.4;
  const cx = x + side * r * 0.35;
  const cy = y + r * 0.72;
  const g = ctx.createRadialGradient(cx - r * 0.25, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, rgba(SNOT.light, 0.25));
  g.addColorStop(0.75, rgba(SNOT.base, 0.4));
  g.addColorStop(1, rgba(SNOT.dark, 0.75));
  ctx.fillStyle = g;
  ctx.fill(circle(cx, cy, r));
  ctx.strokeStyle = rgba(SNOT.dark, 0.8);
  ctx.lineWidth = 0.45;
  ctx.stroke(circle(cx, cy, r));
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill(ellipse(cx - r * 0.38, cy - r * 0.42, r * 0.24, r * 0.13, -0.7));
  ctx.fill(circle(cx + r * 0.42, cy + r * 0.38, r * 0.07));
}

/** Before anybody touches it. `down`: how far it is to the lip, `side`: -1 left nostril, 1 right one. */
export function drawRunnyNose(ctx: CanvasRenderingContext2D, x: number, y: number, side: number, down: number, t: number, bubble: boolean): void {
  drawRunny(ctx, x, y, side, down, t);
  if (bubble) drawBubble(ctx, x - side * Math.abs(x - 200) * 2, y - 0.4, -side, t);
  drawCrust(ctx, x, y, side);
}

/** What sits in the nostril: you see the end of a much bigger one. */
function drawCrust(ctx: CanvasRenderingContext2D, x: number, y: number, side: number): void {
  lump(ctx, x + side * 0.3, y + 1, 2.5, 0.7);
  ctx.strokeStyle = '#2B1E18';
  ctx.lineWidth = 0.4;
  ctx.lineCap = 'round';
  for (const [dx, dy] of [[-2.2, 3.6], [0.4, 4.8], [2.4, 3]]) ctx.stroke(smoothOpen([[x + dx * 0.4, y], [x + dx * 0.8, y + dy * 0.6], [x + dx, y + dy]]));
}

/** points along the string */
const N = 24;

/** The string from the nostril to `tip`. `free`: how long it is by itself, `tense` 0..1: nearly too much. */
export function drawString(ctx: CanvasRenderingContext2D, x: number, y: number, tip: Pt, free: number, tense: number, t: number): void {
  const [tx, ty] = tip;
  const d = Math.hypot(tx - x, ty - y);
  const slack = Math.sqrt(Math.max(0, free * free - d * d)) * 0.42;
  const line = (sag: number, off: number): Pt[] =>
    Array.from({ length: N + 1 }, (_, i): Pt => {
      const k = i / N;
      const belly = Math.sin(k * Math.PI);
      return [lerp(x, tx, k) + belly * off, lerp(y, ty, k) + belly * (slack + sag + Math.sin(t * 5 + k * 6) * 0.35)];
    });
  // thin threads next to it
  ctx.lineCap = 'round';
  for (const [sag, off, w] of [[5.5, 2.6, 0.55], [9, -3.4, 0.4], [2.5, 4.4, 0.35]]) {
    const pts = line(sag * (1 - tense * 0.8), off * (1 - tense * 0.6));
    ctx.strokeStyle = rgba(SNOT.dark, 0.5);
    ctx.lineWidth = w + 0.45;
    ctx.stroke(smoothOpen(pts));
    ctx.strokeStyle = rgba(SNOT.light, 0.85);
    ctx.lineWidth = w;
    ctx.stroke(smoothOpen(pts));
  }
  // the thick one: pulled hard it gets thin in the middle
  const pts = line(0, 0);
  const mid = lerp(3.8, 1, Math.min(1, tense * 0.9 + d / 160));
  // full of clots: thick here, thin there
  const widths = pts.map((_, i) => {
    const k = Math.abs(i / N - 0.5) * 2;
    return lerp(mid, i < N / 2 ? 5 : 4.4, k ** 1.6) * (1 + 0.3 * Math.sin(i * 1.25) + 0.14 * Math.sin(i * 2.9 + t * 1.5));
  });
  const layer = (color: string, k: number, dx: number, dy: number) => {
    ctx.save();
    ctx.translate(dx, dy);
    ctx.fillStyle = color;
    ctx.fill(ribbon(pts, widths.map((w) => w * k)));
    ctx.restore();
  };
  layer(SNOT.dark, 1.2, 0.35, 0.5);
  layer(SNOT.base, 1, 0, 0);
  layer(rgba(SNOT.light, 0.5), 0.45, -0.35, -0.35);
  // chunks in it, and drops that hang down
  for (const [i, r] of [[4, 1.7], [9, 1.1], [14, 1.5], [19, 1.9]] as const) {
    const [px, py] = pts[i];
    if (d > i * 2) lump(ctx, px + 0.3, py + 0.3, r, i);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const i of [2, 6, 11, 16, 21]) ctx.fill(ellipse(pts[i][0] - widths[i] * 0.24, pts[i][1] - widths[i] * 0.2, widths[i] * 0.13, widths[i] * 0.26, 0.2));
  for (const i of [6, 12, 16, 21]) {
    const [px, py] = pts[i];
    const len = 2.2 + 3.4 * (0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.9));
    ctx.strokeStyle = SNOT.base;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px, py + widths[i] * 0.4 + len);
    ctx.stroke();
    ctx.fillStyle = SNOT.base;
    ctx.fill(ellipse(px, py + widths[i] * 0.4 + len, 1.05, 1.6));
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fill(circle(px - 0.25, py + widths[i] * 0.4 + len - 0.3, 0.28));
  }
  // the old dry end, with nose hairs in it
  ctx.strokeStyle = '#2B1E18';
  ctx.lineWidth = 0.45;
  for (const [dx, dy] of [[-4.6, -2.4], [4.4, 3], [1.6, 5.2]]) ctx.stroke(smoothOpen([[tx, ty], [tx + dx * 0.6, ty + dy * 0.4], [tx + dx, ty + dy]]));
  lump(ctx, tx, ty, 3.6, 2.2);
}
