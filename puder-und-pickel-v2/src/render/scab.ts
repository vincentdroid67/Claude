// A scab: a thick crust that comes off in one piece, if you are slow. Under it she is wet and raw.
// Everything is measured from its middle.

import { blob } from './foot-art';
import { plate, type Box } from './closeup';
import { px } from './face';
import { area, circle, clamp, ellipse, lerp, polygonPath, sampleClosed, smoothClosed, smoothOpen, type Pt } from './geom';
import type { GooColor } from './goo';
import { Peel } from './peel';
import { lighten, mix, rgba } from '../game/color';
import { makeRng, range, type Rng } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

/** Faster than this (units per second) and it gets tight. So many units that are far too fast, and it tears. */
const FAST = 46;
const TEARS = 14;
/** So much of that goes away in a second. */
const CALMS = 2.4;
/** From here on she feels that it is about to tear. */
export const TIGHT = 0.4;
/** With so little left the rest lets go by itself. */
const LETS_GO = 0.9;
/** So far beside it a finger still holds it. */
const NEAR = 7;
/** pixels of the pictures per unit */
const Q = 8;
/** threads of pus between the crust and the skin */
const THREADS = 26;

interface Looks {
  box: Box;
  front: HTMLCanvasElement;
  back: HTMLCanvasElement;
  /** the skin under it: without the crust, and the shine on top of it */
  raw: HTMLCanvasElement;
  wet: HTMLCanvasElement;
}

/** Draws a piece that falls down, turned by so much. */
export type Crust = (ctx: Ctx, turn: number) => void;

export class Scab {
  /** the edge of what still sticks */
  outline: Pt[];
  /** 0 loose .. 1 it tears */
  tight = 0;
  torn = false;
  private readonly whole: Pt[];
  private peel: Peel;
  private looks: Looks | null = null;
  private readonly threads: { at: Pt; w: number; far: number }[];

  constructor(
    readonly size: number,
    private readonly seed: number,
  ) {
    const r = makeRng(seed * 7919 + 13);
    this.whole = this.outline = edgeOf(size, r);
    this.peel = new Peel(this.outline);
    this.threads = Array.from({ length: THREADS }, () => {
      const a = r() * Math.PI * 2;
      const d = size * 0.86 * Math.sqrt(r());
      return { at: [Math.cos(a) * d, Math.sin(a) * d], w: range(r, 0.7, 2), far: size * range(r, 0.3, 1) };
    });
  }

  /** So much of it is off, 0..1. */
  get share(): number {
    return this.outline.length ? clamp(1 - area(this.peel.rest) / area(this.whole), 0, 1) : 1;
  }

  /** The middle of what still sticks. */
  get middle(): Pt {
    const rest = this.peel.rest;
    return rest.reduce<Pt>(([x, y], p) => [x + p[0] / rest.length, y + p[1] / rest.length], [0, 0]);
  }

  /** Where the fingers hold it: at the end of what is loose. */
  get tip(): Pt | null {
    const ends = this.peel.flap.map((p) => this.peel.lifted(p)).filter((p) => p !== null);
    if (!ends.length) return null;
    const last = Math.max(...ends.map((e) => e.far));
    const tips = ends.filter((e) => e.far > last * 0.9);
    return [tips.reduce((s, e) => s + e.at[0], 0) / tips.length, tips.reduce((s, e) => s + e.at[1], 0) / tips.length];
  }

  /** Two fingers, just outside: nobody wants to miss what is under it. */
  get fingers(): Pt | null {
    const { tip } = this;
    const { way } = this.peel;
    return tip && way && [tip[0] + way[0] * 4, tip[1] + way[1] * 4 + 2];
  }

  grab(x: number, y: number): boolean {
    const tip = this.tip;
    const on = Math.min(Math.hypot(x, y) - this.size, tip ? Math.hypot(x - tip[0], y - tip[1]) - this.size * 0.6 : Infinity) < NEAR;
    if (on) this.peel.grab(x, y);
    return on;
  }

  release(): void {
    this.peel.release();
    this.tight = 0;
  }

