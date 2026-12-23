// Hairstyles. Each style draws behind the head (back), between body and head (mid)
// and in front of the face (front). All coordinates are face space.

import { type Pt, smoothClosed, smoothOpen, smoothOpenInto, circle, ellipse } from './geom';
import { darken, lighten, mix, rgba, luminance } from '../game/color';
import { makeRng } from '../game/rng';
import type { FaceGeo } from './face';
import type { Text } from '../i18n';
import { CX, px } from './face';

export type HairStyle = 'dutt' | 'afro' | 'bob' | 'lang' | 'zoepfe' | 'kopftuch' | 'pixie' | 'wellen' | 'zopf' | 'kurz' | 'locken' | 'glatze';

export interface HairDef {
  name: Text;
  back?: (ctx: CanvasRenderingContext2D, g: FaceGeo) => void;
  mid?: (ctx: CanvasRenderingContext2D, g: FaceGeo) => void;
  front?: (ctx: CanvasRenderingContext2D, g: FaceGeo) => void;
  hidesEars?: boolean;
}

function tones(g: FaceGeo) {
  const base = g.look.hairColor;
  const lum = luminance(base);
  return {
    base,
    dark: darken(base, lum > 0.3 ? 0.22 : 0.32),
    light: lum < 0.03 ? mix(base, '#8a8fa8', 0.35) : lighten(base, lum > 0.3 ? 0.16 : 0.26),
  };
}

/** Drop shadow of hair falling on the face. */
export function withShadow(ctx: CanvasRenderingContext2D, fn: () => void): void {
  ctx.save();
  ctx.shadowColor = 'rgba(45,15,10,0.38)';
  ctx.shadowBlur = px(7);
  ctx.shadowOffsetX = px(2);
  ctx.shadowOffsetY = px(5);
  fn();
  ctx.restore();
}

export function strokeStrands(ctx: CanvasRenderingContext2D, lines: Pt[][], color: string, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  for (const l of lines) ctx.stroke(smoothOpen(l));
}

/** Paper-cut shading: dark shape, then the shape moved toward the light in the base colour. */
export function paperFill(ctx: CanvasRenderingContext2D, shape: Path2D, base: string, dark: string, dx = -5, dy = -6): void {
  ctx.fillStyle = dark;
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  ctx.translate(dx, dy);
  ctx.fillStyle = base;
  ctx.fill(shape);
  ctx.restore();
}

function skullTop(g: FaceGeo, pad: number): Pt[] {
  const { T, hwT } = g;
  return [
    [CX - hwT - pad, 244],
    [CX - hwT - pad - 6, 176],
    [CX - hwT * 0.72 - pad * 0.6, T - 6 - pad * 0.7],
    [CX, T - 16 - pad],
    [CX + hwT * 0.72 + pad * 0.6, T - 6 - pad * 0.7],
    [CX + hwT + pad + 6, 176],
    [CX + hwT + pad, 244],
  ];
}

// --- dutt ------------------------------------------------------------------

