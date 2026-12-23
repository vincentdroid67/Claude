// A fat maggot: how it looks, how it sticks out of the skin and how it crawls over the mirror.

import { rgba } from '../game/color';
import { circle, clamp, ellipse, lerp, type Pt } from './geom';
import { ribbon } from './face';
import { drawEarwig } from './earwig';

const RINGS = 11;

/** How thick it is, from the head (0) to the end (1). */
const shape = (s: number) => (s < 0.35 ? 0.26 + 0.74 * Math.sin((s / 0.35) * (Math.PI / 2)) : s < 0.8 ? 1 : 1 - 0.7 * ((s - 0.8) / 0.2) ** 2);

/** `pts` lead from the head to where it ends or sits in the skin, `share` is how much of it that is. */
export function drawMaggot(ctx: CanvasRenderingContext2D, pts: Pt[], w: number, t: number, share = 1): void {
  const n = pts.length - 1;
  if (n < 2) return;
  const s = (i: number) => (i / n) * share;
  const widths = pts.map((_, i) => w * shape(s(i)) * (1 + 0.1 * Math.sin(s(i) * 20 - t * 8) + 0.06 * Math.abs(Math.sin(s(i) * Math.PI * RINGS))));
  const body = (color: string, k: number, dx: number, dy: number) => {
    ctx.save();
    ctx.translate(w * dx, w * dy);
    ctx.fillStyle = color;
    ctx.fill(ribbon(pts, widths.map((x) => x * k)));
    ctx.restore();
  };
  body('#6E5230', 1.18, 0.03, 0.08);
  body('#EADBB0', 1, 0, 0);
  ctx.save();
  ctx.clip(ribbon(pts, widths));
  body(rgba('#BF9F62', 0.55), 0.55, 0.08, 0.2);
  body(rgba('#FFFDF0', 0.85), 0.24, -0.08, -0.24);
  ctx.restore();
  ctx.lineCap = 'round';
  // what it ate shines through
  ctx.strokeStyle = rgba('#7B3B22', 0.38);
  ctx.lineWidth = w * 0.17;
  ctx.beginPath();
  pts.forEach(([x, y], i) => {
    if (s(i) < 0.16 || s(i) > 0.88) return;
    const wave = Math.sin(i * 0.9 + t * 2) * w * 0.05;
    ctx.lineTo(x + wave, y + wave);
  });
  ctx.stroke();
  // rings with short bristles
  for (let k = 1; k < RINGS; k++) {
    const i = Math.round((k / RINGS / share) * n);
    if (i < 1 || i >= n) continue;
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i + 1];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const nx = (-(by - ay) / d) * widths[i] * 0.5;
    const ny = ((bx - ax) / d) * widths[i] * 0.5;
    const [x, y] = pts[i];
    ctx.strokeStyle = rgba('#8A6636', 0.6);
    ctx.lineWidth = w * 0.06;
    ctx.beginPath();
    ctx.moveTo(x - nx, y - ny);
    ctx.quadraticCurveTo(x + ((bx - ax) / d) * w * 0.12, y + ((by - ay) / d) * w * 0.12, x + nx, y + ny);
    ctx.stroke();
    ctx.strokeStyle = '#3A2412';
    ctx.lineWidth = w * 0.045;
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(x + nx * side * 0.92, y + ny * side * 0.92);
      ctx.lineTo(x + nx * side * 1.22, y + ny * side * 1.22);
    }
    ctx.stroke();
    if (k % 2) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill(ellipse(x - w * 0.12, y - w * 0.27, w * 0.1, w * 0.05, -0.4));
    }
  }
  // the head: a brown cap with two black hooks
  const [hx, hy] = pts[0];
  const a = Math.atan2(hy - pts[2][1], hx - pts[2][0]);
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(a);
  ctx.fillStyle = '#5B3A1C';
  ctx.fill(ellipse(-w * 0.03, 0, w * 0.17, w * 0.15));
  ctx.strokeStyle = '#120A06';
  ctx.lineWidth = w * 0.075;
  const bite = 0.09 + 0.05 * Math.sin(t * 9);
  ctx.beginPath();
  for (const side of [-1, 1]) {
    ctx.moveTo(w * 0.02, side * w * 0.09);
    ctx.quadraticCurveTo(w * 0.24, side * w * (0.1 + bite), w * 0.27, side * w * bite * 0.4);
  }
  ctx.stroke();
  ctx.restore();
}

/** The part that sticks out of the skin at (x, y): it twists and looks around. */
export function wriggle(x: number, y: number, out: number, dir: number, t: number): Pt[] {
  const n = 20;
  const pts: Pt[] = [[x, y]];
  for (let i = 1; i <= n; i++) {
    const k = i / n;
    const a = dir + 0.75 * k * Math.sin(t * 2.4 + k * 3) + 0.4 * k * Math.sin(t * 4.1 + k * 7);
    pts.push([pts[i - 1][0] + (Math.cos(a) * out) / n, pts[i - 1][1] + (Math.sin(a) * out) / n]);
  }
  return pts.reverse();
}

