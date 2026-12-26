// A golden cup for a contest you have won. In a box of 100 x 88, with the star of the place on it.

import { SHAPES, type StarShape } from '../data/star-shapes';

/** Also for the big one on the page, see contest-art.ts. */
export const CUP = {
  handles: 'M27 14C5 10 6 40 32 43M73 14c22-4 21 26-5 29',
  bowl: 'M24 4h52c1 28-6 46-26 50C30 50 23 32 24 4z',
  stem: 'M45 52h10l3 16H42z',
  foot: 'M27 68h46v18H27z',
  shine: 'M33 11c0 14 3 24 9 31',
  /** the star is drawn in a box of 24 */
  star: { x: 35, y: 10, scale: 1.25 },
} as const;

/** `x`, `foot`: where it stands. */
export function drawCup(ctx: CanvasRenderingContext2D, x: number, foot: number, tall: number, shape: StarShape): void {
  const k = tall / 86;
  const { path, fill, edge } = SHAPES[shape];
  ctx.save();
  ctx.translate(x - 50 * k, foot - 86 * k);
  ctx.scale(k, k);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.beginPath();
  ctx.ellipse(54, 86, 30, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  const gold = ctx.createLinearGradient(22, 0, 78, 0);
  for (const [at, color] of [[0, '#B47B22'], [0.28, '#FFE9A6'], [0.55, '#E5B445'], [1, '#8E5F16']] as const) gold.addColorStop(at, color);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const handles = new Path2D(CUP.handles);
  ctx.strokeStyle = '#7A5418';
  ctx.lineWidth = 8.5;
  ctx.stroke(handles);
  ctx.strokeStyle = '#E2B24A';
  ctx.lineWidth = 5;
  ctx.stroke(handles);
  ctx.strokeStyle = '#7A5418';
  ctx.lineWidth = 2;
  for (const [d, color] of [[CUP.stem, gold], [CUP.bowl, gold], [CUP.foot, '#5A2A1C']] as const) {
    const part = new Path2D(d);
    ctx.fillStyle = color;
    ctx.fill(part);
    ctx.stroke(part);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3.4;
  ctx.stroke(new Path2D(CUP.shine));
  ctx.translate(CUP.star.x, CUP.star.y);
  ctx.scale(CUP.star.scale, CUP.star.scale);
  const star = new Path2D(path);
  ctx.fillStyle = fill;
  ctx.fill(star);
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.3;
  ctx.stroke(star);
  ctx.restore();
}
