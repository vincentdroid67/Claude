// A throat with tonsil stones and a coated tongue: what is in there, what comes out, and when she gags.

import { Beat, aimAt, drawSparks, plate, shining, type Box, type Eye, type Spark } from './closeup';
import { clamp, dist, lerp, type Pt } from './geom';
import { drawThreads } from './wax';
import { setPixelScale, type FaceGeo, type Look } from './face';
import { Film } from './teeth';
import { PopcornBag } from './popcorn';
import { COAT, DEEP_BOX, TONGUE_BOX, drawDeep, drawFront, drawSick, drawTongue, paintCoat } from './throat-art';
import { drawBreath, drawCrypt, drawFumes, drawRoll, drawStone, drawUvula, slimeColor } from './stone-art';
import { ZONE_HARD, ZONE_SOFT } from './pimples';
import type { Goo } from './goo';
import { makeRng, range, shuffle } from '../game/rng';

/** What there is to do, in this order. */
export const THROAT_STEPS = ['staebchen', 'schaber'] as const;
export type ThroatStep = (typeof THROAT_STEPS)[number];
/** Why she gags: the swab was too hard, or it touched the uvula. */
export type GagCause = 'too-hard' | 'uvula';
export type ThroatEvent = GagCause | 'plop' | 'swallow' | 'bag-gone';

/** The mouth fills the mirror. The stones and the tongue are in the part that no note may cover. */
const FRAME = { x: 22, y: 40, w: 356, h: 430 };
const WORK = { x: 70, y: 168, w: 260, h: 232 };
/** The holes in the two tonsils. */
const HOLES: Pt[] = [[130, 204], [112, 236], [133, 270], [270, 206], [289, 240], [268, 272]];
const STONES = 5;
/** The fat one sits so deep that nobody gets it out in one go. */
const FAT = 15;
/** So far beside a stone you may press. */
const REACH = 26;
/** Share of a small stone that comes out in a second in the green. The bigger the slower. */
const RATE = 0.85;
const [SMALL, BIG] = [9, 11];
/** So long in the red, and she gags. */
const TOO_LONG = 0.35;
/** The uvula hangs here. Touch it and she gags. */
export const UVULA: Pt = [200, 212];
const TOUCHY = { x: 15, top: 150, bottom: 236 };
/** So long she gags, and so long after that nobody can press. */
const GAG = 1.2;
const SCRAPER = 23;
/** So little left that the rest goes by itself. */
const ENOUGH = 0.07;
const WORTH = { stones: 0.6, coat: 0.4 };
const FALLS = 1.1;

export interface Stone {
  x: number;
  y: number;
  r: number;
  seed: number;
  /** 0 deep in its hole .. 1 out */
  out: number;
  gone: boolean;
}

interface Falling {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  life: number;
  /** a stone, or so much slime from the scraper */
  what: Stone | number;
}

/** However fast the swab goes across, it does not get past it. */
function touchesUvula(a: Pt, b: Pt): boolean {
  const steps = Math.ceil(dist(a, b) / TOUCHY.x) + 1;
  return Array.from({ length: steps }, (_, i) => (i + 1) / steps).some((k) => {
    const y = lerp(a[1], b[1], k);
    return Math.abs(lerp(a[0], b[0], k) - UVULA[0]) < TOUCHY.x && y > TOUCHY.top && y < TOUCHY.bottom;
  });
}

export class Throat {
  /** 0 the whole face .. 1 the mouth fills the mirror */
  view = 0;
  /** held up at the end, with everything that was in there */
  bag: PopcornBag | null = null;
  readonly stones: Stone[];
  /** 0 .. 1, like at a pimple */
  pressure = 0;
  /** what the scraper has on it: 0 nothing .. 1 all that was on the tongue */
  slime = 0;
  private goal = 0;
  private wait = 0;
  private film: Film;
  /** the stone under the swab, and the one that sticks to it */
  private active: Stone | null = null;
  private load: Stone | null = null;
  private eaten = new Set<Stone>();
  private hand: Pt | null = null;
  private red = 0;
  /** seconds she still gags */
  private gagging = 0;
  /** the uvula swings: how far, and how fast */
  private sway: Pt = [0, 0];
  private news: ThroatEvent[] = [];
  private falling: Falling[] = [];
  private sparks: Spark[] = [];
  private clock = 0;
  private beat = new Beat();
  /** everything that never changes, painted once */
  private cache: { key: string; deep: HTMLCanvasElement; sick: HTMLCanvasElement; tongue: HTMLCanvasElement; front: HTMLCanvasElement } | null = null;
  /** how sore it looks: 1 .. 0, goes down with every stone */
  private sore = 1;

