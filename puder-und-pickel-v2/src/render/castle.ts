// The haunted castle: the great hall in the mirror, and the whole castle on its hill for the postcard.
// Two layers and what moves between them: the hall with its big window, bats and ghosts, and the arch of stone you look through.

import { makeRng, range, type Rng } from '../game/rng';
import { darken, lighten, mix, rgba } from '../game/color';
import { at, cloud, glow, oval, shade } from './scenery';
import { moon } from './window';

type Ctx = CanvasRenderingContext2D;

const GOLD = '#D9A441';
const FLAME = '#FFB347';
/** Where the floor begins (share of the height). */
const FLOOR = 0.8;

/** Everything is placed by shares of the picture, so it fits a high and a low mirror. */
interface Hall {
  /** the big window */
  window: { x: number; y: number; w: number; h: number };
  /** the picture on the wall */
  frame: { x: number; y: number; w: number; h: number };
  torch: { x: number; y: number };
  coffin: { x: number; y: number; w: number; h: number };
  /** one hundredth of the short side */
  u: number;
}

function layout(w: number, h: number): Hall {
  const u = Math.min(w, h) / 100;
  return {
    window: { x: w * 0.08, y: h * 0.07, w: w * 0.5, h: h * 0.52 },
    frame: { x: w * 0.7, y: h * 0.17, w: w * 0.2, h: h * 0.23 },
    torch: { x: w * 0.72, y: h * 0.52 },
    coffin: { x: w * 0.1, y: h * 0.71, w: w * 0.46, h: h * 0.12 },
    u,
  };
}

/** A pointed arch. */
function archPath({ x, y, w, h }: Hall['window'], grow = 0): Path2D {
  const [l, r, top, foot] = [x - grow, x + w + grow, y - grow * 1.25, y + h + grow * 0.4];
  const spring = top + (w + grow * 2) * 0.62;
  const p = new Path2D();
  p.moveTo(l, foot);
  p.lineTo(l, spring);
  p.quadraticCurveTo(l, top + (spring - top) * 0.32, (l + r) / 2, top);
  p.quadraticCurveTo(r, top + (spring - top) * 0.32, r, spring);
  p.lineTo(r, foot);
  p.closePath();
  return p;
}

const starsAbove = (ctx: Ctx, w: number, h: number, r: Rng, n: number): void => {
  for (let i = 0; i < n; i++) oval(ctx, r() * w, r() * h, range(r, 0.5, 1.2), range(r, 0.5, 1.2), `rgba(255,244,225,${range(r, 0.25, 0.95)})`);
};

/** Fir trees, one behind the other. */
function firs(ctx: Ctx, w: number, foot: number, tall: number, color: string, r: Rng): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let x = -tall * 0.2; x < w + tall * 0.2; x += tall * range(r, 0.22, 0.4)) {
    const t = tall * range(r, 0.55, 1);
    for (const [k, wide] of [[0, 0.13], [0.28, 0.2], [0.55, 0.27]]) {
      ctx.moveTo(x, foot - t * (1 - k));
      ctx.lineTo(x + t * wide, foot - t * (0.58 - k * 0.95));
      ctx.lineTo(x - t * wide, foot - t * (0.58 - k * 0.95));
      ctx.closePath();
    }
  }
  ctx.fill();
  ctx.fillRect(0, foot - tall * 0.14, w, tall * 0.16);
}

/** Big stones, every one a little different. */
function stones(ctx: Ctx, w: number, h: number, wall: readonly string[], u: number): void {
  const r = makeRng(77);
  const high = u * 11;
  shade(ctx, 0, h, [[0, wall[0]], [1, wall[1]]], w);
  for (let row = 0, y = 0; y < h; row++, y += high) {
    for (let x = row % 2 ? -u * 9 : -u * 2; x < w; ) {
      const long = u * range(r, 15, 25);
      const [a, b, c, d] = [x + u * 0.5, y + u * 0.5, long - u, high - u];
      ctx.fillStyle = r() < 0.5 ? `rgba(255,240,255,${range(r, 0, 0.07)})` : `rgba(12,4,24,${range(r, 0, 0.2)})`;
      ctx.beginPath();
      ctx.roundRect(a, b, c, d, u * 1.2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,236,255,0.1)';
      ctx.fillRect(a + u, b, c - u * 2, u * 0.5);
      ctx.fillStyle = 'rgba(10,2,20,0.3)';
      ctx.fillRect(a + u, b + d - u * 0.5, c - u * 2, u * 0.9);
      x += long;
    }
  }
}

