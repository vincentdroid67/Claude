// What sticks between dirty teeth: food, tartar, and the bowl where it all ends up.

import { circle, clamp, ellipse, smoothClosed, smoothOpen, type Pt } from './geom';
import { px } from './face';
import { darken, lighten, rgba } from '../game/color';
import { makeRng } from '../game/rng';

export const BITS = ['spinat', 'fleisch', 'kaugummi', 'mais', 'haar'] as const;
export type BitKind = (typeof BITS)[number];

const LEAF = smoothClosedLater([[-6, -0.6], [-4.6, -3.4], [-1.6, -2.7], [0.8, -4.3], [3.4, -2.9], [6.2, -1], [5, 1.6], [2.4, 1.5], [0.4, 3.7], [-2.2, 2.3], [-4.8, 2.7]]);
const LUMP = smoothClosedLater([[-4.4, -1.2], [-2.4, -3.2], [0.6, -2.6], [3, -3.3], [4.8, -0.6], [3.6, 2.5], [0.8, 3], [-1.6, 2.4], [-3.8, 2.2]]);
const HULL = smoothClosedLater([[-3.8, 0.4], [-2.6, -2.8], [0.8, -3.6], [3.6, -1.6], [3.4, 1.4], [1, 0.6], [-0.6, 2.4], [-2.6, 2.6]]);

/** Path2D exists only in the browser, the tests load this file too. */
function smoothClosedLater(pts: Pt[]): () => Path2D {
  let path: Path2D | null = null;
  return () => (path ??= smoothClosed(pts));
}

export const THREAD: Record<BitKind, string> = { spinat: '#B9BE72', fleisch: '#C9B98A', kaugummi: '#EFA3C0', mais: '#D8CE8E', haar: '#CFC79A' };

/** One leftover around (0, 0), about 11 units wide. */
export function drawBit(ctx: CanvasRenderingContext2D, kind: BitKind): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const body = (path: Path2D, color: string) => {
    ctx.save();
    ctx.translate(0.35, 0.6);
    ctx.fillStyle = darken(color, 0.45);
    ctx.fill(path);
    ctx.restore();
    ctx.fillStyle = color;
    ctx.fill(path);
  };
  const wet = (x: number, y: number, w: number) => {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill(ellipse(x, y, w, w * 0.42, -0.4));
  };
  switch (kind) {
    case 'spinat': {
      body(LEAF(), '#3F7D2B');
      ctx.strokeStyle = '#8DBB5C';
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(-5.4, 0.4);
      ctx.quadraticCurveTo(0, -1.4, 5.6, -0.4);
      for (const [x, y, dx, dy] of [[-3, -0.3, 1.4, -1.9], [-0.4, -0.8, 1.2, -2.2], [-2, -0.4, 0.6, 2], [1.2, -0.8, -0.2, 2.6], [2.6, -0.7, 1.4, -1.2]]) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + dx, y + dy);
      }
      ctx.stroke();
      wet(-2.4, -1.9, 1.3);
      break;
    }
    case 'fleisch': {
      const fibre = (pts: Pt[], w: number, color: string) => {
        ctx.strokeStyle = darken(color, 0.4);
        ctx.lineWidth = w + 0.7;
        ctx.stroke(smoothOpen(pts));
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.stroke(smoothOpen(pts));
      };
      fibre([[-1, -4.5], [-2.2, -1], [-1.6, 2.5], [-3.4, 6]], 1.3, '#A35A3E');
      fibre([[1, -4.4], [1.8, -1], [1, 3], [2.8, 6.6]], 1.2, '#8C4630');
      fibre([[0, -4.8], [0.2, -1], [-0.3, 3], [0.4, 7.4]], 1.6, '#B96A48');
      wet(-0.6, -2, 0.8);
      break;
    }
    case 'kaugummi': {
      body(LUMP(), '#E889AE');
      ctx.strokeStyle = 'rgba(160,66,108,0.6)';
      ctx.lineWidth = 0.7;
      ctx.stroke(smoothOpen([[-2.6, -1.4], [-0.6, 0.2], [2, -0.6]]));
      ctx.stroke(smoothOpen([[-1.4, 1.6], [0.6, 1], [2.6, 1.4]]));
      wet(-2, -1.8, 1.1);
      break;
    }
    case 'mais': {
      body(HULL(), '#E6B52C');
      ctx.fillStyle = 'rgba(255,236,150,0.8)';
      ctx.fill(ellipse(-0.6, -1.4, 2, 1, -0.5));
      wet(-1.4, -1.9, 0.7);
      break;
    }
    case 'haar': {
      const hair = smoothOpen([[-7, -2.4], [-4, 1.6], [-0.6, -1.8], [2, 2.4], [5, -0.4], [6, 3.6], [3.4, 5.4]]);
      ctx.strokeStyle = 'rgba(214,206,160,0.7)';
      ctx.lineWidth = 1.7;
      ctx.stroke(hair);
      ctx.strokeStyle = '#2B1A12';
      ctx.lineWidth = 0.75;
      ctx.stroke(hair);
      break;
    }
  }
}

