// Pus, sebum and blood: blobs in flight, splats on the mirror glass, drips and wiping.

import { makeRng } from '../game/rng';
import { darken, lighten, mix, rgba } from '../game/color';
import { Dirt } from './dirt';
import { drawFlatFly } from './fly-art';
import { Crawler, type Critter } from './maggot';

export type GooKind = 'pus' | 'gruen' | 'blood' | 'sebum' | 'spucke' | 'rotz' | 'wasser';

export interface GooColor {
  base: string;
  light: string;
  dark: string;
}

export const GOO_COLORS: Record<GooKind, GooColor> = {
  pus: { base: '#E4D27E', light: '#FAF1C8', dark: '#A99645' },
  gruen: { base: '#C6C75F', light: '#F0F2B9', dark: '#82882F' },
  sebum: { base: '#EDE0B2', light: '#FFF8E2', dark: '#B9A877' },
  blood: { base: '#8C1120', light: '#D0434B', dark: '#4E0710' },
  spucke: { base: '#C9BF8C', light: '#F6F1DA', dark: '#8A7F45' },
  rotz: { base: '#B4BC4C', light: '#F1F5BE', dark: '#69701F' },
  wasser: { base: '#D3E7E5', light: '#FFFFFF', dark: '#8DB4B4' },
};

const SHADOW = 'rgba(40,14,10,0.3)';

const HUMAN = structuredClone(GOO_COLORS);
/** there is a monster in front of the mirror */
export let slimed = false;

/** Monsters are filled with something else: what is in their pimples, and their blood. Without: a human. */
export function fillWith(slime?: readonly [string, string]): void {
  slimed = !!slime;
  const paint = (kind: GooKind, base: string, light = 0.72, dark = 0.42) => Object.assign(GOO_COLORS[kind], { base, light: lighten(base, light), dark: darken(base, dark) });
  if (!slime) return void Object.entries(HUMAN).forEach(([kind, c]) => Object.assign(GOO_COLORS[kind as GooKind], c));
  const [pus, blood] = slime;
  paint('pus', pus);
  paint('gruen', mix(pus, darken(pus, 0.3), 0.5));
  paint('sebum', lighten(pus, 0.35));
  paint('rotz', mix(pus, blood, 0.14));
  paint('blood', blood, 0.32, 0.45);
}

interface Blob {
  x: number; // face space
  y: number;
  z: number; // 0 at the face, 1 = reaches the glass
  vx: number;
  vy: number;
  vz: number;
  r: number; // face units
  kind: GooKind;
  toGlass: boolean;
  life: number;
  /** a slimy string still ties it to where it came from */
  from?: [x: number, y: number];
}

interface Drip {
  x: number; // css px on the glass
  y: number;
  len: number;
  max: number;
  speed: number;
  w: number;
  kind: GooKind;
}

export interface Projector {
  toScreen(x: number, y: number): [number, number];
  scale(): number; // css px per face unit
  /** Size of splats on the glass: grows only a little when the camera zooms in. */
  splatScale(): number;
}

