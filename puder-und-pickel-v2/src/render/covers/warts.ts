// She kissed the wrong frog, or a witch was angry. The warts are frozen until they are blue.
// Then comes the hammer: it makes splinters out of them. Whoever misses hits her.

import { CX, px, type FaceGeo } from '../face';
import { blob } from '../foot-art';
import { circle, clamp, ellipse, polygonPath, type Pt } from '../geom';
import type { Goo } from '../goo';
import { HeldUp } from '../leftovers';
import { makeRng, range, shuffle } from '../../game/rng';
import { pimpleSpots } from '../../game/spots';
import type { CoverEvent, CoverTool } from './cover';
import { TwoSteps } from './steps';
import { drawFresh, drawRime, drawSplinter, drawWart, type WartKind } from './wart-art';

type Ctx = CanvasRenderingContext2D;

const WARTS = 8;
const APART = 30;
/** So far the cold reaches, in units of the face. */
const MIST = 30;
/** So long you spray for one wart, in seconds. */
const FREEZES = 0.8;
/** So near you have to hit. Between the two you hit nothing. */
const HITS = 16;
const MISSES = 26;
/** From this size on you need one more hit. */
const BIG = 12;
const SPLINTERS = 11;

interface Wart {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly seed: number;
  readonly kind: WartKind;
  /** 0 warm .. 1 ice */
  cold: number;
  /** so often it was hit, and so often it must be */
  cracks: number;
  readonly holds: number;
}

interface Splinter {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  readonly spin: number;
  readonly size: number;
  readonly seed: number;
  t: number;
}

/** The biggest one, in a block of ice. It still looks at you. */
class IceCube extends HeldUp {
  constructor(
    private wart: Pick<Wart, 'seed'>,
    calm: boolean,
  ) {
    super(calm);
  }

  protected paint(ctx: Ctx): void {
    const { t, calm } = this;
    ctx.rotate(calm ? -0.05 : Math.sin(t * 1.8) * 0.05);
    const cube = polygonPath([[-29, -24], [-20, -33], [25, -31], [32, -21], [30, 26], [22, 33], [-24, 32], [-31, 24]]);
    ctx.fillStyle = 'rgba(150,212,244,0.86)';
    ctx.fill(cube);
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.clip(cube);
    ctx.fillStyle = 'rgba(238,251,255,0.5)';
    ctx.fill(polygonPath([[-40, -40], [6, -40], [-22, 40], [-40, 40]]));
    ctx.fillStyle = 'rgba(48,118,180,0.4)';
    ctx.fill(polygonPath([[40, -26], [40, 40], [-6, 40]]));
    ctx.restore();
    ctx.save();
    ctx.translate(0, 3);
    const shut = !calm && t % 1.6 > 1.48;
    drawWart(ctx, { r: 19, seed: this.wart.seed, kind: 'haare' }, 0.22);
    drawWart(ctx, { r: 19, seed: this.wart.seed, kind: 'auge' }, 0.22, 0, calm ? 0 : Math.sin(t * 2.4), shut ? 0 : 1);
    ctx.restore();
    // the glass in front of it: edges, light, bubbles
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 1.4;
    ctx.stroke(cube);
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.stroke(polygonPath([[-22, -25], [24, -24], [23, 25], [-23, 24]]));
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fill(polygonPath([[-23, -29], [-15, -29], [-27, 14], [-29, 2]]));
    for (let i = 0; i < 12; i++) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fill(circle(-22 + ((i * 17) % 46), -22 + ((i * 29) % 48), 0.6 + (i % 3) * 0.4));
    }
    // it melts already
    for (const [x, k] of [[-16, 0], [4, 0.45], [19, 0.75]]) {
      const drop = calm ? 0.2 : (t * 0.7 + k) % 1;
      ctx.fillStyle = `rgba(190,232,252,${0.95 * (1 - drop ** 3)})`;
      ctx.fill(ellipse(x, 34 + drop * 9, 1.6, 2.2 + drop));
    }
  }
}

