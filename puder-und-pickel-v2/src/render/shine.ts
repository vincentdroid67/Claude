// Make-up that reflects light: the wet shine of lip gloss and the fine pearl shimmer of highlighter.
// Both only show where the player painted, because the paint layer is used as a mask.

import { smoothOpen, type Pt } from './geom';
import type { FaceGeo } from './face';
import { makeRng } from '../game/rng';

const FW = 400;
const FH = 560;
const SPARKS = 3; // groups of specks that twinkle one after the other
const GLOSS_Q = 6; // the lips are seen from very close
const SPARK_Q = 3;
const GLOW_Q = 0.5;

/** A part of the face, in whole face units. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

// mostly white, some gold and rose: on very fair skin white dust alone would not show
const PEARLS = ['#FFFFFF', '#FFFFFF', '#FFF3D6', '#FFE3A3', '#F7C9B4', '#E9B872'];

function canvasCtx(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c.getContext('2d')!;
}

/** Draws only box b of a picture that has q pixels per face unit and starts at height top. */
function part(ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, b: Box, q: number, top = 0): void {
  ctx.drawImage(src, b.x * q, (b.y - top) * q, b.w * q, b.h * q, b.x, b.y, b.w, b.h);
}

/** Light on wet lips: a dark mouth line, a long reflex on the lower lip and two small ones above. */
export class GlossShine {
  private ctx: CanvasRenderingContext2D;
  private x: number;
  private y: number;
  private w: number;
  private h: number;

  constructor(private geo: FaceGeo) {
    const L = geo.lips;
    this.x = 200 - L.w - 4;
    this.y = L.y - L.top - 4;
    this.w = (L.w + 4) * 2;
    this.h = L.top + L.bottom * 1.1 + 8;
    this.ctx = canvasCtx(this.w * GLOSS_Q, this.h * GLOSS_Q);
  }

  update(layer: HTMLCanvasElement): void {
    const { ctx } = this;
    const L = this.geo.lips;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.setTransform(GLOSS_Q, 0, 0, GLOSS_Q, -this.x * GLOSS_Q, -this.y * GLOSS_Q);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // wet lips look deeper at the mouth line
    this.streak(L.line, '60,10,20', [[5, 0.1], [2.6, 0.16], [1.1, 0.35]]);
    // lower lip: one long reflex, a bit left because the light comes from there
    const ly = L.y + (L.gap ? L.lit - 0.8 : L.bottom * 0.46);
    const low = (a: number, b: number, dy: number): Pt[] =>
      [0, 0.25, 0.5, 0.75, 1].map((t) => {
        const u = a + (b - a) * t;
        return [200 + L.w * u, ly + dy - u * u * L.bottom * 0.75] as Pt;
      });
    this.streak(low(-0.56, 0.5, 1), '255,255,255', [[8, 0.07], [6, 0.09], [4.4, 0.12]]);
    this.streak(low(-0.44, 0.12, 0), '255,255,255', [[4, 0.25], [2.8, 0.5], [1.6, 0.85]]);
    this.streak(low(0.27, 0.35, 0), '255,255,255', [[3, 0.25], [2, 0.7]]);
    // light that comes back from below along the edge of the lower lip
    this.streak(low(-0.34, 0.4, L.bottom * 0.45), '255,255,255', [[2.4, 0.12], [1.2, 0.22]]);
    // upper lip: two reflexes under the peaks
    const uy = L.y - L.top * 0.62;
    this.streak([[200 - L.w * 0.4, uy + 2.2], [200 - L.w * 0.26, uy], [200 - L.w * 0.12, uy + 0.4]], '255,255,255', [[3, 0.2], [2, 0.4], [1.1, 0.75]]);
    this.streak([[200 + L.w * 0.14, uy + 0.4], [200 + L.w * 0.26, uy + 0.4]], '255,255,255', [[2.4, 0.2], [1.3, 0.5]]);

    // only where gloss was painted; twice, so one stroke already shines
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(this.firm(layer), this.x, this.y, this.w, this.h);
    // coloured gloss gives coloured light
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = 0.35;
    ctx.drawImage(layer, 0, 0, FW, FH);
  }

  /** The painted area with its thin parts made solid. */
  private firm(layer: HTMLCanvasElement): HTMLCanvasElement {
    const m = canvasCtx(this.w * 2, this.h * 2);
    m.setTransform(2, 0, 0, 2, -this.x * 2, -this.y * 2);
    for (let i = 0; i < 4; i++) m.drawImage(layer, 0, 0, FW, FH);
    return m.canvas;
  }

  private streak(pts: Pt[], rgb: string, strokes: [number, number][]): void {
    const path = smoothOpen(pts);
    for (const [width, alpha] of strokes) {
      this.ctx.strokeStyle = `rgba(${rgb},${alpha})`;
      this.ctx.lineWidth = width;
      this.ctx.stroke(path);
    }
  }