  /** The finger is at (x, y) now. It tears, or all of it is off. */
  pull(x: number, y: number, dt: number): 'tear' | 'off' | null {
    // the first tug only finds the way, that is a jump
    const began = this.peel.length > 0;
    const loose = this.peel.pull(x, y);
    const speed = began ? loose / dt : 0;
    if (this.peel.share >= LETS_GO) {
      this.outline = [];
      this.tight = 0;
      return 'off';
    }
    this.tight = clamp(this.tight + (speed > FAST ? (loose * (1 - FAST / speed)) / TEARS : -CALMS * dt), 0, 1);
    if (this.tight < 1) return null;
    this.torn = true;
    this.tight = 0;
    return 'tear';
  }

  /** What is loose breaks off. Returns it: it falls down. */
  snap(): Crust {
    const piece = this.peel.flap;
    this.outline = this.peel.rest;
    this.peel = new Peel(this.outline);
    return this.falling(piece);
  }

  /** All of it, as it falls down in the end. */
  get last(): Crust {
    const gone = this.torn ? this.peel.flap : this.whole;
    return this.falling(gone.length ? gone : this.whole);
  }

  private falling(piece: Pt[]): Crust {
    const tip = this.tip ?? [0, 0];
    const n = piece.length || 1;
    const [mx, my] = piece.reduce<Pt>(([x, y], p) => [x + p[0] / n, y + p[1] / n], [0, 0]);
    const shape = polygon(piece);
    return (ctx, turn) => {
      const { box, back } = this.picture(null);
      ctx.save();
      ctx.translate(tip[0], tip[1]);
      ctx.rotate(turn * 0.7);
      // it turns over and over
      ctx.scale(1, lerp(1, 0.35, Math.abs(Math.sin(turn * 1.3))));
      ctx.translate(-mx, -my);
      ctx.clip(shape());
      ctx.drawImage(back, box.x, box.y, box.w, box.h);
      ctx.restore();
    };
  }

  // ------------------------------------------------------------ drawing

  private picture(skin: string | null): Looks {
    this.looks ??= paint(this.whole, this.size, skin ?? '#C98E72', this.seed);
    return this.looks;
  }

  /** The raw skin. wet: 1 fresh .. 0 wiped. `pus`: what stands in it */
  drawRaw(ctx: Ctx, skin: string, wet: number): void {
    const { box, raw, wet: shine } = this.picture(skin);
    ctx.save();
    ctx.globalAlpha = lerp(0.55, 1, wet);
    ctx.drawImage(raw, box.x, box.y, box.w, box.h);
    ctx.globalAlpha = wet;
    ctx.drawImage(shine, box.x, box.y, box.w, box.h);
    ctx.restore();
  }

  /** The skin and what still sticks to it. */
  drawOn(ctx: Ctx, skin: string): void {
    const { box, front } = this.picture(skin);
    if (this.torn || this.peel.length > 0) this.drawRaw(ctx, skin, 1);
    this.peel.stuck(ctx, () => {
      ctx.save();
      // thick: it throws a shadow
      const shape = polygonPath(this.outline);
      ctx.fillStyle = 'rgba(70,10,12,0.5)';
      ctx.translate(0.5, 1.2);
      ctx.fill(shape);
      ctx.translate(-0.5, -1.2);
      ctx.clip(shape);
      ctx.drawImage(front, box.x, box.y, box.w, box.h);
      ctx.restore();
    });
  }

  /** What is loose, and the slime between it and the skin. */
  drawLoose(ctx: Ctx, pus: GooColor): void {
    const edge = this.peel.edge;
    if (!edge) return;
    const { box, back } = this.picture(null);
    const shape = polygonPath(this.outline);
    // it sits deep, and it pulls at her skin
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba('#7A0E1A', 0.5 + this.tight * 0.5);
    ctx.lineWidth = 1 + this.tight * 1.6;
    ctx.stroke(smoothOpen([edge[0], edge[1]]));
    this.peel.loose(ctx, (shade) => {
      ctx.save();
      ctx.shadowColor = 'rgba(50,6,10,0.5)';
      ctx.shadowBlur = px(3);
      ctx.shadowOffsetY = px(2.4);
      ctx.fillStyle = '#8A3A1E';
      ctx.fill(shape);
      ctx.restore();
      ctx.save();
      ctx.clip(shape);
      ctx.drawImage(back, box.x, box.y, box.w, box.h);
      ctx.fillStyle = shade;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.restore();
    });
    this.drawThreads(ctx, pus);
  }

