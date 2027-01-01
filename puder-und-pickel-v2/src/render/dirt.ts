// Remembers roughly where the mirror is dirty. Asking the picture itself would cost a slow phone several pictures each time.

import type { Pt } from './geom';

/** The mirror in squares. */
const [COLS, ROWS] = [22, 32];
/** From here on a square counts as dirty. */
const SEEN = 0.3;
/** So much of the dirt stays in a square when the cloth touches it once. */
const SMEAR = 0.4;

export class Dirt {
  private cells = new Float32Array(COLS * ROWS);
  private w = 1;
  private h = 1;

  /** In pixels of the screen. What is there stays where it was in the picture. */
  resize(w: number, h: number): void {
    [this.w, this.h] = [w, h];
  }

  clear(): void {
    this.cells.fill(0);
  }

  /** A splat, or the end of a drop that ran down. */
  add(x: number, y: number, r: number): void {
    const own = this.cellAt(x, y);
    if (own !== null) this.cells[own] = 1;
    this.each((cx, cy, i) => {
      if (Math.hypot(cx - x, cy - y) < r) this.cells[i] = 1;
    });
  }

  /** The cloth goes along this line. */
  rub(x0: number, y0: number, x1: number, y1: number, r: number): void {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const long = dx * dx + dy * dy;
    this.each((cx, cy, i) => {
      if (!this.cells[i]) return;
      const t = long ? Math.min(1, Math.max(0, ((cx - x0) * dx + (cy - y0) * dy) / long)) : 0;
      if (Math.hypot(cx - x0 - dx * t, cy - y0 - dy * t) < r) this.cells[i] *= SMEAR;
    });
  }

  /** How much of the mirror is dirty, 0..1. */
  get share(): number {
    return this.dirty.length / this.cells.length;
  }

  at(x: number, y: number): boolean {
    const i = this.cellAt(x, y);
    return i !== null && this.cells[i] >= SEEN;
  }

  /** Any dirty place. */
  pick(rng: () => number): Pt | null {
    const all = this.dirty;
    if (!all.length) return null;
    const i = all[Math.floor(rng() * all.length)];
    return [(((i % COLS) + 0.3 + rng() * 0.4) * this.w) / COLS, ((Math.floor(i / COLS) + 0.3 + rng() * 0.4) * this.h) / ROWS];
  }

  private get dirty(): number[] {
    return Array.from(this.cells.keys()).filter((i) => this.cells[i] >= SEEN);
  }

  private cellAt(x: number, y: number): number | null {
    const [cx, cy] = [Math.floor((x / this.w) * COLS), Math.floor((y / this.h) * ROWS)];
    return cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS ? null : cy * COLS + cx;
  }

  private each(todo: (x: number, y: number, i: number) => void): void {
    for (let i = 0; i < this.cells.length; i++) todo((((i % COLS) + 0.5) * this.w) / COLS, ((Math.floor(i / COLS) + 0.5) * this.h) / ROWS, i);
  }
}