/** Black and light tiles that get smaller towards the wall. */
function tiles(ctx: Ctx, w: number, h: number, wall: string): void {
  const top = h * FLOOR;
  const deep = h - top;
  shade(ctx, top, h, [[0, darken(wall, 0.45)], [1, darken(wall, 0.15)]], w);
  const rows = [0, 0.13, 0.32, 0.59, 1];
  const line = (i: number, k: number): number => w / 2 + (i * w * (0.09 + 0.12 * k));
  ctx.fillStyle = rgba(lighten(wall, 0.4), 0.34);
  rows.slice(1).forEach((to, j) => {
    const from = rows[j];
    for (let i = -7; i < 7; i++) {
      if ((i + j) % 2) continue;
      ctx.beginPath();
      ctx.moveTo(line(i, from), top + deep * from);
      ctx.lineTo(line(i + 1, from), top + deep * from);
      ctx.lineTo(line(i + 1, to), top + deep * to);
      ctx.lineTo(line(i, to), top + deep * to);
      ctx.fill();
    }
  });
  ctx.fillStyle = 'rgba(8,2,16,0.45)';
  ctx.fillRect(0, top - h * 0.004, w, h * 0.012);
}

/** The bars and the ring of stone in the window. */
function tracery(ctx: Ctx, { window: b, u }: Hall, stone: string): void {
  const mid = b.x + b.w / 2;
  const spring = b.y + b.w * 0.62;
  for (const [color, width, dx] of [[darken(stone, 0.45), 2.6, 0.4], [stone, 1.7, 0]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = u * width;
    ctx.beginPath();
    ctx.moveTo(mid + dx * u, b.y + b.w * 0.42);
    ctx.lineTo(mid + dx * u, b.y + b.h);
    for (const k of [0, 1]) {
      const l = b.x + (k * b.w) / 2;
      ctx.moveTo(l + dx * u, spring + b.w * 0.06);
      ctx.quadraticCurveTo(l + dx * u, spring - b.w * 0.1, l + b.w / 4 + dx * u, spring - b.w * 0.18);
      ctx.quadraticCurveTo(l + b.w / 2 + dx * u, spring - b.w * 0.1, l + b.w / 2 + dx * u, spring + b.w * 0.06);
    }
    ctx.moveTo(mid + b.w * 0.115 + dx * u, b.y + b.w * 0.27);
    ctx.arc(mid + dx * u, b.y + b.w * 0.27, b.w * 0.115, 0, Math.PI * 2);
    ctx.stroke();
    ctx.lineWidth = u * width * 0.5;
    ctx.beginPath();
    for (const t of [0.3, 0.6]) {
      const y = spring + (b.y + b.h - spring) * t;
      ctx.moveTo(b.x, y + dx * u);
      ctx.lineTo(b.x + b.w, y + dx * u);
    }
    ctx.stroke();
  }
}

/** Great-great-great-aunt Walburga. Her eyes are painted by `Haunting`: they follow you. */
function portrait(ctx: Ctx, { frame: f, u }: Hall, night: boolean): void {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = u * 4;
  ctx.shadowOffsetY = u * 1.6;
  ctx.fillStyle = at(night, GOLD, 0.45);
  ctx.beginPath();
  ctx.roundRect(f.x - u * 2.6, f.y - u * 2.6, f.w + u * 5.2, f.h + u * 5.2, u * 1.4);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = at(night, '#FFE2A0', 0.45);
  ctx.lineWidth = u * 0.7;
  ctx.strokeRect(f.x - u * 1.5, f.y - u * 1.5, f.w + u * 3, f.h + u * 3);
  ctx.save();
  ctx.beginPath();
  ctx.rect(f.x, f.y, f.w, f.h);
  ctx.clip();
  shade(ctx, f.y, f.y + f.h, [[0, at(night, '#4A3B2A', 0.4)], [1, at(night, '#231812', 0.4)]], f.x + f.w);
  const { x, y, s } = faceIn(f);
  // the bun, the face, the collar like a plate, the dress
  oval(ctx, x, y - s * 0.98, s * 0.42, s * 0.34, at(night, '#8E8894', 0.4));
  oval(ctx, x, y - s * 0.25, s * 0.86, s * 0.98, at(night, '#A9A3AE', 0.4));
  ctx.fillStyle = at(night, '#2A1230', 0.3);
  ctx.beginPath();
  ctx.moveTo(x - s * 1.7, y + s * 3);
  ctx.quadraticCurveTo(x - s * 1.5, y + s * 1.1, x, y + s * 1.05);
  ctx.quadraticCurveTo(x + s * 1.5, y + s * 1.1, x + s * 1.7, y + s * 3);
  ctx.fill();
  oval(ctx, x, y + s * 1.12, s * 1.12, s * 0.3, at(night, '#EFE7DA', 0.4));
  oval(ctx, x, y + s * 1.06, s * 0.6, s * 0.14, at(night, '#B9AE9E', 0.4));
  oval(ctx, x, y, s * 0.68, s * 0.92, at(night, '#D9D6C4', 0.35));
  oval(ctx, x + s * 0.3, y + s * 0.1, s * 0.34, s * 0.7, 'rgba(70,60,70,0.22)');
  ctx.strokeStyle = at(night, '#4A3A40', 0.3);
  ctx.lineWidth = Math.max(0.8, s * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const k of [-1, 1]) {
    ctx.moveTo(x + k * s * 0.12, y - s * 0.32);
    ctx.lineTo(x + k * s * 0.46, y - s * 0.46);
  }
  ctx.moveTo(x, y - s * 0.1);
  ctx.quadraticCurveTo(x + s * 0.2, y + s * 0.3, x - s * 0.04, y + s * 0.3);
  ctx.moveTo(x - s * 0.24, y + s * 0.6);
  ctx.quadraticCurveTo(x, y + s * 0.5, x + s * 0.24, y + s * 0.6);
  ctx.stroke();
  ctx.restore();
}

/** The middle of the painted face, and its size. */
const faceIn = (f: Hall['frame']): { x: number; y: number; s: number } => ({ x: f.x + f.w / 2, y: f.y + f.h * 0.42, s: Math.min(f.w * 0.36, f.h * 0.27) });

/** A knight without anybody inside. He holds the torch. */
function knight(ctx: Ctx, w: number, h: number, { torch, u }: Hall, night: boolean): void {
  const steel = at(night, '#A9AEBE', 0.42);
  const [x, foot, s] = [w * 0.85, h * 0.975, h * 0.0415];
  const metal = ctx.createLinearGradient(x - s * 1.6, 0, x + s * 1.6, 0);
  metal.addColorStop(0, darken(steel, 0.15));
  metal.addColorStop(0.3, lighten(steel, 0.5));
  metal.addColorStop(0.62, steel);
  metal.addColorStop(1, darken(steel, 0.5));
  oval(ctx, x, foot, s * 2.4, s * 0.5, 'rgba(6,0,14,0.45)');
  const part = (dx: number, y0: number, wide: number, long: number, round: number): void => {
    ctx.beginPath();
    ctx.roundRect(x + (dx - wide / 2) * s, foot - y0 * s, wide * s, long * s, round * s);
    ctx.fill();
  };
  ctx.fillStyle = metal;
  for (const k of [-1, 1]) {
    part(k * 0.62, 3.6, 0.82, 3.1, 0.3);
    part(k * 0.7, 0.62, 1.05, 0.62, 0.3);
    part(k * 1.5, 7.2, 0.68, k < 0 ? 1.8 : 3.2, 0.32);
  }
  // the arm with the torch
  ctx.strokeStyle = metal;
  ctx.lineWidth = s * 0.66;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - s * 1.5, foot - s * 5.6);
  ctx.lineTo(torch.x + u, torch.y + s * 2.9);
  ctx.stroke();
  part(0, 4.4, 2, 1.2, 0.4);
  part(0, 7.4, 2.3, 3.3, 0.8);
  for (const k of [-1, 1]) oval(ctx, x + k * s * 1.36, foot - s * 7, s * 0.72, s * 0.6, darken(steel, k < 0 ? 0.02 : 0.32));
  ctx.fillStyle = metal;
  part(0, 9.9, 1.72, 2.4, 0.7);
  ctx.fillStyle = '#0E0716';
  ctx.fillRect(x - s * 0.62, foot - s * 9.02, s * 1.24, s * 0.24);
  ctx.fillRect(x - s * 0.06, foot - s * 8.9, s * 0.12, s * 1);
  // the feather on top is far too pink for a knight
  ctx.fillStyle = at(night, '#D9487A', 0.4);
  ctx.beginPath();
  ctx.moveTo(x - s * 0.1, foot - s * 9.8);
  ctx.quadraticCurveTo(x - s * 0.5, foot - s * 11.7, x + s * 1.1, foot - s * 11.6);
  ctx.quadraticCurveTo(x + s * 1.9, foot - s * 11.2, x + s * 1.6, foot - s * 10.2);
  ctx.quadraticCurveTo(x + s * 0.9, foot - s * 11, x + s * 0.2, foot - s * 9.8);
  ctx.fill();
  ctx.fillStyle = at(night, '#6B4426', 0.4);
  ctx.beginPath();
  ctx.moveTo(torch.x - u * 1.5, torch.y);
  ctx.lineTo(torch.x + u * 1.5, torch.y);
  ctx.lineTo(torch.x + u * 0.8, torch.y + s * 3.5);
  ctx.lineTo(torch.x - u * 0.4, torch.y + s * 3.5);
  ctx.fill();
  ctx.fillStyle = at(night, GOLD, 0.45);
  ctx.fillRect(torch.x - u * 1.9, torch.y - u * 0.4, u * 3.8, u * 1.3);
}

