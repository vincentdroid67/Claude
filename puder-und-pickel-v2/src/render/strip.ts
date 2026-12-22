// The strip against blackheads: stick it on the nose, rub, rip it off. Then look at what came out.

import { circle, clamp, ellipse, smoothClosed, type Pt } from './geom';
import { CX, px, type FaceGeo } from './face';
import { GOO_COLORS } from './goo';
import { Peel } from './peel';
import { makeRng } from '../game/rng';
import { rgba } from '../game/color';

/** Face units of rubbing until it sticks. */
const RUB = 330;
const LETS_GO = 0.8;

/** Butterfly shape around (0, 0), about 72 wide. */
const SHAPE: Pt[] = [
  [0, -10],
  [15, -15],
  [31, -12],
  [36, 0],
  [32, 13],
  [15, 13],
  [0, 9],
  [-15, 13],
  [-32, 13],
  [-36, 0],
  [-31, -12],
  [-15, -15],
];

export const stripAt = (g: FaceGeo): Pt => [CX, g.nose.tipY - 14];

/** Open pores with blackheads in them, all under the strip. */
export function nosePores(g: FaceGeo, n: number): Pt[] {
  const r = makeRng(g.look.seed ^ 0x9057);
  const out: Pt[] = [];
  const w = g.nose.w;
  const [cx, cy] = stripAt(g);
  for (let tries = 0; out.length < n && tries < 600; tries++) {
    // the strip is lower in the middle, the nose wider at the bottom
    const dx = (r() - 0.5) * 2.3 * w;
    const rim = Math.abs(dx) * 0.22;
    const dy = -7.5 - rim + r() * (14 + rim * 1.6);
    if (Math.abs(dx) > w * (0.72 + dy * 0.035)) continue;
    if (!out.some(([a, b]) => Math.hypot(a - cx - dx, b - cy - dy) < 2.7)) out.push([cx + dx, cy + dy]);
  }
  return out;
}

export function drawPores(ctx: CanvasRenderingContext2D, pores: Pt[]): void {
  pores.forEach(([x, y], i) => {
    ctx.fillStyle = 'rgba(255,240,215,0.35)';
    ctx.fill(circle(x - 0.4, y - 0.4, 1.5));
    ctx.fillStyle = 'rgba(48,32,22,0.85)';
    ctx.fill(circle(x, y, 0.75 + (i % 3) * 0.2));
  });
}

export class NoseStrip {
  phase: 'on' | 'stuck' | 'off' = 'on';
  readonly peel: Peel;
  private path: Path2D;
  private rubbed = 0;
  private last: Pt | null = null;

  constructor(private geo: FaceGeo) {
    const [x, y] = stripAt(geo);
    const pts = SHAPE.map(([a, b]) => [x + a, y + b] as Pt);
    this.path = smoothClosed(pts);
    this.peel = new Peel(pts, 1);
  }

  /** 0..1 how well it sticks */
  get progress(): number {
    return clamp(this.rubbed / RUB, 0, 1);
  }

  rub(x: number, y: number, first: boolean): void {
    const [sx, sy] = stripAt(this.geo);
    const near = Math.abs(x - sx) < 48 && Math.abs(y - sy) < 28;
    if (!first && this.last && near) this.rubbed += Math.min(20, Math.hypot(x - this.last[0], y - this.last[1]));
    this.last = [x, y];
    if (this.phase === 'on' && this.progress >= 1) this.phase = 'stuck';
  }

  pull(x: number, y: number): { loose: number; off: boolean } {
    const loose = this.peel.pull(x, y);
    const off = this.peel.share >= LETS_GO;
    if (off) this.phase = 'off';
    return { loose, off };
  }

  draw(ctx: CanvasRenderingContext2D): void {
    if (this.phase === 'off') return;
    this.peel.stuck(ctx, () => {
      const wet = 1 - this.progress;
      ctx.save();
      ctx.shadowColor = 'rgba(40,20,15,0.35)';
      ctx.shadowBlur = px(2.5);
      ctx.shadowOffsetY = px(1.2);
      ctx.fillStyle = '#F4F3EE';
      ctx.globalAlpha = 0.82 + 0.18 * this.progress;
      ctx.fill(this.path);
      ctx.restore();
      ctx.save();
      ctx.clip(this.path);
      const [sx, sy] = stripAt(this.geo);
      ctx.fillStyle = 'rgba(150,170,165,0.35)';
      for (let i = -9; i <= 9; i++) for (let k = -4; k <= 4; k++) ctx.fill(circle(sx + i * 4 + (k % 2) * 2, sy + k * 3.8, 0.5));
      ctx.strokeStyle = '#8CC7A1';
      ctx.lineWidth = 1.6;
      ctx.stroke(this.path);
      // still wet: it shines
      if (wet > 0) {
        ctx.fillStyle = `rgba(255,255,255,${0.7 * wet})`;
        ctx.fill(ellipse(sx - 15, sy - 7, 9, 2.6, -0.15));
        ctx.fill(ellipse(sx + 14, sy - 6, 6, 2, 0.15));
      }
      ctx.restore();
    });
  }

