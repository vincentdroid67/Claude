// A fly on the mirror, seen from above, as close as nobody wants to see it. Around (0, 0), it looks up.

import { lighten, mix, rgba } from '../game/color';
import { circle, ellipse, lerp, smoothClosed, smoothOpen, type Pt } from './geom';
import type { GooColor } from './goo';

type Ctx = CanvasRenderingContext2D;

export interface FlyLook {
  flying: boolean;
  /** its trunk is in the pus */
  sips: boolean;
  /** 0 thin .. 1 full of pus */
  full: number;
}

const DARK = '#1E1A22';

/** t: seconds. 0 for people who asked for less motion. food: what it drinks */
export function drawBigFly(ctx: Ctx, f: FlyLook, food: GooColor, t: number): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // on the glass it throws a small shadow, in the air a far one
  ctx.fillStyle = `rgba(20,4,12,${f.flying ? 0.16 : 0.3})`;
  const off = f.flying ? 7 : 1.6;
  ctx.fill(ellipse(off * 0.6, 2 + off, 6.4, 9.6));
  drawLegs(ctx, f, t);
  drawBelly(ctx, f, food);
  drawChest(ctx);
  drawWings(ctx, f, t);
  drawHead(ctx, f, food, t);
}

/** Six hairy legs. When it does not drink it rubs its hands. */
function drawLegs(ctx: Ctx, f: FlyLook, t: number): void {
  const rub = f.flying || f.sips ? 0 : Math.sin(t * 22);
  const legs: [from: number, knee: Pt, foot: Pt][] = f.flying
    ? [[-3.4, [5, -5.5], [3.2, -8]], [-1, [6.4, 0.5], [5.2, 4.5]], [1.2, [5.4, 4.6], [3.8, 9.6]]]
    : [[-3.8, [5.6, -7.6], rub ? [1 + rub * 0.5, -11.6 + rub * 0.7] : [6.4, -11.5]], [-1, [8.4, -1.4], [11, 2]], [1.2, [7.2, 4.6], [9, 11]]];
  for (const side of [-1, 1]) {
    legs.forEach(([y, [kx, ky], [fx, fy]], i) => {
      const sway = f.flying ? Math.sin(t * 31 + i + side) * 0.5 : 0;
      const points: Pt[] = [[side * 2, y], [side * kx, ky + sway], [side * fx, fy + sway]];
      ctx.strokeStyle = DARK;
      ctx.lineWidth = 1;
      ctx.stroke(smoothOpen(points));
      ctx.lineWidth = 0.35;
      for (const k of [0.25, 0.5, 0.75]) {
        const [x, hy] = [side * lerp(kx, fx, k), lerp(ky, fy, k) + sway];
        ctx.beginPath();
        ctx.moveTo(x, hy);
        ctx.lineTo(x + side * 1.3, hy - 0.9);
        ctx.stroke();
      }
    });
  }
}

/** Shiny green. The more it drank, the rounder it is, and the more you see of it. */
function drawBelly(ctx: Ctx, { full }: FlyLook, food: GooColor): void {
  const [w, l] = [3.7 + full * 3, 5.2 + full * 2.8];
  const y = 2 + l * 0.8;
  const shine = ctx.createRadialGradient(-w * 0.35, y - l * 0.35, 0.4, 0, y, l * 1.1);
  shine.addColorStop(0, mix('#A8E0A0', food.light, full));
  shine.addColorStop(0.4, mix('#2F7F62', food.base, full * 0.9));
  shine.addColorStop(1, mix('#123A38', food.dark, full * 0.8));
  const belly = ellipse(0, y, w, l);
  ctx.fillStyle = shine;
  ctx.fill(belly);
  ctx.save();
  ctx.clip(belly);
  ctx.strokeStyle = rgba(DARK, 0.75 - full * 0.3);
  ctx.lineWidth = 0.9 - full * 0.3;
  for (const k of [-0.45, 0, 0.45]) ctx.stroke(smoothOpen([[-w, y + l * k - 0.6], [0, y + l * k + 0.7], [w, y + l * k - 0.6]]));
  ctx.restore();
  ctx.strokeStyle = DARK;
  ctx.lineWidth = 0.6;
  ctx.stroke(belly);
  bristles(ctx, 0, y, w, l, 0.3, 2.84, 9);
}

function drawChest(ctx: Ctx): void {
  const chest = smoothClosed([[0, -6], [3.3, -4.4], [3.7, -0.8], [2.2, 2.3], [-2.2, 2.3], [-3.7, -0.8], [-3.3, -4.4]]);
  ctx.fillStyle = '#3B3A45';
  ctx.fill(chest);
  ctx.strokeStyle = '#8A8894';
  ctx.lineWidth = 0.55;
  for (const x of [-1.9, -0.65, 0.65, 1.9]) ctx.stroke(smoothOpen([[x, -5], [x * 1.12, -1.5], [x * 0.8, 1.6]]));
  ctx.strokeStyle = DARK;
  ctx.lineWidth = 0.6;
  ctx.stroke(chest);
  bristles(ctx, 0, -1.8, 3.5, 4, -0.5, 3.64, 12);
}

function bristles(ctx: Ctx, x: number, y: number, w: number, h: number, from: number, to: number, n: number): void {
  ctx.strokeStyle = DARK;
  ctx.lineWidth = 0.32;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = lerp(from, to, i / (n - 1));
    const [cos, sin] = [Math.cos(a), Math.sin(a)];
    ctx.moveTo(x + cos * w * 0.96, y + sin * h * 0.96);
    ctx.lineTo(x + cos * (w + 1.5), y + sin * (h + 1.5) - 0.5);
  }
  ctx.stroke();
}