const TARTAR = { base: '#B98F45', light: '#E2C88A', dark: '#6B4A1D' };

/** A crust of tartar around (0, 0). left: 1 whole .. 0 scraped off */
export function drawCrust(ctx: CanvasRenderingContext2D, w: number, seed: number, left: number): void {
  const r = makeRng(seed);
  const lumps = Array.from({ length: 7 }, (_, i) => {
    const u = i / 6 - 0.5;
    return { x: u * w * 0.86, y: (r() - 0.5) * 1.5 + Math.abs(u) * 1.2, s: (0.95 + r() * 0.85) * (1.25 - Math.abs(u)), goes: r() };
  }).filter((l) => l.goes < left + 0.25);
  const heap = (dx: number, dy: number, grow: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (const l of lumps) {
      ctx.moveTo(l.x + dx + 0.1, l.y + dy);
      ctx.arc(l.x + dx, l.y + dy, Math.max(0.1, l.s + grow), 0, Math.PI * 2);
    }
    ctx.fill();
  };
  heap(0.2, 0.5, 0.45, TARTAR.dark);
  heap(0, 0, 0, TARTAR.base);
  heap(-0.2, -0.35, -0.55, TARTAR.light);
  ctx.fillStyle = rgba(TARTAR.dark, 0.8);
  for (let i = 0; i < 4; i++) if (r() < left) ctx.fill(circle((r() - 0.5) * w * 0.7, (r() - 0.5) * 1.8, 0.22 + r() * 0.3));
}

export const crumbColor = (): string => [TARTAR.base, TARTAR.light, TARTAR.dark][Math.floor(Math.random() * 3)];

const SHOW_SECONDS = 2.8;

/** Held up to the mirror for a moment, so you can have a good look. */
export abstract class HeldUp {
  protected t = 0;
  /** for something that is higher than wide: it has to fit into a low mirror, too */
  protected tall = 0;

  constructor(protected calm: boolean) {}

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
    const { t, calm } = this;
    const come = clamp(t / 0.35, 0, 1);
    const go = clamp((t - SHOW_SECONDS) / 0.5, 0, 1);
    const wide = Math.min(w * 0.86, 340) / 78;
    const k = (this.tall ? Math.min(wide, (h * 0.96) / this.tall) : wide) * (calm ? 1 : 0.3 + 0.7 * (1 - (1 - come) ** 3) + 0.07 * Math.sin(come * Math.PI));
    ctx.save();
    ctx.globalAlpha = (calm ? come : 1) * (1 - go);
    ctx.translate(w / 2, h * 0.52 + go * go * h * 0.5);
    ctx.scale(k, k);
    ctx.shadowColor = 'rgba(20,10,10,0.5)';
    ctx.shadowBlur = px(6);
    ctx.shadowOffsetY = px(3);
    this.paint(ctx, come);
    ctx.restore();
  }

  /** Around (0, 0), about 78 units wide. The first thing that is painted gets a shadow. come: 0 .. 1 while it arrives */
  protected abstract paint(ctx: CanvasRenderingContext2D, come: number): void;
}

/** The bowl she spat into. */
export class Bowl extends HeldUp {
  private bits: { kind: BitKind; x: number; y: number; turn: number }[];
  private bubbles: { x: number; y: number; r: number }[] = [];
  private crumbs: { x: number; y: number; r: number; color: string }[] = [];