  /** They get longer and thinner, until they snap. */
  private drawThreads(ctx: Ctx, pus: GooColor): void {
    for (const { at, w, far } of this.threads) {
      const up = this.peel.lifted(at);
      if (!up || up.far > far) continue;
      const k = 1 - up.far / far;
      const mid: Pt = [(at[0] + up.at[0]) / 2, (at[1] + up.at[1]) / 2 + up.far * 0.3];
      for (const [color, width] of [[pus.dark, 1.25], [pus.base, 1], [pus.light, 0.4]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(0.22, w * k) * width;
        ctx.stroke(smoothOpen([at, mid, up.at]));
      }
      ctx.fillStyle = pus.base;
      ctx.fill(ellipse(at[0], at[1], w * (0.7 + k), w * (0.5 + k * 0.6)));
    }
  }
}

/** Made once, when it is needed for the first time. */
function polygon(points: Pt[]): () => Path2D {
  let path: Path2D | null = null;
  return () => (path ??= polygonPath(points));
}

/** Never round. */
function edgeOf(size: number, r: Rng): Pt[] {
  const n = 12;
  const at = Array.from({ length: n }, (_, i): Pt => {
    const a = (i / n) * Math.PI * 2 + range(r, -0.13, 0.13);
    const d = size * range(r, 0.82, 1.14);
    return [Math.cos(a) * d * 1.07, Math.sin(a) * d * 0.95];
  });
  return sampleClosed(at, 5);
}

/** All four pictures of it. */
function paint(edge: Pt[], size: number, skin: string, seed: number): Looks {
  const m = size * 1.5;
  const box: Box = { x: -m, y: -m, w: m * 2, h: m * 2 };
  const shape = polygonPath(edge);
  const r = makeRng(seed * 31 + 7);
  return { box, front: paintTop(box, shape, edge, size, r), back: paintUnder(box, shape, size, r), ...paintRaw(box, shape, edge, size, skin, r) };
}

/** Dried blood, cracked like old mud, and at the edge dried pus like honey. */
function paintTop(box: Box, shape: Path2D, edge: Pt[], size: number, r: Rng): HTMLCanvasElement {
  const c = plate(box, Q);
  c.lineJoin = c.lineCap = 'round';
  const at = (k: number): Pt => [range(r, -k, k) * size, range(r, -k, k) * size];
  c.save();
  c.clip(shape);
  const g = c.createRadialGradient(-size * 0.2, -size * 0.2, 0, 0, 0, size * 1.15);
  g.addColorStop(0, '#5E2016');
  g.addColorStop(0.6, '#6E3019');
  g.addColorStop(1, '#9A6224');
  c.fillStyle = g;
  c.fillRect(box.x, box.y, box.w, box.h);
  for (let i = 0; i < 60; i++) blob(c, ...at(1.1), size * range(r, 0.1, 0.34), size * range(r, 0.06, 0.2), OLD[Math.floor(r() * OLD.length)], 0.6, r() * 3);
  for (const [x, y] of edge) blob(c, x * 0.95, y * 0.95, size * range(r, 0.1, 0.24), size * range(r, 0.08, 0.15), mix('#C08A2C', '#E6C766', r()), 0.62, Math.atan2(y, x) + 1.57);
  // rough all over
  for (let i = 0; i < 260; i++) {
    const [x, y] = at(1.1);
    c.fillStyle = r() < 0.5 ? 'rgba(24,6,4,0.42)' : 'rgba(255,214,160,0.24)';
    c.fill(ellipse(x, y, size * range(r, 0.008, 0.035), size * range(r, 0.006, 0.02), r() * 3));
  }
  for (let i = 0; i < 9; i++) crack(c, edge[Math.floor((i / 9 + r() * 0.08) * edge.length) % edge.length], size, r);
  for (let i = 0; i < 11; i++) flake(c, at(0.72), size * range(r, 0.1, 0.24), r);
  // thick: the light comes from above
  const light = c.createLinearGradient(-size, -size, size, size);
  light.addColorStop(0, 'rgba(255,226,180,0.26)');
  light.addColorStop(0.45, 'rgba(255,226,180,0)');
  light.addColorStop(1, 'rgba(20,4,4,0.42)');
  c.fillStyle = light;
  c.fillRect(box.x, box.y, box.w, box.h);
  c.restore();
  crumbs(c, edge, size, r);
  // hairs that grew into it
  c.strokeStyle = '#1A100C';
  for (let i = 0; i < 4; i++) {
    const [x, y] = at(0.6);
    const bend = range(r, -2.4, 2.4);
    c.lineWidth = 0.3;
    c.stroke(smoothOpen([[x, y], [x + bend * 0.4, y - 2.2], [x + bend * 1.6, y - 4], [x + bend * 2.6, y - 4.4]]));
  }
  return c.canvas;
}

/** dark blood, rust, and a little of what is yellow */
const OLD = ['#3A0E0C', '#4A1610', '#8A4420', '#7A2A1A', '#A86E2E', '#2A0A08'] as const;

/** From the edge to somewhere in the middle, and it splits. Deep down it is still wet. */
function crack(c: Ctx, from: Pt, size: number, r: Rng): void {
  const line: Pt[] = [from];
  let turn = Math.atan2(-from[1], -from[0]) + range(r, -0.5, 0.5);
  const steps = 5 + Math.floor(r() * 5);
  for (let i = 0; i < steps; i++) {
    turn += range(r, -0.75, 0.75);
    const [x, y] = line[line.length - 1];
    const d = size * range(r, 0.09, 0.2);
    line.push([x + Math.cos(turn) * d, y + Math.sin(turn) * d]);
  }
  const [x, y] = line[2];
  const side = turn + (r() < 0.5 ? 1 : -1);
  const branch: Pt[] = [[x, y], [x + Math.cos(side) * size * 0.16, y + Math.sin(side) * size * 0.16], [x + Math.cos(side + 0.5) * size * 0.34, y + Math.sin(side + 0.5) * size * 0.34]];
  for (const [color, width, dx, dy] of [['rgba(255,206,150,0.4)', 0.045, 0.4, 0.5], ['#170504', 0.06, 0, 0], ['rgba(196,22,34,0.85)', 0.022, 0, 0.1]] as const) {
    c.strokeStyle = color;
    for (const part of [line, branch]) {
      c.lineWidth = size * width * (part === line ? 1 : 0.6);
      c.beginPath();
      part.forEach(([px0, py], i) => (i ? c.lineTo(px0 + dx, py + dy) : c.moveTo(px0 + dx, py + dy)));
      c.stroke();
    }
  }
}

/** A dry piece that already stands up. */
function flake(c: Ctx, [x, y]: Pt, s: number, r: Rng): void {
  const n = 6;
  const corner = (k: number): Pt[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const d = s * (0.72 + 0.5 * Math.abs(Math.sin(i * 2.3 + x)));
      return [x + Math.cos(a) * d * k * 1.2, y + Math.sin(a) * d * k * 0.8];
    });
  const shape = polygonPath(corner(1));
  c.save();
  c.translate(s * 0.1, s * 0.2);
  c.fillStyle = 'rgba(20,4,4,0.5)';
  c.fill(shape);
  c.restore();
  const base = mix('#7A3A1E', '#B07A3A', r());
  c.fillStyle = base;
  c.fill(shape);
  c.fillStyle = rgba(lighten(base, 0.22), 0.7);
  c.fill(polygonPath(corner(0.62).map(([a, b]): Pt => [a - s * 0.08, b - s * 0.1])));
  c.strokeStyle = rgba(lighten(base, 0.62), 0.75);
  c.lineWidth = Math.max(0.18, s * 0.07);
  const top = corner(1);
  c.beginPath();
  c.moveTo(...top[3]);
  c.lineTo(...top[4]);
  c.lineTo(...top[5]);
  c.stroke();
}

