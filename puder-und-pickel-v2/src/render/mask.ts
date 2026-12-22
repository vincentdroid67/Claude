// The face mask: brushed on wet, dries under two slices of cucumber, then comes off in one piece.

import { circle, clamp, ellipse, smoothClosed, smoothOpen, type Pt } from './geom';
import { CX, px, type FaceGeo } from './face';
import { Peel } from './peel';
import { rgba } from '../game/color';
import { makeRng } from '../game/rng';
import { underHair } from '../game/spots';

const CREAM = { base: '#9ACB66', light: '#D3EDA8', dark: '#6A9A41', back: '#83B457' };
/** how wide the brush is, in face units */
export const BRUSH = 23;
const Q = 1.5;
const W = 400;
const H = 560;
/** This much of the face needs cream before it dries. */
export const MASK_ENOUGH = 0.78;
const DRY_SECONDS = 2.8;
/** With so little left it falls off by itself. */
const LETS_GO = 0.86;

function outline(g: FaceGeo): Pt[] {
  const { T, hwT, hwC, hwJ, chinY } = g;
  const half = (k: 1 | -1): Pt[] => [
    [CX + k * hwT * 0.55, T + 34],
    [CX + k * (hwT - 13), T + 70],
    [CX + k * (hwT - 9), 200],
    [CX + k * (hwC - 11), 256],
    [CX + k * (hwJ - 5), 332],
    [CX + k * 54, chinY - 19],
  ];
  return [[CX, T + 30], ...half(1), [CX, chinY - 8], ...half(-1).reverse()];
}

export class FaceMask {
  phase: 'wet' | 'drying' | 'dry' | 'off' = 'wet';
  readonly peel: Peel;
  /** the mask with holes for eyes, mouth and nostrils: fill with 'evenodd' */
  private path: Path2D;
  private layer: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private spots: { x: number; y: number; on: boolean }[] = [];
  private last: Pt | null = null;
  private t = 0;
  private dirt: { x: number; y: number; r: number }[] = [];

  constructor(private geo: FaceGeo) {
    const edge = outline(geo);
    const p = smoothClosed(edge);
    const { lips, nose } = geo;
    for (const e of geo.eyes) p.addPath(ellipse(e.cx + e.side * 2, e.cy - 14, 39, 36));
    p.addPath(ellipse(CX, lips.y + 1.5, lips.w + 9, Math.max(lips.top, lips.bottom) + 8));
    p.addPath(ellipse(CX, nose.tipY + 4, nose.w * 0.9, 5));
    this.path = p;
    this.peel = new Peel(edge, 1.5);
    this.layer = document.createElement('canvas');
    this.layer.width = W * Q;
    this.layer.height = H * Q;
    this.ctx = this.layer.getContext('2d')!;
    // nobody can put cream under a fringe
    for (let y = 100; y < 420; y += 13) for (let x = 80; x < 330; x += 13) if (this.ctx.isPointInPath(p, x, y, 'evenodd') && !underHair(geo.look, x, y)) this.spots.push({ x, y, on: false });
    this.ctx.setTransform(Q, 0, 0, Q, 0, 0);
    const r = makeRng(geo.look.seed ^ 0x3a5c);
    for (const s of this.spots) if (r() < 0.45) this.dirt.push({ x: s.x + (r() - 0.5) * 10, y: s.y + (r() - 0.5) * 10, r: 0.8 + r() * 1.5 });
  }

  /** share of the face with cream on it, 1 = enough */
  get progress(): number {
    return clamp(this.spots.filter((s) => s.on).length / this.spots.length / MASK_ENOUGH, 0, 1);
  }

  get busy(): boolean {
    return this.phase === 'drying' || (this.phase === 'off' && this.t < 1) || (this.phase === 'dry' && this.peel.share > 0 && this.t < 1);
  }

