// What you hold in your hand at the castle: a brush, a stick, an ice spray, a hammer and the slime sucker.
// Like all instruments: the tip is at (0, 0), the handle points down.

import { flake } from './monster-parts';
import { circle, ellipse, smoothClosed, smoothOpen, type Pt } from './geom';

type Ctx = CanvasRenderingContext2D;

export const CASTLE_TOOLS = ['pinsel', 'stab', 'eis', 'hammer', 'sauger'] as const;
export type CastleTool = (typeof CASTLE_TOOLS)[number];

const SHADOW = 'rgba(30,10,20,0.4)';

/** From left to right: light, colour, shade. */
function across(ctx: Ctx, w: number, light: string, color: string, dark: string): CanvasGradient {
  const g = ctx.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, light);
  g.addColorStop(0.45, color);
  g.addColorStop(1, dark);
  return g;
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

const wood = (ctx: Ctx, w: number): CanvasGradient => across(ctx, w, '#E9C08A', '#B9793F', '#6E4018');
const brass = (ctx: Ctx, w: number): CanvasGradient => across(ctx, w, '#F6DC95', '#C3943A', '#7E5716');

/** Big and soft, for old dust. */
function drawDuster(ctx: Ctx): void {
  const hair: Pt[] = [[-9.4, 1], [-10.4, -4], [-7, -7.6], [0, -9], [7, -7.6], [10.4, -4], [9.4, 1], [4.4, 17], [-4.4, 17]];
  ctx.fillStyle = across(ctx, 10, '#F7E8CE', '#D9B88C', '#8F6538');
  ctx.fill(smoothClosed(hair, 0.8));
  ctx.shadowColor = 'transparent';
  ctx.save();
  ctx.clip(smoothClosed(hair, 0.8));
  ctx.lineCap = 'round';
  for (let i = -8; i <= 8; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(110,72,34,0.45)' : 'rgba(255,248,232,0.65)';
    ctx.lineWidth = 0.6;
    ctx.stroke(smoothOpen([[i * 0.5, 18], [i * 0.95, 4], [i * 1.3, -9]]));
  }
  // the dust it has taken along
  for (let i = 0; i < 22; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(214,194,150,0.95)' : 'rgba(120,100,66,0.75)';
    ctx.fill(circle(-8 + ((i * 7.3) % 16.4), -6.6 + ((i * 3.1) % 6), 0.5 + (i % 3) * 0.25));
  }
  ctx.restore();
  ctx.shadowColor = SHADOW;
  box(ctx, -4.8, 15, 9.6, 8, 1.4, brass(ctx, 4.8));
  ctx.fillStyle = across(ctx, 4, '#E2486E', '#B3123B', '#7C0A28');
  ctx.fill(smoothClosed([[-3.8, 22], [3.8, 22], [4.4, 34], [2.4, 52], [0, 60], [-2.4, 52], [-4.4, 34]], 0.8));
  ctx.shadowColor = 'transparent';
  box(ctx, -4.8, 18, 9.6, 1, 0, 'rgba(90,58,12,0.55)');
  box(ctx, -2.6, 26, 1.4, 22, 0.7, 'rgba(255,255,255,0.4)');
}

/** For candy floss. floss: how much is on it, 0 .. 1 */
function drawStick(ctx: Ctx, floss: number): void {
  const top = floss * 15;
  ctx.fillStyle = across(ctx, 2.6, '#FFF0D2', '#DDB67E', '#94683A');
  ctx.beginPath();
  ctx.moveTo(-1.1, top);
  ctx.lineTo(1.1, top);
  ctx.lineTo(2.5, 60);
  ctx.lineTo(-2.5, 60);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(120,80,40,0.5)';
  ctx.lineWidth = 0.5;
  ctx.stroke(smoothOpen([[0.4, top + 4], [0.9, 34], [0.6, 57]]));
  ctx.fillStyle = '#B3123B';
  ctx.fillRect(-2.2, 47, 4.4, 3);
}

function drawIceSpray(ctx: Ctx): void {
  // the nozzle is a little away: you must see what you hit
  const cold = ctx.createLinearGradient(0, -3, 0, 13);
  cold.addColorStop(0, 'rgba(226,246,255,0)');
  cold.addColorStop(0.5, 'rgba(226,246,255,0.55)');
  cold.addColorStop(1, 'rgba(240,252,255,0.9)');
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = cold;
  ctx.beginPath();
  ctx.moveTo(-8.4, -3);
  ctx.lineTo(8.4, -3);
  ctx.lineTo(1, 13);
  ctx.lineTo(-1, 13);
  ctx.fill();
  ctx.shadowColor = SHADOW;
  box(ctx, -2.6, 12, 5.2, 5, 1.2, across(ctx, 3, '#FFFFFF', '#D3DCE4', '#7F8C98'));
  box(ctx, -5.6, 16, 11.2, 6, 2.4, across(ctx, 6, '#FFFFFF', '#C4D0DA', '#74828F'));
  box(ctx, -8.6, 21, 17.2, 39, 3, across(ctx, 8.6, '#BFE6FA', '#3E97CF', '#17568A'));
  ctx.shadowColor = 'transparent';
  box(ctx, -8.6, 23.4, 17.2, 1.6, 0, 'rgba(255,255,255,0.65)');
  box(ctx, -8.6, 31, 17.2, 18, 0, across(ctx, 8.6, '#FFFFFF', '#F2FAFF', '#C2DCEC'));
  flake(ctx, 0, 40, 6.6, '#3E97CF', 1.1);
  box(ctx, -6.6, 27, 1.7, 30, 0.8, 'rgba(255,255,255,0.7)');
  // it is so cold that it drips
  ctx.fillStyle = 'rgba(232,248,255,0.95)';
  for (const [x, y] of [[-8, 28], [8.2, 52], [-8.2, 54]]) ctx.fill(ellipse(x, y, 0.9, 1.6));
}

