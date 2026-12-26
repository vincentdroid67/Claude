// Vinegar: whatever it hits foams, and then it is gone.

import { circle, clamp, ellipse } from '../geom';

type Ctx = CanvasRenderingContext2D;

/** Something small that stays on the skin when the big things are off. */
export interface Stain {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  /** untouched 0 .. 1 dissolved */
  gone: number;
  /** vinegar is on it */
  wet: boolean;
}

export const stain = (x: number, y: number, r: number): Stain => ({ x, y, r, gone: 0, wet: false });

/** So far the mist reaches, in units of the face. */
const MIST = 19;
/** So long it foams. */
const SECONDS = 1.1;

export class Vinegar {
  private mist: { x: number; y: number; t: number; r: number }[] = [];

  constructor(
    readonly stains: Stain[],
    private calm: boolean,
  ) {}

  /** how much is done, 0 .. 1 */
  get share(): number {
    return this.stains.length ? this.stains.reduce((sum, s) => sum + s.gone, 0) / this.stains.length : 1;
  }

  get done(): boolean {
    return this.stains.every((s) => s.gone >= 1);
  }

  get busy(): boolean {
    return this.mist.length > 0 || this.stains.some((s) => s.wet && s.gone < 1);
  }

  /** Is there something new under it? */
  spray(x: number, y: number): boolean {
    if (!this.calm && this.mist.length < 60) {
      for (let i = 0; i < 4; i++) {
        const [a, d] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * MIST];
        this.mist.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, t: 0, r: 0.7 + Math.random() * 1.6 });
      }
    }
    const fresh = this.stains.filter((s) => !s.wet && Math.hypot(s.x - x, s.y - y) < MIST + s.r * 0.5);
    for (const s of fresh) s.wet = true;
    return fresh.length > 0;
  }

  /** Did something foam? */
  update(dt: number): boolean {
    this.mist = this.mist.map((m) => ({ ...m, t: m.t + dt / 0.35 })).filter((m) => m.t < 1);
    const foaming = this.stains.filter((s) => s.wet && s.gone < 1);
    for (const s of foaming) s.gone = clamp(s.gone + dt / SECONDS, 0, 1);
    return foaming.length > 0;
  }

  /** The foam on top of it, and the mist. */
  draw(ctx: Ctx): void {
    this.stains.forEach((s, k) => {
      if (!s.wet || s.gone >= 1) return;
      const swell = Math.sin(Math.min(1, s.gone * 1.15) * Math.PI);
      const n = Math.round(9 + s.r * 1.6);
      const big = 0.85 + s.r / 14;
      for (let i = 0; i < n; i++) {
        const a = i * 2.4 + k;
        const d = Math.sqrt((i + 0.5) / n) * (s.r + 3.4) * (0.55 + 0.45 * swell);
        const r = big * (0.8 + ((i * 7 + k * 3) % 5) * 0.46) * swell * (this.calm ? 1 : 0.86 + 0.14 * Math.sin(s.gone * 30 + i * 1.7));
        if (r < 0.15) continue;
        const [x, y] = [s.x + Math.cos(a) * d, s.y + Math.sin(a) * d * 0.9 + s.gone * 2.4];
        ctx.fillStyle = 'rgba(150,140,110,0.4)';
        ctx.fill(circle(x + 0.3, y + 0.6, r));
        ctx.fillStyle = 'rgba(255,253,240,0.92)';
        ctx.fill(circle(x, y, r));
        ctx.fillStyle = 'rgba(226,214,160,0.5)';
        ctx.fill(ellipse(x + r * 0.2, y + r * 0.3, r * 0.6, r * 0.45));
        ctx.fillStyle = '#FFFFFF';
        ctx.fill(circle(x - r * 0.34, y - r * 0.36, r * 0.26));
      }
    });
    for (const m of this.mist) {
      ctx.fillStyle = `rgba(255,252,226,${0.75 * (1 - m.t)})`;
      ctx.fill(circle(m.x, m.y + m.t * 5, m.r * (1 - m.t * 0.4)));
    }
  }
}
