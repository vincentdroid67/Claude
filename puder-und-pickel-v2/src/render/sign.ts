// Petra's neon sign: first across the street, in the end in your own salon.

import { LETTERS, TUBES } from '../data/petra';
import { rgba } from '../game/color';

type Ctx = CanvasRenderingContext2D;

const BOARD = '#1B1220';
const GLOW = '#FF3F92';
const TUBE = '#FFC3DD';
const DEAD = '#5A4A58';
/** The room of one letter on the board, in the units of the tubes. */
const CELL = { w: 13, h: 15 };

export interface Hang {
  /** the middle of the sign */
  x: number;
  y: number;
  /** how long it is, from the first letter to the last */
  long: number;
  /** the letters stand on top of each other */
  upright?: boolean;
  /** one of the hooks has come off */
  tilt?: number;
}

/** `lit`: so many letters are still on, counted from the P. */
export function petraSign(ctx: Ctx, at: Hang, lit: number): void {
  const [dx, dy] = at.upright ? [0, CELL.h] : [CELL.w, 0];
  const [w, h] = at.upright ? [CELL.w + 1, CELL.h * LETTERS + 2] : [CELL.w * LETTERS + 2, CELL.h + 1];
  const k = at.long / (at.upright ? h : w);
  ctx.save();
  ctx.translate(at.x, at.y);
  ctx.rotate(at.tilt ?? 0);
  ctx.scale(k, k);
  if (lit) {
    // the light on the wall behind it, as long as the part that is on
    const r = (lit / LETTERS) * 0.5;
    const c = -0.5 + r;
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgba(GLOW, 0.5));
    g.addColorStop(1, rgba(GLOW, 0));
    ctx.save();
    ctx.translate(at.upright ? 0 : c * w, at.upright ? c * h : 0);
    ctx.scale(at.upright ? w * 1.7 : r * w + 18, at.upright ? r * h + 18 : h * 1.7);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  ctx.fillStyle = BOARD;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 2.5);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  TUBES.forEach((d, i) => {
    const n = i - (LETTERS - 1) / 2;
    const p = new Path2D(d);
    ctx.save();
    ctx.translate(dx * n - 5, dy * n - 6);
    if (i < lit) {
      ctx.strokeStyle = rgba(GLOW, 0.6);
      ctx.lineWidth = 4.2;
      ctx.stroke(p);
    }
    ctx.strokeStyle = i < lit ? TUBE : DEAD;
    ctx.lineWidth = 1.5;
    ctx.stroke(p);
    ctx.restore();
  });
  ctx.restore();
}
