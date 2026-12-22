// Beards. Stubble lies on the skin (make-up covers it), the others are hair and stay on top.

import { type Pt, ellipse, smoothClosed, smoothOpen } from './geom';
import { darken, lighten, luminance, mix, rgba } from '../game/color';
import { makeRng } from '../game/rng';
import { CX, px, type FaceGeo } from './face';

export type BeardType = 'keiner' | 'stoppeln' | 'schnurrbart' | 'kinnbart' | 'vollbart';

/** The whole beard area with a hole for the mouth: fill with 'evenodd'. */
function fullBeard(g: FaceGeo, over: number): Path2D {
  const { hwC, hwJ, chinY, lips } = g;
  const side = (k: 1 | -1): Pt[] => [
    [CX + k * (hwC - 11 + over * 0.6), 234],
    [CX + k * (hwC - 3 + over), 282],
    [CX + k * (hwJ + over), 340],
    [CX + k * 58, chinY - 4 + over],
  ];
  const inner = (k: 1 | -1): Pt[] => [
    [CX + k * 13, lips.y - 17],
    [CX + k * 38, lips.y - 13],
    [CX + k * 64, 326],
    [CX + k * (hwC - 24), 292],
    [CX + k * (hwC - 15), 240],
  ];
  const p = smoothClosed([...side(-1), [CX, chinY + 4 + over * 1.6], ...side(1).reverse(), ...inner(1).reverse(), [CX, lips.y - 14], ...inner(-1)], 0.7);
  p.addPath(mouthHole(g));
  return p;
}

const mouthHole = (g: FaceGeo): Path2D => ellipse(CX, g.lips.y + 2.5, g.lips.w + 3, Math.max(g.lips.top, g.lips.bottom) + 4);

function goatee(g: FaceGeo): Path2D {
  const { lips, chinY } = g;
  const w = lips.w + 13;
  const p = smoothClosed([
    [CX - w, lips.y - 3],
    [CX - w * 0.62, lips.y - 16],
    [CX, lips.y - 14],
    [CX + w * 0.62, lips.y - 16],
    [CX + w, lips.y - 3],
    [CX + w - 2, lips.y + 26],
    [CX + 27, chinY + 2],
    [CX, chinY + 11],
    [CX - 27, chinY + 2],
    [CX - w + 2, lips.y + 26],
  ]);
  p.addPath(mouthHole(g));
  return p;
}

function moustache(g: FaceGeo): Path2D {
  const { y, w, top } = g.lips;
  const u = y - top;
  const half = (k: 1 | -1): Pt[] => [
    [CX + k * 13, u - 9],
    [CX + k * (w - 2), u - 2],
    [CX + k * (w + 11), y - 4],
    [CX + k * (w + 2), y + 1],
    [CX + k * 15, u + 3],
  ];
  return smoothClosed([[CX, u - 6.5], ...half(1), [CX, u + 0.5], ...half(-1).reverse()]);
}

function hairs(ctx: CanvasRenderingContext2D, g: FaceGeo, shape: Path2D, color: string, n: number): void {
  const r = makeRng(g.look.seed ^ 0xbea2d);
  const light = luminance(color) < 0.03 ? mix(color, '#8a8fa8', 0.45) : lighten(color, 0.3);
  ctx.save();
  ctx.clip(shape, 'evenodd');
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = CX + (r() - 0.5) * 2 * (g.hwC + 6);
    const y = 246 + r() * (g.chinY - 232);
    // away from the mouth, down to the chin
    const lean = (x - CX) * 0.03;
    ctx.strokeStyle = i % 3 ? rgba(darken(color, 0.45), 0.5) : rgba(light, 0.45);
    ctx.lineWidth = 1.2;
    ctx.stroke(smoothOpen([[x, y], [x + lean, y + 4], [x + lean * 1.4 + (r() - 0.5) * 3, y + 9]]));
  }
  ctx.restore();
}

/** Under the make-up. */
export function drawStubble(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  if (g.look.beard !== 'stoppeln') return;
  const color = g.look.browColor;
  const shape = fullBeard(g, 0);
  ctx.save();
  ctx.clip(g.head);
  ctx.fillStyle = rgba(color, 0.16);
  ctx.fill(shape, 'evenodd');
  ctx.clip(shape, 'evenodd');
  const r = makeRng(g.look.seed ^ 0x57bb);
  ctx.fillStyle = rgba(color, 0.6);
  for (let i = 0; i < 900; i++) ctx.fillRect(CX + (r() - 0.5) * 2 * g.hwC, 246 + r() * (g.chinY - 240), 1, 1.5);
  ctx.restore();
}

/** Together with the hair in front of the face. */
export function drawBeard(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const kind = g.look.beard;
  if (!kind || kind === 'keiner' || kind === 'stoppeln') return;
  const color = g.look.browColor;
  const shape = kind === 'vollbart' ? fullBeard(g, 5) : kind === 'kinnbart' ? goatee(g) : moustache(g);
  ctx.save();
  ctx.shadowColor = 'rgba(45,15,10,0.35)';
  ctx.shadowBlur = px(4);
  ctx.shadowOffsetY = px(2);
  ctx.fillStyle = color;
  ctx.fill(shape, 'evenodd');
  ctx.restore();
  hairs(ctx, g, shape, color, kind === 'vollbart' ? 700 : 900);
}
