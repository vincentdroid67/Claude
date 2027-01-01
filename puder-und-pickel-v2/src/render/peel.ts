// A sheet that sticks to the face and gets pulled off. What is loose folds over and shows its back.

import { clamp, type Pt } from './geom';

/** The loose part comes towards you, so it looks shorter than it is. */
const SHORT = 0.34;
const FAR = 1200;

export class Peel {
  /** the way it is pulled, fixed by the first tug */
  private dir: Pt | null = null;
  private from = 0;
  private span = 1;
  private pulled = 0;
  private grip: { x: number; y: number; pulled: number } | null = null;

  /** gain: how much comes loose for the way of the finger. short: how long the loose part looks */
  constructor(
    private outline: Pt[],
    private gain = 1,
    private short = SHORT,
  ) {}

  /** Where to, or null before the first tug. */
  get way(): Pt | null {
    return this.dir;
  }

  /** 0 sticks everywhere .. 1 is off */
  get share(): number {
    return clamp(this.length / this.span, 0, 1);
  }

  /** So much of it is loose, along the way it is pulled. */
  get length(): number {
    return this.pulled / (1 + this.short);
  }

  /** Where the loose part begins, from one side to the other. Nothing is loose yet: null. */
  get edge(): [Pt, Pt] | null {
    const cut = this.cut();
    return cut && cut.edge.length > 1 ? [cut.edge[0], cut.edge[cut.edge.length - 1]] : null;
  }

  /** The outline of what still sticks. */
  get rest(): Pt[] {
    return this.cut()?.rest ?? this.outline;
  }

  /** The outline of what is loose, where it was before. */
  get flap(): Pt[] {
    return this.cut(-1)?.rest ?? [];
  }

  /** Where a point of it is now that it is folded over, and how far behind the fold it was. It still sticks: null. */
  lifted([x, y]: Pt): { at: Pt; far: number } | null {
    if (!this.dir) return null;
    const [nx, ny] = this.dir;
    const far = this.fold - x * nx - y * ny;
    const by = far * (1 + this.short);
    return far > 0 ? { at: [x + nx * by, y + ny * by], far } : null;
  }

  /** Cuts the outline in two, where it is folded. 1: what still sticks, -1: what is loose */
  private cut(side: 1 | -1 = 1): { rest: Pt[]; edge: Pt[] } | null {
    const { dir, outline } = this;
    if (!dir || this.pulled <= 0) return null;
    const over = ([x, y]: Pt): number => (x * dir[0] + y * dir[1] - this.fold) * side;
    const edge: Pt[] = [];
    const rest = outline.flatMap((p, i): Pt[] => {
      const next = outline[(i + 1) % outline.length];
      const [a, b] = [over(p), over(next)];
      const keep: Pt[] = a >= 0 ? [p] : [];
      if (a >= 0 === b >= 0) return keep;
      const k = a / (a - b);
      const at: Pt = [p[0] + (next[0] - p[0]) * k, p[1] + (next[1] - p[1]) * k];
      edge.push(at);
      return [...keep, at];
    });
    return { rest, edge };
  }

  grab(x: number, y: number): void {
    this.grip = { x, y, pulled: this.pulled };
  }

  release(): void {
    this.grip = null;
  }

  /** Returns how far it came loose with this move. */
  pull(x: number, y: number): number {
    const g = this.grip;
    if (!g) return 0;
    const dx = x - g.x;
    const dy = y - g.y;
    const d = Math.hypot(dx, dy);
    if (!this.dir) {
      if (d < 8) return 0;
      const dir: Pt = [dx / d, dy / d];
      const along = this.outline.map((p) => p[0] * dir[0] + p[1] * dir[1]);
      this.dir = dir;
      this.from = Math.min(...along);
      this.span = Math.max(...along) - this.from;
    }
    // any other direction pulls too, only weaker
    const way = Math.max(dx * this.dir[0] + dy * this.dir[1], d * 0.55) * this.gain;
    const next = Math.max(this.pulled, g.pulled + way);
    const loose = next - this.pulled;
    this.pulled = next;
    return loose;
  }

  /** Half of the plane: behind the fold (1) or before it (-1). */
  private half(sign: 1 | -1, [nx, ny]: Pt): Path2D {
    const f = this.fold;
    const p = new Path2D();
    const at = (along: number, across: number): Pt => [nx * along - ny * across, ny * along + nx * across];
    p.moveTo(...at(f, -FAR));
    p.lineTo(...at(f, FAR));
    p.lineTo(...at(f + sign * FAR, FAR));
    p.lineTo(...at(f + sign * FAR, -FAR));
    p.closePath();
    return p;
  }

  private get fold(): number {
    return this.from + this.length;
  }

  /** Draws only where it still sticks. */
  stuck(ctx: CanvasRenderingContext2D, draw: () => void): void {
    ctx.save();
    if (this.dir) ctx.clip(this.half(1, this.dir));
    draw();
    ctx.restore();
  }

  /** Draws on the loose part, folded over. `shade`: darker towards the fold. */
  loose(ctx: CanvasRenderingContext2D, draw: (shade: CanvasGradient) => void): void {
    if (!this.dir || this.pulled <= 0) return;
    const [nx, ny] = this.dir;
    const k = 1 + this.short;
    const f = this.fold;
    ctx.save();
    // mirror everything at the fold and shorten it
    ctx.transform(1 - k * nx * nx, -k * nx * ny, -k * nx * ny, 1 - k * ny * ny, k * f * nx, k * f * ny);
    ctx.clip(this.half(-1, this.dir));
    const shade = ctx.createLinearGradient(nx * f, ny * f, nx * (f - 60), ny * (f - 60));
    shade.addColorStop(0, 'rgba(20,20,10,0.45)');
    shade.addColorStop(0.3, 'rgba(20,20,10,0.08)');
    shade.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    shade.addColorStop(1, 'rgba(255,255,255,0)');
    draw(shade);
    ctx.restore();
  }
}