const dutt: HairDef = {
  name: 'Dutt',
  back(ctx, g) {
    const c = tones(g);
    const bun = circle(CX, g.T - 36, 43);
    paperFill(ctx, bun, c.base, c.dark, -5, -6);
    ctx.strokeStyle = rgba(c.dark, 0.7);
    ctx.lineWidth = 1.6;
    for (const r of [14, 25, 34]) {
      ctx.beginPath();
      ctx.arc(CX - 3, g.T - 38, r, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
    }
    const cap = smoothClosed([...skullTop(g, 7), [CX, 262]]);
    paperFill(ctx, cap, c.base, c.dark, -6, -4);
  },
  front(ctx, g) {
    const c = tones(g);
    const { T, hwT } = g;
    const p = new Path2D();
    smoothOpenInto(p, skullTop(g, 7));
    smoothOpenInto(
      p,
      [
        [CX + hwT - 3, 234],
        [CX + hwT - 9, 192],
        [CX + hwT - 26, T + 52],
        [CX + 52, T + 31],
        [CX, T + 27],
        [CX - 52, T + 31],
        [CX - hwT + 26, T + 52],
        [CX - hwT + 9, 192],
        [CX - hwT + 3, 234],
      ],
      true,
    );
    p.closePath();
    withShadow(ctx, () => {
      ctx.fillStyle = c.base;
      ctx.fill(p);
    });
    ctx.save();
    ctx.clip(p);
    const lines: Pt[][] = [];
    for (let i = -4; i <= 4; i++) {
      const x0 = CX + i * 22;
      lines.push([[x0 + i * 2, T + 40 - Math.abs(i) * 1.5 + (Math.abs(i) > 2 ? 14 : 0)], [x0 * 0.7 + CX * 0.3, T], [CX + i * 4, T - 30]]);
    }
    strokeStrands(ctx, lines, rgba(c.dark, 0.6), 1.5);
    ctx.lineWidth = 10;
    ctx.strokeStyle = rgba(c.light, 0.35);
    ctx.beginPath();
    ctx.ellipse(CX - 18, g.T + 8, 62, 22, -0.15, Math.PI * 1.08, Math.PI * 1.65);
    ctx.stroke();
    ctx.restore();
    // hair tie
    ctx.fillStyle = darken(c.base, 0.5);
    ctx.fill(ellipse(CX, g.T - 15, 24, 6));
  },
};

// --- afro ------------------------------------------------------------------

function afroCloud(g: FaceGeo, dx = 0, dy = 0): Path2D {
  const rng = makeRng(g.look.seed ^ 0xaf20);
  const cx = CX + dx;
  const cy = g.T + 66 + dy;
  const rx = g.hwC + 64;
  const ry = 150;
  const p = new Path2D();
  p.ellipse(cx, cy, rx * 0.9, ry * 0.86, 0, 0, Math.PI * 2);
  const n = 26;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = 30 + rng() * 14;
    const x = cx + Math.cos(a) * rx * 0.9;
    const y = cy + Math.sin(a) * ry * 0.86;
    p.moveTo(x + r, y);
    p.arc(x, y, r, 0, Math.PI * 2);
  }
  return p;
}

function afroTexture(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const c = tones(g);
  const rng = makeRng(g.look.seed ^ 0xc041);
  ctx.lineCap = 'round';
  for (let i = 0; i < 340; i++) {
    const a = rng() * Math.PI * 2;
    const rr = Math.sqrt(rng());
    const x = CX + Math.cos(a) * (g.hwC + 62) * rr;
    const y = g.T + 66 + Math.sin(a) * 144 * rr;
    const topLeft = x < CX + 10 && y < g.T + 40;
    ctx.strokeStyle = topLeft && rng() < 0.6 ? rgba(c.light, 0.5) : rgba(c.dark, 0.6);
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    const r = 1.8 + rng() * 2.2;
    ctx.arc(x, y, r, a, a + Math.PI * (1.2 + rng()));
    ctx.stroke();
  }
}

const afro: HairDef = {
  name: 'Afro',
  back(ctx, g) {
    const c = tones(g);
    ctx.fillStyle = c.dark;
    ctx.fill(afroCloud(g, 4, 6));
    ctx.fillStyle = c.base;
    ctx.fill(afroCloud(g));
    afroTexture(ctx, g);
  },
  front(ctx, g) {
    const c = tones(g);
    const { T, hwT, hwC } = g;
    const line: Pt[] = [
      [CX - hwC - 8, 262],
      [CX - hwT + 1, 206],
      [CX - hwT + 16, T + 52],
      [CX - 42, T + 27],
      [CX, T + 23],
      [CX + 42, T + 27],
      [CX + hwT - 16, T + 52],
      [CX + hwT - 1, 206],
      [CX + hwC + 8, 262],
    ];
    const region = new Path2D();
    region.moveTo(0, 0);
    region.lineTo(0, 262);
    smoothOpenInto(region, line, true);
    region.lineTo(400, 262);
    region.lineTo(400, 0);
    region.closePath();
    withShadow(ctx, () => {
      ctx.save();
      ctx.clip(region);
      ctx.fillStyle = c.base;
      ctx.fill(afroCloud(g));
      ctx.restore();
      // curly edge along the hairline
      ctx.fillStyle = c.base;
      const rng = makeRng(g.look.seed ^ 0x1e);
      for (let i = 1; i < line.length - 1; i++) {
        const [x0, y0] = line[i];
        const [x1, y1] = line[i + 1];
        for (let k = 0; k < 4; k++) {
          const t = k / 4;
          ctx.fill(circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 4 + rng() * 2.5));
        }
      }
    });
    ctx.save();
    ctx.clip(region);
    afroTexture(ctx, g);
    ctx.restore();
  },
};

