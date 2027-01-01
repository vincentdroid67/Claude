// What the rasp takes off: it flies, and lies in a heap at the bottom of the mirror.

import type { Eye } from './closeup';
import { drawFlake } from './foot-dirt';
import { range } from '../game/rng';

/** Hard skin falls like grated cheese and lies in a heap at the bottom of the mirror. All in css pixels. */
export class Shavings {
  private flying: { x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; seed: number }[] = [];
  /** came off, but nobody has seen it yet */
  private waiting: { n: number; x: number; y: number } = { n: 0, x: 0, y: 0 };
  private heap: { ctx: CanvasRenderingContext2D; key: string } | null = null;
  private tops: number[] = [];
  private h = 0;
  /** the heap is swept off the mirror */
  private gone = 1;

  constructor(private calm: boolean) {}

  add(n: number, x: number, y: number): void {
    this.waiting = { n: this.waiting.n + n, x, y };
  }

  sweep(): void {
    this.flying = [];
    if (this.gone === 1) this.gone = 0.999;
  }

  get busy(): boolean {
    return this.flying.length > 0 || this.waiting.n >= 1 || (this.gone > 0 && this.gone < 1);
  }

  update(dt: number): void {
    if (this.gone < 1 && this.gone > 0) {
      this.gone = Math.max(0, this.gone - dt / 0.4);
      if (!this.gone) {
        this.heap = null;
        this.tops = [];
      }
    }
    for (const f of this.flying) {
      f.vy += 1300 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.turn += f.spin * dt;
    }
    if (!this.heap) return;
    this.flying = this.flying.filter((f) => {
      const col = Math.floor(f.x / 12);
      const top = this.tops[col] ?? 0;
      if (f.y < this.h - top - f.size * 0.4) return true;
      this.land(f, col);
      return false;
    });
  }

  private land(f: { x: number; size: number; turn: number; seed: number }, col: number): void {
    const top = this.tops[col] ?? 0;
    const c = this.heap!.ctx;
    c.save();
    c.translate(f.x, this.h - top - f.size * 0.3);
    c.rotate(f.turn);
    drawFlake(c, f.size, f.seed);
    c.restore();
    // never so high that it hides the foot
    for (const [i, k] of [[col - 1, 0.12], [col, 0.3], [col + 1, 0.12]]) this.tops[i] = Math.min(30, (this.tops[i] ?? 0) + f.size * k);
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, cam: Eye): void {
    this.h = h;
    const key = `${w} ${h} ${dpr}`;
    if (this.waiting.n >= 1 && this.heap?.key !== key) {
      const c = document.createElement('canvas');
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const heap = c.getContext('2d')!;
      heap.scale(dpr, dpr);
      this.heap = { ctx: heap, key };
      this.tops = [];
      this.gone = 1;
    }
    const { waiting } = this;
    while (waiting.n >= 1) {
      waiting.n--;
      const [x, y] = [(waiting.x - cam.x) * cam.s + w / 2, (waiting.y - cam.y) * cam.s + h / 2];
      const size = range(Math.random, 5, 9.5);
      const f = { x: this.calm ? Math.random() * w : x + (Math.random() - 0.5) * 30, y: y + 8, vx: (Math.random() - 0.5) * 150, vy: range(Math.random, -170, 10), turn: Math.random() * 6, spin: (Math.random() - 0.5) * 14, size, seed: Math.floor(Math.random() * 100) };
      if (this.calm) this.land(f, Math.floor(f.x / 12));
      else if (this.flying.length < 70) this.flying.push(f);
    }
    if (this.heap && this.heap.key === key && this.gone > 0) ctx.drawImage(this.heap.ctx.canvas, 0, this.gone < 1 ? (1 - this.gone) * 60 : 0, w, h);
    for (const f of this.flying) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.turn);
      drawFlake(ctx, f.size, f.seed);
      ctx.restore();
    }
  }
}
