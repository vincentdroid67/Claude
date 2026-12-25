// Make-up gone wrong: what Botch-Petra did to her face, or she herself.
// It hides the skin until the cotton pad has taken it off.

import type { BotchKind } from '../data/petra';
import { darken, lighten, rgba } from '../game/color';
import { chance, makeRng, pick, range, type Rng } from '../game/rng';
import { underHair } from '../game/spots';
import { CX, drawMouthOnTop, drawSkin, ribbon, type EyeGeo, type FaceGeo, type SkinTone } from './face';
import { circle, clamp, ellipse, smoothClosed, smoothOpen, type Pt } from './geom';

type Ctx = CanvasRenderingContext2D;

/** how wide the pad wipes, in face units */
export const PAD = 18;
const Q = 2;
const W = 400;
const H = 560;
const GRID = 12;
/** With so little left the rest comes off by itself. */
const ENOUGH = 0.93;
const FADE_SECONDS = 0.5;

const CARROT: SkinTone = { id: 'karotte', base: '#F08A34', shade: '#CF6420', light: '#FBB163', lip: '#C67576', blush: '#E65F2A' };
const FLOUR: SkinTone = { id: 'mehl', base: '#F4EFE8', shade: '#D6CBC2', light: '#FFFFFF', lip: '#C67576', blush: '#F4EFE8' };
const PINK = '#EE3D78';
const BLUE = '#2C79EA';
const RED = '#D3123A';
const SOOT = '#140D0E';

/** One mistake: where it lies, what of it sticks to the pad, and how it looks. */
interface Stain {
  path: Path2D;
  rule: CanvasFillRule;
  color: string;
  paint(c: Ctx): void;
}

const union = (...paths: Path2D[]): Path2D => {
  const p = new Path2D();
  for (const q of paths) p.addPath(q);
  return p;
};

/** A line that a shaky hand has drawn. */
const wobble = (r: Rng, cx: number, cy: number, rad: number, by: number): Path2D =>
  smoothClosed(
    Array.from({ length: 12 }, (_, i): Pt => {
      const a = (i / 12) * Math.PI * 2;
      const k = rad * range(r, 1 - by, 1 + by);
      return [cx + Math.cos(a) * k, cy + Math.sin(a) * k];
    }),
  );

const stroke = (c: Ctx, points: Pt[], color: string, width: number): void => {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke(smoothOpen(points));
};

/** This eye is glued shut when the lashes are botched. */
const GLUED = 0;

/** Where make-up sticks: not on the eyeballs. A lid that is glued shut takes it, too. */
const skinOf = (g: FaceGeo, shut: boolean): Path2D => (shut ? union(g.skin, g.eyes[GLUED].opening) : g.skin);

/** The whole face in the wrong colour, with a hard edge, and nothing around the eyes: like an owl. */
const plaster =
  (tone: SkinTone) =>
  (g: FaceGeo, r: Rng): Stain => {
    const { T, hwT, hwC, hwJ, chinY } = g;
    const half = (k: 1 | -1): Pt[] => [
      [CX + k * hwT * range(r, 0.5, 0.62), T + range(r, 24, 36)],
      [CX + k * (hwT - range(r, 7, 17)), T + 68],
      [CX + k * (hwT - range(r, 4, 14)), 200],
      [CX + k * (hwC - range(r, 5, 15)), 256],
      [CX + k * (hwJ - range(r, -1, 8)), 328],
      [CX + k * range(r, 50, 60), chinY - range(r, 14, 22)],
    ];
    const path = smoothClosed([[CX, T + range(r, 22, 30)], ...half(1), [CX, chinY - range(r, 4, 12)], ...half(-1).reverse()]);
    for (const e of g.eyes) path.addPath(ellipse(e.cx + e.side * 2, e.cy - 4, range(r, 33, 37), range(r, 22, 26)));
    path.addPath(g.lips.outer);
    return {
      path,
      rule: 'evenodd',
      color: tone.base,
      paint: (c) => {
        c.save();
        c.clip(path, 'evenodd');
        drawSkin(c, { ...g, look: { ...g.look, skin: tone } });
        streaks(c, g, r, tone);
        c.strokeStyle = rgba(darken(tone.shade, 0.2), 0.5);
        c.lineWidth = 5;
        if (tone === CARROT) c.stroke(path);
        c.restore();
        if (tone === FLOUR) dust(c, g, r);
      },
    };
  };

