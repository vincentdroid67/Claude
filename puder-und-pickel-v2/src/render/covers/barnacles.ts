// Whoever is at sea for too long gets shells on the face, just like a ship. Something lives in every one of them.
// They come off with the scraper, bit by bit. The ring of lime under them needs vinegar.

import { CX, px, type FaceGeo } from '../face';
import { blob } from '../foot-art';
import { circle, clamp, ellipse, lerp, polygonPath, smoothOpen, type Pt } from '../geom';
import type { Goo } from '../goo';
import { HeldUp } from '../leftovers';
import { makeRng, range, shuffle, type Rng } from '../../game/rng';
import { pimpleSpots } from '../../game/spots';
import type { Cover, CoverEvent, CoverTool } from './cover';
import { Vinegar, stain } from './fizz';

type Ctx = CanvasRenderingContext2D;

const SHELLS = 11;
/** How much of the scraper's way over it does one crack, in its own sizes. */
const CRACK = 2.4;
/** half the width of the blade, in units of the face */
const BLADE = 9;
const FADE_SECONDS = 0.9;
/** scraping counts more than the vinegar */
const SCRAPED = 0.7;

interface Shell {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly seed: number;
  /** so many cracks until it falls */
  readonly hard: number;
  cracks: number;
  /** on the way to the next crack, 0 .. 1 */
  worn: number;
  /** how far the animal looks out, 0 .. 1 */
  out: number;
}

/** So far the animals look out, 0 .. 1. With less motion they stay like that. */
const LOOKS_OUT = 0.72;

/** What lives in it: feathery legs that comb the water. */
function drawLegs(ctx: Ctx, r: number, out: number, t: number): void {
  if (out < 0.05) return;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const k = (i - 2.5) / 2.5;
    const sway = Math.sin(t * 5 + i * 0.7) * 0.22;
    const a = -Math.PI / 2 + k * 1.05 + sway;
    const long = r * (1.25 - Math.abs(k) * 0.3) * out;
    const mid: Pt = [Math.cos(a) * long * 0.6, Math.sin(a) * long * 0.6];
    const end: Pt = [Math.cos(a + k * 0.7 + sway) * long, Math.sin(a + k * 0.7 + sway) * long];
    const leg = smoothOpen([[k * r * 0.12, 0], mid, end]);
    ctx.strokeStyle = '#5E2436';
    ctx.lineWidth = r * 0.15;
    ctx.stroke(leg);
    ctx.strokeStyle = '#D9808A';
    ctx.lineWidth = r * 0.08;
    ctx.stroke(leg);
    // fine hairs on both sides
    ctx.strokeStyle = 'rgba(116,46,66,0.85)';
    ctx.lineWidth = r * 0.035;
    ctx.beginPath();
    for (let j = 1; j < 6; j++) {
      const [x, y] = [lerp(k * r * 0.12, end[0], j / 6), lerp(0, end[1], j / 6)];
      for (const side of [-1, 1]) {
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a + side * 0.9) * r * 0.26, y + Math.sin(a + side * 0.9) * r * 0.26);
      }
    }
    ctx.stroke();
  }
}

