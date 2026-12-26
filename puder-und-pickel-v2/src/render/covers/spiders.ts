// She has tidied up the cellar, and the spiders did not like it: webs all over her, and in her skin lie their eggs.
// The webs are wound on a stick, like candy floss. The eggs come out slowly. Whoever pulls too hard breaks them.

import { plate, type Box } from '../closeup';
import { CX, px, type FaceGeo } from '../face';
import { blob } from '../foot-art';
import { circle, ellipse, lerp, smoothClosed, smoothOpen, smoothstep, type Pt } from '../geom';
import type { Goo } from '../goo';
import { HeldUp } from '../leftovers';
import { makeRng, range, shuffle, type Rng } from '../../game/rng';
import { pimpleSpots } from '../../game/spots';
import type { CoverEvent, CoverTool } from './cover';
import { Pull } from './pull';
import { drawFloss, drawMama, drawParcel, drawSpider } from './spider-art';
import { TwoSteps } from './steps';

type Ctx = CanvasRenderingContext2D;

const SPOKES = 9;
/** where the rings are, and how far a thread reaches beyond them */
const RINGS = [0.2, 0.38, 0.56, 0.74, 0.92];
const ENDS = 1.14;
/** So far you wind for one web, in units. */
const WINDS = 260;
const EGGS = 6;
const APART = 44;
/** what is left of a broken one does not hold on any more */
const WHOLE = { long: 38, holds: 68, speed: 2.3 };
const EMPTY = { long: 26, holds: Infinity, speed: 5 };
const BABIES = 9;

/** Two threads meet. goes: so much of the web must be wound until this one comes along, 0 .. 1 */
interface Knot {
  readonly at: Pt;
  readonly goes: number;
}

interface Web {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly middle: Knot;
  readonly rings: readonly (readonly Knot[])[];
  /** the fly that hangs in it */
  readonly fly: Knot | null;
  wound: number;
  /** its spider has not noticed you yet */
  home: boolean;
}

interface Egg {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly beat: number;
  /** broken: only its skin is left */
  empty: boolean;
}

/** A small one that runs away. */
interface Runner {
  readonly from: Pt;
  readonly turn: number;
  readonly size: number;
  readonly far: number;
  t: number;
}

function spin(x: number, y: number, r: number, fly: boolean, rnd: Rng): Web {
  const spokes = Array.from({ length: SPOKES }, (_, i) => ({ a: ((i + range(rnd, -0.24, 0.24)) / SPOKES) * Math.PI * 2 + 0.3, long: r * range(rnd, 0.84, 1.14) }));
  // the middle goes first, the ends hold on longest
  const knot = ({ a, long }: { a: number; long: number }, k: number): Knot => ({ at: [x + Math.cos(a) * long * k, y + Math.sin(a) * long * k], goes: 0.2 + 0.78 * (0.5 * (k / ENDS) + 0.5 * rnd()) });
  const rings = [...RINGS, ENDS].map((k) => spokes.map((s) => knot(s, k)));
  return { x, y, r, middle: { at: [x, y], goes: 0.24 }, rings, fly: fly ? { at: [x + r * 0.42, y - r * 0.3], goes: 0.7 } : null, wound: 0, home: true };
}

/** You wound it up. It has eaten a lot. */
class Floss extends HeldUp {
  protected paint(ctx: Ctx, come: number): void {
    const { t, calm } = this;
    ctx.rotate(calm ? 0 : Math.sin(t * 2.2) * 0.06);
    const stick = ctx.createLinearGradient(-4, 0, 4, 0);
    stick.addColorStop(0, '#F3E0BC');
    stick.addColorStop(1, '#A87E48');
    ctx.fillStyle = stick;
    ctx.beginPath();
    ctx.moveTo(-3.6, 18);
    ctx.lineTo(3.6, 18);
    ctx.lineTo(1.2, 41);
    ctx.lineTo(-1.2, 41);
    ctx.fill();
    ctx.save();
    ctx.translate(0, 6);
    drawFloss(ctx, 21, calm ? 0.4 : t * 0.3);
    ctx.restore();
    ctx.shadowColor = 'transparent';
    // the little ones walk around on it
    for (let i = 0; i < 5; i++) {
      const a = i * 1.35 + 0.5 + (calm ? 0 : t * (i % 2 ? 0.5 : -0.4));
      ctx.save();
      ctx.translate(Math.cos(a) * 17, 7 + Math.sin(a) * 16);
      ctx.rotate(a + (i % 2 ? 1.57 : -1.57));
      drawSpider(ctx, calm ? 0 : t * 16 + i, 0.3);
      ctx.restore();
    }
    ctx.translate(0, -17 + (1 - come) * 6);
    ctx.scale(0.92, 0.92);
    drawMama(ctx, calm ? 0 : t, !calm && t % 1.7 > 1.56);
  }
}