export class Warts extends TwoSteps {
  readonly steps = ['eis', 'hammer'] as const satisfies readonly CoverTool[];
  readonly focus = { x: CX, y: 258, z: 1.3 };
  private warts: Wart[];
  private all: number;
  private probe: CanvasRenderingContext2D;
  /** the finger with the spray */
  private nozzle: Pt | null = null;
  private mist: { x: number; y: number; vx: number; vy: number; r: number; t: number }[] = [];
  private splinters: Splinter[] = [];
  private fresh: { x: number; y: number; r: number }[] = [];
  /** where you hit her, and stars around it */
  private bumps: { x: number; y: number; t: number }[] = [];

  constructor(
    private geo: FaceGeo,
    _goo: Goo | null,
    calm: boolean,
  ) {
    super(calm);
    const r = makeRng(geo.look.seed ^ 0x6d2f);
    // the best place for a wart has always been the nose
    const places: Pt[] = [[CX + 5, geo.nose.tipY - 5]];
    for (const { at } of shuffle(r, pimpleSpots(geo.look))) if (places.length < WARTS && places.every((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) > APART)) places.push([at[0], at[1]]);
    const kinds: WartKind[] = ['haare', 'auge', 'glatt', 'haare'];
    this.warts = places.map(([x, y], i): Wart => {
      const size = i === 0 ? 12.5 : i === 1 ? 14.5 : range(r, 8.5, 13);
      return { x, y, r: size, seed: geo.look.seed + i * 31, kind: kinds[i] ?? 'glatt', cold: 0, cracks: 0, holds: size > BIG ? 3 : 2 };
    });
    this.all = this.warts.length;
    this.probe = document.createElement('canvas').getContext('2d')!;
  }

  // ------------------------------------------------------------ for the game

  protected get halfway(): boolean {
    return this.warts.every((w) => w.cold >= 1);
  }

  protected get clean(): boolean {
    return !this.warts.length;
  }

  /** One of them always looks around. */
  protected get moving(): boolean {
    return (!this.calm && this.warts.length > 0) || this.nozzle !== null || this.mist.length > 0 || this.splinters.length > 0 || this.bumps.length > 0;
  }

  get left(): number {
    return this.halfway ? this.warts.length : this.warts.filter((w) => w.cold < 1).length;
  }

  get treated(): number {
    return (this.all - this.warts.length + this.warts.reduce((sum, w) => sum + w.cold, 0)) / this.all;
  }

  get state(): number {
    return (this.treated + 1 - this.warts.length / this.all) / 2;
  }