/** A string of slime: it gets thinner the further they are apart, and then it snaps. */
function drawLeash(ctx: CanvasRenderingContext2D, [ax, ay]: [number, number], [bx, by]: [number, number], w: number, t: number, c: GooColor): void {
  if (w <= 0) return;
  const [mx, my] = [(ax + bx) / 2 + Math.sin(t * 14 + bx) * w, (ay + by) / 2 + Math.abs(bx - ax) * 0.16 + w];
  ctx.lineCap = 'round';
  for (const [color, k, up] of [[c.dark, 0.62, 0], [c.base, 0.48, 0], [c.light, 0.14, w * 0.14]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(0.5, w * k);
    ctx.beginPath();
    ctx.moveTo(ax, ay - up);
    ctx.quadraticCurveTo(mx, my - up, bx, by - up);
    ctx.stroke();
  }
}

export class Goo {
  /** where the glass is dirty, for those who like that */
  readonly dirt = new Dirt();
  private blobs: Blob[] = [];
  private drips: Drip[] = [];
  readonly glass: HTMLCanvasElement;
  private gctx: CanvasRenderingContext2D;
  private w = 1;
  private h = 1;
  private dpr = 1;
  private rng = makeRng(99);
  /** a maggot that is about to fly, and the one on the glass */
  private flung: { x: number; y: number; len: number; kind: Critter } | null = null;
  private maggot: Crawler | null = null;
  /** Called when a blob hits the glass (for sound). */
  onSplat?: (kind: GooKind, size: number) => void;
  /** Called when the maggot or the earwig is squashed. */
  onSquash?: (kind: Critter) => void;

  constructor() {
    this.glass = document.createElement('canvas');
    this.gctx = this.glass.getContext('2d')!;
  }

  resize(w: number, h: number, dpr: number): void {
    const old = this.glass.width > 1 ? this.copy() : null;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.glass.width = Math.max(1, Math.round(w * dpr));
    this.glass.height = Math.max(1, Math.round(h * dpr));
    if (old) this.gctx.drawImage(old, 0, 0, this.glass.width, this.glass.height);
    this.dirt.resize(w, h);
  }

  private copy(): HTMLCanvasElement {
    const c = document.createElement('canvas');
    c.width = this.glass.width;
    c.height = this.glass.height;
    c.getContext('2d')!.drawImage(this.glass, 0, 0);
    return c;
  }

  get busy(): boolean {
    return this.blobs.length > 0 || this.drips.length > 0 || this.flung !== null || this.maggot !== null;
  }

  /** A maggot or an earwig is on the loose. */
  get crawling(): boolean {
    return this.maggot !== null || this.flung !== null;
  }

  clearAll(): void {
    this.blobs = [];
    this.drips = [];
    this.flung = null;
    this.maggot = null;
    this.dirt.clear();
    this.gctx.setTransform(1, 0, 0, 1, 0, 0);
    this.gctx.clearRect(0, 0, this.glass.width, this.glass.height);
  }

  /** Shoots goo from a point on the face. power 0..1. `spread`: how wide around straight up, in radians. */
  spurt(x: number, y: number, kind: GooKind, count: number, power: number, glassShare = 0.6, spread = 2.2): void {
    for (let i = 0; i < count; i++) {
      const toGlass = this.rng() < glassShare;
      const a = -Math.PI / 2 + (this.rng() - 0.5) * spread;
      const sp = (60 + this.rng() * 160) * (0.5 + power);
      this.blobs.push({
        x,
        y,
        z: 0,
        vx: Math.cos(a) * sp * 0.6,
        vy: Math.sin(a) * sp * 0.6 - 40,
        vz: toGlass ? 2.1 + this.rng() * 1.6 : 0,
        // a splash: many small drops, now and then a fat one
        r: 0.9 + this.rng() ** 2.2 * (kind === 'blood' ? 3 : 3.4 + power * 2.6),
        kind,
        toGlass,
        life: 0,
      });
    }
  }

  /** It goes off right into your face: enormous lumps on slimy strings, and a wreath of drops. big: around 1 */
  burst(x: number, y: number, kind: GooKind, big: number): void {
    const { rng } = this;
    const lumps = 6 + Math.round(big * 3);
    for (let i = 0; i < lumps; i++) {
      const a = (i / lumps) * Math.PI * 2 + rng() * 0.7;
      // every third one comes straight at you
      const sp = i % 3 ? 70 + rng() * 110 : 10 + rng() * 30;
      this.blobs.push({ x, y, z: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.85 - 70, vz: 2.7 + rng() * 1.1, r: (4.8 + rng() * 5.4) * big, kind, toGlass: true, life: 0, from: [x, y] });
    }
    for (let i = 0; i < 34; i++) {
      const a = rng() * Math.PI * 2;
      const sp = 90 + rng() * 230;
      const toGlass = i % 3 === 0;
      this.blobs.push({ x, y, z: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.85 - 60, vz: toGlass ? 2.2 + rng() * 1.6 : 0, r: 0.8 + rng() ** 2 * 3.6 * big, kind, toGlass, life: 0 });
    }
  }

  /** Throws a maggot from the face onto the glass. It crawls away by itself. */
  fling(x: number, y: number, len: number, kind: Critter = 'made'): void {
    this.flung = { x, y, len, kind };
  }

  /** Somebody touches the glass: is the maggot under it? Then it is flat now. */
  squash(x: number, y: number, r = 12): boolean {
    const m = this.maggot;
    if (!m?.hit(x, y, r)) return false;
    this.maggot = null;
    const [mx, my] = m.at;
    this.splat(mx, my, m.len * 0.3, 'pus');
    this.splat(mx + 5, my + 3, m.len * 0.16, 'gruen');
    this.onSquash?.(m.kind);
    return true;
  }

  update(dt: number, proj: Projector): void {
    if (this.flung) {
      const { x, y, len, kind } = this.flung;
      const from = proj.toScreen(x, y);
      // lands a little higher, where you can watch it
      const to: [number, number] = [this.w * (0.3 + this.rng() * 0.4), this.h * (0.38 + this.rng() * 0.12)];
      this.maggot = new Crawler(from, to, len * proj.scale(), Math.min(this.w, this.h) * (kind === 'made' ? 0.2 : 0.3), this.rng, kind);
      this.flung = null;
    }
    if (this.maggot) {
      const flew = this.maggot.landed;
      if (!this.maggot.update(dt, this.w, this.h)) this.maggot = null;
      else if (this.maggot.landed) {
        this.gctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
        this.maggot.smear(this.gctx);
        if (!flew) this.onSplat?.('pus', 20);
      }
    }
    const next: Blob[] = [];
    for (const b of this.blobs) {
      b.life += dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vy += 520 * dt;
      b.z += b.vz * dt;
      if (b.toGlass && b.z >= 1) {
        const [sx, sy] = proj.toScreen(b.x, b.y);
        const size = b.r * proj.splatScale() * 2.1;
        this.splat(sx, sy, size, b.kind);
        this.onSplat?.(b.kind, size);
        continue;
      }
      if (!b.toGlass && b.life > 1.6) continue;
      next.push(b);
    }
    this.blobs = next;

    const ds: Drip[] = [];
    for (const d of this.drips) {
      d.len += d.speed * dt;
      d.speed *= 1 - 0.35 * dt;
      if (d.len >= d.max || d.speed < 2) {
        this.dry(d);
        continue;
      }
      ds.push(d);
    }
    this.drips = ds;
  }

  /** Blobs that are still near the face, drawn in face space. */
  drawFace(ctx: CanvasRenderingContext2D): void {
    for (const b of this.blobs) {
      if (b.toGlass && b.z > 0.25) continue;
      const c = GOO_COLORS[b.kind];
      const r = b.r;
      // a drop with a slimy tail behind it
      const tail = r * (1.4 + Math.min(2.6, Math.hypot(b.vx, b.vy) / 70));
      const drop = (k: number) => {
        ctx.beginPath();
        ctx.moveTo(-tail * k, 0);
        ctx.quadraticCurveTo(-r * 0.9, -r * 0.35 * k, -r * 0.3, -r * 0.92 * k);
        ctx.arc(0, 0, r * k, -Math.PI * 0.6, Math.PI * 0.6);
        ctx.quadraticCurveTo(-r * 0.9, r * 0.35 * k, -tail * k, 0);
        ctx.fill();
      };
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(Math.atan2(b.vy, b.vx));
      ctx.fillStyle = c.dark;
      drop(1.12);
      ctx.fillStyle = c.base;
      drop(1);
      ctx.fillStyle = c.light;
      ctx.beginPath();
      ctx.ellipse(r * 0.05, -r * 0.4, r * 0.45, r * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /** Glass layer: splats, running drips and blobs flying at the camera. ctx is in css px. */
  drawGlass(ctx: CanvasRenderingContext2D, proj: Projector): void {
    ctx.drawImage(this.glass, 0, 0, this.w, this.h);
    for (const d of this.drips) this.drawDrip(ctx, d, true);
    for (const b of this.blobs) {
      if (!b.toGlass || b.z <= 0.25) continue;
      const [sx, sy] = proj.toScreen(b.x, b.y);
      const grow = 1 + b.z * b.z * 2.4;
      const r = b.r * proj.splatScale() * grow * 0.62;
      const c = GOO_COLORS[b.kind];
      if (b.from) drawLeash(ctx, proj.toScreen(...b.from), [sx, sy], r * (1 - b.z), b.life, c);
      // wobbles while it flies at you
      const lump = (k: number) => {
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const a = b.life * 9 + b.r * 7 + i * 1.7;
          const lr = r * (i ? 0.62 : 0.86) * k;
          const lx = sx + (i ? Math.cos(a) * r * 0.5 : 0);
          const ly = sy + (i ? Math.sin(a) * r * 0.5 : 0);
          ctx.moveTo(lx + lr, ly);
          ctx.arc(lx, ly, lr, 0, Math.PI * 2);
        }
        ctx.fill();
      };
      ctx.fillStyle = c.dark;
      lump(1.09);
      ctx.fillStyle = c.base;
      lump(1);
      ctx.fillStyle = c.light;
      ctx.beginPath();
      ctx.ellipse(sx - r * 0.3, sy - r * 0.4, r * 0.4, r * 0.2, -0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    this.maggot?.draw(ctx);
  }

  private splat(x: number, y: number, r: number, kind: GooKind): void {
    const g = this.gctx;
    const c = GOO_COLORS[kind];
    const rng = this.rng;
    this.dirt.add(x, y, r);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const lobes: [number, number, number][] = [];
    const n = 5 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) {
      const a = rng() * Math.PI * 2;
      const d = r * (0.45 + rng() * 0.55);
      lobes.push([x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.3 + rng() * 0.35)]);
    }
    const shape = (dx: number, dy: number) => {
      g.beginPath();
      g.arc(x + dx, y + dy, r * 0.8, 0, Math.PI * 2);
      for (const [lx, ly, lr] of lobes) {
        g.moveTo(lx + dx + lr, ly + dy);
        g.arc(lx + dx, ly + dy, lr, 0, Math.PI * 2);
      }
      g.fill();
    };
    // it sticks to the glass, a bit in front of the face: that is why it throws a shadow
    g.shadowColor = SHADOW;
    g.shadowBlur = r * 0.3 * this.dpr;
    g.shadowOffsetX = r * 0.22 * this.dpr;
    g.shadowOffsetY = r * 0.36 * this.dpr;
    g.fillStyle = rgba(c.dark, 0.85);
    shape(1.5, 2.5);
    g.shadowColor = 'transparent';
    g.fillStyle = rgba(c.base, 0.95);
    shape(0, 0);
    // lumps in the pus: the really gross bit
    if (kind !== 'blood') {
      const lumps = 1 + Math.floor(rng() * 3);
      for (let i = 0; i < lumps; i++) {
        const a = rng() * Math.PI * 2;
        const d = r * rng() * 0.45;
        const lr = r * (0.1 + rng() * 0.12);
        g.fillStyle = rgba(c.dark, 0.75);
        g.beginPath();
        g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, lr * 1.3, lr, rng() * Math.PI, 0, Math.PI * 2);
        g.fill();
      }
    }
    // satellite droplets
    const sats = 5 + Math.floor(rng() * 7);
    for (let i = 0; i < sats; i++) {
      const a = rng() * Math.PI * 2;
      const d = r * (1.2 + rng() * 1.6);
      const sr = r * (0.06 + rng() * 0.16);
      g.fillStyle = rgba(c.base, 0.95);
      g.beginPath();
      g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, sr, 0, Math.PI * 2);
      g.fill();
    }
    // gloss
    g.fillStyle = rgba(c.light, 0.85);
    g.beginPath();
    g.ellipse(x - r * 0.3, y - r * 0.32, r * 0.36, r * 0.18, -0.6, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)';
    g.beginPath();
    g.arc(x - r * 0.42, y - r * 0.4, Math.max(1, r * 0.07), 0, Math.PI * 2);
    g.fill();
    // drips run down from the lower edge
    const drips = 1 + Math.floor(rng() * (r > 20 ? 3 : 2));
    for (let i = 0; i < drips; i++) {
      this.drips.push({
        x: x + (rng() - 0.5) * r * 1.2,
        y: y + r * 0.5,
        len: 0,
        max: r * (1 + rng() * 2.6) + 12,
        speed: 18 + rng() * 26,
        w: Math.max(2, r * (0.12 + rng() * 0.12)),
        kind,
      });
    }
  }

  private drawDrip(ctx: CanvasRenderingContext2D, d: Drip, live = false): void {
    const c = GOO_COLORS[d.kind];
    if (!live) ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.strokeStyle = rgba(c.base, 0.95);
    ctx.lineWidth = d.w;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(d.x, d.y);
    ctx.lineTo(d.x + Math.sin(d.len * 0.05) * 1.5, d.y + d.len);
    ctx.stroke();
    ctx.fillStyle = rgba(c.base, 0.97);
    ctx.beginPath();
    ctx.arc(d.x + Math.sin(d.len * 0.05) * 1.5, d.y + d.len, d.w * 0.95, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(c.light, 0.8);
    ctx.beginPath();
    ctx.arc(d.x - d.w * 0.25, d.y + d.len - d.w * 0.3, d.w * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  /** Wipes the glass along a line (css px). Leaves a faint smear, like a real cloth. */
  wipe(x0: number, y0: number, x1: number, y1: number, r = 26): void {
    this.squash(x1, y1, r * 0.7);
    // bake running drips near the cloth so they can be wiped too
    this.drips = this.drips.filter((d) => {
      const near = Math.hypot(d.x - x1, d.y + d.len / 2 - y1) < r * 2;
      if (near) this.dry(d);
      return !near;
    });
    this.rub(x0, y0, x1, y1, r);
  }

  /** A fly drinks from it. */
  sip(x: number, y: number, r: number): void {
    this.rub(x, y, x, y, r);
  }

  /** A fly was under the finger. It was full of this. scale: how big the fly is */
  flatten({ x, y, turn, full, seed }: { x: number; y: number; turn: number; full: number; seed: number }, scale: number): void {
    this.splat(x, y, scale * (6 + full * 9), 'pus');
    this.splat(x + 3, y + 2, scale * 4, 'blood');
    const g = this.gctx;
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(scale, scale);
    drawFlatFly(g, seed);
    g.restore();
  }

  /** A drop has stopped running. */
  private dry(d: Drip): void {
    this.drawDrip(this.gctx, d);
    this.dirt.add(d.x, d.y + d.len, d.w);
  }

  private rub(x0: number, y0: number, x1: number, y1: number, r: number): void {
    this.dirt.rub(x0, y0, x1, y1, r * 0.8);
    const g = this.gctx;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.save();
    g.globalCompositeOperation = 'destination-out';
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (r * 0.35)));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(0,0,0,0.5)');
      gr.addColorStop(0.6, 'rgba(0,0,0,0.35)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
    g.restore();
  }

  /** Share of the glass covered by goo, roughly 0..1. from and to: only this part, 0 top .. 1 bottom */
  coverage(from = 0, to = 1): number {
    const s = document.createElement('canvas');
    s.width = 48;
    s.height = 64;
    const c = s.getContext('2d', { willReadFrequently: true })!;
    c.drawImage(this.glass, 0, 0, 48, 64);
    const d = c.getImageData(0, Math.round(from * 64), 48, Math.round((to - from) * 64)).data;
    let n = 0;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 50) n++;
    return n / (d.length / 4);
  }
}