// --- bob -------------------------------------------------------------------

function bobOuter(g: FaceGeo): Pt[] {
  const { T, hwT, hwC } = g;
  return [
    [CX - hwC - 27, 380],
    [CX - hwC - 40, 300],
    [CX - hwT - 36, 188],
    [CX - hwT * 0.7, T - 20],
    [CX, T - 28],
    [CX + hwT * 0.7, T - 20],
    [CX + hwT + 36, 188],
    [CX + hwC + 40, 300],
    [CX + hwC + 27, 380],
  ];
}

const bob: HairDef = {
  name: 'Bob',
  back(ctx, g) {
    const c = tones(g);
    const shape = smoothClosed([...bobOuter(g), [CX + 60, 396], [CX - 60, 396]]);
    paperFill(ctx, shape, c.base, c.dark, -4, -8);
    ctx.save();
    ctx.clip(shape);
    ctx.fillStyle = rgba(c.dark, 0.6);
    ctx.fill(ellipse(CX, 372, 98, 40));
    ctx.restore();
  },
  front(ctx, g) {
    const c = tones(g);
    const { hwT, hwC } = g;
    const p = new Path2D();
    smoothOpenInto(p, bobOuter(g));
    p.lineTo(CX + hwC - 4, 382);
    smoothOpenInto(p, [[CX + hwC - 4, 382], [CX + hwC - 12, 330], [CX + hwC - 9, 262], [CX + hwT - 3, 212]], true);
    // blunt fringe with small notches
    const fringe: Pt[] = [];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const x = CX + hwT - 10 - ((hwT - 10) * 2 * i) / steps;
      fringe.push([x, 201 + (i % 2 ? 4 : 0) - Math.sin((i / steps) * Math.PI) * 3]);
    }
    fringe.forEach((pt) => p.lineTo(...pt));
    smoothOpenInto(p, [[CX - hwT + 3, 212], [CX - hwC + 9, 262], [CX - hwC + 12, 330], [CX - hwC + 4, 382]], true);
    p.closePath();
    withShadow(ctx, () => {
      ctx.fillStyle = c.base;
      ctx.fill(p);
    });
    ctx.save();
    ctx.clip(p);
    const lines: Pt[][] = [];
    for (let i = -6; i <= 6; i++) lines.push([[CX + i * 15, g.T - 18], [CX + i * 16.5, g.T + 40], [CX + i * 17, 198]]);
    for (const side of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const x = CX + side * (hwC + 4 + k * 9);
        lines.push([[x - side * 6, 200], [x, 290], [x - side * 3, 376]]);
      }
    }
    strokeStrands(ctx, lines, rgba(c.dark, 0.45), 1.4);
    ctx.lineWidth = 8;
    ctx.strokeStyle = rgba(c.light, 0.28);
    ctx.beginPath();
    ctx.ellipse(CX - 6, g.T + 40, 92, 58, 0, Math.PI * 1.12, Math.PI * 1.5);
    ctx.stroke();
    ctx.restore();
  },
};

// --- lang / zoepfe -----------------------------------------------------------

function longBack(g: FaceGeo, extra = 0): Path2D {
  const { T, hwT, hwC } = g;
  return smoothClosed([
    [CX - 152 - extra, 566],
    [CX - 158 - extra, 420],
    [CX - hwC - 40 - extra, 262],
    [CX - hwT - 32 - extra, 160],
    [CX - hwT * 0.66, T - 20 - extra * 0.5],
    [CX, T - 28 - extra * 0.5],
    [CX + hwT * 0.66, T - 20 - extra * 0.5],
    [CX + hwT + 32 + extra, 160],
    [CX + hwC + 40 + extra, 262],
    [CX + 158 + extra, 420],
    [CX + 152 + extra, 566],
  ]);
}