/** She put it on with her fingers and forgot half of it. */
function streaks(c: Ctx, g: FaceGeo, r: Rng, tone: SkinTone): void {
  const line = (color: string, width: number, len: number): void => {
    const k = chance(r, 0.5) ? 1 : -1;
    const x = CX + k * range(r, 12, g.hwC - 24);
    const y = range(r, g.T + 34, g.chinY - 26);
    // across the forehead, down the cheeks
    const a = y < 215 ? range(r, -0.2, 0.2) : (Math.PI / 2 - range(r, 0.3, 0.7)) * k;
    const dx = Math.cos(a) * len;
    const dy = Math.sin(a) * len;
    stroke(c, [[x - dx, y - dy], [x + dy * 0.12, y - dx * 0.12], [x + dx, y + dy]], color, width);
  };
  for (let i = 0; i < 34; i++) line(rgba(pick(r, [darken(tone.base, 0.2), lighten(tone.base, 0.35), tone.shade]), range(r, 0.25, 0.5)), range(r, 2.5, 7), range(r, 12, 26));
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 9; i++) line('rgba(0,0,0,0.6)', range(r, 1.5, 3.5), range(r, 8, 18));
  c.restore();
}

/** Flour does not stick like powder: thin in some places, in clumps in others, and some of it flew off. */
function dust(c: Ctx, g: FaceGeo, r: Rng): void {
  const at = (): Pt => [CX + range(r, -g.hwC, g.hwC), range(r, g.T + 20, g.chinY)];
  c.save();
  c.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 42; i++) {
    const [x, y] = at();
    const rad = range(r, 12, 30);
    const thin = c.createRadialGradient(x, y, 0, x, y, rad);
    thin.addColorStop(0, `rgba(0,0,0,${range(r, 0.3, 0.6)})`);
    thin.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = thin;
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  c.restore();
  c.save();
  c.clip(g.skin, 'evenodd');
  for (let i = 0; i < 130; i++) {
    c.fillStyle = rgba(FLOUR.light, range(r, 0.45, 0.95));
    c.fill(circle(...at(), i % 9 ? range(r, 0.5, 1.4) : range(r, 2, 3.6)));
  }
  c.restore();
}

/** Two circles like a clown, one of them too high. */
function clownCheeks(g: FaceGeo, r: Rng): Stain {
  const high = chance(r, 0.5) ? 0 : 1;
  const spots = g.cheeks.map((c, i) => ({ x: c.x, y: c.y + (i === high ? -10 : 6), rad: i === high ? 31 : 27 }));
  const path = union(...spots.map((s) => wobble(r, s.x, s.y, s.rad, 0.07)));
  return {
    path,
    rule: 'nonzero',
    color: PINK,
    paint: (c) => {
      c.clip(g.skin, 'evenodd');
      c.fillStyle = rgba(PINK, 0.94);
      c.fill(path);
      c.clip(path);
      // round and round with the brush
      for (const s of spots)
        for (let i = 0; i < 4; i++) {
          c.strokeStyle = i % 2 ? rgba(lighten(PINK, 0.4), 0.4) : rgba(darken(PINK, 0.3), 0.35);
          c.lineWidth = range(r, 1.5, 3);
          c.beginPath();
          c.arc(s.x + range(r, -2, 2), s.y + range(r, -2, 2), s.rad * (0.28 + i * 0.2), range(r, 0, 3), range(r, 4, 6));
          c.stroke();
        }
    },
  };
}