  drawOver(ctx: CanvasRenderingContext2D, plugs: Pt[]): void {
    if (this.phase !== 'stuck') return;
    this.peel.loose(ctx, (shade) => {
      ctx.save();
      ctx.shadowColor = 'rgba(40,20,15,0.45)';
      ctx.shadowBlur = px(4);
      ctx.shadowOffsetY = px(2);
      ctx.fillStyle = '#DEE3DC';
      ctx.fill(this.path);
      ctx.restore();
      for (const [x, y] of plugs) {
        ctx.fillStyle = '#4A3524';
        ctx.fill(circle(x, y, 1.1));
        ctx.fillStyle = GOO_COLORS.sebum.light;
        ctx.fill(circle(x - 0.3, y - 0.4, 0.7));
      }
      ctx.fillStyle = shade;
      ctx.fill(this.path);
    });
  }
}

const SHOW_SECONDS = 2.6;

/** The strip held up to the mirror: a little forest of plugs. */
export class Trophy {
  private t = 0;
  private plugs: { x: number; y: number; len: number; w: number; lean: number }[] = [];

  constructor(
    count: number,
    seed: number,
    private calm: boolean,
  ) {
    const r = makeRng(seed ^ 0x7a0f);
    for (let tries = 0; this.plugs.length < count && tries < 900; tries++) {
      const x = (r() - 0.5) * 60;
      const y = (r() - 0.5) * 20;
      if (this.plugs.some((p) => Math.hypot(p.x - x, (p.y - y) * 1.6) < 4.4)) continue;
      this.plugs.push({ x, y, len: 3.5 + r() * 6.5, w: 1.5 + r() * 1.3, lean: (r() - 0.5) * 1.6 });
    }
    // the ones in front cover the ones behind
    this.plugs.sort((a, b) => a.y - b.y);
  }

  get done(): boolean {
    return this.t >= SHOW_SECONDS + 0.6;
  }

  /** a tap puts it away */
  dismiss(): void {
    this.t = Math.max(this.t, SHOW_SECONDS);
  }

  update(dt: number): void {
    this.t += dt;
  }

  /** On the glass, in css pixels. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    const { t } = this;
    const come = clamp(t / 0.35, 0, 1);
    const go = clamp((t - SHOW_SECONDS) / 0.5, 0, 1);
    const k = (Math.min(w * 0.82, 330) / 72) * (this.calm ? 1 : 0.25 + 0.75 * (1 - (1 - come) ** 3) + 0.08 * Math.sin(come * Math.PI));
    ctx.save();
    ctx.globalAlpha = (this.calm ? come : 1) * (1 - go);
    ctx.translate(w / 2, h * 0.5 + go * go * h * 0.5);
    ctx.rotate(-0.07 + go * 0.4);
    ctx.scale(k, k);
    ctx.shadowColor = 'rgba(20,10,10,0.5)';
    ctx.shadowBlur = px(5);
    ctx.shadowOffsetY = px(3);
    const path = smoothClosed(SHAPE);
    ctx.fillStyle = '#E3E8E1';
    ctx.fill(path);
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = 'rgba(120,140,132,0.3)';
    for (let i = -9; i <= 9; i++) for (let j = -4; j <= 4; j++) ctx.fill(circle(i * 4 + (j % 2) * 2, j * 3.8, 0.45));
    ctx.restore();
    ctx.strokeStyle = '#8CC7A1';
    ctx.lineWidth = 1.2;
    ctx.stroke(path);
    const c = GOO_COLORS.sebum;
    this.plugs.forEach((p, i) => {
      const sway = this.calm ? 0 : Math.sin(t * 9 + i * 1.3) * 0.35;
      const tx = p.x + p.lean + sway;
      const ty = p.y - p.len;
      ctx.fillStyle = 'rgba(60,50,30,0.25)';
      ctx.fill(ellipse(p.x + 1.4, p.y + 0.5, p.w * 1.1, p.w * 0.45));
      const body = (dx: number, width: number) => {
        const q = new Path2D();
        q.moveTo(p.x - width / 2 + dx, p.y);
        q.quadraticCurveTo(p.x - width / 2 + dx, (p.y + ty) / 2, tx - width * 0.18 + dx, ty);
        q.quadraticCurveTo(tx + dx, ty - width * 0.35, tx + width * 0.18 + dx, ty);
        q.quadraticCurveTo(p.x + width / 2 + dx, (p.y + ty) / 2, p.x + width / 2 + dx, p.y);
        q.closePath();
        return q;
      };
      ctx.fillStyle = c.dark;
      ctx.fill(body(0.25, p.w * 1.12));
      ctx.fillStyle = c.base;
      ctx.fill(body(0, p.w));
      ctx.fillStyle = rgba(c.light, 0.95);
      ctx.fill(body(-p.w * 0.2, p.w * 0.35));
      // the dark head of the blackhead sticks to the strip
      ctx.fillStyle = '#4A3524';
      ctx.fill(ellipse(p.x, p.y, p.w * 0.62, p.w * 0.3));
    });
    ctx.restore();
  }
}