  constructor(
    private look: Look,
    private goo: Goo | null,
    private calm: boolean,
  ) {
    const r = makeRng((look.seed ^ 0x7a05) >>> 0);
    this.stones = shuffle(r, HOLES)
      .slice(0, STONES)
      .map(([x, y], i) => ({ x: x + range(r, -3, 3), y: y + range(r, -4, 4), r: i ? range(r, SMALL, BIG) : FAT, seed: Math.floor(r() * 1e6), out: 0, gone: false }));
    this.film = new Film(COAT, TONGUE_BOX).paint((c) => paintCoat(c, r));
  }

  // ------------------------------------------------------------ what is left

  get stonesLeft(): number {
    return this.stones.filter((s) => !s.gone).length;
  }

  /** the coat on the tongue: 1 thick .. 0 clean */
  get coat(): number {
    return this.film.left;
  }

  /** What to do next, null when everything is clean. */
  get step(): ThroatStep | null {
    return this.stonesLeft ? 'staebchen' : this.coat ? 'schaber' : null;
  }

  /** 0 as she came .. 1 clean */
  get state(): number {
    return WORTH.stones * (1 - this.stonesLeft / STONES) + WORTH.coat * (1 - this.coat);
  }

  // ------------------------------------------------------------ hands in the throat

  /** The mouth comes close, or the face comes back. */
  openTo(goal: 0 | 1): void {
    this.goal = goal;
    // the face moves closer first, then the picture changes
    this.wait = goal && !this.calm ? 0.25 : 0;
    if (!goal) this.letGo();
  }

  get turning(): boolean {
    return this.view !== this.goal;
  }

  /** A stone sticks to the swab. */
  get holds(): boolean {
    return this.load !== null;
  }

  get gags(): boolean {
    return this.gagging > 0;
  }

  /** The swab pushes a stone out. */
  get presses(): boolean {
    return this.active !== null;
  }

  /** The swab is here now. Returns true when it presses on a stone. */
  press(x: number, y: number): boolean {
    const from = this.hand ?? [x, y];
    this.hand = [x, y];
    this.active = null;
    if (this.gags) return false;
    if (touchesUvula(from, this.hand)) {
      this.sway = [from[0] < UVULA[0] ? 9 : -9, 0];
      this.retch('uvula');
      return false;
    }
    if (this.load) return false;
    let best = REACH;
    for (const s of this.stones) {
      const d = Math.hypot(s.x - x, s.y - y);
      if (s.gone || d >= best) continue;
      best = d;
      this.active = s;
    }
    return this.active !== null;
  }

  /** What sticks to the tool falls into the bag. */
  letGo(): void {
    const { hand, load, slime } = this;
    for (const what of [load, slime]) if (hand && what) this.falling.push({ x: hand[0], y: hand[1], vx: (Math.random() - 0.5) * 70, vy: -110, turn: 0, spin: (Math.random() - 0.5) * 7, life: 0, what });
    this.load = this.active = this.hand = null;
    this.slime = 0;
  }