/** Bright blue up to the forehead. */
function blueLids(g: FaceGeo, r: Rng, shut: boolean): Stain {
  const lid = (e: EyeGeo): Path2D => {
    const X = (d: number) => e.cx + e.side * d * e.w;
    return smoothClosed([
      [X(-0.6), e.cy + 4],
      [X(-0.62), e.cy - 26],
      [X(-0.36), e.cy - range(r, 52, 62)],
      [X(0.1), e.cy - range(r, 60, 70)],
      [X(0.56), e.cy - range(r, 48, 62)],
      [X(0.96), e.cy - range(r, 24, 36)],
      [X(0.74), e.cy + 6],
      [X(0.05), e.cy + 5],
    ]);
  };
  const path = union(...g.eyes.map(lid));
  return {
    path,
    rule: 'nonzero',
    color: BLUE,
    paint: (c) => {
      c.clip(skinOf(g, shut), 'evenodd');
      // half of it fell on her cheeks
      for (let i = 0; i < 26; i++) {
        const e = g.eyes[i % 2];
        c.fillStyle = rgba(BLUE, range(r, 0.4, 0.85));
        c.fill(circle(e.cx + range(r, -30, 34) * e.side, e.cy + range(r, 14, 58), range(r, 0.6, 1.7)));
      }
      c.fillStyle = rgba(BLUE, 0.9);
      c.fill(path);
      c.clip(path);
      for (let i = 0; i < 16; i++) {
        const e = g.eyes[i % 2];
        const y = e.cy - range(r, 10, 62);
        const x = e.cx + range(r, -18, 26) * e.side;
        stroke(c, [[x - 13, y + 5], [x, y - 2], [x + 13, y + 4]], i % 3 ? rgba(lighten(BLUE, 0.45), 0.45) : rgba(darken(BLUE, 0.3), 0.4), range(r, 2, 5));
      }
    },
  };
}

/** Two black bars from a felt-tip pen: one flies away, one is angry. */
function markerBrows(g: FaceGeo, r: Rng): Stain {
  const flies = chance(r, 0.5) ? 0 : 1;
  const bars = g.eyes.map((e, i) => {
    const P = (dx: number, up: number): Pt => [e.cx + e.side * dx * e.w, e.cy - up];
    return i === flies
      ? { line: [P(-0.6, 42), P(-0.1, 68), P(0.45, 71), P(0.92, 44)], widths: [13, 15, 13, 6] }
      : { line: [P(-0.68, 25), P(-0.1, 36), P(0.42, 48), P(0.88, 60)], widths: [15, 16, 13, 8] };
  });
  const path = union(...bars.map((b) => ribbon(b.line, b.widths)));
  return {
    path,
    rule: 'nonzero',
    color: SOOT,
    paint: (c) => {
      c.clip(g.head);
      c.fillStyle = SOOT;
      c.fill(path);
      // the pen slipped at both ends
      for (const { line } of bars)
        for (const [end, next] of [[line[0], line[1]], [line[3], line[2]]])
          for (let i = 0; i < 3; i++) {
            const dy = range(r, -5, 5);
            const out = range(r, 0.12, 0.42);
            stroke(c, [[next[0], next[1] + dy], [end[0], end[1] + dy], [end[0] + (end[0] - next[0]) * out, end[1] + (end[1] - next[1]) * out + dy]], SOOT, range(r, 1.4, 2.6));
          }
      c.strokeStyle = 'rgba(255,255,255,0.13)';
      c.lineWidth = 1.4;
      for (const { line } of bars) c.stroke(smoothOpen(line.map(([x, y]): Pt => [x, y - 2.5])));
    },
  };
}