function curtain(g: FaceGeo, side: -1 | 1, extra = 0): Path2D {
  const { T, hwT, hwC, hwJ } = g;
  const X = (dx: number) => CX + side * dx;
  return smoothClosed(
    [
      [X(3), T - 24 - extra * 0.5],
      [X(hwT * 0.66), T - 18 - extra * 0.5],
      [X(hwT + 28 + extra), 158],
      [X(hwC + 38 + extra), 262],
      [X(152 + extra), 420],
      [X(144 + extra), 566],
      [X(102), 566],
      [X(98), 470],
      [X(hwJ + 3), 352],
      [X(hwC - 3), 272],
      [X(hwT - 4), 190],
      [X(66), T + 34],
      [X(14), T + 8],
    ],
    0.85,
  );
}

const lang: HairDef = {
  name: 'Lange Haare',
  back(ctx, g) {
    const c = tones(g);
    const shape = longBack(g);
    paperFill(ctx, shape, c.base, c.dark, -4, -6);
    ctx.save();
    ctx.clip(shape);
    ctx.fillStyle = rgba(c.dark, 0.55);
    ctx.fill(ellipse(CX, 420, 100, 130));
    ctx.restore();
  },
  front(ctx, g) {
    const c = tones(g);
    for (const side of [-1, 1] as const) {
      const shape = curtain(g, side);
      withShadow(ctx, () => {
        ctx.fillStyle = c.base;
        ctx.fill(shape);
      });
      ctx.save();
      ctx.clip(shape);
      const lines: Pt[][] = [];
      for (let k = 0; k < 6; k++) {
        const o = k * 9;
        lines.push([
          [CX + side * (8 + o * 0.6), g.T - 20],
          [CX + side * (70 + o), g.T + 10],
          [CX + side * (g.hwT + 6 + o * 0.5), 200],
          [CX + side * (g.hwC + 10 + o * 0.6), 320],
          [CX + side * (118 + o * 0.5), 520],
        ]);
      }
      strokeStrands(ctx, lines, rgba(c.dark, 0.45), 1.5);
      strokeStrands(ctx, [lines[1].map(([x, y]) => [x - side * 4, y] as Pt)], rgba(c.light, 0.35), 3);
      ctx.restore();
    }
  },
};

