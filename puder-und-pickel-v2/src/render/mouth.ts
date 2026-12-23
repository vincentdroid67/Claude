// The mouth of a customer who shows her teeth: from a smile to wide open.

import { ellipse, lerp, smoothOpen, type Pt } from './geom';
import { CX, type Look, type SkinTone } from './face';
import { darken, lighten, mix, rgba } from '../game/color';

export interface Lips {
  upper: Path2D;
  lower: Path2D;
  /** what lipstick can cover */
  all: Path2D;
  /** the whole mouth: here is no skin */
  outer: Path2D;
  /** only when she shows her teeth: the opening between the lips */
  gap: Path2D | null;
  line: Pt[];
  y: number;
  w: number;
  top: number;
  bottom: number;
  /** where the light sits on the lower lip, measured from y */
  lit: number;
}

/** open: 0 a smile with teeth .. 1 wide open for the dentist */
export function smileLips(look: Look, y: number, open: number): Lips {
  const t = 9.5 * look.lipTop;
  const b = 12.5 * look.lipBottom;
  const at = (smile: number, wide: number) => lerp(smile, wide, open);
  const w = at(35 * look.lipW, 45);
  const wi = w - at(1.6, 4); // corners of the opening
  const cy = y + at(-4.5, 2);
  // inner edges in the middle, then the outer ones
  const it = y + at(-0.4, -17);
  const ib = y + at(9.4, 24);
  const ot = it - at(t * 0.84, t * 0.68);
  const ob = ib + at(b * 0.82, b * 0.72);

  /** One edge from the left corner to the right one, or back. */
  const edge = (p: Path2D, half: number, mid: number, c1: Pt, c2: number, back = false) => {
    const k = back ? 1 : -1;
    p.bezierCurveTo(CX + k * half * c1[0], c1[1], CX + k * half * c2, mid, CX, mid);
    p.bezierCurveTo(CX - k * half * c2, mid, CX - k * half * c1[0], c1[1], CX - k * half, cy);
  };
  const innerTop = (p: Path2D, back = false) => edge(p, wi, it, [at(0.64, 1), at(cy + 2.6, lerp(cy, it, 0.62))], at(0.3, 0.64), back);
  const innerBottom = (p: Path2D, back = false) => edge(p, wi, ib, [at(0.86, 1), at(cy + 7.5, lerp(cy, ib, 0.62))], at(0.5, 0.62), back);
  const outerBottom = (p: Path2D, back = false) => edge(p, w, ob, [at(0.92, 1), at(cy + 9, lerp(cy, ob, 0.66))], at(0.52, 0.6), back);
  // with the two peaks
  const outerTop = (p: Path2D) => {
    const [ax, ay, bx] = [at(0.72, 1), at(cy - t * 0.3, lerp(cy, ot, 0.68)), at(0.42, 0.56)];
    const dip = ot + t * at(0.26, 0.2);
    p.bezierCurveTo(CX - w * ax, ay, CX - w * bx, ot, CX - w * 0.16, ot);
    p.quadraticCurveTo(CX - w * 0.05, ot, CX, dip);
    p.quadraticCurveTo(CX + w * 0.05, ot, CX + w * 0.16, ot);
    p.bezierCurveTo(CX + w * bx, ot, CX + w * ax, ay, CX + w, cy);
  };

  const upper = new Path2D();
  upper.moveTo(CX - w, cy);
  outerTop(upper);
  upper.lineTo(CX + wi, cy);
  innerTop(upper, true);
  upper.closePath();

  const lower = new Path2D();
  lower.moveTo(CX - w, cy);
  outerBottom(lower);
  lower.lineTo(CX + wi, cy);
  innerBottom(lower, true);
  lower.closePath();

  const outer = new Path2D();
  outer.moveTo(CX - w, cy);
  outerTop(outer);
  outerBottom(outer, true);
  outer.closePath();

  const gap = new Path2D();
  gap.moveTo(CX - wi, cy);
  innerTop(gap);
  innerBottom(gap, true);
  gap.closePath();

  const all = new Path2D();
  all.addPath(upper);
  all.addPath(lower);

  const line: Pt[] = [[CX - wi, cy], [CX - wi * 0.6, lerp(cy, it, 0.72)], [CX, it], [CX + wi * 0.6, lerp(cy, it, 0.72)], [CX + wi, cy]];
  return { upper, lower, all, outer, gap, line, y, w, top: y - ot, bottom: (ob - y) / 1.08, lit: (ib + ob) / 2 - y };
}

/** Lips without make-up. */
export function paintLips(ctx: CanvasRenderingContext2D, L: Lips, s: SkinTone, open = 0): void {
  const dark = darken(s.lip, 0.1);
  const shade = ctx.createLinearGradient(0, L.y - L.top, 0, L.y);
  shade.addColorStop(0.4, dark);
  // wide open the lips go round the corner in one piece
  shade.addColorStop(1, mix(dark, s.lip, open));
  ctx.fillStyle = shade;
  ctx.fill(L.upper);
  ctx.fillStyle = s.lip;
  ctx.fill(L.lower);
  if (L.gap) edgeOfGap(ctx, L.gap, darken(s.lip, 0.5));
  else {
    ctx.strokeStyle = darken(s.lip, 0.48);
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.stroke(smoothOpen(L.line));
  }
  ctx.fillStyle = rgba(lighten(s.lip, 0.5), 0.35);
  ctx.fill(ellipse(CX - 4, L.y + L.lit, L.w * 0.32, 2.6));
}

export function edgeOfGap(ctx: CanvasRenderingContext2D, gap: Path2D, color: string): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.1;
  ctx.lineJoin = 'round';
  ctx.stroke(gap);
}