export class Spiders extends TwoSteps {
  readonly steps = ['stab', 'zange'] as const satisfies readonly CoverTool[];
  readonly focus = { x: CX, y: 250, z: 1.26 };
  private webs: Web[];
  private allWebs: number;
  private eggs: Egg[];
  private allEggs: number;
  /** the finger with the stick */
  private stick: Pt | null = null;
  /** how often you have wound, in units */
  private way = 0;
  private told = 0;
  private held: Pull<Egg> | null = null;
  /** you let go of it, and it slips back */
  private slips: Pull<Egg> | null = null;
  private runners: Runner[] = [];
  private falling: { egg: Egg; at: Pt; t: number }[] = [];
  private holes: { x: number; y: number; r: number }[] = [];
  /** a web that nobody has touched never changes: one picture is enough */
  private pictures = new Map<Web, { image: HTMLCanvasElement; box: Box }>();

  constructor(
    geo: FaceGeo,
    private goo: Goo | null,
    calm: boolean,
  ) {
    super(calm);
    const r = makeRng(geo.look.seed ^ 0x3c5d);
    const { T, chinY, hwC } = geo;
    const about = (x: number, y: number, size: number, fly = false): Web => spin(x + range(r, -7, 7), y + range(r, -6, 6), size, fly, r);
    this.webs = [
      about(CX - 44, T + 46, 64, true),
      about(CX + hwC * 0.56, T + 88, 60),
      about(CX - hwC * 0.64, 288, 58),
      about(CX + hwC * 0.52, 316, 55, true),
      about(CX - 16, chinY - 26, 45),
    ];
    this.allWebs = this.webs.length;
    const places: Pt[] = [];
    for (const { at } of shuffle(r, pimpleSpots(geo.look))) if (places.length < EGGS && places.every((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) > APART)) places.push([at[0], at[1]]);
    this.eggs = places.map(([x, y]): Egg => ({ x, y, r: range(r, 10, 13), beat: range(r, 0, 6), empty: false }));
    this.allEggs = this.eggs.length;
  }

  // ------------------------------------------------------------ for the game

  protected get halfway(): boolean {
    return !this.webs.length;
  }

  protected get clean(): boolean {
    return this.halfway && !this.eggs.length;
  }

  /** The eggs beat, and somebody sits in every web. */
  protected get moving(): boolean {
    return (!this.calm && this.eggs.length > 0) || this.held !== null || this.slips !== null || this.stick !== null || this.runners.length > 0 || this.falling.length > 0;
  }

  get left(): number {
    return this.halfway ? this.eggs.length : this.webs.length;
  }

  get treated(): number {
    return 1 - (this.eggs.length - (this.held?.out ?? 0)) / Math.max(1, this.allEggs);
  }

  /** how much is on the stick, 0 .. 1 */
  private get wound(): number {
    return (this.allWebs - this.webs.length + this.webs.reduce((sum, w) => sum + w.wound, 0)) / this.allWebs;
  }

  get onTool(): number {
    return this.halfway ? 0 : this.wound;
  }

  get state(): number {
    return (this.wound + this.treated) / 2;
  }