/** The box itself. Its lid belongs to `Haunting`: somebody looks out. */
function coffin(ctx: Ctx, { coffin: c, u }: Hall, night: boolean): void {
  oval(ctx, c.x + c.w * 0.5, c.y + c.h * 1.02, c.w * 0.56, c.h * 0.2, 'rgba(6,0,14,0.5)');
  const wood = at(night, '#6B3B26', 0.4);
  const side = new Path2D();
  side.moveTo(c.x, c.y);
  side.lineTo(c.x + c.w, c.y);
  side.lineTo(c.x + c.w * 0.96, c.y + c.h);
  side.lineTo(c.x + c.w * 0.05, c.y + c.h);
  side.closePath();
  const g = ctx.createLinearGradient(0, c.y, 0, c.y + c.h);
  g.addColorStop(0, lighten(wood, 0.14));
  g.addColorStop(1, darken(wood, 0.4));
  ctx.fillStyle = g;
  ctx.fill(side);
  ctx.strokeStyle = rgba(darken(wood, 0.5), 0.7);
  ctx.lineWidth = Math.max(0.8, u * 0.4);
  ctx.beginPath();
  for (const t of [0.35, 0.68]) {
    ctx.moveTo(c.x + c.w * 0.03 * t, c.y + c.h * t);
    ctx.lineTo(c.x + c.w * (1 - 0.04 * t), c.y + c.h * t);
  }
  ctx.stroke();
  for (const t of [0.2, 0.5, 0.8]) {
    oval(ctx, c.x + c.w * t, c.y + c.h * 0.52, u * 2.1, u * 0.9, at(night, GOLD, 0.45));
    oval(ctx, c.x + c.w * t, c.y + c.h * 0.52, u * 1.2, u * 0.35, darken(wood, 0.3));
  }
}

