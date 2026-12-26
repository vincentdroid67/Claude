// Spiders: a small one that runs, their mother, and the candy floss that is none.

import { blob } from '../foot-art';
import { circle, ellipse, smoothClosed, smoothOpen, type Pt } from '../geom';
import { makeRng, range } from '../../game/rng';

type Ctx = CanvasRenderingContext2D;

const BLACK = '#17101C';
const FUR = '#3B2A48';
/** how its legs stand, from the front one to the last, in radians */
const LEGS = [0.46, 1.08, 1.92, 2.62];

/** Seen from above, it runs to the right. 18 units long without its legs at size 1. walk: how far it has run, in radians */
export function drawSpider(ctx: Ctx, walk: number, size: number): void {
  ctx.save();
  ctx.scale(size, size);
  ctx.strokeStyle = BLACK;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 1.4;
  for (const side of [-1, 1])
    LEGS.forEach((a, i) => {
      const step = Math.sin(walk + (i + (side > 0 ? 1 : 0)) * Math.PI) * 0.2;
      const [knee, foot] = [a + step * 0.6, a + step + (a < 1.5 ? -0.2 : 0.2)];
      ctx.beginPath();
      ctx.moveTo(2, side * 1.6);
      ctx.lineTo(2 + Math.cos(knee) * 8.6, side * Math.sin(knee) * 9.4);
      ctx.lineTo(1 + Math.cos(foot) * 15, side * Math.sin(foot) * 15);
      ctx.stroke();
    });
  ctx.save();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = BLACK;
  ctx.fill(ellipse(-6, 0, 7.4, 6));
  ctx.fill(circle(3.6, 0, 3.8));
  ctx.fillStyle = FUR;
  ctx.fill(ellipse(-6.4, -1, 5.6, 3.8));
  // the mark that says: keep away
  ctx.fillStyle = '#D8402F';
  ctx.fill(smoothClosed([[-9.4, -1.6], [-6.2, -0.3], [-3, -1.6], [-3, 1.6], [-6.2, 0.3], [-9.4, 1.6]], 0.4));
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fill(ellipse(-7.4, -3.4, 2.2, 0.8, -0.2));
  for (const y of [-1.5, 1.5]) {
    ctx.fillStyle = '#FFE27A';
    ctx.fill(circle(5.6, y, 1.2));
    ctx.fillStyle = BLACK;
    ctx.fill(circle(6, y, 0.55));
  }
  ctx.restore();
  ctx.restore();
}

/** Somebody else flew into it before her. Wrapped up for later. */
export function drawParcel(ctx: Ctx, turn: number): void {
  ctx.save();
  ctx.rotate(turn);
  ctx.fillStyle = '#4A4152';
  ctx.fill(ellipse(0.6, 0.9, 7.2, 3.9));
  ctx.fillStyle = '#D9D3DE';
  ctx.fill(ellipse(0, 0, 7, 3.6));
  // a leg and a wing look out
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 0.9;
  ctx.lineCap = 'round';
  ctx.stroke(smoothOpen([[3, 2.6], [5, 5], [7.6, 5.6]], 0.4));
  ctx.stroke(smoothOpen([[-1, 3], [-1.6, 5.4], [-4, 6.8]], 0.4));
  ctx.fillStyle = 'rgba(190,214,230,0.75)';
  ctx.fill(ellipse(1.4, -4.6, 1.8, 3.2, 0.5));
  ctx.strokeStyle = 'rgba(110,98,122,0.65)';
  ctx.lineWidth = 0.55;
  for (let i = -2; i <= 2; i++) ctx.stroke(smoothOpen([[i * 2.6 - 1.2, -3.3], [i * 2.6 + 0.8, 0], [i * 2.6 - 0.2, 3.3]]));
  ctx.restore();
}