  down(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'stab') {
      this.stick = [x, y];
      return this.wake(x, y);
    }
    const far = (e: Egg): number => Math.hypot(e.x - x, e.y - y);
    const egg = this.eggs.filter((e) => far(e) < e.r + 15).sort((a, b) => far(a) - far(b))[0];
    if (!egg) return null;
    this.held = new Pull(egg, [x, y], egg.empty ? EMPTY : WHOLE);
    this.slips = null;
    return 'grab';
  }

  move(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'stab') return this.stick && this.wind(this.stick, x, y);
    return this.held?.to(x, y) ? this.burst(this.held.what) : null;
  }

  up(): void {
    this.stick = null;
    if (this.held) this.slips = this.held;
    this.held = null;
  }

  protected live(dt: number): CoverEvent[] {
    this.runners = this.runners.map((o) => ({ ...o, t: o.t + dt / 1.3 })).filter((o) => o.t < 1);
    this.falling = this.falling.map((f) => ({ ...f, t: f.t + dt / 0.9 })).filter((f) => f.t < 1);
    if (this.slips?.slip(dt)) this.slips = null;
    const { held } = this;
    const came = held?.come(dt);
    if (held && held.out >= 1) return [this.off(held)];
    return came ? ['slip'] : [];
  }

  // ------------------------------------------------------------ the webs

  private webAt(x: number, y: number): Web | undefined {
    const far = (w: Web): number => Math.hypot(w.x - x, w.y - y) / (w.r + 10);
    return this.webs.filter((w) => far(w) < 1).sort((a, b) => far(a) - far(b))[0];
  }

  /** Somebody lives there. Not any more. */
  private wake(x: number, y: number): CoverEvent | null {
    const web = this.webAt(x, y);
    if (!web?.home) return null;
    web.home = false;
    this.runners.push({ from: [web.x, web.y], turn: Math.atan2(web.y - 260, web.x - CX), size: 0.72, far: 210, t: 0 });
    return 'grab';
  }

  private wind(from: Pt, x: number, y: number): CoverEvent | null {
    const step = Math.hypot(x - from[0], y - from[1]);
    this.stick = [x, y];
    const web = this.webAt(x, y);
    if (!web || !step) return null;
    if (web.home) return this.wake(x, y);
    this.way += step;
    web.wound = Math.min(1, web.wound + step / WINDS);
    if (web.wound >= 1) {
      this.webs = this.webs.filter((w) => w !== web);
      this.pictures.delete(web);
      if (!this.webs.length) {
        this.stick = null;
        this.shown = new Floss(this.calm);
      }
      return 'out';
    }
    if (this.way - this.told < 24) return null;
    this.told = this.way;
    return 'work';
  }

  // ------------------------------------------------------------ the eggs

  private off({ what: egg, way }: Pull<Egg>): CoverEvent {
    this.held = null;
    this.eggs = this.eggs.filter((e) => e !== egg);
    this.falling.push({ egg, at: [egg.x + way[0], egg.y + way[1]], t: 0 });
    this.holes.push({ x: egg.x, y: egg.y, r: egg.r });
    this.goo?.spurt(egg.x, egg.y, 'gruen', 3, 0.25, 0.2);
    return 'out';
  }

  private burst(egg: Egg): CoverEvent {
    egg.empty = true;
    this.held = null;
    this.goo?.spurt(egg.x, egg.y, 'gruen', 9, 0.5, 0.5);
    for (let i = 0; i < BABIES; i++) this.runners.push({ from: [egg.x, egg.y], turn: (i / BABIES) * Math.PI * 2 + Math.random() * 0.5, size: 0.3 + Math.random() * 0.14, far: 90 + Math.random() * 130, t: -Math.random() * 0.12 });
    return 'rip';
  }

  // ------------------------------------------------------------ pictures

  drawSkin(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - this.fade;
    for (const { x, y, r } of [...this.eggs, ...this.holes]) blob(ctx, x, y, r * 2.4, r * 2.2, '#B4123A', 0.75);
    ctx.restore();
  }

  draw(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - this.fade;
    for (const h of this.holes) this.drawHole(ctx, h.x, h.y, h.r);
    for (const egg of this.eggs) {
      this.drawHole(ctx, egg.x, egg.y, egg.r);
      if (egg !== this.held?.what && egg !== this.slips?.what) this.drawEgg(ctx, egg, [egg.x, egg.y], 0);
    }
    ctx.restore();
  }

  drawOver(ctx: Ctx): void {
    const { held, slips, stick } = this;
    for (const pull of [slips, held]) if (pull) this.drawPulled(ctx, pull);
    for (const web of this.webs) this.drawWeb(ctx, web);
    if (stick) {
      ctx.save();
      ctx.shadowColor = 'rgba(30,16,40,0.45)';
      ctx.shadowBlur = px(5);
      ctx.shadowOffsetY = px(3);
      ctx.translate(...stick);
      drawFloss(ctx, 4 + 19 * Math.sqrt(this.wound), this.way / 26);
      ctx.restore();
    }
    for (const { egg, at, t } of this.falling) {
      ctx.save();
      ctx.globalAlpha *= 1 - t ** 3;
      ctx.translate(0, this.calm ? 0 : 360 * t * t - 30 * t);
      this.drawEgg(ctx, egg, at, 0);
      ctx.restore();
    }
    for (const o of this.runners) this.run(ctx, o);
  }

  private run(ctx: Ctx, { from, turn, size, far, t }: Runner): void {
    if (t < 0) return;
    const way = this.calm ? 0 : t * far;
    ctx.save();
    ctx.globalAlpha *= 1 - t ** 5;
    ctx.translate(from[0] + Math.cos(turn) * way, from[1] + Math.sin(turn) * way + (this.calm ? 0 : Math.sin(t * 13) * 5));
    ctx.rotate(turn + (this.calm ? 0 : Math.sin(t * 17) * 0.3));
    ctx.shadowColor = 'rgba(20,8,24,0.5)';
    ctx.shadowBlur = px(2.5);
    ctx.shadowOffsetY = px(2.5);
    drawSpider(ctx, t * 70, size);
    ctx.restore();
  }

  private drawHole(ctx: Ctx, x: number, y: number, r: number): void {
    ctx.fillStyle = 'rgba(255,176,166,0.75)';
    ctx.fill(ellipse(x - 0.6, y - 1.8, r * 1.16, r * 1.02));
    ctx.fillStyle = '#A3223C';
    ctx.fill(ellipse(x, y, r * 1.12, r));
    ctx.fillStyle = '#3A0412';
    ctx.fill(ellipse(x, y + 0.6, r * 0.86, r * 0.74));
  }

  /** pulled: how much it is squeezed on the way out, 0 .. 1 */
  private drawEgg(ctx: Ctx, egg: Egg, [x, y]: Pt, pulled: number): void {
    const { r, beat, empty } = egg;
    const t = this.calm ? 0 : this.clock;
    ctx.save();
    ctx.translate(x, y);
    if (empty) return this.drawSkinOf(ctx, r);
    if (pulled) {
      const a = Math.atan2(y - egg.y, x - egg.x);
      ctx.rotate(a);
      ctx.scale(1 + pulled * 0.42, 1 - pulled * 0.24);
      ctx.rotate(-a);
    } else {
      const k = 1 + Math.sin(t * 3.4 + beat) * 0.045;
      ctx.scale(k, k);
    }
    const shape = ellipse(0, 0, r * 0.94, r * 1.04, 0.2);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r * 1.1);
    g.addColorStop(0, 'rgba(255,254,240,0.98)');
    g.addColorStop(0.5, 'rgba(240,230,190,0.96)');
    g.addColorStop(1, 'rgba(172,146,92,0.98)');
    ctx.fillStyle = g;
    ctx.fill(shape);
    ctx.save();
    ctx.clip(shape);
    // you can see them. They can see you
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + beat + Math.sin(t * 1.3 + i * 2) * 0.35;
      const d = r * (0.36 + 0.12 * i);
      ctx.save();
      ctx.globalAlpha *= 0.6;
      ctx.translate(Math.cos(a) * d, Math.sin(a) * d);
      ctx.rotate(a * 2.3 + Math.sin(t * 2.2 + i) * 0.4);
      drawSpider(ctx, t * 5 + i * 2, r * 0.032);
      ctx.restore();
    }
    ctx.restore();
    // silk around it
    ctx.strokeStyle = 'rgba(255,255,255,0.6)';
    ctx.lineWidth = 0.55;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.95, r * (0.3 + i * 0.24), i * 0.95 + beat, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill(ellipse(-r * 0.36, -r * 0.5, r * 0.26, r * 0.14, -0.5));
    ctx.restore();
  }

  /** What is left when they are gone. */
  private drawSkinOf(ctx: Ctx, r: number): void {
    ctx.fillStyle = 'rgba(150,124,74,0.95)';
    ctx.fill(smoothClosed([[-r * 0.8, 1], [-r * 0.5, -r * 0.5], [-r * 0.1, -r * 0.05], [r * 0.3, -r * 0.6], [r * 0.84, 0], [r * 0.4, r * 0.62], [-r * 0.3, r * 0.6]]));
    ctx.fillStyle = 'rgba(244,234,198,0.95)';
    ctx.fill(smoothClosed([[-r * 0.72, 0], [-r * 0.46, -r * 0.5], [-r * 0.12, -r * 0.1], [r * 0.28, -r * 0.58], [r * 0.7, -r * 0.1], [r * 0.2, r * 0.3], [-r * 0.36, r * 0.36]]));
    ctx.strokeStyle = 'rgba(150,124,74,0.8)';
    ctx.lineWidth = 0.7;
    ctx.stroke(smoothOpen([[-r * 0.4, 0], [0, r * 0.14], [r * 0.4, -r * 0.1]]));
    ctx.restore();
  }

  private drawPulled(ctx: Ctx, { what: egg, way: [dx, dy], out, strain }: Pull<Egg>): void {
    const seat: Pt = [egg.x + dx, egg.y + dy];
    ctx.lineCap = 'round';
    // it holds on to her with every thread it has
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const low: Pt = [egg.x + Math.cos(a) * egg.r * 0.86, egg.y + Math.sin(a) * egg.r * 0.76];
      const high: Pt = [seat[0] + Math.cos(a) * egg.r * 0.7, seat[1] + Math.sin(a) * egg.r * 0.7];
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(0.5, 2.2 - out * 1.8);
      ctx.stroke(smoothOpen([low, [lerp(low[0], high[0], 0.5) - dy * 0.05, lerp(low[1], high[1], 0.5) + dx * 0.05 + 2], high]));
    }
    ctx.save();
    ctx.shadowColor = 'rgba(40,10,20,0.45)';
    ctx.shadowBlur = px(4);
    ctx.shadowOffsetY = px(3);
    this.drawEgg(ctx, egg, seat, Math.max(0.05, strain));
    ctx.restore();
  }

  private drawWeb(ctx: Ctx, web: Web): void {
    if (web.wound) return this.paintWeb(ctx, web);
    const { image, box } = this.pictureOf(web);
    ctx.drawImage(image, box.x, box.y, box.w, box.h);
    if (web.home) this.drawHost(ctx, web);
  }

  private drawHost(ctx: Ctx, { x, y }: Web): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(1.2 + (this.calm ? 0 : Math.sin(this.clock * 0.9 + x) * 0.12));
    drawSpider(ctx, this.calm ? 0 : Math.sin(this.clock * 2.2 + x) * 0.5, 0.72);
    ctx.restore();
  }

  private pictureOf(web: Web): { image: HTMLCanvasElement; box: Box } {
    const old = this.pictures.get(web);
    if (old) return old;
    const r = web.r * ENDS * 1.16 + 6;
    const box: Box = { x: web.x - r, y: web.y - r, w: r * 2, h: r * 2 };
    const ctx = plate(box, 3);
    this.paintWeb(ctx, web);
    const made = { image: ctx.canvas, box };
    this.pictures.set(web, made);
    return made;
  }

  /** The web as it is now: what you have wound runs to the stick. */
  private paintWeb(ctx: Ctx, web: Web): void {
    const { rings, middle, wound, fly } = web;
    const tip = this.stick && this.webAt(...this.stick) === web ? this.stick : null;
    const loose = (k: Knot): number => (wound ? smoothstep(k.goes - 0.2, k.goes, wound) : 0);
    // null: it is on the stick already
    const at = (k: Knot): Pt | null => {
      const l = loose(k);
      if (!l) return k.at;
      if (tip) return [lerp(k.at[0], tip[0], l), lerp(k.at[1], tip[1], l)];
      return l < 1 ? [k.at[0], k.at[1] + l * 10] : null;
    };
    const line = new Path2D();
    const thread = (a: Knot, b: Knot, sag: number): void => {
      const [p, q] = [at(a), at(b)];
      if (!p || !q || (loose(a) >= 1 && loose(b) >= 1)) return;
      line.moveTo(...p);
      line.quadraticCurveTo(lerp((p[0] + q[0]) / 2, web.x, sag), lerp((p[1] + q[1]) / 2, web.y, sag), ...q);
    };
    for (let i = 0; i < SPOKES; i++) {
      [middle, ...rings.map((ring) => ring[i])].reduce((a, b) => (thread(a, b, 0), b));
      for (const ring of rings.slice(0, -1)) thread(ring[i], ring[(i + 1) % SPOKES], 0.17);
    }
    blob(ctx, web.x, web.y, web.r * 0.95, web.r * 0.95, '#F2EEF8', 0.5 * (1 - wound));
    ctx.save();
    ctx.lineCap = 'round';
    ctx.translate(0.7, 1.4);
    ctx.strokeStyle = 'rgba(46,28,58,0.42)';
    ctx.lineWidth = 1.9;
    ctx.stroke(line);
    ctx.translate(-0.7, -1.4);
    ctx.strokeStyle = 'rgba(252,250,255,0.96)';
    ctx.lineWidth = 1.05;
    ctx.stroke(line);
    // dust and drops where the threads meet
    ctx.fillStyle = '#FFFFFF';
    rings.forEach((ring, j) =>
      ring.forEach((k, i) => {
        const p = at(k);
        if (p && loose(k) < 1 && (i + j) % 2) ctx.fill(circle(p[0], p[1], 0.9 + ((i * 3 + j) % 3) * 0.4));
      }),
    );
    const f = fly && at(fly);
    if (f && loose(fly) < 1) {
      ctx.translate(...f);
      drawParcel(ctx, 0.5);
    }
    ctx.restore();
  }
}