/** The hall with everything that does not move. */
export function drawHall(ctx: Ctx, w: number, h: number, wall: readonly string[], night = false): void {
  const hall = layout(w, h);
  const { window: b, u } = hall;
  const r = makeRng(1313);
  shade(ctx, 0, b.y + b.h, night ? [[0, '#050818'], [0.6, '#171B45'], [1, '#33386E']] : [[0, '#2C1B4E'], [0.5, '#7A3A70'], [0.82, '#D9695A'], [1, '#F2A65E']], w);
  starsAbove(ctx, b.x + b.w, b.h * 0.6, r, 46);
  moon(ctx, b.x + b.w * 0.29, b.y + b.h * 0.4, b.w * 0.135);
  firs(ctx, b.x + b.w, b.y + b.h, b.h * 0.2, night ? '#1A1C46' : '#5E2F5C', r);
  firs(ctx, b.x + b.w, b.y + b.h, b.h * 0.12, night ? '#0D0E2A' : '#331A3E', r);
  // the wall has a hole where the window is
  ctx.save();
  const hole = archPath(b);
  const all = new Path2D();
  all.rect(0, 0, w, h);
  all.addPath(hole);
  ctx.clip(all, 'evenodd');
  stones(ctx, w, h, wall, u);
  const stone = mix(wall[0], at(night, '#CFC4DC', 0.4), 0.55);
  ctx.fillStyle = 'rgba(8,2,18,0.4)';
  ctx.fill(archPath(b, u * 5.6));
  ctx.fillStyle = stone;
  ctx.fill(archPath(b, u * 4.2));
  ctx.strokeStyle = rgba(lighten(stone, 0.5), 0.7);
  ctx.lineWidth = u * 0.5;
  ctx.stroke(archPath(b, u * 4.2));
  ctx.strokeStyle = rgba(darken(stone, 0.5), 0.8);
  ctx.lineWidth = u * 1.4;
  ctx.stroke(hole);
  ctx.restore();
  tracery(ctx, hall, stone);
  ctx.fillStyle = lighten(stone, 0.12);
  ctx.fillRect(b.x - u * 6.5, b.y + b.h, b.w + u * 13, u * 3.4);
  ctx.fillStyle = darken(stone, 0.4);
  ctx.fillRect(b.x - u * 5.5, b.y + b.h + u * 3.4, b.w + u * 11, u * 1.2);
  tiles(ctx, w, h, wall[1]);
  portrait(ctx, hall, night);
  coffin(ctx, hall, night);
  knight(ctx, w, h, hall, night);
}

/** A web in a corner: threads from there, and arches between them. */
function web(ctx: Ctx, x: number, y: number, size: number, side: 1 | -1, r: Rng): void {
  const n = 6;
  const rays = Array.from({ length: n }, (_, i): [number, number] => {
    const a = (i / (n - 1)) * (Math.PI / 2);
    return [a, size * (0.72 + 0.28 * Math.abs(Math.cos(a * 2))) * range(r, 0.88, 1.1)];
  });
  const point = ([a, long]: [number, number], k: number): [number, number] => [x + side * Math.cos(a) * long * k, y + Math.sin(a) * long * k];
  ctx.strokeStyle = 'rgba(236,230,246,0.62)';
  ctx.lineWidth = Math.max(0.7, size * 0.008);
  ctx.beginPath();
  for (const ray of rays) {
    ctx.moveTo(x, y);
    ctx.lineTo(...point(ray, 1));
  }
  for (const k of [0.22, 0.4, 0.58, 0.76, 0.93])
    rays.slice(1).forEach((ray, i) => {
      const [from, to] = [point(rays[i], k), point(ray, k)];
      const [mx, my] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      ctx.moveTo(...from);
      ctx.quadraticCurveTo(mx + (x - mx) * 0.2, my + (y - my) * 0.2, ...to);
    });
  ctx.stroke();
}