/** Yellow crumbs of dried pus all along the edge. */
function crumbs(c: Ctx, edge: Pt[], size: number, r: Rng): void {
  c.strokeStyle = '#5A2E12';
  c.lineWidth = 0.9;
  c.stroke(polygonPath(edge));
  for (const [x, y] of edge) {
    if (r() > 0.5) continue;
    const s = size * range(r, 0.035, 0.1);
    const k = range(r, 0.88, 1);
    const lump = Array.from({ length: 6 }, (_, i): Pt => {
      const a = (i / 6) * Math.PI * 2;
      const d = s * range(r, 0.6, 1.3);
      return [x * k + Math.cos(a) * d, y * k + Math.sin(a) * d];
    });
    const base = mix('#B9862E', '#EAD07C', r());
    c.fillStyle = 'rgba(60,24,6,0.55)';
    c.fill(smoothClosed(lump.map(([a, b]): Pt => [a + 0.25, b + 0.45])));
    c.fillStyle = base;
    c.fill(smoothClosed(lump));
    c.fillStyle = rgba(lighten(base, 0.6), 0.7);
    c.fill(ellipse(x * k - s * 0.25, y * k - s * 0.35, s * 0.4, s * 0.22, 0.4));
  }
}

/** The side that was on her: wet, with pus and blood, and with the roots that held it. */
function paintUnder(box: Box, shape: Path2D, size: number, r: Rng): HTMLCanvasElement {
  const c = plate(box, Q);
  c.save();
  c.clip(shape);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, size * 1.1);
  g.addColorStop(0, '#B8402C');
  g.addColorStop(0.6, '#C4703A');
  g.addColorStop(1, '#8A4A20');
  c.fillStyle = g;
  c.fillRect(box.x, box.y, box.w, box.h);
  const at = (k: number): Pt => [range(r, -k, k) * size, range(r, -k, k) * size];
  for (let i = 0; i < 46; i++) blob(c, ...at(1), size * range(r, 0.06, 0.2), size * range(r, 0.05, 0.12), pickColor(r), 0.8, r() * 3);
  for (let i = 0; i < 30; i++) {
    const [x, y] = at(0.95);
    const s = size * range(r, 0.03, 0.09);
    c.fillStyle = 'rgba(90,12,14,0.5)';
    c.fill(circle(x + 0.25, y + 0.4, s));
    c.fillStyle = mix('#E9D58C', '#F7E9BE', r());
    c.fill(circle(x, y, s));
    c.fillStyle = 'rgba(255,255,255,0.8)';
    c.fill(circle(x - s * 0.3, y - s * 0.35, s * 0.3));
  }
  c.fillStyle = 'rgba(255,255,255,0.42)';
  for (let i = 0; i < 9; i++) c.fill(ellipse(...at(0.7), size * range(r, 0.05, 0.16), size * 0.03, range(r, -0.6, 0.6)));
  c.restore();
  c.strokeStyle = '#5A2410';
  c.lineWidth = 1.1;
  c.stroke(shape);
  return c.canvas;
}