  /** Returns how much came off the tongue, null beside it. */
  scrape(ax: number, ay: number, x: number, y: number): number | null {
    const { film } = this;
    this.hand = [x, y];
    const box = TONGUE_BOX;
    if (x < box.x - 16 || x > box.x + box.w + 16 || y < box.y - 16 || y > box.y + box.h + 16) return null;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 7));
    let got = 0;
    for (let i = 1; i <= steps; i++) got += film.rub(lerp(ax, x, i / steps), lerp(ay, y, i / steps), SCRAPER, 0.34);
    this.slime = Math.min(1, this.slime + got);
    if (film.left && film.left < ENOUGH) film.clear();
    if (got && !film.left) this.bag = new PopcornBag(this.stones.filter((s) => !this.eaten.has(s)), this.calm);
    return got;
  }

  /** Everything in there pulls together, and what was on the swab is gone. */
  private retch(why: GagCause): void {
    this.gagging = GAG;
    this.pressure = this.red = 0;
    this.active = null;
    this.news.push(why);
    this.goo?.spurt(UVULA[0], 300, 'spucke', 9, 1.2, 1, 3);
    if (!this.load) return;
    this.eaten.add(this.load);
    this.load = null;
    this.news.push('swallow');
  }

  // ------------------------------------------------------------ time

  get busy(): boolean {
    if (this.turning || this.bag || this.falling.length || this.sparks.length || this.gags) return true;
    return this.view > 0 && (this.hand !== null || this.pressure > 0 || this.sore > this.stonesLeft / STONES || Math.hypot(...this.sway) > 0.1 || this.fading || this.beat.due);
  }

  /** The last bit of the coat goes by itself. */
  private fading = false;

  private get fuming(): boolean {
    return this.step !== null;
  }

  /** You see on the whole face what she breathes out. */
  get smelly(): boolean {
    return this.fuming && !this.view;
  }

  update(dt: number): ThroatEvent[] {
    this.clock += dt;
    if (this.wait > 0) this.wait -= dt;
    else if (this.turning) this.view = clamp(this.view + Math.sign(this.goal - this.view) * (dt / 0.34), 0, 1);
    this.fading = this.film.update(dt);
    this.gagging = Math.max(0, this.gagging - dt);
    this.swing(dt);
    this.squeeze(dt);
    this.sore = Math.max(this.stonesLeft / STONES, this.sore - dt * 0.5);
    for (const f of this.falling) {
      f.life += dt;
      f.vy += 900 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.turn += f.spin * dt;
    }
    this.falling = this.falling.filter((f) => f.life < FALLS);
    this.sparks = shining(this.sparks, this.clock);
    this.beat.update(dt, this.fuming && !this.calm);
    this.bag?.update(dt);
    if (this.bag?.done) {
      this.bag = null;
      this.news.push('bag-gone');
    }
    return this.news.splice(0);
  }

  /** The same pressure as at a pimple: fast to the green, slowly through it. */
  private squeeze(dt: number): void {
    const { active: s, pressure: p } = this;
    if (!s) {
      this.pressure = Math.max(0, p - dt * 1.6);
      this.red = 0;
      return;
    }
    this.pressure = Math.min(1, p + dt * (p < ZONE_SOFT ? 0.65 : p < ZONE_HARD ? 0.22 : 0.5));
    if (this.pressure < ZONE_SOFT) return;
    s.out = Math.min(1, s.out + dt * RATE * (SMALL / s.r) ** 1.5);
    if (s.out === 1) return this.plop(s);
    this.red = this.pressure > ZONE_HARD ? this.red + dt : 0;
    if (this.red > TOO_LONG) this.retch('too-hard');
  }

  private plop(s: Stone): void {
    s.gone = true;
    this.load = s;
    this.active = null;
    this.pressure = this.red = 0;
    this.news.push('plop');
    // not much: you still have to see the others
    this.goo?.spurt(s.x, s.y, 'pus', 2, 0.3, 1);
  }

  private swing(dt: number): void {
    const [x, v] = this.sway;
    if (!x && !v) return;
    const speed = (v - x * 190 * dt) * Math.exp(-dt * 3.2);
    const at = x + speed * dt;
    this.sway = Math.abs(at) + Math.abs(speed) < 0.2 ? [0, 0] : [at, speed];
  }

  sparkle(): void {
    const at: Pt[] = [[128, 228], [272, 236], [168, 352], [232, 372], [200, 318]];
    this.sparks = at.map(([x, y], i) => ({ x, y, at: this.clock + i * 0.13, size: 13 + (i % 3) * 5 }));
  }

  // ------------------------------------------------------------ pictures

  /** The camera of this picture, for a mirror of this size. */
  camera(w: number, h: number): Eye {
    return aimAt(FRAME, WORK, w, h);
  }

  private build(w: number, h: number, dpr: number): void {
    const { x, y, s } = this.camera(w, h);
    setPixelScale(s * dpr);
    const make = (box: Box, draw: (ctx: CanvasRenderingContext2D) => void) => {
      const ctx = plate(box, s * dpr);
      draw(ctx);
      return ctx.canvas;
    };
    this.cache = {
      key: `${w} ${h} ${dpr}`,
      deep: make(DEEP_BOX, drawDeep),
      sick: make(DEEP_BOX, drawSick),
      tongue: make(TONGUE_BOX, drawTongue),
      front: make({ x: x - w / s / 2, y: y - h / s / 2, w: w / s, h: h / s }, (ctx) => drawFront(ctx, this.look)),
    };
  }

  /** How far everything is pulled together: 0 .. 1 */
  private get choke(): number {
    if (!this.gags) return 0;
    const t = 1 - this.gagging / GAG;
    // once and softly, or three times and hard
    return this.calm ? Math.sin(t * Math.PI) * 0.5 : Math.abs(Math.sin(t * Math.PI * 3)) * (1 - t * 0.55);
  }

  /** The whole picture, in css pixels. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number): void {
    this.beat.due = false;
    if (this.cache?.key !== `${w} ${h} ${dpr}`) this.build(w, h, dpr);
    const { deep, sick, front } = this.cache!;
    const { x, y, s } = this.camera(w, h);
    const lay = (c: HTMLCanvasElement, b: Box) => ctx.drawImage(c, b.x, b.y, b.w, b.h);
    const k = this.choke;
    ctx.save();
    ctx.globalAlpha = this.view;
    ctx.translate(w / 2, h / 2);
    ctx.scale(s, s);
    ctx.translate(-x, -y);
    setPixelScale(s * dpr);
    // the throat closes
    ctx.save();
    ctx.translate(200, 232);
    ctx.scale(1 - 0.27 * k, 1 - 0.13 * k);
    ctx.translate(-200, -232);
    lay(deep, DEEP_BOX);
    ctx.globalAlpha = this.view * this.sore;
    if (this.sore) lay(sick, DEEP_BOX);
    ctx.globalAlpha = this.view;
    for (const st of this.stones) this.drawStone(ctx, st);
    drawUvula(ctx, this.sway[0], k, this.sore);
    ctx.restore();
    this.drawTongue(ctx, k);
    if (this.fuming) drawFumes(ctx, this.calm ? 1 : this.clock, 0.4 + 0.6 * (1 - this.state));
    lay(front, { x: x - w / s / 2, y: y - h / s / 2, w: w / s, h: h / s });
    this.drawHand(ctx);
    for (const f of this.falling) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(this.calm ? 0 : f.turn);
      if (typeof f.what === 'number') drawRoll(ctx, f.what);
      else drawStone(ctx, f.what.r, f.what.seed);
      ctx.restore();
    }
    drawSparks(ctx, this.sparks, this.clock);
    ctx.restore();
  }

  /** In its hole. The harder you press the further it looks out. */
  private drawStone(ctx: CanvasRenderingContext2D, s: Stone): void {
    const press = s === this.active ? this.pressure : 0;
    drawCrypt(ctx, s, press, this.sore);
    if (s.gone) return;
    const far = s.out + press * 0.12;
    ctx.save();
    ctx.translate(s.x, s.y + far * 2.5);
    ctx.scale(0.72 + far * 0.38, 0.72 + far * 0.38);
    drawStone(ctx, s.r, s.seed);
    ctx.restore();
  }

  private drawTongue(ctx: CanvasRenderingContext2D, k: number): void {
    const { x, y, w, h } = TONGUE_BOX;
    ctx.save();
    ctx.translate(200, 420 - 6 * k);
    ctx.scale(1 - 0.06 * k, 1 + 0.42 * k);
    ctx.translate(-200, -420);
    ctx.drawImage(this.cache!.tongue, x, y, w, h);
    this.film.draw(ctx);
    ctx.restore();
  }

  /** What sticks to the tool. */
  private drawHand(ctx: CanvasRenderingContext2D): void {
    const { hand, load, slime } = this;
    if (!hand) return;
    if (load) {
      // at the far end of the cotton, else you would not see it
      const far = 15 + load.r;
      const at: Pt = [hand[0] - far * 0.58, hand[1] - far * 0.81];
      const way = dist(at, [load.x, load.y]);
      if (way < 90) drawThreads(ctx, [load.x, load.y], at, load.r, 0, clamp(way / 90, 0, 1), slimeColor);
      ctx.save();
      ctx.translate(...at);
      drawStone(ctx, load.r, load.seed);
      ctx.restore();
    }
    if (!slime) return;
    ctx.save();
    ctx.translate(...hand);
    drawRoll(ctx, slime);
    ctx.restore();
  }

  /** On the whole face: what she breathes out is green. */
  drawSmall(ctx: CanvasRenderingContext2D, g: FaceGeo, clock = 0): void {
    if (this.fuming) drawBreath(ctx, g.lips.y, this.calm ? 0 : clock);
  }
}