/** The arch you look through, with old webs. */
export function drawGate(ctx: Ctx, w: number, h: number, wall: string, night = false): void {
  const u = Math.min(w, h) / 100;
  const stone = at(night, mix(wall, '#1A0F26', 0.45), 0.35);
  const post = u * 5;
  const arch = new Path2D();
  arch.moveTo(0, 0);
  arch.lineTo(w, 0);
  arch.lineTo(w, h);
  arch.lineTo(w - post, h);
  arch.lineTo(w - post, h * 0.16);
  arch.quadraticCurveTo(w - post * 1.2, h * 0.035, w / 2, h * 0.022);
  arch.quadraticCurveTo(post * 1.2, h * 0.035, post, h * 0.16);
  arch.lineTo(post, h);
  arch.lineTo(0, h);
  arch.closePath();
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = u * 5;
  ctx.fillStyle = stone;
  ctx.fill(arch);
  ctx.restore();
  ctx.strokeStyle = rgba(lighten(stone, 0.5), 0.55);
  ctx.lineWidth = u * 0.6;
  ctx.stroke(arch);
  ctx.strokeStyle = 'rgba(6,0,12,0.5)';
  ctx.lineWidth = Math.max(0.8, u * 0.4);
  ctx.beginPath();
  for (let y = h * 0.2; y < h; y += u * 14)
    for (const x of [0, w - post]) {
      ctx.moveTo(x, y);
      ctx.lineTo(x + post, y);
    }
  ctx.stroke();
  const r = makeRng(9);
  web(ctx, post * 0.6, h * 0.02, u * 32, 1, r);
  web(ctx, w - post * 0.6, h * 0.02, u * 25, -1, r);
}

/** What moves in the castle: clouds and bats outside, the fire, a painted lady who watches you, somebody in the coffin, and now and then a ghost. */
export class Haunting {
  private t = 0;
  private readonly hall: Hall;
  private readonly pane: Path2D;

  constructor(
    private readonly w: number,
    private readonly h: number,
    private readonly night: boolean,
  ) {
    this.hall = layout(w, h);
    this.pane = archPath(this.hall.window);
  }

  update(dt: number): void {
    this.t += dt;
  }

  draw(ctx: Ctx): void {
    ctx.save();
    this.sky(ctx);
    this.eyes(ctx);
    this.lid(ctx);
    this.fire(ctx);
    this.ghost(ctx);
    this.spider(ctx);
    ctx.restore();
  }

  private sky(ctx: Ctx): void {
    const { t, night } = this;
    const { x, y, w, h } = this.hall.window;
    ctx.save();
    ctx.clip(this.pane);
    const veil = night ? 'rgba(90,96,150,0.4)' : 'rgba(255,190,190,0.3)';
    cloud(ctx, x + (((t * 0.012 + 0.75) % 1.6) - 0.3) * w, y + h * 0.36, w * 0.09, veil);
    cloud(ctx, x + (((t * 0.008 + 0.2) % 1.6) - 0.3) * w, y + h * 0.52, w * 0.13, veil);
    for (const [k, speed, high, size] of [[0.55, 0.07, 0.3, 0.075], [0.85, 0.055, 0.47, 0.05], [0.15, 0.09, 0.6, 0.06]]) {
      const way = (k + t * speed) % 1.4;
      flutter(ctx, x + w * (1.2 - way), y + h * (high + 0.05 * Math.sin(t * 2.1 + k * 9)), w * size, Math.sin(t * 13 + k * 20));
    }
    ctx.restore();
  }

  /** Her eyes go from side to side. At night they glow. */
  private eyes(ctx: Ctx): void {
    const { t, night } = this;
    const { x, y, s } = faceIn(this.hall.frame);
    if (t % 5.3 > 5.12) return;
    const look = Math.max(-1, Math.min(1, Math.sin(t * 0.45 - 0.9) * 1.6));
    for (const k of [-1, 1]) {
      const at = x + k * s * 0.28;
      if (night) glow(ctx, at, y - s * 0.12, s * 0.5, '#FFE36B', 0.7);
      oval(ctx, at, y - s * 0.12, s * 0.17, s * 0.13, night ? '#FFF2A8' : '#FFFDF2');
      oval(ctx, at + look * s * 0.08, y - s * 0.11, s * 0.075, s * 0.085, '#1A0C16');
    }
  }

