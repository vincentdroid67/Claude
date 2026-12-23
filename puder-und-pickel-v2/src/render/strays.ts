// Stray hairs around the brows. Every one comes out on its own, with the tweezers.

import { circle, lerp, type Pt } from './geom';
import { drawTweezers } from './pimples';
import type { Stray } from '../game/customer';
import { rgba } from '../game/color';

/** How far the tweezers have to go past the end of the hair. */
const TUG = 11;
const REACH = 16;

interface Hair extends Stray {
  out: boolean;
  /** red dot after plucking, fades */
  sore: number;
}

const tipOf = (s: Stray): Pt => [s.x + Math.cos(s.angle) * s.len, s.y + Math.sin(s.angle) * s.len];

function strokeHair(ctx: CanvasRenderingContext2D, root: Pt, tip: Pt, width: number, color: string, bend: number): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...root);
  ctx.quadraticCurveTo(lerp(root[0], tip[0], 0.5) + bend, lerp(root[1], tip[1], 0.5), ...tip);
  ctx.stroke();
}

export function drawStrays(ctx: CanvasRenderingContext2D, list: Stray[], color: string): void {
  for (const s of list) strokeHair(ctx, [s.x, s.y], tipOf(s), s.width, color, s.x < 200 ? -1.4 : 1.4);
}

export class StrayHairs {
  readonly hairs: Hair[];
  private held: Hair | null = null;
  /** the tips of the tweezers, and how far they are from the finger */
  private grip: Pt = [0, 0];
  private off: Pt = [0, 0];
  private falling: { x: number; y: number; vx: number; vy: number; rot: number; len: number; width: number; life: number }[] = [];

  constructor(
    list: Stray[],
    private color: string,
  ) {
    this.hairs = list.map((s) => ({ ...s, out: false, sore: 0 }));
  }

  get left(): number {
    return this.hairs.filter((s) => !s.out).length;
  }

  get busy(): boolean {
    return this.held !== null || this.falling.length > 0 || this.hairs.some((s) => s.sore > 0);
  }

  near(x: number, y: number): boolean {
    return this.hairs.some((s) => !s.out && Math.hypot(s.x - x, s.y - y) < 30);
  }

  grab(x: number, y: number): boolean {
    let best = REACH;
    this.held = null;
    for (const s of this.hairs) {
      if (s.out) continue;
      const [tx, ty] = tipOf(s);
      const d = Math.min(Math.hypot(tx - x, ty - y), Math.hypot(s.x - x, s.y - y), Math.hypot((s.x + tx) / 2 - x, (s.y + ty) / 2 - y));
      if (d < best) {
        best = d;
        this.held = s;
        // the tweezers start at the tip and move with the finger from there
        this.off = [tx - x, ty - y];
        this.grip = [tx, ty];
      }
    }
    return this.held !== null;
  }

  /** Returns true when the hair comes out. */
  pull(x: number, y: number): boolean {
    const s = this.held;
    if (!s) return false;
    this.grip = [x + this.off[0], y + this.off[1]];
    if (Math.hypot(this.grip[0] - s.x, this.grip[1] - s.y) < s.len + TUG) return false;
    s.out = true;
    s.sore = 1;
    this.falling.push({ x: this.grip[0], y: this.grip[1], vx: (Math.random() - 0.5) * 40, vy: -30, rot: Math.random() * 3, len: s.len, width: s.width, life: 0 });
    this.held = null;
    return true;
  }

  release(): void {
    this.held = null;
  }

  clearFalling(): void {
    this.held = null;
    this.falling = [];
    for (const s of this.hairs) s.sore = 0;
  }

  update(dt: number): void {
    for (const s of this.hairs) if (s.sore > 0) s.sore = Math.max(0, s.sore - dt * 0.6);
    this.falling = this.falling.filter((f) => {
      f.life += dt;
      f.vy += 420 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.rot += dt * 4;
      return f.life < 1.2;
    });
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const s of this.hairs) {
      if (s.sore <= 0) continue;
      ctx.fillStyle = rgba('#C8363A', 0.5 * s.sore);
      ctx.fill(circle(s.x, s.y, 2.6));
    }
    drawStrays(ctx, this.hairs.filter((s) => !s.out && s !== this.held), this.color);
  }

  drawOver(ctx: CanvasRenderingContext2D): void {
    const s = this.held;
    if (s) {
      strokeHair(ctx, [s.x, s.y], this.grip, s.width, this.color, 0);
      drawTweezers(ctx, this.grip);
    }
    for (const f of this.falling) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      strokeHair(ctx, [-f.len / 2, 0], [f.len / 2, 0], f.width, this.color, 2);
      ctx.restore();
    }
  }
}