const pickColor = (r: Rng): string => (['#E4D27E', '#E4D27E', '#8C1120', '#D9A63C'] as const)[Math.floor(r() * 4)];

/** What is under it: pink new flesh full of little knobs, with a white swollen edge. */
function paintRaw(box: Box, shape: Path2D, edge: Pt[], size: number, skin: string, r: Rng): { raw: HTMLCanvasElement; wet: HTMLCanvasElement } {
  const c = plate(box, Q);
  const swollen = polygonPath(edge.map(([x, y]): Pt => [x * 1.1, y * 1.1]));
  c.fillStyle = rgba(mix(skin, '#FBE3D2', 0.55), 0.95);
  c.fill(swollen);
  c.save();
  c.clip(shape);
  const g = c.createRadialGradient(0, -size * 0.1, size * 0.1, 0, 0, size * 1.05);
  g.addColorStop(0, '#B3202C');
  g.addColorStop(0.55, '#CC4144');
  g.addColorStop(1, '#8E1A24');
  c.fillStyle = g;
  c.fillRect(box.x, box.y, box.w, box.h);
  for (let i = 0; i < 120; i++) {
    const [x, y] = [range(r, -1, 1) * size, range(r, -1, 1) * size];
    const s = size * range(r, 0.03, 0.075);
    c.fillStyle = 'rgba(96,8,18,0.5)';
    c.fill(circle(x + 0.15, y + 0.3, s));
    c.fillStyle = rgba(mix('#D9555A', '#F08C86', r()), 0.9);
    c.fill(circle(x, y, s));
  }
  // deep at the edge
  c.strokeStyle = 'rgba(64,4,12,0.55)';
  c.lineWidth = size * 0.14;
  c.stroke(shape);
  c.restore();
  const w = plate(box, Q);
  w.save();
  w.clip(shape);
  w.fillStyle = 'rgba(255,236,230,0.16)';
  w.fillRect(box.x, box.y, box.w, box.h);
  w.fillStyle = 'rgba(255,255,255,0.75)';
  for (let i = 0; i < 16; i++) w.fill(ellipse(range(r, -0.8, 0.8) * size, range(r, -0.8, 0.8) * size, size * range(r, 0.02, 0.1), size * range(r, 0.015, 0.03), range(r, -0.5, 0.5)));
  w.restore();
  return { raw: c.canvas, wet: w.canvas };
}