/** One shell around (0, 0), seen from above. cracks: how much of it is broken, 0 .. 1 */
function drawShell(ctx: Ctx, r: number, seed: number, cracks: number, out: number, t: number): void {
  const rnd = makeRng(seed);
  const turn = rnd() * Math.PI * 2;
  const edge = Array.from({ length: 26 }, (_, i): Pt => {
    const a = (i / 26) * Math.PI * 2;
    const d = r * (1 + 0.07 * Math.sin(a * 6 + turn) + range(rnd, -0.05, 0.05));
    // a bit is already missing
    const chip = cracks > 0.3 && Math.abs(((a - turn + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.42 ? 0.72 : 1;
    return [Math.cos(a) * d * chip, Math.sin(a) * d * chip];
  });
  const shape = polygonPath(edge);
  ctx.save();
  ctx.shadowColor = 'rgba(40,16,14,0.55)';
  ctx.shadowBlur = px(r * 0.35);
  ctx.shadowOffsetX = px(r * 0.08);
  ctx.shadowOffsetY = px(r * 0.24);
  ctx.fillStyle = '#8D8172';
  ctx.fill(shape);
  ctx.restore();
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.45, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, '#FFFBF0');
  g.addColorStop(0.55, '#D9CFBE');
  g.addColorStop(1, '#8B7F70');
  ctx.fillStyle = g;
  ctx.fill(shape);
  // it is built from six plates, and every plate has ribs
  for (let i = 0; i < 24; i++) {
    const a = turn + (i / 24) * Math.PI * 2;
    const seam = i % 4 === 0;
    ctx.strokeStyle = seam ? 'rgba(62,48,42,0.75)' : 'rgba(104,90,78,0.42)';
    ctx.lineWidth = seam ? r * 0.075 : r * 0.05;
    const wave = Math.sin(i * 2.7) * 0.05;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.42);
    ctx.lineTo(Math.cos(a + wave) * r * 0.96, Math.sin(a + wave) * r * 0.96);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = r * 0.035;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a + 0.07) * r * 0.5, Math.sin(a + 0.07) * r * 0.46);
    ctx.lineTo(Math.cos(a + 0.07) * r * 0.9, Math.sin(a + 0.07) * r * 0.9);
    ctx.stroke();
  }
  // something green grows on it
  if (seed % 3 === 0) for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(92,130,62,0.7)' : 'rgba(128,160,82,0.7)';
    const [a, d] = [turn + 1 + rnd() * 1.3, r * range(rnd, 0.55, 0.95)];
    ctx.fill(circle(Math.cos(a) * d, Math.sin(a) * d, r * range(rnd, 0.04, 0.1)));
  }
  // the crater with its little door
  ctx.fillStyle = '#F6EFE2';
  ctx.fill(ellipse(-r * 0.03, -r * 0.05, r * 0.5, r * 0.45));
  const dark = ctx.createRadialGradient(0, r * 0.05, r * 0.05, 0, 0, r * 0.44);
  dark.addColorStop(0, '#0E0508');
  dark.addColorStop(1, '#4A2A30');
  ctx.fillStyle = dark;
  ctx.fill(ellipse(0, 0, r * 0.42, r * 0.37));
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.clip(ellipse(0, 0, r * 0.42, r * 0.37));
    ctx.fillStyle = side < 0 ? '#C9BDAC' : '#A99C8B';
    ctx.fill(ellipse(side * r * (0.27 + out * 0.17), 0, r * 0.24, r * 0.38, side * 0.12));
    ctx.restore();
  }
  drawLegs(ctx, r, out, t);
  if (cracks > 0) drawCracks(ctx, r, cracks, turn);
}