function braidTexture(ctx: CanvasRenderingContext2D, g: FaceGeo, shape: Path2D): void {
  const c = tones(g);
  ctx.save();
  ctx.clip(shape);
  ctx.lineCap = 'round';
  for (let x = 30; x < 380; x += 10) {
    ctx.strokeStyle = rgba(darken(c.base, 0.55), 0.7);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(x, 40);
    ctx.lineTo(x + (x < CX ? -6 : 6), 566);
    ctx.stroke();
    ctx.strokeStyle = rgba(c.light, 0.45);
    ctx.lineWidth = 1.6;
    for (let y = 50; y < 566; y += 9) {
      const xx = x + 5 + (x < CX ? -6 : 6) * (y / 566);
      ctx.beginPath();
      ctx.moveTo(xx - 3, y);
      ctx.lineTo(xx, y + 3);
      ctx.lineTo(xx + 3, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

const zoepfe: HairDef = {
  name: 'Zöpfe',
  back(ctx, g) {
    const c = tones(g);
    const shape = longBack(g, 8);
    paperFill(ctx, shape, c.base, c.dark, -4, -6);
    braidTexture(ctx, g, shape);
  },
  front(ctx, g) {
    const c = tones(g);
    for (const side of [-1, 1] as const) {
      const shape = curtain(g, side, 6);
      withShadow(ctx, () => {
        ctx.fillStyle = c.base;
        ctx.fill(shape);
      });
      braidTexture(ctx, g, shape);
      // gold cuffs on a few braids
      ctx.fillStyle = '#D4A53A';
      for (const [dx, y] of [[g.hwC + 6, 300], [g.hwC + 22, 352], [126, 452]] as const) {
        ctx.fill(ellipse(CX + side * dx, y, 4.2, 3));
      }
    }
  },
};

// --- kopftuch ------------------------------------------------------------------

const kopftuch: HairDef = {
  name: 'Kopftuch',
  hidesEars: true,
  back(ctx, g) {
    const c = tones(g);
    const { T, hwT, hwC } = g;
    const shape = smoothClosed([
      [CX, T - 36],
      [CX + hwT + 40, T + 8],
      [CX + hwC + 44, 250],
      [CX + hwC + 30, 380],
      [CX + 160, 470],
      [CX + 222, 566],
      [CX - 222, 566],
      [CX - 160, 470],
      [CX - hwC - 30, 380],
      [CX - hwC - 44, 250],
      [CX - hwT - 40, T + 8],
    ]);
    paperFill(ctx, shape, c.base, c.dark, -8, -4);
  },
  mid(ctx, g) {
    const c = tones(g);
    const { hwC, hwJ, chinY } = g;
    const drape = smoothClosed([
      [CX - hwJ - 16, 296],
      [CX - hwJ - 6, 360],
      [CX - 42, chinY + 14],
      [CX, chinY + 19],
      [CX + 42, chinY + 14],
      [CX + hwJ + 6, 360],
      [CX + hwJ + 16, 296],
      [CX + hwC + 36, 384],
      [CX + 152, 482],
      [CX + 206, 566],
      [CX - 206, 566],
      [CX - 152, 482],
      [CX - hwC - 36, 384],
    ]);
    withShadow(ctx, () => {
      ctx.fillStyle = lighten(c.base, 0.05);
      ctx.fill(drape);
    });
    ctx.save();
    ctx.clip(drape);
    strokeStrands(
      ctx,
      [
        [[CX - 60, chinY + 30], [CX - 90, 470], [CX - 120, 560]],
        [[CX + 30, chinY + 34], [CX + 52, 480], [CX + 60, 560]],
        [[CX + 80, chinY + 10], [CX + 120, 440], [CX + 170, 540]],
      ],
      rgba(c.dark, 0.5),
      2.2,
    );
    ctx.restore();
  },
  front(ctx, g) {
    const c = tones(g);
    const { T, hwT, hwC, hwJ } = g;
    const band = new Path2D();
    smoothOpenInto(band, [
      [CX - hwJ - 18, 336],
      [CX - hwC - 34, 252],
      [CX - hwT - 32, 152],
      [CX - hwT * 0.6, T - 24],
      [CX, T - 32],
      [CX + hwT * 0.6, T - 24],
      [CX + hwT + 32, 152],
      [CX + hwC + 34, 252],
      [CX + hwJ + 18, 336],
    ]);
    const inner: Pt[] = [
      [CX + hwJ + 1, 340],
      [CX + hwC - 7, 262],
      [CX + hwT - 9, 176],
      [CX + 50, T + 25],
      [CX, T + 21],
      [CX - 50, T + 25],
      [CX - hwT + 9, 176],
      [CX - hwC + 7, 262],
      [CX - hwJ - 1, 340],
    ];
    smoothOpenInto(band, inner, true);
    band.closePath();
    withShadow(ctx, () => {
      ctx.fillStyle = c.base;
      ctx.fill(band);
    });
    // folded edge
    ctx.strokeStyle = c.light;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.stroke(smoothOpen(inner.map(([x, y]) => [x + (x < CX ? -3 : 3), y - 3] as Pt)));
    ctx.strokeStyle = rgba(c.dark, 0.55);
    ctx.lineWidth = 2;
    ctx.stroke(smoothOpen([[CX - hwT - 10, 150], [CX - 40, T - 8], [CX + 30, T - 14], [CX + hwT + 14, 140]]));
    // pin
    ctx.fillStyle = '#E8D9B0';
    ctx.fill(circle(CX + hwC + 22, 300, 4));
  },
};

// --- pixie ---------------------------------------------------------------------

const pixie: HairDef = {
  name: 'Pixie',
  back(ctx, g) {
    const c = tones(g);
    const { T, hwT } = g;
    const cap = smoothClosed([
      [CX - hwT - 8, 254],
      [CX - hwT - 15, 168],
      [CX - hwT * 0.7, T - 16],
      [CX, T - 24],
      [CX + hwT * 0.7, T - 16],
      [CX + hwT + 15, 168],
      [CX + hwT + 8, 254],
      [CX, 236],
    ]);
    paperFill(ctx, cap, c.base, c.dark, -4, -5);
  },
  front(ctx, g) {
    const c = tones(g);
    const { T, hwT } = g;
    const p = new Path2D();
    smoothOpenInto(p, skullTop(g, 8).map(([x, y]) => [x, y - 2] as Pt));
    smoothOpenInto(
      p,
      [
        [CX + hwT - 1, 236],
        [CX + hwT - 7, 194],
        [CX + hwT - 28, T + 44],
        [CX + 22, T + 38],
        [CX - 28, T + 56],
        [CX - 68, T + 86],
        [CX - hwT + 10, 204],
        [CX - hwT + 1, 236],
      ],
      true,
    );
    p.closePath();
    withShadow(ctx, () => {
      ctx.fillStyle = c.base;
      ctx.fill(p);
    });
    ctx.save();
    ctx.clip(p);
    const lines: Pt[][] = [];
    for (let i = 0; i < 9; i++) {
      lines.push([[CX + 70 - i * 6, T - 18], [CX + 20 - i * 12, T + 20 + i * 3], [CX - 40 - i * 7, T + 60 + i * 6]]);
    }
    strokeStrands(ctx, lines, rgba(c.dark, 0.5), 1.4);
    strokeStrands(ctx, [[[CX + 60, T - 10], [CX + 4, T + 24], [CX - 50, T + 62]]], rgba(c.light, 0.3), 3);
    ctx.restore();
  },
};

// --- wellen --------------------------------------------------------------------

const wellen: HairDef = {
  name: 'Wellen',
  back(ctx, g) {
    const c = tones(g);
    const { T, hwT, hwC } = g;
    const shape = smoothClosed([
      [CX - 136, 462],
      [CX - 152, 408],
      [CX - 136, 352],
      [CX - 154, 300],
      [CX - hwC - 32, 238],
      [CX - hwT - 28, 166],
      [CX - hwT * 0.7, T - 18],
      [CX + 26, T - 28],
      [CX + hwT * 0.7, T - 16],
      [CX + hwT + 28, 166],
      [CX + hwC + 32, 238],
      [CX + 154, 300],
      [CX + 136, 352],
      [CX + 152, 408],
      [CX + 136, 462],
      [CX + 80, 478],
      [CX - 80, 478],
    ]);
    paperFill(ctx, shape, c.base, c.dark, -4, -7);
  },
  front(ctx, g) {
    const c = tones(g);
    const { T, hwT, hwC, hwJ } = g;
    const left = smoothClosed(
      [
        [CX + 36, T - 22],
        [CX - 40, T - 26],
        [CX - hwT - 22, T + 30],
        [CX - hwC - 34, 232],
        [CX - 152, 300],
        [CX - 134, 352],
        [CX - 152, 404],
        [CX - 136, 456],
        [CX - 102, 460],
        [CX - 114, 410],
        [CX - hwJ - 8, 352],
        [CX - hwC + 3, 282],
        [CX - hwT + 9, 204],
        [CX - 56, T + 62],
        [CX + 4, T + 26],
        [CX + 28, T - 2],
      ],
      0.9,
    );
    const right = smoothClosed(
      [
        [CX + 44, T - 20],
        [CX + hwT * 0.75, T - 10],
        [CX + hwT + 28, 168],
        [CX + hwC + 34, 238],
        [CX + 152, 300],
        [CX + 134, 352],
        [CX + 152, 404],
        [CX + 136, 456],
        [CX + 102, 460],
        [CX + 114, 410],
        [CX + hwJ + 8, 352],
        [CX + hwC - 3, 280],
        [CX + hwT - 8, 202],
        [CX + hwT - 24, T + 50],
        [CX + 60, T + 14],
        [CX + 46, T],
      ],
      0.9,
    );
    for (const shape of [right, left]) {
      withShadow(ctx, () => {
        ctx.fillStyle = c.base;
        ctx.fill(shape);
      });
    }
    ctx.save();
    ctx.clip(left);
    const lines: Pt[][] = [];
    for (let k = 0; k < 5; k++) {
      const o = k * 8;
      lines.push([
        [CX + 30 - o, T - 18],
        [CX - 60 - o, T + 10],
        [CX - hwT - 6 - o * 0.4, 196],
        [CX - 140 + o * 0.3, 290],
        [CX - 124 + o * 0.3, 350],
        [CX - 140 + o * 0.3, 410],
      ]);
    }
    strokeStrands(ctx, lines, rgba(c.dark, 0.45), 1.5);
    strokeStrands(ctx, [lines[1].map(([x, y]) => [x + 3, y] as Pt)], rgba(c.light, 0.35), 3);
    ctx.restore();
    ctx.save();
    ctx.clip(right);
    const rl: Pt[][] = [];
    for (let k = 0; k < 4; k++) {
      const o = k * 8;
      rl.push([[CX + 56 + o, T - 12], [CX + hwT + 8 + o * 0.4, 190], [CX + 140 - o * 0.3, 290], [CX + 124 - o * 0.3, 350], [CX + 140 - o * 0.3, 410]]);
    }
    strokeStrands(ctx, rl, rgba(c.dark, 0.45), 1.5);
    ctx.restore();
  },
};

// --- zopf ----------------------------------------------------------------------

/** A ponytail: smooth in front like the bun, the tail falls over one shoulder. */
const zopf: HairDef = {
  name: 'Pferdeschwanz',
  back(ctx, g) {
    const c = tones(g);
    const { T, hwC } = g;
    const tail = smoothClosed([
      [CX + 14, T - 26],
      [CX + 74, T - 40],
      [CX + 140, T + 14],
      [CX + hwC + 50, 230],
      [CX + hwC + 52, 330],
      [CX + hwC + 38, 420],
      [CX + hwC + 14, 490],
      [CX + hwC - 8, 430],
      [CX + hwC + 2, 330],
      [CX + hwC - 6, 220],
      [CX + 70, T + 30],
    ]);
    paperFill(ctx, tail, c.base, c.dark, -6, -5);
    ctx.save();
    ctx.clip(tail);
    const lines: Pt[][] = [];
    for (let k = 0; k < 4; k++) lines.push([[CX + 60 + k * 14, T - 30 + k * 6], [CX + 116 + k * 9, T + 60], [CX + hwC + 8 + k * 10, 300], [CX + hwC + 4 + k * 8, 470]]);
    strokeStrands(ctx, lines, rgba(c.dark, 0.5), 1.6);
    ctx.restore();
    const cap = smoothClosed([...skullTop(g, 7), [CX, 262]]);
    paperFill(ctx, cap, c.base, c.dark, -6, -4);
  },
  front(ctx, g) {
    dutt.front!(ctx, g);
  },
};

// --- kurz ----------------------------------------------------------------------

/** Longer on top and brushed up, the sides fade out towards the ears. */
const kurz: HairDef = {
  name: 'Kurz',
  front(ctx, g) {
    const c = tones(g);
    const { T, hwT } = g;
    for (const side of [-1, 1]) {
      const X = (dx: number) => CX + side * dx;
      const fade = ctx.createLinearGradient(0, T + 40, 0, 244);
      fade.addColorStop(0, rgba(c.base, 1));
      fade.addColorStop(0.5, rgba(c.dark, 0.7));
      fade.addColorStop(1, rgba(c.dark, 0.12));
      ctx.fillStyle = fade;
      ctx.fill(
        smoothClosed(
          [
            [X(hwT * 0.9), T + 16],
            [X(hwT + 3), T + 48],
            [X(hwT + 3), 190],
            [X(hwT + 5), 226],
            [X(hwT + 4), 246],
            [X(hwT - 4), 244],
            [X(hwT - 8), 200],
            [X(hwT - 20), T + 62],
            [X(hwT - 32), T + 40],
          ],
          0.8,
        ),
      );
    }
    const p = new Path2D();
    smoothOpenInto(p, [
      [CX - hwT + 7, T + 56],
      [CX - hwT + 2, T + 26],
      [CX - hwT * 0.8, T - 12],
      [CX - 42, T - 34],
      [CX + 18, T - 43],
      [CX + hwT * 0.64, T - 29],
      [CX + hwT * 0.9, T],
      [CX + hwT - 1, T + 30],
      [CX + hwT - 7, T + 56],
    ]);
    smoothOpenInto(
      p,
      [
        [CX + hwT - 19, T + 60],
        [CX + hwT - 34, T + 40],
        [CX + 40, T + 29],
        [CX + 2, T + 31],
        [CX - 38, T + 30],
        [CX - hwT + 32, T + 42],
        [CX - hwT + 19, T + 60],
      ],
      true,
    );
    p.closePath();
    withShadow(ctx, () => {
      ctx.fillStyle = c.base;
      ctx.fill(p);
    });
    ctx.save();
    ctx.clip(p);
    const lines: Pt[][] = [];
    for (let i = -7; i <= 7; i++) lines.push([[CX + i * 12.5 - 3, T + 46], [CX + i * 12.5 - 7, T + 14], [CX + i * 12 + 4, T - 16], [CX + i * 10 + 22, T - 42]]);
    strokeStrands(ctx, lines, rgba(c.dark, 0.55), 1.7);
    strokeStrands(ctx, [lines[4], lines[6]].map((l) => l.map(([x, y]) => [x + 5, y] as Pt)), rgba(c.light, 0.4), 3);
    ctx.restore();
  },
};

// --- locken --------------------------------------------------------------------

/** Every curl is a ball: position, size. Same ones for the outline and the shine. */
function curls(g: FaceGeo, rows: [number, number, number][]): [number, number, number][] {
  const r = makeRng(g.look.seed ^ 0x10c4);
  const out: [number, number, number][] = [];
  for (const [lift, n, size] of rows)
    for (let i = 0; i < n; i++) {
      const a = Math.PI * (1.03 + (0.94 * (i + 0.5)) / n);
      const rx = g.hwT + 2 + lift;
      out.push([CX + Math.cos(a) * rx + (r() - 0.5) * 7, g.T + 66 + Math.sin(a) * (78 + lift) + (r() - 0.5) * 7, size * (0.85 + r() * 0.3)]);
    }
  // down to the ears
  for (const side of [-1, 1]) for (let i = 0; i < 4; i++) out.unshift([CX + side * (g.hwT + 5 - (i % 2) * 5 + r() * 4), g.T + 72 + i * 19, 14 - i * 1.6 + r() * 2]);
  return out;
}

const locken: HairDef = {
  name: 'Locken',
  back(ctx, g) {
    const c = tones(g);
    ctx.fillStyle = c.dark;
    for (const [x, y, r] of curls(g, [[12, 13, 20]])) ctx.fill(circle(x + 3, y + 5, r + 1));
  },
  front(ctx, g) {
    const c = tones(g);
    const balls = curls(g, [[12, 13, 20], [-12, 11, 19], [-34, 8, 17]]);
    withShadow(ctx, () => {
      ctx.fillStyle = c.base;
      const p = new Path2D();
      for (const [x, y, r] of balls) p.addPath(circle(x, y, r));
      ctx.fill(p);
    });
    ctx.lineCap = 'round';
    balls.forEach(([x, y, r], i) => {
      ctx.strokeStyle = rgba(c.dark, 0.6);
      ctx.lineWidth = 1.7;
      for (const k of [0.78, 0.44]) {
        ctx.beginPath();
        ctx.arc(x, y, r * k, i * 1.7, i * 1.7 + Math.PI * 1.35);
        ctx.stroke();
      }
      if (x < CX + 20 && i % 2) {
        ctx.strokeStyle = rgba(c.light, 0.5);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(x, y, r * 0.62, Math.PI * 1.1, Math.PI * 1.6);
        ctx.stroke();
      }
    });
  },
};

// --- glatze --------------------------------------------------------------------

const glatze: HairDef = {
  name: 'Glatze',
  front(ctx, g) {
    // only the shine
    ctx.strokeStyle = rgba(g.look.skin.light, 0.7);
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(CX - 14, g.T + 58, 66, 40, -0.1, Math.PI * 1.14, Math.PI * 1.5);
    ctx.stroke();
  },
};

export const HAIR: Record<HairStyle, HairDef> = { dutt, zopf, bob, lang, wellen, zoepfe, afro, locken, pixie, kurz, kopftuch, glatze };
export const HAIR_STYLES = Object.keys(HAIR) as HairStyle[];