/** Folded on its back, or so fast that you only see where they were. */
function drawWings(ctx: Ctx, { flying, full }: FlyLook, t: number): void {
  for (const side of [-1, 1]) {
    if (flying) {
      ctx.fillStyle = 'rgba(220,232,240,0.3)';
      for (const a of [0.15, 0.55, 0.95]) {
        ctx.save();
        ctx.translate(side * 2.6, -2.6);
        ctx.rotate(side * (a + Math.sin(t * 61 + a * 9) * 0.3));
        ctx.fill(ellipse(side * 7, 0, 7.4, 2.8));
        ctx.restore();
      }
      continue;
    }
    ctx.save();
    ctx.translate(side * 2.1, -2.8);
    ctx.rotate(side * -(0.3 + full * 0.16));
    const wing = smoothClosed([[0, 0], [side * 2.5, 3.6], [side * 2.9, 9], [side * 0.9, 13.6], [-side * 1.3, 11], [-side * 1, 4]]);
    ctx.fillStyle = 'rgba(214,228,238,0.52)';
    ctx.fill(wing);
    ctx.strokeStyle = 'rgba(40,36,48,0.6)';
    ctx.lineWidth = 0.35;
    ctx.stroke(wing);
    for (const [ex, ey] of [[2.3, 8.6], [0.9, 12.6], [-0.8, 10.4]]) ctx.stroke(smoothOpen([[0, 0], [side * ex * 0.7, ey * 0.5], [side * ex, ey]]));
    ctx.stroke(smoothOpen([[side * 2.3, 6], [side * 0.6, 6.6], [-side * 0.9, 6.2]]));
    ctx.restore();
  }
}

function drawHead(ctx: Ctx, f: FlyLook, food: GooColor, t: number): void {
  if (f.sips) {
    // the trunk goes up and down, and a drop goes up in it
    const pump = Math.sin(t * 7);
    ctx.strokeStyle = '#4A3A2E';
    ctx.lineWidth = 1.5;
    ctx.stroke(smoothOpen([[0, -9], [0.3, -11], [0, -12.6 - pump * 0.5]]));
    ctx.fillStyle = '#6E5238';
    ctx.fill(ellipse(0, -13 - pump * 0.5, 1.9, 1));
    ctx.fillStyle = food.light;
    ctx.fill(circle(0.1, lerp(-12.4, -9.4, (t * 1.3) % 1), 0.7));
  }
  ctx.fillStyle = '#4A4852';
  ctx.fill(ellipse(0, -7.8, 2.6, 2.3));
  for (const side of [-1, 1]) {
    const eye = ellipse(side * 2.3, -7.9, 1.9, 2.5, side * 0.28);
    const glow = ctx.createRadialGradient(side * 2.3 - 0.6, -8.9, 0.2, side * 2.3, -7.9, 2.6);
    glow.addColorStop(0, lighten('#E0404A', 0.35));
    glow.addColorStop(0.45, '#B3123B');
    glow.addColorStop(1, '#4E0A1A');
    ctx.fillStyle = glow;
    ctx.fill(eye);
    ctx.strokeStyle = DARK;
    ctx.lineWidth = 0.45;
    ctx.stroke(eye);
    // feelers
    ctx.lineWidth = 0.5;
    ctx.stroke(smoothOpen([[side * 0.6, -9.6], [side * 1, -10.8], [side * 1.9, -11.4]]));
  }
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const side of [-1, 1]) ctx.fill(circle(side * 2.2 - 0.6, -9, 0.45));
}

/** What is left of it under a finger: wings and legs that stick in what it drank. */
export function drawFlatFly(ctx: Ctx, seed: number): void {
  const turn = (i: number) => Math.sin(seed * 1.7 + i * 2.4);
  ctx.lineCap = 'round';
  ctx.strokeStyle = DARK;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + turn(i) * 0.5;
    const at = (d: number, bend: number): Pt => [Math.cos(a + bend) * d, Math.sin(a + bend) * d];
    ctx.lineWidth = 1;
    ctx.stroke(smoothOpen([at(3, 0), at(7, turn(i) * 0.3), at(11 + turn(i + 3) * 2, turn(i) * 0.9)]));
  }
  ctx.fillStyle = '#2B2831';
  ctx.fill(smoothClosed([[-4, -3], [0, -5.4], [4.6, -2.6], [3.4, 1.6], [5, 5], [0, 4], [-4.6, 5.4], [-3, 1]]));
  ctx.fillStyle = '#2F7F62';
  ctx.fill(ellipse(1, 2.6, 2.4, 1.5, 0.5));
  ctx.fillStyle = '#B3123B';
  for (const side of [-1, 1]) ctx.fill(ellipse(side * 3.4, -6 + side * turn(1), 1.9, 1.5, side * 0.6));
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side * 3, 0);
    ctx.rotate(side * (0.9 + turn(side + 2) * 0.5));
    ctx.fillStyle = 'rgba(220,232,240,0.72)';
    ctx.fill(ellipse(side * 5.5, 0, 6.4, 2.6));
    ctx.strokeStyle = 'rgba(40,36,48,0.6)';
    ctx.lineWidth = 0.4;
    ctx.stroke(ellipse(side * 5.5, 0, 6.4, 2.6));
    ctx.stroke(smoothOpen([[0, 0], [side * 6, -0.8], [side * 11, 0.2]]));
    ctx.restore();
  }
}