  /** The lid goes up a little. Two eyes look around, and it goes down again. */
  private lid(ctx: Ctx): void {
    const { t, night } = this;
    const { coffin: c, u } = this.hall;
    const open = Math.max(0, Math.min(1, 2.6 * Math.sin(t * 0.7 + 0.8) - 0.9));
    const lift = c.h * 0.42 * open;
    if (open > 0.02) {
      ctx.fillStyle = '#07030C';
      ctx.fillRect(c.x + c.w * 0.02, c.y - lift, c.w * 0.96, lift + u * 0.6);
      if (open > 0.5) {
        const [x, shut] = [c.x + c.w * (0.3 + 0.12 * Math.sin(t * 1.3)), t % 2.7 > 2.55];
        for (const k of [-1, 1]) oval(ctx, x + k * u * 2.2, c.y - lift * 0.42, u * 1.3, shut ? u * 0.2 : u * 1.1, '#FFE36B');
        if (!shut) for (const k of [-1, 1]) oval(ctx, x + k * u * 2.2 + u * 0.3 * Math.sin(t * 1.3), c.y - lift * 0.42, u * 0.45, u * 0.75, '#160A10');
        // four pale fingers on the edge
        for (let i = 0; i < 4; i++) oval(ctx, c.x + c.w * 0.62 + i * u * 2, c.y - u * 0.2, u * 0.8, u * 1.7, at(night, '#B9C7A6', 0.35));
      }
    }
    const wood = at(night, '#7D4A30', 0.4);
    ctx.save();
    ctx.translate(c.x + c.w, c.y - lift * 0.55);
    ctx.rotate(0.05 * open);
    ctx.fillStyle = wood;
    ctx.beginPath();
    ctx.moveTo(-c.w * 1.03, -lift * 0.45);
    ctx.lineTo(-c.w * 0.98, -lift * 0.45 - c.h * 0.32);
    ctx.lineTo(-c.w * 0.03, -c.h * 0.32);
    ctx.lineTo(c.w * 0.03, 0);
    ctx.fill();
    ctx.fillStyle = lighten(wood, 0.25);
    ctx.fillRect(-c.w * 0.97, -lift * 0.45 - c.h * 0.32, c.w * 0.94, Math.max(1, u * 0.5));
    ctx.restore();
  }

  private fire(ctx: Ctx): void {
    const { t } = this;
    const { torch, u } = this.hall;
    const beat = 1 + 0.08 * Math.sin(t * 9) + 0.05 * Math.sin(t * 23 + 1);
    glow(ctx, torch.x, torch.y - u * 4, u * 26 * beat, FLAME, this.night ? 0.5 : 0.36);
    for (const [k, color] of [[1, '#F2742B'], [0.7, '#FFB02E'], [0.4, '#FFF0B0']] as const) {
      const [tall, wide, sway] = [u * 10.5 * k * beat, u * 2.6 * k, u * 1.5 * k * Math.sin(t * 6 + k * 4)];
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(torch.x + sway, torch.y - tall);
      ctx.bezierCurveTo(torch.x + wide * 0.4 + sway * 0.6, torch.y - tall * 0.6, torch.x + wide * 1.3, torch.y - tall * 0.3, torch.x + wide * 0.5, torch.y);
      ctx.lineTo(torch.x - wide * 0.5, torch.y);
      ctx.bezierCurveTo(torch.x - wide * 1.3, torch.y - tall * 0.3, torch.x - wide * 0.4 + sway * 0.6, torch.y - tall * 0.6, torch.x + sway, torch.y - tall);
      ctx.fill();
    }
  }

  /** Floats through the hall and through the wall. */
  private ghost(ctx: Ctx): void {
    const { w, h, t } = this;
    const way = ((t + 3) % 17) / 9;
    if (way > 1) return;
    const s = Math.min(w, h) * 0.09;
    const [x, y] = [w * (1.15 - 1.3 * way), h * (0.5 + 0.03 * Math.sin(t * 1.7))];
    ctx.save();
    ctx.globalAlpha = 0.62 * Math.sin(way * Math.PI) ** 0.5;
    glow(ctx, x, y, s * 2.6, '#CFE9FF', 0.5);
    ctx.fillStyle = '#EAF4FF';
    ctx.beginPath();
    ctx.moveTo(x - s * 0.8, y + s * 1.3);
    ctx.bezierCurveTo(x - s * 1.05, y - s * 1.5, x + s * 0.95, y - s * 1.5, x + s * 0.8, y + s * 0.9);
    for (let i = 0; i < 4; i++) {
      const [from, to] = [x + s * (0.8 - i * 0.4), x + s * (0.4 - i * 0.4)];
      ctx.quadraticCurveTo((from + to) / 2, y + s * (1.7 + 0.25 * Math.sin(t * 5 + i * 1.8)), to, y + s * (1.05 + 0.08 * i));
    }
    ctx.fill();
    ctx.globalAlpha = 0.9 * Math.sin(way * Math.PI) ** 0.5;
    for (const k of [-0.36, 0.2]) oval(ctx, x + k * s, y - s * 0.3, s * 0.13, s * 0.2, '#2B2147');
    oval(ctx, x - s * 0.08, y + s * 0.22, s * 0.16, s * 0.24, '#2B2147');
    ctx.restore();
  }