function drawHammer(ctx: Ctx): void {
  box(ctx, -1.9, 3, 3.8, 57, 1.8, wood(ctx, 1.9));
  box(ctx, -2.5, 40, 5, 19, 2.4, across(ctx, 2.5, '#E2486E', '#B3123B', '#7C0A28'));
  const head = ctx.createLinearGradient(0, -5, 0, 5);
  head.addColorStop(0, '#F8FAFC');
  head.addColorStop(0.4, '#B9C2CB');
  head.addColorStop(1, '#5D6771');
  ctx.fillStyle = head;
  ctx.fill(smoothClosed([[-10, -4.4], [-6, -4.4], [-4.6, -3], [4.6, -3], [6, -4.4], [10, -4.4], [10, 4.4], [6, 4.4], [4.6, 3], [-4.6, 3], [-6, 4.4], [-10, 4.4]], 0.24));
  ctx.shadowColor = 'transparent';
  box(ctx, -9.4, -3.4, 18.8, 1.1, 0.5, 'rgba(255,255,255,0.85)');
  ctx.fillStyle = '#6E4018';
  ctx.fill(ellipse(0, 0, 1.5, 2.1));
  box(ctx, -1.6, 43, 1, 12, 0.5, 'rgba(255,255,255,0.45)');
  // splinters stick to it
  ctx.fillStyle = 'rgba(190,232,252,0.95)';
  for (const [x, y, r] of [[-9.4, 1, 1.1], [-8.6, 3.2, 0.8], [9.2, 2, 1]]) ctx.fill(circle(x, y, r));
}

/** full: slime in its glass, 0 .. 1 */
function drawSucker(ctx: Ctx, full: number): void {
  // the mouth is made of glass: you see what goes in
  ctx.fillStyle = 'rgba(214,240,226,0.5)';
  ctx.beginPath();
  ctx.moveTo(-8.4, 0);
  ctx.lineTo(8.4, 0);
  ctx.lineTo(3, 13);
  ctx.lineTo(-3, 13);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#7C0A28';
  ctx.stroke(ellipse(0, 0, 8.4, 3.6));
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#E2486E';
  ctx.stroke(ellipse(-0.3, -0.4, 8.4, 3.6));
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.fill(ellipse(-4, 6, 0.8, 4, 0.36));
  ctx.shadowColor = SHADOW;
  box(ctx, -3.6, 12, 7.2, 5, 1.2, brass(ctx, 3.6));
  box(ctx, -8.8, 17, 17.6, 24, 4, 'rgba(206,236,216,0.72)');
  ctx.shadowColor = 'transparent';
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-8.8, 17, 17.6, 24, 4);
  ctx.clip();
  const top = 41 - full * 22;
  const slime = ctx.createLinearGradient(0, top, 0, 41);
  slime.addColorStop(0, '#C9F76A');
  slime.addColorStop(1, '#3F9A22');
  ctx.fillStyle = slime;
  if (full > 0) ctx.fill(smoothClosed([[-12, top + 1], [-5, top - 0.8], [2, top + 1], [12, top - 0.6], [12, 50], [-12, 50]], 0.7));
  ctx.fillStyle = 'rgba(240,255,200,0.8)';
  for (let i = 0; i < full * 8; i++) ctx.fill(circle(-6 + ((i * 5.3) % 12.6), 39 - ((i * 4.1) % (full * 18 + 1)), 0.6 + (i % 3) * 0.4));
  ctx.restore();
  ctx.lineWidth = 0.9;
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.roundRect(-8.8, 17, 17.6, 24, 4);
  ctx.stroke();
  box(ctx, -6.9, 20, 1.5, 16, 0.7, 'rgba(255,255,255,0.8)');
  ctx.shadowColor = SHADOW;
  box(ctx, -7.2, 40, 14.4, 5, 1.6, brass(ctx, 7.2));
  box(ctx, -4.6, 44, 9.2, 16, 3.4, across(ctx, 4.6, '#E2486E', '#B3123B', '#7C0A28'));
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#F6DC95';
  ctx.fill(circle(0, 49, 1.7));
}

/** amount: how much is on it or in it, 0 .. 1 */
export function drawCastleTool(ctx: Ctx, tool: CastleTool, amount: number): void {
  switch (tool) {
    case 'pinsel':
      return drawDuster(ctx);
    case 'stab':
      return drawStick(ctx, amount);
    case 'eis':
      return drawIceSpray(ctx);
    case 'hammer':
      return drawHammer(ctx);
    case 'sauger':
      return drawSucker(ctx, amount);
  }
}