/** Lashes like spider legs, and black tears down to the chin. */
function spiderLashes(g: FaceGeo, r: Rng): Stain {
  const tears = g.eyes.flatMap((e) =>
    [range(r, -13, -4), range(r, 5, 15)].map((dx, i) => {
      const x = e.cx + e.side * dx;
      const y = e.cy + e.h * 0.55;
      const len = i ? range(r, 24, 40) : range(r, 56, 84);
      return ribbon([[x, y], [x + e.side * 3, y + len * 0.33], [x + e.side, y + len * 0.66], [x + e.side * 4, y + len]], [2, 4.2, 3.4, 7]);
    }),
  );
  const path = union(...g.eyes.map((e) => ellipse(e.cx + e.side * 3, e.cy - 5, e.w * 0.74, 25)), ...tears);
  return {
    path,
    rule: 'nonzero',
    color: SOOT,
    paint: (c) => {
      c.save();
      c.clip(skinOf(g, true), 'evenodd');
      for (const e of g.eyes) {
        c.fillStyle = rgba(SOOT, 0.42);
        c.fill(smoothClosed([[e.inner[0], e.inner[1] + 3], [e.cx, e.cy + e.h * 0.4], [e.outer[0] + e.side * 5, e.outer[1] + 3], [e.cx + e.side * 9, e.cy + e.h * 1.25], [e.cx - e.side * 12, e.cy + e.h * 1.1]]));
      }
      c.fillStyle = 'rgba(28,20,24,0.8)';
      for (const t of tears) c.fill(t);
      c.restore();
      g.eyes.forEach((e, i) => (i === GLUED ? gluedShut(c, e, r) : legs(c, e, r)));
    },
  };
}

function leg(c: Ctx, r: Rng, x: number, y: number, dx: number, dy: number, bend: number): void {
  const mid: Pt = [x + dx * 0.5 - dy * bend, y + dy * 0.5 + dx * bend];
  stroke(c, [[x, y], mid, [x + dx, y + dy]], SOOT, range(r, 2, 3));
  c.fillStyle = SOOT;
  c.fill(circle(mid[0], mid[1], range(r, 1.8, 2.8)));
  c.fill(circle(x + dx, y + dy, range(r, 1.6, 3)));
}

function legs(c: Ctx, e: EyeGeo, r: Rng): void {
  stroke(c, e.upper, SOOT, 5);
  for (let i = 0; i < 7; i++) {
    const [x, y] = e.upper[Math.round((0.06 + i * 0.147) * (e.upper.length - 1))];
    leg(c, r, x, y, e.side * range(r, -5, 3) + e.side * i * 2.1, -range(r, 12, 19), range(r, -0.3, 0.3));
  }
  for (let i = 0; i < 4; i++) {
    const [x, y] = e.lower[3 + i * 2];
    leg(c, r, x, y, e.side * range(r, -3, 4), range(r, 6, 10), range(r, -0.3, 0.3));
  }
}

function gluedShut(c: Ctx, e: EyeGeo, r: Rng): void {
  const at = (t: number): Pt => [e.inner[0] + (e.outer[0] - e.inner[0]) * t, e.inner[1] + (e.outer[1] - e.inner[1]) * t + Math.sin(Math.PI * t) * e.h * 0.22];
  stroke(c, [0, 0.25, 0.5, 0.75, 1].map(at), SOOT, 5.5);
  for (let i = 0; i < 8; i++) {
    const [x, y] = at(0.04 + i * 0.132);
    leg(c, r, x, y, e.side * range(r, -4, 4) + e.side * i * 1.2, range(r, 7, 14), range(r, -0.3, 0.3));
  }
  for (let i = 0; i < 4; i++) {
    const [x, y] = at(0.15 + i * 0.23);
    c.fillStyle = SOOT;
    c.fill(ellipse(x, y, range(r, 3, 5), range(r, 2.6, 3.8), range(r, 0, 3)));
  }
}