  draw(ctx: CanvasRenderingContext2D): void {
    ctx.drawImage(this.ctx.canvas, this.x, this.y, this.w, this.h);
  }
}

/** Fine pearl dust in the highlighter. Each group of specks gets bright at another moment. */
export class PearlShimmer {
  private dust: HTMLCanvasElement[] = [];
  private masked: CanvasRenderingContext2D[] = [];
  /** the painted area with its edges blended out */
  private glow = canvasCtx(FW * GLOW_Q, FH * GLOW_Q);
  private half = canvasCtx(FW * GLOW_Q, FH * GLOW_Q);
  private box: Box | null = null;
  private top: number;
  private h: number;

  constructor(geo: FaceGeo) {
    this.top = geo.T;
    this.h = Math.min(FH, geo.chinY + 6) - geo.T;
    const r = makeRng(23);
    for (let k = 0; k < SPARKS; k++) {
      const d = canvasCtx(FW * SPARK_Q, this.h * SPARK_Q);
      d.scale(SPARK_Q, SPARK_Q);
      for (let i = 0; i < 5200; i++) {
        const big = r() < 0.12;
        d.fillStyle = PEARLS[Math.floor(r() * PEARLS.length)];
        d.globalAlpha = big ? 1 : 0.4 + r() * 0.5;
        d.beginPath();
        d.arc(r() * FW, r() * this.h, big ? 0.62 : 0.24 + r() * 0.22, 0, Math.PI * 2);
        d.fill();
      }
      // a few real sparkles
      d.globalAlpha = 1;
      d.fillStyle = '#FFFFFF';
      for (let i = 0; i < 420; i++) {
        const x = r() * FW;
        const y = r() * this.h;
        const s = 1.4 + r() * 1.7;
        d.beginPath();
        for (let j = 0; j < 8; j++) {
          const a = (j / 8) * Math.PI * 2;
          const len = j % 2 ? s * 0.22 : s;
          d.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
        }
        d.closePath();
        d.fill();
      }
      this.dust.push(d.canvas);
      this.masked.push(canvasCtx(FW * SPARK_Q, this.h * SPARK_Q));
    }
  }

  /** Only the painted box is worked out and drawn, so painting stays smooth on phones. */
  update(layer: HTMLCanvasElement, b: Box): void {
    this.box = b;
    this.blend(layer, b);
    this.masked.forEach((m, k) => {
      m.save();
      m.setTransform(SPARK_Q, 0, 0, SPARK_Q, 0, -this.top * SPARK_Q);
      m.beginPath();
      m.rect(b.x, b.y, b.w, b.h);
      m.clip();
      m.clearRect(b.x, b.y, b.w, b.h);
      part(m, this.dust[k], b, SPARK_Q, this.top);
      m.globalCompositeOperation = 'destination-in';
      part(m, this.glow.canvas, b, GLOW_Q);
      m.restore();
    });
  }

  /**
   * Softens the strokes like a fluffy brush does: two rounds of averaging 4 slightly moved copies.
   * Not 16 at once: every faint copy rounds up, and wiped off powder would show again.
   */
  private blend(layer: HTMLCanvasElement, b: Box): void {
    this.average(this.half, layer, b, layer.width / FW, 3, Math.PI / 4);
    this.average(this.glow, this.half.canvas, b, GLOW_Q, 6, 0);
  }

  private average(g: CanvasRenderingContext2D, src: HTMLCanvasElement, b: Box, q: number, d: number, turn: number): void {
    g.save();
    g.setTransform(GLOW_Q, 0, 0, GLOW_Q, 0, 0);
    g.beginPath();
    g.rect(b.x, b.y, b.w, b.h);
    g.clip();
    g.clearRect(b.x, b.y, b.w, b.h);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 1 / 4;
    for (let i = 0; i < 4; i++) {
      const a = turn + (i * Math.PI) / 2;
      g.save();
      g.translate(Math.cos(a) * d, Math.sin(a) * d);
      part(g, src, b, q);
      g.restore();
    }
    g.restore();
  }

  drawGlow(ctx: CanvasRenderingContext2D): void {
    if (this.box) part(ctx, this.glow.canvas, this.box, GLOW_Q);
  }

  drawDust(ctx: CanvasRenderingContext2D, time: number): void {
    const b = this.box;
    if (!b) return;
    this.masked.forEach((m, k) => {
      const wave = 0.5 + 0.5 * Math.sin(time * 2.6 + (k * Math.PI * 2) / SPARKS);
      ctx.globalAlpha = 0.25 + 0.75 * wave * wave;
      part(ctx, m.canvas, b, SPARK_Q, this.top);
    });
  }
}