function drawCracks(ctx: Ctx, r: number, cracks: number, turn: number): void {
  const n = Math.round(2 + cracks * 5);
  for (let i = 0; i < n; i++) {
    const a = turn + i * 2.1;
    const line: Pt[] = [0.44, 0.62, 0.8, 1].map((d, j): Pt => [Math.cos(a + (j % 2 ? 0.16 : -0.1)) * r * d, Math.sin(a + (j % 2 ? 0.16 : -0.1)) * r * d]);
    for (const [dx, color, w] of [[0.05, 'rgba(255,255,255,0.8)', 0.05], [0, '#2A1A18', 0.085]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = r * w;
      ctx.lineJoin = 'miter';
      ctx.beginPath();
      line.forEach(([x, y], j) => (j ? ctx.lineTo(x + r * dx, y + r * dx) : ctx.moveTo(x + r * dx, y + r * dx)));
      ctx.stroke();
    }
  }
}

/** All of them on a string. They still wave. */
class Necklace extends HeldUp {
  constructor(
    private shells: readonly { r: number; seed: number }[],
    calm: boolean,
  ) {
    super(calm);
  }

  protected paint(ctx: Ctx): void {
    const { t, calm, shells } = this;
    const at = (k: number): Pt => [k * 37, -13 + 27 * (1 - k * k)];
    ctx.strokeStyle = '#E8D9B8';
    ctx.lineWidth = 0.9;
    ctx.stroke(smoothOpen([-1.16, -0.8, -0.4, 0, 0.4, 0.8, 1.16].map(at)));
    const n = shells.length;
    // the biggest one hangs in the middle
    const row = [...shells].sort((a, b) => b.r - a.r).map((s, i) => ({ ...s, slot: (i % 2 ? 1 : -1) * Math.ceil(i / 2) }));
    for (const s of row.reverse()) {
      const k = n > 1 ? s.slot / (n / 2) : 0;
      const [x, y] = at(k * 0.94);
      ctx.save();
      ctx.translate(x, y + (calm ? 0 : Math.sin(t * 3 + s.slot) * 0.6));
      ctx.scale(0.42, 0.42);
      drawShell(ctx, s.r, s.seed, 0, calm ? 0.8 : 0.55 + 0.45 * Math.sin(t * 2.4 + s.seed), t);
      ctx.restore();
    }
  }
}

export class Barnacles implements Cover {
  readonly steps = ['spachtel', 'essig'] as const satisfies readonly CoverTool[];
  readonly focus = { x: CX, y: 258, z: 1.42 };
  shown: Necklace | null = null;
  private shells: Shell[];
  private all: number;
  private vinegar: Vinegar;
  private pulled: { r: number; seed: number }[] = [];
  private falling: { shell: Shell; t: number; way: number }[] = [];
  private chips: { x: number; y: number; vx: number; vy: number; r: number; t: number }[] = [];
  private last: Pt | null = null;
  private clock = 0;
  private fade = 0;

  constructor(
    geo: FaceGeo,
    private goo: Goo | null,
    private calm: boolean,
  ) {
    const r = makeRng(geo.look.seed ^ 0x3a7c);
    this.shells = grow(geo, r);
    this.all = this.shells.length;
    this.vinegar = new Vinegar([], calm);
  }

  // ------------------------------------------------------------ for the game

  get step(): 'spachtel' | 'essig' | null {
    return this.shells.length || this.shown ? 'spachtel' : this.fade < 1 ? 'essig' : null;
  }

  get left(): number {
    return this.shells.length;
  }

  get treated(): number {
    return this.shells.length ? 0 : this.vinegar.share;
  }

  get state(): number {
    return SCRAPED * (1 - this.shells.length / this.all) + (1 - SCRAPED) * this.treated;
  }

  /** The animals never keep still. */
  get busy(): boolean {
    return (this.shells.length > 0 && !this.calm) || this.falling.length > 0 || this.chips.length > 0 || this.shown !== null || this.vinegar.busy || (!this.shells.length && this.vinegar.done && this.fade < 1);
  }

  down(tool: CoverTool, x: number, y: number): CoverEvent | null {
    this.last = [x, y];
    if (tool === 'essig') return this.vinegar.spray(x, y) ? 'work' : null;
    // a tap: it is frightened and hides
    const s = this.under(x, y);
    if (!s) return null;
    s.out = 0;
    return 'slip';
  }

  move(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (!this.last) return null;
    const from = this.last;
    this.last = [x, y];
    if (tool === 'essig') return this.vinegar.spray(x, y) ? 'work' : null;
    const way = Math.hypot(x - from[0], y - from[1]);
    const s = way > 0 ? this.under((x + from[0]) / 2, (y + from[1]) / 2) : null;
    if (!s) return null;
    s.out = 0;
    // a fast finger jumps over it in one go
    s.worn += Math.min(way, s.r * 2) / (s.r * CRACK);
    if (s.worn < 1) return 'slip';
    s.worn = 0;
    s.cracks++;
    this.splinter(s, 5);
    return s.cracks < s.hard ? 'crack' : this.off(s, Math.sign(x - from[0]) || 1);
  }

  up(): void {
    this.last = null;
  }

  update(dt: number): CoverEvent[] {
    const events: CoverEvent[] = [];
    this.clock += dt;
    for (const s of this.shells) s.out = this.calm ? LOOKS_OUT : clamp(s.out + dt * 0.5, 0, LOOKS_OUT + 0.28 * Math.sin(this.clock * 1.7 + s.seed));
    this.falling = this.falling.map((f) => ({ ...f, t: f.t + dt / 0.8 })).filter((f) => f.t < 1);
    this.chips = this.chips.map((c) => ({ ...c, x: c.x + c.vx * dt, y: c.y + c.vy * dt, vy: c.vy + 520 * dt, t: c.t + dt / 0.6 })).filter((c) => c.t < 1);
    if (this.shown) {
      this.shown.update(dt);
      if (this.shown.done) {
        this.shown = null;
        events.push('next');
      }
    }
    if (this.vinegar.update(dt)) events.push('work');
    if (!this.shells.length && !this.shown && this.vinegar.done && this.fade < 1) {
      this.fade = Math.min(1, this.fade + dt / FADE_SECONDS);
      if (this.fade >= 1) events.push('done');
    }
    return events;
  }

  private under(x: number, y: number): Shell | undefined {
    const far = (s: Shell): number => Math.hypot(s.x - x, s.y - y) - s.r;
    return this.shells.filter((s) => far(s) < BLADE * 0.6).sort((a, b) => far(a) - far(b))[0];
  }

  private splinter(s: Shell, n: number): void {
    if (this.calm) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 90;
      this.chips.push({ x: s.x + Math.cos(a) * s.r * 0.7, y: s.y + Math.sin(a) * s.r * 0.7, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 0.8 + Math.random() * 1.7, t: 0 });
    }
  }

  private off(s: Shell, way: number): CoverEvent {
    this.shells = this.shells.filter((o) => o !== s);
    this.pulled.push({ r: s.r, seed: s.seed });
    this.falling.push({ shell: { ...s, out: 1 }, t: 0, way });
    this.vinegar.stains.push(stain(s.x, s.y, s.r * 0.95));
    // salt water squirts out
    if (s.seed % 2) this.goo?.spurt(s.x, s.y, 'wasser', 5, 0.3, 0.5);
    if (!this.shells.length) this.shown = new Necklace(this.pulled, this.calm);
    return 'out';
  }

  // ------------------------------------------------------------ pictures

  drawSkin(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fade;
    for (const s of this.shells) blob(ctx, s.x, s.y, s.r * 1.75, s.r * 1.6, '#C4161F', 0.75);
    for (const s of this.vinegar.stains) blob(ctx, s.x, s.y, s.r * 1.7, s.r * 1.6, '#C4161F', 0.75 * (1 - s.gone * 0.6));
    ctx.restore();
  }

  draw(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fade;
    for (const s of this.vinegar.stains) drawRing(ctx, s.x, s.y, s.r, s.gone);
    this.vinegar.draw(ctx);
    ctx.restore();
  }

  drawOver(ctx: Ctx): void {
    for (const s of this.shells) {
      ctx.save();
      const shake = s.worn > 0 && this.last && !this.calm ? range(Math.random, -0.5, 0.5) : 0;
      ctx.translate(s.x + shake, s.y);
      drawShell(ctx, s.r, s.seed, s.cracks / s.hard, s.out, this.calm ? s.seed : this.clock + s.seed);
      ctx.restore();
    }
    for (const c of this.chips) {
      ctx.fillStyle = c.r > 1.6 ? '#EDE4D4' : '#A99C8B';
      ctx.fill(circle(c.x, c.y, c.r * (1 - c.t * 0.5)));
    }
    for (const { shell: s, t, way } of this.falling) {
      ctx.save();
      ctx.globalAlpha = 1 - t ** 3;
      if (!this.calm) {
        ctx.translate(way * 60 * t, 330 * t * t - 70 * t);
      }
      ctx.translate(s.x, s.y);
      if (!this.calm) ctx.rotate(way * t * 4);
      drawShell(ctx, s.r, s.seed, 0.6, 1, this.clock * 2);
      ctx.restore();
    }
  }
}