  constructor(kinds: readonly BitKind[], calm: boolean) {
    super(calm);
    const inside = (share: number): Pt => {
      const [a, d] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * share];
      return [Math.cos(a) * d * 31, Math.sin(a) * d * 11];
    };
    this.bits = kinds.map((kind, i) => {
      const a = (i / kinds.length) * Math.PI * 2 + 0.5;
      return { kind, x: Math.cos(a) * 17, y: Math.sin(a) * 5.4, turn: a * 2 };
    });
    for (let i = 0; i < 46; i++) {
      const rim = i % 3 ? 1 : 0.5;
      const a = Math.random() * Math.PI * 2;
      this.bubbles.push({ x: Math.cos(a) * 30 * rim, y: Math.sin(a) * 10.4 * rim, r: 0.7 + Math.random() * 1.7 });
    }
    for (let i = 0; i < 26; i++) {
      const [x, y] = inside(0.9);
      this.crumbs.push({ x, y, r: 0.4 + Math.random() * 0.8, color: crumbColor() });
    }
  }

  protected paint(ctx: CanvasRenderingContext2D, come: number): void {
    const { t, calm } = this;
    const slosh = calm ? 0 : Math.sin(t * 5) * 0.05 * (1 - come * 0.4);
    // steel, like at the dentist
    const steel = ctx.createLinearGradient(-38, 0, 38, 0);
    steel.addColorStop(0, '#8E969E');
    steel.addColorStop(0.3, '#EEF2F5');
    steel.addColorStop(0.62, '#A9B1B9');
    steel.addColorStop(1, '#6E767F');
    ctx.fillStyle = steel;
    const cup = new Path2D();
    cup.moveTo(-38, 0);
    cup.bezierCurveTo(-36, 24, -20, 29, 0, 29);
    cup.bezierCurveTo(20, 29, 36, 24, 38, 0);
    cup.closePath();
    ctx.fill(cup);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#DCE2E7';
    ctx.fill(ellipse(0, 0, 38, 14.5));
    ctx.fillStyle = '#5E656D';
    ctx.fill(ellipse(0, 0.6, 35, 12.8));
    ctx.save();
    ctx.clip(ellipse(0, 0.6, 35, 12.8));
    ctx.rotate(slosh);
    const soup = ctx.createRadialGradient(-8, -2, 2, 0, 2, 34);
    soup.addColorStop(0, '#CFC388');
    soup.addColorStop(0.7, '#A3914A');
    soup.addColorStop(1, '#77672B');
    ctx.fillStyle = soup;
    ctx.fill(ellipse(0, 2.6, 34, 11.6));
    // a little blood in it
    ctx.strokeStyle = 'rgba(140,17,32,0.55)';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.stroke(smoothOpen([[-19, 6], [-10, 3.6], [-3, 7], [6, 5], [12, 8]]));
    ctx.stroke(smoothOpen([[9, -3], [15, -1], [21, -3.4]]));
    for (const c of this.crumbs) {
      ctx.fillStyle = c.color;
      ctx.fill(circle(c.x, c.y + 2.4, c.r));
    }
    this.bits.forEach((b, i) => {
      ctx.save();
      ctx.translate(b.x + (calm ? 0 : Math.sin(t * 2 + i) * 0.8), b.y + 2);
      ctx.rotate(b.turn + (calm ? 0 : Math.sin(t * 1.5 + i * 2) * 0.12));
      ctx.scale(1, 0.72);
      drawBit(ctx, b.kind);
      ctx.restore();
    });
    for (const b of this.bubbles) bubble(ctx, b.x, b.y + 2.4, b.r, '#EDE6C4');
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill(ellipse(-23, 13, 1.8, 6.5, 0.35));
  }
}

export function bubble(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = rgba(color, 0.82);
  ctx.fill(circle(x, y, r));
  ctx.strokeStyle = rgba(darken(color, 0.4), 0.45);
  ctx.lineWidth = 0.28;
  ctx.stroke(circle(x, y, r));
  ctx.fillStyle = rgba(lighten(color, 0.9), 0.95);
  ctx.fill(circle(x - r * 0.35, y - r * 0.38, r * 0.27));
}
