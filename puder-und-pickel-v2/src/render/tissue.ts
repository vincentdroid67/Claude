// The paper tissue in your hand. What it wiped off stays on it.

import { circle, ellipse, smoothClosed, smoothOpen, type Pt } from './geom';
import { GOO_COLORS, type GooKind } from './goo';
import { rgba } from '../game/color';

/** how wide it wipes, in face units */
export const TISSUE = 16;
const MOST = 13;

const EDGE: Pt[] = [0.98, 0.84, 1.08, 0.9, 1.04, 0.82, 1.1, 0.92, 0.86, 1.06, 0.88].map((k, i, all) => {
  const a = (i / all.length) * Math.PI * 2;
  return [Math.cos(a) * k * 1.08, Math.sin(a) * k * 0.92];
});
const FOLDS: Pt[][] = [
  [[-0.1, 0.05], [0.35, -0.3], [0.8, -0.42]],
  [[-0.1, 0.05], [-0.5, -0.35], [-0.72, -0.6]],
  [[-0.1, 0.05], [-0.5, 0.3], [-0.95, 0.2]],
  [[-0.1, 0.05], [0.1, 0.5], [0.3, 0.82]],
  [[0.2, 0.1], [0.55, 0.3], [0.9, 0.24]],
];

export class Tissue {
  /** 1 is the edge of the tissue */
  private stains: { x: number; y: number; r: number; turn: number; kind: GooKind }[] = [];

  fresh(): void {
    this.stains = [];
  }

  soak(kinds: readonly GooKind[]): void {
    for (const kind of kinds) {
      if (Math.random() < 0.4) continue;
      const a = Math.random() * Math.PI * 2;
      const d = 0.2 + Math.random() * 0.65;
      this.stains.push({ x: Math.cos(a) * d, y: Math.sin(a) * d * 0.85, r: 0.1 + Math.random() * 0.13, turn: a, kind });
    }
    this.stains = this.stains.slice(-MOST);
  }

  draw(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    const edge = smoothClosed(EDGE);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r, r);
    ctx.shadowColor = 'rgba(30,10,20,0.4)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#FDFBF8';
    ctx.fill(edge);
    ctx.shadowColor = 'transparent';
    ctx.clip(edge);
    // soaked into the paper: flat, with a wet rim
    for (const s of this.stains) {
      const c = GOO_COLORS[s.kind];
      const blot = (k: number) => {
        const p = ellipse(s.x, s.y, s.r * k * 1.5, s.r * k * 0.8, s.turn);
        for (let i = 0; i < 3; i++) p.addPath(circle(s.x + Math.cos(s.turn + i * 2) * s.r, s.y + Math.sin(s.turn + i * 2) * s.r * 0.8, s.r * k * (0.75 - i * 0.17)));
        return p;
      };
      ctx.fillStyle = rgba(c.base, 0.28);
      ctx.fill(blot(1.35));
      ctx.fillStyle = rgba(c.base, 0.72);
      ctx.fill(blot(1));
      ctx.fillStyle = rgba(c.dark, 0.35);
      ctx.fill(circle(s.x, s.y, s.r * 0.3));
    }
    ctx.lineCap = 'round';
    for (const f of FOLDS) {
      ctx.strokeStyle = 'rgba(110,95,95,0.28)';
      ctx.lineWidth = 0.05;
      ctx.stroke(smoothOpen(f));
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 0.035;
      ctx.stroke(smoothOpen(f.map(([a, b]) => [a + 0.05, b + 0.05])));
    }
    ctx.restore();
  }
}