/** Where they sit: big ones first, small ones in the gaps. */
function grow(geo: FaceGeo, r: Rng): Shell[] {
  const nose: Pt = [CX, geo.nose.tipY - 7];
  const spots: Pt[] = [nose, ...shuffle(r, pimpleSpots(geo.look).map(({ at }): Pt => [at[0] + range(r, -4, 4), at[1] + range(r, -4, 4)]))];
  const out: Shell[] = [];
  for (const [x, y] of spots) {
    if (out.length >= SHELLS) break;
    const size = out.length < 4 ? range(r, 14, 17.5) : out.length < 8 ? range(r, 10, 13) : range(r, 7, 9.5);
    if (out.some((s) => Math.hypot(s.x - x, s.y - y) < (s.r + size) * 0.94)) continue;
    out.push({ x, y, r: size, seed: Math.floor(r() * 1e6), hard: size > 13.5 ? 3 : 2, cracks: 0, worn: 0, out: r() });
  }
  return out;
}

/** What it stood on: lime, in the pattern of its foot. */
function drawRing(ctx: Ctx, x: number, y: number, r: number, gone: number): void {
  ctx.save();
  ctx.globalAlpha *= 1 - gone ** 2;
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(150,52,48,0.5)';
  ctx.fill(circle(0, 0, r * 0.95));
  blob(ctx, 0, 0, r * 0.7, r * 0.66, '#F4A79C', 0.6);
  ctx.strokeStyle = 'rgba(96,60,50,0.4)';
  ctx.lineWidth = r * 0.24;
  ctx.stroke(ellipse(r * 0.04, r * 0.08, r * 0.86, r * 0.84));
  ctx.strokeStyle = '#EFE8DA';
  ctx.lineWidth = r * 0.2;
  ctx.setLineDash([r * 0.62, r * 0.1]);
  ctx.stroke(circle(0, 0, r * 0.86));
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(228,220,204,0.8)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + 0.1;
    const from = 0.52 + 0.14 * Math.abs(Math.sin(i * 2.3 + x));
    ctx.lineWidth = r * (i % 4 ? 0.05 : 0.1);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * from, Math.sin(a) * r * from);
    ctx.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
    ctx.stroke();
  }
  // raw and wet in the middle
  ctx.fillStyle = 'rgba(196,56,54,0.75)';
  ctx.fill(ellipse(r * 0.04, r * 0.03, r * 0.24, r * 0.2, 0.4));
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill(ellipse(-r * 0.14, -r * 0.16, r * 0.15, r * 0.07, -0.5));
  ctx.restore();
}
