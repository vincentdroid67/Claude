// Thick pus out of a hole: a soft sausage that lies down in loops, like toothpaste out of a tube.

import { lighten, mix, rgba } from '../game/color';
import { GOO_COLORS, slimed } from './goo';
import { clamp, ellipse, type Pt } from './geom';

export interface Strand {
  /** the hole, measured from the pimple */
  x: number;
  y: number;
  /** how thick, and how many loops */
  w: number;
  turns: number;
  angle: number;
  spin: number;
  /** where it slides with every loop, and how wide the loops are (both in thicknesses) */
  drift: Pt;
  loop: number;
  /** share of the squeezing when it starts to come and when it is all out */
  from: number;
  to: number;
}

interface Tones {
  base: string;
  light: string;
  dark: string;
}

/** points per loop, and how many of them are painted in one go */
const STEP = 16;
const PIECE = 4;

/** The middle of the sausage, `t` loops away from the hole. */
function at(s: Strand, t: number, sag: number): Pt {
  const open = clamp(t * 1.5, 0, 1);
  const a = s.angle + s.spin * t * Math.PI * 2;
  const r = s.w * s.loop * (1 + 0.23 * Math.sin(t * 1.7 + s.angle * 3)) * open;
  return [
    s.x + Math.cos(a) * r + Math.sin(t * 1.3 + s.angle) * s.w * 1.1 * open + t * s.w * s.drift[0],
    s.y + Math.sin(a) * r * 0.62 + t * s.w * s.drift[1] + sag * t * t * s.w * 0.13,
  ];
}

/** `out` 0..1: how much of it is out. `sag` 0..1: it slowly slides down. `bloody` 0..1: how red the last bit is. */
export function drawStrand(ctx: CanvasRenderingContext2D, x: number, y: number, s: Strand, out: number, c: Tones, bloody = 0, sag = 0): void {
  const total = s.turns * clamp(out, 0, 1);
  if (total < 0.02) return;
  // counted from the tip: lumps and blood travel along with the pus
  const n = Math.ceil(total * STEP);
  const pts = Array.from({ length: n + 1 }, (_, i): Pt => at(s, Math.max(0, total - i / STEP), sag));
  const blood = GOO_COLORS.blood.base;
  const thin = slimed ? lighten(blood, 0.4) : '#DB8276';
  const wide = (i: number) => s.w * clamp(0.3 + i * 0.12, 0, 1) * (1 + 0.12 * Math.sin(i * 1.3 + s.angle * 5) + 0.1 * Math.sin(i * 0.53 + s.angle * 9));
  ctx.save();
  ctx.translate(x, y);
  ctx.lineJoin = 'round';
  for (let i = 0; i < n; i += PIECE) {
    // one point more on both sides: no gaps between the pieces
    const part = pts.slice(Math.max(0, i - 1), i + PIECE + 1);
    const w = wide(i + PIECE / 2);
    const red = bloody * clamp((i / STEP / s.turns - 0.5) / 0.4, 0, 1);
    const base = mix(c.base, thin, red * 0.7);
    const stroke = (color: string, width: number, dx: number, dy: number, cap: CanvasLineCap) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineCap = cap;
      ctx.beginPath();
      part.forEach(([px, py], k) => (k ? ctx.lineTo(px + dx, py + dy) : ctx.moveTo(px + dx, py + dy)));
      ctx.stroke();
    };
    stroke(mix(c.dark, '#3B2410', 0.3), w * 1.22, 0, w * 0.07, i === 0 ? 'round' : 'butt');
    stroke(mix(base, c.dark, 0.4), w, 0, 0, 'round');
    stroke(base, w * 0.7, -w * 0.07, -w * 0.12, 'round');
    stroke(rgba(c.light, 0.8), w * 0.22, -w * 0.14, -w * 0.27, 'butt');
    if (red > 0.05) stroke(rgba(blood, 0.35 + red * 0.55), w * (0.1 + red * 0.16), w * 0.3 * Math.sin(i * 0.9), w * (0.1 + 0.22 * Math.cos(i * 1.7)), 'round');
  }
  // lumps, and wet spots
  for (let i = 3; i < n; i += 5) {
    const [px, py] = pts[i];
    const w = wide(i);
    ctx.fillStyle = rgba(c.dark, 0.6);
    ctx.fill(ellipse(px + w * 0.14 * Math.sin(i), py + w * 0.14, w * 0.17, w * 0.11, i));
  }
  for (let i = 5; i < n; i += 7) {
    const [px, py] = pts[i];
    const w = wide(i);
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill(ellipse(px - w * 0.18, py - w * 0.28, w * 0.16, w * 0.08, -0.5));
  }
  ctx.restore();
}