/** Far over the edge, and then wiped across the cheek. */
function smearedLips(g: FaceGeo, r: Rng): Stain {
  const { y, w, top, bottom, gap } = g.lips;
  const k = chance(r, 0.5) ? 1 : -1;
  const out = (from: number, to: number) => range(r, from, to);
  const blob = smoothClosed([
    [CX - w - out(11, 20), y - 2],
    [CX - w * 0.72, y - top - out(8, 16)],
    [CX - w * 0.26, y - top - out(11, 17)],
    [CX, y - top - out(6, 10)],
    [CX + w * 0.3, y - top - out(11, 17)],
    [CX + w * 0.74, y - top - out(7, 16)],
    [CX + w + out(11, 20), y - 4],
    [CX + w * 0.8, y + bottom + out(6, 14)],
    [CX + w * 0.1, y + bottom + out(9, 15)],
    [CX - w * 0.62, y + bottom + out(7, 14)],
  ]);
  const smear = ribbon([[CX + k * w * 0.9, y], [CX + k * (w + 24), y - 11], [CX + k * (w + 47), y - 28]], [22, 16, 6]);
  return {
    path: union(blob, smear),
    rule: 'nonzero',
    color: RED,
    paint: (c) => {
      // her teeth stay clean
      const around = union(g.head, ...(gap ? [gap] : []));
      c.clip(around, 'evenodd');
      c.fillStyle = rgba(RED, 0.62);
      c.fill(smear);
      for (let i = -1; i <= 1; i++) stroke(c, [[CX + k * w, y + i * 5], [CX + k * (w + 26), y - 12 + i * 4], [CX + k * (w + 52), y - 31 + i * 3]], rgba(darken(RED, 0.15), 0.35), 2);
      c.fillStyle = RED;
      c.fill(blob);
      c.fillStyle = 'rgba(255,255,255,0.28)';
      c.fill(ellipse(CX - w * 0.28, y + bottom * 0.6, w * 0.24, 2.4, -0.08));
      drawMouthOnTop(c, g);
    },
  };
}

const STAINS: Record<BotchKind, (g: FaceGeo, r: Rng, shut: boolean) => Stain> = {
  orange: plaster(CARROT),
  mehl: plaster(FLOUR),
  cheeks: clownCheeks,
  eyes: blueLids,
  brows: markerBrows,
  lashes: spiderLashes,
  lips: smearedLips,
};
/** from the skin up */
const ORDER = Object.keys(STAINS) as BotchKind[];

interface Spot {
  x: number;
  y: number;
  color: string;
  on: boolean;
}

export class Botch {
  private layer: HTMLCanvasElement;
  private ctx: Ctx;
  /** measures what is still there */
  private spots: Spot[] = [];
  private eye: Spot[] = [];
  private last: Pt | null = null;
  private fade = 0;

