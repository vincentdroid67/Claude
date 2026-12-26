// What a ghost sneezes out: a frog, an eye, a tooth and a worm. And the ghost itself, in a glass.

import { drawMaggot } from '../maggot';
import { circle, ellipse, smoothClosed, smoothOpen, type Pt } from '../geom';

type Ctx = CanvasRenderingContext2D;

export type ThingKind = 'frosch' | 'auge' | 'zahn' | 'wurm';
export const THINGS: readonly ThingKind[] = ['frosch', 'auge', 'zahn', 'wurm'];

/** Around (0, 0), about 34 units wide. long: how far its legs hang down, 0 .. 1 */
function drawFrog(ctx: Ctx, t: number, long: number): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const kick = Math.sin(t * 9) * 2.2 * long;
  for (const side of [-1, 1]) {
    const leg: Pt[] = [[side * 8, 6], [side * (16 - long * 4), 5 + long * 7], [side * (9 + long * 2), 11 + long * 12 + side * kick], [side * (13 + long * 3), 13 + long * 19 + side * kick]];
    for (const [color, w] of [['#23501A', 6], ['#5FA83A', 4.2]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke(smoothOpen(leg, 0.7));
    }
    const [fx, fy] = leg[3];
    ctx.strokeStyle = '#5FA83A';
    ctx.lineWidth = 1.5;
    for (const dx of [-3.4, 0, 3.4]) {
      ctx.stroke(smoothOpen([[fx, fy], [fx + dx, fy + 4]]));
      ctx.fillStyle = '#8FD25A';
      ctx.fill(circle(fx + dx, fy + 4.2, 1.2));
    }
  }
  ctx.fillStyle = '#23501A';
  ctx.fill(ellipse(0, 3, 15.4, 11.6));
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#5FA83A';
  ctx.fill(ellipse(-0.5, 2, 14, 10.2));
  ctx.fillStyle = '#D9EFA0';
  ctx.fill(ellipse(0, 7, 9.6, 5.4));
  ctx.fillStyle = 'rgba(35,80,26,0.6)';
  for (const [x, y, s] of [[-8, 0.4, 1.9], [8.6, 1.6, 1.6], [-4.4, -4.4, 1.3], [5.4, -4, 1.7], [11, 5, 1.1]]) ctx.fill(ellipse(x, y, s, s * 0.8));
  const shut = t % 2.7 > 2.55;
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#23501A';
    ctx.fill(circle(side * 7.4, -7.6, 5.7));
    ctx.fillStyle = shut ? '#5FA83A' : '#FFFBE0';
    ctx.fill(circle(side * 7.4 - 0.2, -7.8, 4.7));
    ctx.fillStyle = '#5FA83A';
    ctx.fill(ellipse(side * 7.4 - 0.2, -11, 4.8, 2));
    if (shut) continue;
    ctx.fillStyle = '#1A1408';
    ctx.fill(ellipse(side * 6.8, -7.2, 2.7, 2.2));
    ctx.fillStyle = '#FFFFFF';
    ctx.fill(circle(side * 6.8 - 1, -8.2, 0.85));
  }
  ctx.strokeStyle = '#23501A';
  ctx.lineWidth = 1.5;
  ctx.stroke(smoothOpen([[-9.4, 2.2], [-4, 5], [4, 5], [9.4, 2.2]]));
  for (const x of [-1.6, 1.6]) ctx.stroke(smoothOpen([[x, -2], [x + 0.2, -1.6]]));
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fill(ellipse(-7.6, -2.4, 3.4, 1.2, -0.4));
}

function drawEyeball(ctx: Ctx, t: number, long: number): void {
  // what it hung on
  ctx.lineCap = 'round';
  for (const [x, w, color] of [[-1.6, 2.4, '#B3202E'], [1.4, 2, '#D9545C'], [0, 1.4, '#F0B0A0']] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke(smoothOpen([[x, 8], [x * 2 + Math.sin(t * 6) * long, 13 + long * 5], [x * 1.4 - Math.sin(t * 6) * 2 * long, 15 + long * 13]]));
  }
  const g = ctx.createRadialGradient(-4, -5, 1, 0, 0, 12.6);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(0.6, '#F6EFE0');
  g.addColorStop(1, '#C9A48E');
  ctx.fillStyle = g;
  ctx.fill(circle(0, 0, 12));
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(200,28,40,0.75)';
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const p = (d: number, off: number): Pt => [Math.cos(a + off) * d, Math.sin(a + off) * d];
    ctx.stroke(smoothOpen([p(11.6, 0), p(9.6, 0.12), p(8.2, -0.08)]));
    ctx.stroke(smoothOpen([p(9.6, 0.12), p(8.2, 0.26)]));
  }
  const [x, y] = [Math.sin(t * 1.9) * 2.6, Math.cos(t * 1.3) * 1.6];
  ctx.fillStyle = '#1F5C7C';
  ctx.fill(circle(x, y, 6.2));
  ctx.fillStyle = '#4FA9CF';
  ctx.fill(circle(x, y, 5.2));
  ctx.strokeStyle = 'rgba(220,244,255,0.6)';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 12; i++) ctx.stroke(smoothOpen([[x + Math.cos(i * 0.52) * 2.8, y + Math.sin(i * 0.52) * 2.8], [x + Math.cos(i * 0.52) * 4.8, y + Math.sin(i * 0.52) * 4.8]]));
  ctx.fillStyle = '#0D0A10';
  ctx.fill(circle(x, y, 2.6));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(ellipse(x - 2, y - 2.4, 1.7, 1.2, -0.5));
}