  /** Goes up and down its thread, in the corner. */
  private spider(ctx: Ctx): void {
    const { w, h, t } = this;
    const { u } = this.hall;
    const [x, y] = [w * 0.93 - u * 4, h * (0.12 + 0.045 * Math.sin(t * 0.5))];
    ctx.strokeStyle = 'rgba(236,230,246,0.7)';
    ctx.lineWidth = Math.max(0.6, u * 0.25);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.strokeStyle = '#0F0816';
    ctx.lineWidth = Math.max(0.8, u * 0.4);
    ctx.beginPath();
    for (const k of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const bend = Math.sin(t * 4 + i) * u * 0.2;
        ctx.moveTo(x, y + u * (0.6 + i * 0.5));
        ctx.quadraticCurveTo(x + k * u * 2.4, y + u * (i * 0.8 - 1.6) + bend, x + k * u * (2.7 + (i % 2) * 0.5), y + u * (i * 1.5 + 0.4) + bend);
      }
    ctx.stroke();
    oval(ctx, x, y + u * 2, u * 1.55, u * 1.9, '#0F0816');
    oval(ctx, x, y + u * 0.3, u * 0.95, u * 0.9, '#23142E');
    for (const k of [-1, 1]) oval(ctx, x + k * u * 0.4, y + u * 0.3, u * 0.24, u * 0.24, '#FF5A4A');
  }
}

/** A bat that beats its wings: -1 down .. 1 up. */
function flutter(ctx: Ctx, x: number, y: number, s: number, beat: number): void {
  const tip = -0.55 * beat * s;
  ctx.fillStyle = '#120818';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.2, y - s * 0.12);
  for (const [k, l] of [[-0.18, -0.36], [-0.06, -0.14], [0.06, -0.14], [0.18, -0.36], [0.2, -0.12]]) ctx.lineTo(x + k * s, y + l * s);
  ctx.quadraticCurveTo(x + s * 0.7, y - s * 0.3 + tip * 0.7, x + s * 1.25, y + tip);
  ctx.quadraticCurveTo(x + s * 0.95, y + s * 0.08 + tip * 0.6, x + s * 0.8, y + s * 0.3 + tip * 0.4);
  ctx.quadraticCurveTo(x + s * 0.5, y + s * 0.02, x + s * 0.18, y + s * 0.36);
  ctx.lineTo(x, y + s * 0.22);
  ctx.lineTo(x - s * 0.18, y + s * 0.36);
  ctx.quadraticCurveTo(x - s * 0.5, y + s * 0.02, x - s * 0.8, y + s * 0.3 + tip * 0.4);
  ctx.quadraticCurveTo(x - s * 0.95, y + s * 0.08 + tip * 0.6, x - s * 1.25, y + tip);
  ctx.quadraticCurveTo(x - s * 0.7, y - s * 0.3 + tip * 0.7, x - s * 0.2, y - s * 0.12);
  ctx.fill();
}

// ---------------------------------------------------------------- the postcard

function tower(ctx: Ctx, x: number, foot: number, wide: number, tall: number, color: string, roof: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x - wide / 2, foot - tall, wide, tall);
  ctx.fillStyle = 'rgba(8,2,18,0.35)';
  ctx.fillRect(x + wide * 0.16, foot - tall, wide * 0.34, tall);
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(x - wide * 0.74, foot - tall + 1);
  ctx.quadraticCurveTo(x - wide * 0.12, foot - tall - wide * 0.7, x, foot - tall - wide * 2);
  ctx.quadraticCurveTo(x + wide * 0.12, foot - tall - wide * 0.7, x + wide * 0.74, foot - tall + 1);
  ctx.fill();
}

const lit = (ctx: Ctx, x: number, y: number, s: number): void => {
  glow(ctx, x, y, s * 3.6, '#FFD46B', 0.5);
  ctx.fillStyle = '#FFE08A';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.5, y + s);
  ctx.lineTo(x - s * 0.5, y - s * 0.3);
  ctx.quadraticCurveTo(x, y - s * 1.2, x + s * 0.5, y - s * 0.3);
  ctx.lineTo(x + s * 0.5, y + s);
  ctx.fill();
};