  constructor(geo: FaceGeo, kinds: readonly BotchKind[]) {
    this.layer = document.createElement('canvas');
    this.layer.width = W * Q;
    this.layer.height = H * Q;
    this.ctx = this.layer.getContext('2d')!;
    const c = this.ctx;
    const r = makeRng(geo.look.seed ^ 0x9f05);
    const glued = kinds.includes('lashes');
    const stains = ORDER.filter((k) => kinds.includes(k)).map((k) => STAINS[k](geo, r, glued));
    const topDown = [...stains].reverse();
    // before the transform: it would count for the points as well
    for (let y = geo.T; y < geo.chinY; y += GRID)
      for (let x = CX - geo.hwC; x <= CX + geo.hwC; x += GRID) {
        const top = topDown.find((s) => c.isPointInPath(s.path, x, y, s.rule));
        if (top && !underHair(geo.look, x, y)) this.spots.push({ x, y, color: top.color, on: true });
      }
    c.setTransform(Q, 0, 0, Q, 0, 0);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const s of stains) {
      c.save();
      s.paint(c);
      c.restore();
    }
    const e = geo.eyes[GLUED];
    if (glued) this.eye = this.spots.filter((s) => Math.abs(s.x - e.cx) < e.w * 0.6 && Math.abs(s.y - e.cy) < 14);
  }

  /** 0 = everything still there, 1 = all gone */
  get progress(): number {
    return clamp(this.spots.filter((s) => !s.on).length / Math.max(1, this.spots.length) / ENOUGH, 0, 1);
  }

  /** There is still something in her face. */
  get on(): boolean {
    return this.fade < 1;
  }

  /** The rest comes off by itself. */
  get busy(): boolean {
    return this.on && this.progress >= 1;
  }

  /** The eye that is glued shut (0 is the left one), as long as it is. */
  get shut(): 0 | 1 | undefined {
    return this.on && this.eye.filter((s) => s.on).length > this.eye.length * 0.3 ? GLUED : undefined;
  }

  /** The pad goes from where it was to here. Returns the colours that stick to it now. */
  wipe(x: number, y: number, first: boolean): string[] {
    const from: Pt = first || !this.last ? [x, y] : this.last;
    this.last = [x, y];
    const steps = Math.max(1, Math.ceil(Math.hypot(x - from[0], y - from[1]) / (PAD * 0.5)));
    const colors = new Set<string>();
    for (let i = first ? 0 : 1; i <= steps; i++) {
      const px = from[0] + ((x - from[0]) * i) / steps;
      const py = from[1] + ((y - from[1]) * i) / steps;
      this.erase(px, py);
      for (const s of this.spots)
        if (s.on && Math.hypot(s.x - px, s.y - py) < PAD * 0.9) {
          s.on = false;
          colors.add(s.color);
        }
    }
    return [...colors];
  }

  private erase(x: number, y: number): void {
    const c = this.ctx;
    const g = c.createRadialGradient(x, y, PAD * 0.55, x, y, PAD * 1.12);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = g;
    c.fill(circle(x, y, PAD * 1.12));
    c.restore();
  }

  /** Returns true once, when her face is clean. */
  update(dt: number): boolean {
    if (!this.busy) return false;
    this.fade = Math.min(1, this.fade + dt / FADE_SECONDS);
    return this.fade >= 1;
  }

  draw(ctx: Ctx): void {
    if (!this.on) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fade;
    ctx.drawImage(this.layer, 0, 0, W, H);
    ctx.restore();
  }
}

/** The cotton pad in your hand. It keeps every colour it has wiped off. */
export class Pad {
  /** 1 is the edge of the pad */
  private stains: { x: number; y: number; r: number; turn: number; color: string }[] = [];

  fresh(): void {
    this.stains = [];
  }

  soak(colors: readonly string[]): void {
    const more = colors.map((color) => {
      const a = Math.random() * Math.PI * 2;
      const d = Math.sqrt(Math.random()) * 0.62;
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.16 + Math.random() * 0.16, turn: a, color };
    });
    this.stains = [...this.stains, ...more].slice(-22);
  }

  draw(ctx: Ctx, x: number, y: number, r: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(r, r);
    ctx.shadowColor = 'rgba(30,10,20,0.4)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#FFFDFA';
    ctx.fill(circle(0, 0, 1));
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.clip(circle(0, 0, 0.98));
    for (const s of this.stains) {
      ctx.fillStyle = rgba(s.color, 0.3);
      ctx.fill(ellipse(s.x, s.y, s.r * 1.7, s.r * 1.1, s.turn));
      ctx.fillStyle = rgba(s.color, 0.72);
      ctx.fill(ellipse(s.x, s.y, s.r * 1.3, s.r * 0.75, s.turn));
    }
    ctx.restore();
    // pressed together at the edge
    ctx.strokeStyle = 'rgba(120,100,100,0.3)';
    ctx.lineWidth = 0.05;
    ctx.stroke(circle(0, 0, 0.97));
    ctx.setLineDash([0.09, 0.09]);
    ctx.lineWidth = 0.06;
    ctx.stroke(circle(0, 0, 0.84));
    ctx.restore();
  }
}