/** It is not hers. It has a hole. */
function drawTooth(ctx: Ctx): void {
  const tooth: Pt[] = [[-10, -8], [-5, -12], [0, -9.6], [5, -12], [10, -8], [9.4, 0], [7, 7], [5.4, 15], [2.6, 14], [1.4, 5.4], [-1.4, 5.4], [-3, 13], [-5.8, 14.6], [-7.2, 7], [-9.6, 0]];
  ctx.fillStyle = '#7C5A22';
  ctx.fill(smoothClosed(tooth.map(([x, y]): Pt => [x * 1.08 + 0.7, y * 1.06 + 1])));
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#F1E2AE';
  ctx.fill(smoothClosed(tooth));
  ctx.save();
  ctx.clip(smoothClosed(tooth));
  ctx.fillStyle = 'rgba(178,132,52,0.55)';
  ctx.fillRect(-14, 3, 28, 16);
  ctx.fillStyle = 'rgba(150,24,40,0.5)';
  ctx.fillRect(-14, 11, 28, 8);
  ctx.fillStyle = 'rgba(255,255,244,0.9)';
  ctx.fill(ellipse(-5, -5, 2.4, 4.6, 0.3));
  ctx.restore();
  ctx.fillStyle = '#4A2A0E';
  ctx.fill(smoothClosed([[2, -5], [5, -6.4], [7, -3.6], [5, -0.8], [2.6, -1.8]]));
  ctx.fillStyle = '#140A06';
  ctx.fill(ellipse(4.5, -3.6, 1.5, 1.7));
}

/** t: seconds, for whoever is alive. long: how far it hangs, 0 .. 1 */
export function drawThing(ctx: Ctx, kind: ThingKind, t: number, long: number): void {
  switch (kind) {
    case 'frosch':
      return drawFrog(ctx, t, long);
    case 'auge':
      return drawEyeball(ctx, t, long);
    case 'zahn':
      return drawTooth(ctx);
    case 'wurm': {
      const lies = 1 - long;
      const pts = Array.from({ length: 25 }, (_, i): Pt => {
        const k = i / 24 - 0.5;
        return [k * 46 * lies + Math.sin(i * 0.37 + t * 7) * 3.4 * long, Math.sin(i * 0.45 + t * 3) * 6 * lies + (i - 3) * 2.1 * long];
      });
      return drawMaggot(ctx, pts, 9, t);
    }
  }
}

/** A small ghost with a cold, 30 units high around (0, 0). wave: seconds */
export function drawGhost(ctx: Ctx, wave: number, blink: boolean): void {
  const hem = Array.from({ length: 7 }, (_, i): Pt => [11 - i * 3.67, 13 + (i % 2 ? -3 : 1.6) + Math.sin(wave * 4 + i) * 0.9]);
  const arm = Math.sin(wave * 8) * 2.4;
  const body = smoothClosed([[-11, 2], [-10, -8], [0, -15], [10, -8], [11, 2], ...hem], 0.9);
  ctx.fillStyle = 'rgba(248,255,240,0.93)';
  ctx.fill(ellipse(14, -6 + arm * 0.6, 4.6, 2.5, -0.7 + arm * 0.12));
  ctx.fill(ellipse(-12.4, 4, 3.8, 2.3, 0.9));
  ctx.fill(body);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(110,190,80,0.35)';
  ctx.fill(ellipse(5, 6, 5, 8, 0.2));
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#2A1A24';
    ctx.fill(ellipse(side * 3.9, -4.4, 1.9, blink ? 0.4 : 2.7));
    ctx.fillStyle = '#FFFFFF';
    if (!blink) ctx.fill(circle(side * 3.9 - 0.5, -5.5, 0.7));
    ctx.fillStyle = 'rgba(240,120,140,0.55)';
    ctx.fill(ellipse(side * 7, -0.4, 2, 1.2));
  }
  // its nose is red, and it still runs
  ctx.fillStyle = '#E2506E';
  ctx.fill(circle(0, -1.6, 1.9));
  const run = 3 + ((wave * 2) % 3.4);
  ctx.strokeStyle = '#8FE04A';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.7;
  ctx.stroke(smoothOpen([[1, 0], [1.3, run * 0.5], [1.1, run]]));
  ctx.strokeStyle = '#2A1A24';
  ctx.lineWidth = 1;
  ctx.stroke(smoothOpen([[-3.4, 3.6], [-1.6, 5], [0, 5.4]]));
}