/** It looks like candy floss. What sticks in it is no sugar. turn: how often you have wound, in radians */
export function drawFloss(ctx: Ctx, r: number, turn: number): void {
  const wool = makeRng(77);
  ctx.save();
  ctx.fillStyle = '#B9B0C4';
  ctx.beginPath();
  const lumps = 13;
  for (let i = 0; i < lumps; i++) {
    const a = (i / lumps) * Math.PI * 2 + turn;
    const [x, y, size] = [Math.cos(a) * r * 0.74, Math.sin(a) * r * 0.74, r * range(wool, 0.26, 0.4)];
    ctx.moveTo(x + size, y);
    ctx.arc(x, y, size, 0, Math.PI * 2);
  }
  ctx.moveTo(r * 0.8, 0);
  ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.save();
  ctx.clip(circle(0, 0, r * 1.02));
  blob(ctx, -r * 0.2, -r * 0.24, r * 1.1, r * 1.1, '#FFFFFF', 0.95);
  blob(ctx, r * 0.6, r * 0.66, r * 0.8, r * 0.7, '#5E4F70', 0.55);
  ctx.restore();
  // threads, wound in every direction
  for (let i = 0; i < 17; i++) {
    ctx.strokeStyle = i % 3 ? 'rgba(255,255,255,0.9)' : 'rgba(118,102,136,0.55)';
    ctx.lineWidth = i % 3 ? 0.8 : 0.7;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * range(wool, 0.86, 1.02), r * range(wool, 0.16, 0.86), i * 0.83 + turn, 0, Math.PI * 2);
    ctx.stroke();
  }
  // legs of somebody
  ctx.strokeStyle = BLACK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.9;
  for (let i = 0; i < Math.floor(r / 4); i++) {
    const a = i * 2.2 + 0.6 + turn;
    const p = (d: number, off: number): Pt => [Math.cos(a + off) * r * d, Math.sin(a + off) * r * d];
    ctx.stroke(smoothOpen([p(0.62, 0), p(0.86, 0.12), p(0.98, -0.06)], 0.5));
  }
  if (r > 12) {
    ctx.translate(Math.cos(turn + 0.4) * r * 0.42, Math.sin(turn + 0.4) * r * 0.42);
    ctx.scale(0.72, 0.72);
    drawParcel(ctx, turn + 0.9);
  }
  ctx.restore();
}

/** The mother. She sits on top and is proud of everything. wave: seconds, blink: her eyes are shut */
export function drawMama(ctx: Ctx, wave: number, blink: boolean): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const hello = side > 0 && i === 0;
      const lift = hello ? Math.sin(wave * 9) * 2.6 : Math.sin(wave * 2 + i) * 0.5;
      const leg: Pt[] = hello ? [[7, -4], [15, -14], [19 + lift, -21]] : [[side * 7, -1 + i * 2], [side * (14 + i * 0.8), -9 + i * 4.4 + lift], [side * (17.5 - i * 1.6), 3 + i * 3.6]];
      ctx.strokeStyle = BLACK;
      ctx.lineWidth = 2.5;
      ctx.stroke(smoothOpen(leg, 0.35));
      // striped stockings
      ctx.strokeStyle = '#D9547A';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([1.3, 2.9]);
      ctx.lineCap = 'butt';
      ctx.stroke(smoothOpen(leg, 0.35));
      ctx.setLineDash([]);
      ctx.lineCap = 'round';
    }
  ctx.fillStyle = BLACK;
  ctx.fill(ellipse(0, 0, 11.6, 10.6));
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = FUR;
  ctx.fill(ellipse(-1.2, -1.6, 9.4, 7.8));
  ctx.strokeStyle = BLACK;
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.stroke(smoothOpen([[Math.cos(a) * 10.6, Math.sin(a) * 9.6], [Math.cos(a + 0.1) * 13.4, Math.sin(a + 0.1) * 12.2]]));
  }
  // six small eyes, two big ones with lashes
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#FFFDF6';
    ctx.fill(ellipse(side * 4.3, -1.4, 3.7, blink ? 0.6 : 4.2));
    ctx.fillStyle = '#FFE27A';
    for (const [x, y, s] of [[9, -4.4, 0.95], [6.4, -7.2, 1.05], [2, -7.9, 0.9]]) ctx.fill(circle(side * x, y, s));
    ctx.strokeStyle = '#0D0812';
    ctx.lineWidth = 1;
    for (const [x0, x1, y1] of [[3.2, 2.7, -8.2], [5.2, 5.8, -8], [6.8, 8.8, -6.4]]) ctx.stroke(smoothOpen([[side * x0, blink ? -2 : -5], [side * x1, y1 + (blink ? 3 : 0)]]));
    if (blink) continue;
    ctx.fillStyle = '#0D0812';
    ctx.fill(circle(side * 4.1, -0.9, 2.2));
    ctx.fillStyle = '#FFFFFF';
    ctx.fill(circle(side * 4.1 - 0.8, -1.8, 0.75));
  }
  ctx.fillStyle = '#E2506E';
  ctx.fill(smoothClosed([[-3.6, 5], [-1.6, 4.2], [0, 4.8], [1.6, 4.2], [3.6, 5], [0, 7.8]], 0.8));
  ctx.fillStyle = '#FFFFFF';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 2.4, 5.4);
    ctx.lineTo(side * 1.1, 5.3);
    ctx.lineTo(side * 1.7, 8.4);
    ctx.fill();
  }
}