const FLIGHT = 0.42;

export type Critter = 'made' | 'kneifer';

/** After it came out: it flies onto the glass and crawls away. Everything in css px. */
export class Crawler {
  private t = 0;
  /** where the head was, newest first */
  private path: Pt[] = [];
  private x = 0;
  private y = 0;
  private heading: number;

  constructor(
    private from: Pt,
    private to: Pt,
    private fromLen: number,
    readonly len: number,
    private rng: () => number,
    readonly kind: Critter,
  ) {
    this.heading = (rng() < 0.5 ? 0 : Math.PI) + (rng() - 0.5) * 0.9;
  }

  get thick(): number {
    return this.len * (this.kind === 'made' ? 0.23 : 0.17);
  }

  /** The earwig stops now and then. */
  private get runs(): boolean {
    return Math.sin(this.t * 2.6) > -0.45;
  }

  get landed(): boolean {
    return this.t >= FLIGHT;
  }

  /** Returns false when it has crawled out of the picture. */
  update(dt: number, w: number, h: number): boolean {
    const flew = this.landed;
    this.t += dt;
    if (!this.landed) return true;
    if (!flew) {
      [this.x, this.y] = this.to;
      // it lies there curled up first
      this.path = Array.from({ length: 40 }, (_, i): Pt => {
        const a = this.heading + Math.PI + Math.sin(i * 0.09) * 0.8;
        return [this.x + (Math.cos(a) * this.len * i) / 39, this.y + (Math.sin(a) * this.len * i) / 39];
      });
    }
    // stretches, then pulls the rest behind it
    const speed = this.len * (this.kind === 'made' ? 0.06 + 0.62 * Math.max(0, Math.sin(this.t * 5)) : this.runs ? 1.25 : 0);
    this.heading += (Math.sin(this.t * 1.3) * 0.5 + (this.rng() - 0.5) * 2) * dt;
    this.x += Math.cos(this.heading) * speed * dt;
    this.y += Math.sin(this.heading) * speed * dt;
    const [px, py] = this.path[0];
    if (Math.hypot(this.x - px, this.y - py) > 1.2) this.path.unshift([this.x, this.y]);
    this.path.length = Math.min(this.path.length, 160);
    const m = this.len * 1.2;
    return this.x > -m && this.x < w + m && this.y > -m && this.y < h + m;
  }

  /** The body: follows the way the head took. */
  private body(): Pt[] {
    const n = 22;
    const len = this.kind === 'made' ? this.len * (1 + 0.1 * Math.sin(this.t * 5 + 1.2)) : this.len;
    const out: Pt[] = [[this.x, this.y]];
    let need = len / n;
    let [ax, ay] = [this.x, this.y];
    for (const [bx, by] of this.path) {
      let d = Math.hypot(bx - ax, by - ay);
      while (d >= need && out.length <= n) {
        const k = need / d;
        ax += (bx - ax) * k;
        ay += (by - ay) * k;
        out.push([ax, ay]);
        d = Math.hypot(bx - ax, by - ay);
        need = len / n;
      }
      need -= d;
      [ax, ay] = [bx, by];
      if (out.length > n) break;
    }
    return out;
  }

  /** Slime where it was. So thin that the mirror still counts as clean. */
  smear(g: CanvasRenderingContext2D): void {
    if (!this.landed || this.kind !== 'made') return;
    const [x, y] = this.path[Math.min(this.path.length - 1, 12)];
    g.fillStyle = 'rgba(240,236,190,0.035)';
    g.fill(circle(x, y, this.thick * 0.5));
  }

  hit(x: number, y: number, r: number): boolean {
    return this.landed && this.body().some(([bx, by]) => Math.hypot(bx - x, by - y) < r + this.thick / 2);
  }

  get at(): Pt {
    const b = this.body();
    return b[Math.floor(b.length / 2)];
  }

  draw(ctx: CanvasRenderingContext2D): void {
    const paint = (pts: Pt[], w: number, t: number) => (this.kind === 'made' ? drawMaggot(ctx, pts, w, t) : drawEarwig(ctx, pts, w, t, this.runs ? 1 : 0));
    if (this.landed) {
      // a soft shadow on the glass
      ctx.save();
      ctx.shadowColor = 'rgba(30,10,10,0.35)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 3;
      paint(this.body(), this.thick, this.t);
      ctx.restore();
      return;
    }
    const k = clamp(this.t / FLIGHT, 0, 1);
    const len = lerp(this.fromLen, this.len * 1.25, k);
    const x = lerp(this.from[0], this.to[0], k);
    const y = lerp(this.from[1], this.to[1], k) - Math.sin(k * Math.PI) * 60;
    const n = 14;
    let a = this.t * 13;
    const pts: Pt[] = [[x, y]];
    for (let i = 1; i <= n; i++) {
      a += 0.13;
      pts.push([pts[i - 1][0] + (Math.cos(a) * len) / n, pts[i - 1][1] + (Math.sin(a) * len) / n]);
    }
    paint(pts, len * (this.thick / this.len), this.t * 2);
  }
}