/** A pumpkin with a face, and a candle in it. */
function lantern(ctx: Ctx, x: number, y: number, s: number): void {
  glow(ctx, x, y, s * 3, '#FF9A3C', 0.4);
  for (const [dx, wide, color] of [[-0.62, 0.52, '#C9641A'], [0.62, 0.52, '#B5550F'], [-0.32, 0.56, '#E67E22'], [0.32, 0.56, '#D96F18'], [0, 0.5, '#F08F2E']] as const) oval(ctx, x + dx * s, y, wide * s, s * 0.8, color);
  ctx.fillStyle = '#4F7A35';
  ctx.fillRect(x - s * 0.12, y - s * 1.1, s * 0.24, s * 0.4);
  ctx.fillStyle = '#FFE77A';
  ctx.beginPath();
  for (const k of [-1, 1]) {
    ctx.moveTo(x + k * s * 0.18, y - s * 0.08);
    ctx.lineTo(x + k * s * 0.62, y - s * 0.12);
    ctx.lineTo(x + k * s * 0.4, y - s * 0.44);
  }
  ctx.moveTo(x - s * 0.66, y + s * 0.14);
  for (const [dx, dy] of [[-0.3, 0.28], [-0.2, 0.18], [0, 0.32], [0.2, 0.18], [0.3, 0.28], [0.66, 0.14], [0.34, 0.54], [-0.34, 0.54]]) ctx.lineTo(x + dx * s, y + dy * s);
  ctx.fill();
}

/** The whole castle on its hill, for the postcard. */
export function drawCastle(ctx: Ctx, w: number, h: number): void {
  const r = makeRng(66);
  const u = Math.min(w, h) / 100;
  shade(ctx, 0, h, [[0, '#1D1240'], [0.45, '#6A2F6B'], [0.78, '#E0705A'], [1, '#F5B26A']], w);
  starsAbove(ctx, w, h * 0.45, r, 50);
  moon(ctx, w * 0.74, h * 0.27, u * 13);
  cloud(ctx, w * 0.86, h * 0.36, u * 8, 'rgba(255,196,190,0.34)');
  cloud(ctx, w * 0.16, h * 0.2, u * 9, 'rgba(255,176,190,0.25)');
  firs(ctx, w, h * 0.86, h * 0.26, '#5A2A58', r);
  const hill = (peak: number, foot: number, color: string): void => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-u, h);
    ctx.lineTo(-u, h * foot);
    ctx.bezierCurveTo(w * 0.2, h * foot, w * 0.26, h * peak, w * 0.46, h * peak);
    ctx.bezierCurveTo(w * 0.68, h * peak, w * 0.74, h * foot, w + u, h * (foot + 0.02));
    ctx.lineTo(w + u, h);
    ctx.fill();
  };
  hill(0.62, 0.84, '#2B1838');
  const [stone, roof, foot] = ['#4A3560', '#2A1740', h * 0.66];
  for (const [x, wide, tall] of [[0.35, 0.05, 0.3], [0.58, 0.05, 0.27], [0.415, 0.062, 0.42], [0.515, 0.055, 0.36]]) tower(ctx, w * x, foot, w * wide, h * tall, stone, roof);
  ctx.fillStyle = mix(stone, '#6B5284', 0.4);
  ctx.fillRect(w * 0.345, h * 0.47, w * 0.24, foot - h * 0.47);
  for (let i = 0; i < 7; i++) ctx.fillRect(w * (0.345 + i * 0.0358), h * 0.445, w * 0.022, h * 0.03);
  ctx.fillStyle = '#1A0C28';
  ctx.beginPath();
  ctx.arc(w * 0.465, h * 0.59, u * 5, Math.PI, 0);
  ctx.lineTo(w * 0.465 + u * 5, foot);
  ctx.lineTo(w * 0.465 - u * 5, foot);
  ctx.fill();
  for (const [x, y, s] of [[0.415, 0.33, 3], [0.515, 0.38, 2.6], [0.35, 0.44, 2.2], [0.58, 0.46, 2.2], [0.39, 0.53, 2.4], [0.545, 0.53, 2.4]]) lit(ctx, w * x, h * y, u * s);
  hill(0.665, 0.9, '#1E1029');
  // the way up
  ctx.fillStyle = 'rgba(214,170,190,0.4)';
  ctx.beginPath();
  ctx.moveTo(w * 0.455, h * 0.66);
  ctx.bezierCurveTo(w * 0.62, h * 0.76, w * 0.36, h * 0.82, w * 0.5, h);
  ctx.lineTo(w * 0.64, h);
  ctx.bezierCurveTo(w * 0.44, h * 0.83, w * 0.68, h * 0.75, w * 0.478, h * 0.66);
  ctx.fill();
  for (const [x, y, s, beat] of [[0.62, 0.16, 6, 0.6], [0.85, 0.2, 4.4, -0.5], [0.27, 0.32, 4, 0.2], [0.7, 0.44, 3.4, 0.9]]) flutter(ctx, w * x, h * y, u * s, beat);
  for (const [x, y, s] of [[0.79, 0.9, 7.5], [0.9, 0.94, 5.4], [0.7, 0.95, 4.6]]) lantern(ctx, w * x, h * y, u * s);
}
