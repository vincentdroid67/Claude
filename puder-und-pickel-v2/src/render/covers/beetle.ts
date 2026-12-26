// A black beetle out of an old grave. It walks to the right.

import { circle, ellipse, smoothClosed, smoothOpen, type Pt } from '../geom';

type Ctx = CanvasRenderingContext2D;

const SHELL = '#241B2E';
const SHINE = '#7C5FA6';

/** Six legs, always three of them on the ground. walk: how far it has gone, in radians */
function legs(ctx: Ctx, walk: number): void {
  ctx.strokeStyle = '#120C18';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.5;
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const step = Math.sin(walk + (i + (side > 0 ? 1 : 0)) * Math.PI) * 2.6;
      const [x, lean] = [5.4 - i * 5, 3.4 - i * 4];
      ctx.stroke(smoothOpen([[x, side * 4], [x + lean * 0.6 + step * 0.5, side * 9.6], [x + lean + step, side * 12.6]], 0.4));
    }
}

/** Around (0, 0), 24 units long at size 1. */
export function drawBeetle(ctx: Ctx, walk: number, size: number): void {
  ctx.save();
  ctx.scale(size, size);
  legs(ctx, walk);
  ctx.save();
  // the light comes from above, however it is turned
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = SHELL;
  ctx.fill(ellipse(-2.4, 0, 9.6, 7.2));
  ctx.fill(ellipse(7, 0, 3.8, 5.4));
  ctx.fillStyle = '#140E1A';
  ctx.fill(smoothClosed([[9.6, -3.2], [12.6, -2.6], [13.6, 0], [12.6, 2.6], [9.6, 3.2]]));
  ctx.strokeStyle = SHINE;
  ctx.lineWidth = 0.9;
  ctx.stroke(smoothOpen([[4.4, 0], [-11.6, 0]]));
  for (const y of [-3.4, 3.4]) ctx.stroke(smoothOpen([[4, y * 0.8], [-3, y * 1.16], [-9.4, y * 0.6]]));
  ctx.fillStyle = 'rgba(214,196,255,0.72)';
  ctx.fill(ellipse(-3.6, -3.4, 4.2, 1.5, -0.1));
  ctx.fill(ellipse(7.2, -2.6, 1.8, 0.9, 0.2));
  for (const y of [-2.2, 2.2]) {
    ctx.fillStyle = '#F2C94C';
    ctx.fill(circle(11.6, y, 1.1));
    ctx.strokeStyle = '#120C18';
    ctx.lineWidth = 0.8;
    const feeler: Pt[] = [[13, y * 0.7], [16, y * 1.5], [17.6, y * 2.4 + Math.sin(walk * 0.7) * 0.8]];
    ctx.stroke(smoothOpen(feeler));
  }
  ctx.restore();
  ctx.restore();
}