  down(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'eis') {
      this.nozzle = [x, y];
      return null;
    }
    const far = (w: Wart): number => Math.hypot(w.x - x, w.y - y) - w.r;
    const wart = [...this.warts].sort((a, b) => far(a) - far(b))[0];
    if (wart && far(wart) < HITS) return this.hit(wart);
    if ((wart && far(wart) < MISSES) || !this.probe.isPointInPath(this.geo.head, x, y)) return null;
    this.bumps.push({ x, y, t: 0 });
    return 'rip';
  }

  move(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'eis' && this.nozzle) this.nozzle = [x, y];
    return null;
  }

  up(): void {
    this.nozzle = null;
  }

  private hit(wart: Wart): CoverEvent {
    wart.cracks++;
    this.scatter(wart, wart.cracks < wart.holds ? 3 : SPLINTERS);
    if (wart.cracks < wart.holds) return 'slip';
    this.warts = this.warts.filter((w) => w !== wart);
    this.fresh.push({ x: wart.x, y: wart.y, r: wart.r });
    if (!this.warts.length) this.shown = new IceCube(wart, this.calm);
    return 'out';
  }

  private scatter({ x, y, r }: Wart, n: number): void {
    if (this.calm) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      const v = 70 + Math.random() * 170;
      this.splinters.push({ x: x + Math.cos(a) * r * 0.5, y: y + Math.sin(a) * r * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 110, turn: a, spin: (Math.random() - 0.5) * 16, size: r * (n > 3 ? 0.18 + Math.random() * 0.3 : 0.14), seed: Math.floor(Math.random() * 9999), t: 0 });
    }
  }

  protected live(dt: number): CoverEvent[] {
    this.mist = this.mist.map((m) => ({ ...m, x: m.x + m.vx * dt, y: m.y + m.vy * dt, t: m.t + dt / 0.7 })).filter((m) => m.t < 1);
    this.splinters = this.splinters.map((s) => ({ ...s, x: s.x + s.vx * dt, y: s.y + s.vy * dt, vy: s.vy + 620 * dt, turn: s.turn + s.spin * dt, t: s.t + dt / 0.9 })).filter((s) => s.t < 1);
    this.bumps = this.bumps.map((b) => ({ ...b, t: b.t + dt / 2.6 })).filter((b) => b.t < 1);
    return this.nozzle && !this.halfway ? this.freeze(this.nozzle, dt) : [];
  }

  private freeze([x, y]: Pt, dt: number): CoverEvent[] {
    if (!this.calm && this.mist.length < 70) {
      for (let i = 0; i < 3; i++) {
        const [a, d] = [Math.random() * Math.PI * 2, Math.sqrt(Math.random()) * MIST];
        this.mist.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * 26, vy: Math.sin(a) * 18 - 6, r: 3 + Math.random() * 6, t: 0 });
      }
    }
    const events: CoverEvent[] = [];
    for (const w of this.warts) {
      const d = Math.hypot(w.x - x, w.y - y);
      if (w.cold >= 1 || d > MIST + w.r * 0.6) continue;
      w.cold = clamp(w.cold + (dt / FREEZES) * (1.15 - (0.6 * d) / (MIST + w.r)), 0, 1);
      events.push(w.cold < 1 ? 'work' : 'pop');
    }
    if (!this.halfway) return events;
    this.nozzle = null;
    return [...events, 'next'];
  }

  // ------------------------------------------------------------ pictures

  drawSkin(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - this.fade;
    for (const { x, y, r } of this.fresh) drawFresh(ctx, x, y, r);
    for (const w of this.warts) blob(ctx, w.x, w.y, w.r * 1.9, w.r * 1.8, '#7A3A22', 0.6 * (1 - w.cold));
    ctx.restore();
  }

  draw(ctx: Ctx): void {
    for (const w of this.warts) if (w.cold > 0) drawRime(ctx, w.x, w.y, w.r, w.cold, w.seed);
    const { calm, clock } = this;
    this.warts.forEach((w, i) => {
      ctx.save();
      ctx.translate(w.x, w.y);
      ctx.shadowColor = 'rgba(40,24,10,0.5)';
      ctx.shadowBlur = px(3);
      ctx.shadowOffsetY = px(2.5);
      // it follows you, until it freezes with its eye open
      const alive = !calm && w.cold < 1;
      drawWart(ctx, w, w.cold, w.cracks, alive ? Math.sin(clock * 1.1 + i) : 0.3, alive && (clock + i) % 3.4 > 3.26 ? 0 : 1);
      ctx.restore();
    });
    for (const { x, y, t } of this.bumps) this.drawBump(ctx, x, y, t);
  }

  private drawBump(ctx: Ctx, x: number, y: number, t: number): void {
    const swell = Math.min(1, t * 9) * (1 - t ** 4);
    blob(ctx, x, y, 19, 17, '#D0121C', 0.85 * swell);
    ctx.fillStyle = `rgba(255,190,180,${0.75 * swell})`;
    ctx.fill(ellipse(x - 2, y - 4, 6 * swell, 3.6 * swell, -0.3));
    if (t > 0.5) return;
    ctx.fillStyle = '#F4C44F';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + (this.calm ? 0 : t * 9);
      const [sx, sy] = [x + Math.cos(a) * 21, y - 5 + Math.sin(a) * 10];
      ctx.fill(polygonPath(Array.from({ length: 10 }, (_, k): Pt => [sx + Math.sin((k / 10) * Math.PI * 2) * (k % 2 ? 1.7 : 4), sy - Math.cos((k / 10) * Math.PI * 2) * (k % 2 ? 1.7 : 4)])));
    }
  }

  drawOver(ctx: Ctx): void {
    for (const m of this.mist) blob(ctx, m.x, m.y, m.r * (1 + m.t), m.r * (1 + m.t), '#EEFAFF', 0.6 * (1 - m.t));
    for (const s of this.splinters) {
      ctx.save();
      ctx.globalAlpha *= 1 - s.t ** 4;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.turn);
      drawSplinter(ctx, s.size, s.seed);
      ctx.restore();
    }
  }
}