  brush(x: number, y: number, first: boolean): void {
    const [ax, ay] = first || !this.last ? [x, y] : this.last;
    this.last = [x, y];
    const c = this.ctx;
    c.save();
    c.clip(this.path, 'evenodd');
    c.lineCap = 'round';
    const line = (dx: number, dy: number, color: string, width: number) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(ax + dx, ay + dy);
      c.lineTo(x + dx + 0.01, y + dy);
      c.stroke();
    };
    // the cream goes under the stripes that are already there
    c.globalCompositeOperation = 'destination-over';
    line(0, 0, CREAM.base, BRUSH * 2);
    c.globalCompositeOperation = 'source-over';
    const d = Math.hypot(x - ax, y - ay);
    // the bristles leave stripes
    if (d > 0.5) for (let i = -3; i <= 3; i++) line((-(y - ay) / d) * i * 5.6, ((x - ax) / d) * i * 5.6, i % 2 ? rgba(CREAM.light, 0.42) : rgba(CREAM.dark, 0.2), 2.2);
    c.restore();
    for (const s of this.spots) {
      const u = d ? clamp(((s.x - ax) * (x - ax) + (s.y - ay) * (y - ay)) / (d * d), 0, 1) : 0;
      if (Math.hypot(ax + (x - ax) * u - s.x, ay + (y - ay) * u - s.y) < BRUSH) s.on = true;
    }
  }

  /** The finger is up: with enough cream it starts to dry. */
  lift(): boolean {
    this.last = null;
    if (this.phase !== 'wet' || this.progress < 1) return false;
    this.phase = 'drying';
    this.t = 0;
    return true;
  }

  /** The tissue takes wet cream off again. Returns false when there was nothing. */
  wipe(x: number, y: number, r: number): boolean {
    if (this.phase !== 'wet') return false;
    const c = this.ctx;
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.fill(circle(x, y, r));
    c.restore();
    const hit = this.spots.filter((s) => s.on && Math.hypot(s.x - x, s.y - y) < r);
    for (const s of hit) s.on = false;
    return hit.length > 0;
  }

  get empty(): boolean {
    return this.phase === 'wet' && !this.spots.some((s) => s.on);
  }

  /** Returns true when it lets go of the face. */
  pull(x: number, y: number): { loose: number; off: boolean } {
    const before = this.peel.share;
    const loose = this.peel.pull(x, y);
    if (!before && loose) this.t = 0;
    const off = this.peel.share >= LETS_GO;
    if (off) {
      this.phase = 'off';
      this.t = 0;
    }
    return { loose, off };
  }

  /** Returns 'dry' once. */
  update(dt: number): 'dry' | null {
    if (this.phase === 'drying') {
      this.t += dt / DRY_SECONDS;
      if (this.t < 1) return null;
      this.phase = 'dry';
      this.t = 0;
      return 'dry';
    }
    if (this.busy) this.t = Math.min(1, this.t + dt / 0.9);
    return null;
  }

  /** What lies on the skin, below the hair. */
  draw(ctx: CanvasRenderingContext2D): void {
    if (this.phase === 'off') return;
    if (this.phase === 'wet' || this.phase === 'drying') ctx.drawImage(this.layer, 0, 0, W, H);
    if (this.phase === 'drying') {
      ctx.save();
      ctx.globalAlpha = clamp(this.t * 1.6, 0, 1);
      this.front(ctx);
      ctx.restore();
    }
    if (this.phase === 'dry') this.peel.stuck(ctx, () => this.front(ctx));
    if (this.phase === 'drying' || (this.phase === 'dry' && this.peel.share === 0)) this.cucumbers(ctx, this.phase === 'dry' ? 1 : clamp(this.t * 7, 0, 1), 0);
  }

  /** The loose part and everything that falls, above the hair. */
  drawOver(ctx: CanvasRenderingContext2D): void {
    if (this.phase === 'dry' && this.peel.share > 0) {
      this.peel.loose(ctx, (shade) => this.back(ctx, shade));
      if (this.t < 1) this.cucumbers(ctx, 1, this.t);
    }
    if (this.phase === 'off' && this.t < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - this.t ** 3;
      ctx.translate(CX, 250 + 420 * this.t ** 2);
      ctx.rotate(this.t * 0.5);
      ctx.translate(-CX, -250);
      this.peel.loose(ctx, (shade) => this.back(ctx, shade));
      ctx.restore();
    }
  }

  private front(ctx: CanvasRenderingContext2D): void {
    const { T, hwC, chinY } = this.geo;
    ctx.save();
    ctx.fillStyle = CREAM.dark;
    ctx.fill(this.path, 'evenodd');
    ctx.clip(this.path, 'evenodd');
    ctx.translate(-3, -3);
    ctx.fillStyle = CREAM.base;
    ctx.fill(this.path, 'evenodd');
    ctx.translate(3, 3);
    // a dry skin with shine and fine cracks
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(CREAM.light, 0.8);
    ctx.lineWidth = 7;
    ctx.stroke(smoothOpen([[CX - 62, T + 62], [CX - 34, T + 50], [CX - 4, T + 47]]));
    ctx.lineWidth = 5;
    ctx.stroke(smoothOpen([[CX - hwC + 24, 296], [CX - hwC + 32, 322], [CX - hwC + 47, 344]]));
    ctx.strokeStyle = rgba(CREAM.dark, 0.45);
    ctx.lineWidth = 1.1;
    const cracks: Pt[][] = [
      [[CX + 30, T + 60], [CX + 44, T + 72], [CX + 64, T + 70]],
      [[CX - 20, T + 78], [CX - 4, T + 86], [CX + 14, T + 80]],
      [[CX - 72, 300], [CX - 58, 312], [CX - 60, 330]],
      [[CX + 62, 298], [CX + 76, 314], [CX + 70, 334]],
      [[CX - 22, chinY - 24], [CX - 4, chinY - 18], [CX + 20, chinY - 26]],
    ];
    for (const c of cracks) ctx.stroke(smoothOpen(c));
    ctx.restore();
  }

  /** The back shows what stuck to it. */
  private back(ctx: CanvasRenderingContext2D, shade: CanvasGradient): void {
    ctx.save();
    ctx.shadowColor = 'rgba(30,30,10,0.45)';
    ctx.shadowBlur = px(9);
    ctx.shadowOffsetY = px(5);
    ctx.fillStyle = CREAM.back;
    ctx.fill(this.path, 'evenodd');
    ctx.restore();
    for (const d of this.dirt) {
      ctx.fillStyle = '#5E6B2E';
      ctx.fill(circle(d.x + 0.4, d.y + 0.5, d.r * 1.25));
      ctx.fillStyle = '#F3E9B9';
      ctx.fill(circle(d.x, d.y, d.r));
    }
    ctx.fillStyle = shade;
    ctx.fill(this.path, 'evenodd');
  }

  /** size 0..1 while they are put on, fall 0..1 when they drop */
  private cucumbers(ctx: CanvasRenderingContext2D, size: number, fall: number): void {
    if (size <= 0) return;
    this.geo.eyes.forEach((e, i) => {
      ctx.save();
      ctx.globalAlpha = 1 - fall ** 3;
      ctx.translate(e.cx + e.side * fall * 26, e.cy - 2 + 300 * fall ** 2);
      ctx.rotate(0.4 * i + fall * 2.4 * e.side);
      const k = size * (1 + 0.25 * Math.sin(Math.PI * size));
      ctx.scale(k, k);
      ctx.shadowColor = 'rgba(20,30,10,0.4)';
      ctx.shadowBlur = px(5);
      ctx.shadowOffsetY = px(3);
      ctx.fillStyle = '#3F7A34';
      ctx.fill(circle(0, 0, 25));
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#CFE8A6';
      ctx.fill(circle(0, 0, 22));
      ctx.fillStyle = '#E6F4C9';
      ctx.fill(circle(-1, -1, 13));
      ctx.fillStyle = '#F7FBE6';
      for (let s = 0; s < 9; s++) {
        const a = (s / 9) * Math.PI * 2;
        ctx.fill(ellipse(Math.cos(a) * 11, Math.sin(a) * 11, 4, 1.7, a));
      }
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 18.5, Math.PI * 1.1, Math.PI * 1.6);
      ctx.stroke();
      ctx.restore();
    });
  }
}
