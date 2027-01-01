// A belly button, so close that it fills the whole mirror: fluff, gunk, and a stone right at the bottom.

import { Beat, aimAt, drawSparks, ease, plate, shining, type Box, type Eye, type Spark } from './closeup';
import { clamp, ellipse, lerp, type Pt } from './geom';
import { setPixelScale, type Look } from './face';
import { Film } from './teeth';
import { DeepStone, type StoneEvent } from './deep-stone';
import { Stuffing, type FluffEvent, type Load } from './fluff';
import type { Find } from './fluff-art';
import { GUNK, GUNK_BOX, HOOD_BOX, NAVEL, drawBelly, drawHood, paintGunk } from './navel-art';
import { RingBox, coalSize, drawCoal } from './ring-box';
import { drawStink } from './foot-dirt';
import type { Goo } from './goo';
import { makeRng } from '../game/rng';

export { NAVEL } from './navel-art';
export { FINDS, type Find } from './fluff-art';

/** What there is to do, in this order. */
export const NAVEL_STEPS = ['zange', 'staebchen', 'haken'] as const;
export type NavelStep = (typeof NAVEL_STEPS)[number];
export type NavelEvent = FluffEvent | StoneEvent | 'tickle' | 'box-gone';

const FRAME: Box = { x: 30, y: 32, w: 340, h: 440 };
/** No note may cover this. */
const WORK: Box = { x: 92, y: 148, w: 216, h: 220 };
/** So much more of the belly is painted than you see: it shakes when she laughs. */
const MORE = 14;
const SWAB = 17;
/** So little left that the rest goes by itself. */
const ENOUGH = 0.07;
/** After so many units with the swab she has to laugh, and for so many seconds. */
const TICKLE = 620;
const LAUGH = 0.9;
/** So long the belly wobbles when something comes out. */
const WOBBLE = 0.7;
const WORTH: Record<NavelStep, number> = { zange: 0.35, staebchen: 0.25, haken: 0.4 };
const FALLS = 1.1;
/** What falls out while the stone gets loose. */
const CRUMB = ['#1B1012', '#6B3D14', '#B98A3E'];

interface Falling {
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  spin: number;
  life: number;
  /** a crumb of this colour, or something bigger */
  what: Load | 'stone' | 'heap' | { crumb: string };
}

export class Navel {
  /** 0 her face .. 1 her belly fills the mirror */
  view = 0;
  /** held up at the end, with the stone in it */
  box: RingBox | null = null;
  private goal = 0;
  private fluff: Stuffing;
  private film: Film;
  private stone: DeepStone;
  /** the stone hangs on the hook: here */
  private hooked: Pt | null = null;
  /** how far the swab went since she laughed */
  private rubbed = 0;
  /** seconds she still laughs, and the belly still wobbles */
  private laugh = 0;
  private wobble = 0;
  private fading = false;
  private falling: Falling[] = [];
  private sparks: Spark[] = [];
  private news: NavelEvent[] = [];
  private clock = 0;
  private beat = new Beat();
  /** everything that never changes, painted once */
  private cache: { key: string; belly: HTMLCanvasElement; hood: HTMLCanvasElement } | null = null;

  constructor(
    private look: Look,
    private goo: Goo | null,
    private calm: boolean,
  ) {
    const seed = (look.seed ^ 0xbe77) >>> 0;
    this.fluff = new Stuffing(seed, look.top);
    this.film = new Film(GUNK, GUNK_BOX).paint((c) => paintGunk(c, makeRng(seed)));
    this.stone = new DeepStone(seed);
  }

  // ------------------------------------------------------------ what is left

  get fluffLeft(): number {
    return this.fluff.left;
  }

  /** 0 .. 1: so much of the last thread is out */
  get yarn(): number {
    return this.fluff.yarn;
  }

  /** Only the thread is left of the fluff. */
  get isThread(): boolean {
    return this.fluff.isThread;
  }

  /** 1 all of it .. 0 clean */
  get gunk(): number {
    return this.film.left;
  }

  get loose(): number {
    return this.stone.loose;
  }

  get stoneOut(): number {
    return this.stone.out;
  }

  /** What to do next, null when it is empty. */
  get step(): NavelStep | null {
    return this.fluffLeft ? 'zange' : this.gunk ? 'staebchen' : this.stone.gone ? null : 'haken';
  }

  /** 0 as she came .. 1 empty */
  get state(): number {
    const { left, total, yarn, isThread } = this.fluff;
    return WORTH.zange * ((total - left + (isThread ? yarn : 0)) / total) + WORTH.staebchen * (1 - this.gunk) + (this.stone.gone ? WORTH.haken : 0);
  }

  // ------------------------------------------------------------ hands at the belly

  /** The mirror goes down to her belly, or back up to her face. */
  openTo(goal: 0 | 1): void {
    this.goal = goal;
    if (!goal) this.letGo();
  }

  get turning(): boolean {
    return this.view !== this.goal;
  }

  /** Something hangs on the tool. */
  get holds(): boolean {
    return this.fluff.load !== null || this.hooked !== null;
  }

  /** What is in the fluff between the tweezers. */
  get find(): Find | null {
    const { load } = this.fluff;
    return load && load !== 'sweater' ? load.find : null;
  }

  get laughs(): boolean {
    return this.laugh > 0;
  }

  /** The tweezers close here. Returns whether something is between them. */
  grab(x: number, y: number): boolean {
    return !this.box && this.fluff.grab(x, y);
  }

  pull(x: number, y: number): void {
    const ev = this.fluff.pull(x, y);
    if (!ev) return;
    this.news.push(ev);
    this.wobble = WOBBLE;
  }

  /** The swab goes from a to b. Returns how much gunk came off, null when there is nothing for it. */
  rub(ax: number, ay: number, x: number, y: number): number | null {
    const { film } = this;
    const { x: bx, y: by, w, h } = GUNK_BOX;
    if (this.step !== 'staebchen' || x < bx || x > bx + w || y < by || y > by + h) return null;
    const way = Math.hypot(x - ax, y - ay);
    const steps = Math.max(1, Math.ceil(way / 6));
    let got = 0;
    for (let i = 1; i <= steps; i++) got += film.rub(lerp(ax, x, i / steps), lerp(ay, y, i / steps), SWAB, 0.3);
    if (film.left && film.left < ENOUGH) film.clear();
    this.rubbed += way;
    if (this.rubbed > TICKLE) {
      this.rubbed = 0;
      this.laugh = LAUGH;
      this.news.push('tickle');
    }
    return got;
  }

  /** The hook is here now. Returns whether it has got the stone. */
  pry(x: number, y: number): boolean {
    const { stone } = this;
    if (this.hooked) {
      this.hooked = [x, y];
      return true;
    }
    if (this.step !== 'haken' || (!stone.held && !stone.grab(x, y))) return false;
    const ev = stone.move(x, y);
    if (!ev) return true;
    this.news.push(ev);
    if (ev === 'plop') this.plop([x, y]);
    else this.crumble();
    return true;
  }

  private plop(at: Pt): void {
    this.hooked = at;
    this.wobble = WOBBLE;
    // it was dammed up behind it. Not too much: you want to see how clean it is
    this.goo?.spurt(NAVEL[0], NAVEL[1], 'pus', 8, 0.9, 0.5, 4);
  }

  private crumble(): void {
    for (let i = 0; i < 5; i++) this.drop({ crumb: CRUMB[i % CRUMB.length] }, [NAVEL[0] + (Math.random() - 0.5) * 56, NAVEL[1] + 6 + Math.random() * 30]);
  }

  private drop(what: Falling['what'], [x, y]: Pt): void {
    const heap = what === 'heap';
    const [vx, vy, spin] = heap ? [0, -60, 0] : [(Math.random() - 0.5) * 90, -80 - Math.random() * 70, (Math.random() - 0.5) * 6];
    this.falling.push({ x, y, vx, vy, turn: 0, spin, life: 0, what });
  }

  /** What hangs on the tool falls down. The stone gets a box: she wants to see it. */
  letGo(): void {
    const down = this.fluff.letGo();
    if (down) this.drop(down.what, down.from);
    if (down?.what === 'sweater') this.drop('heap', [0, 0]);
    this.stone.letGo();
    const { hooked } = this;
    this.hooked = null;
    if (!hooked) return;
    if (this.goal) this.box = new RingBox(this.stone.seed, this.calm);
    else this.drop('stone', hooked);
  }

  // ------------------------------------------------------------ time

  /** It steams out of there. */
  private get fuming(): boolean {
    return this.step !== null && this.view > 0;
  }

  get busy(): boolean {
    if (this.turning || this.box || this.falling.length || this.sparks.length || this.fading || this.fluff.busy || this.stone.busy || this.holds || this.beat.due) return true;
    return !this.calm && (this.laugh > 0 || this.wobble > 0);
  }

  update(dt: number): NavelEvent[] {
    this.clock += dt;
    if (this.turning) this.view = this.calm ? this.goal : clamp(this.view + Math.sign(this.goal - this.view) * (dt / 0.45), 0, 1);
    this.fading = this.film.update(dt);
    this.laugh = Math.max(0, this.laugh - dt);
    this.wobble = Math.max(0, this.wobble - dt);
    this.fluff.update(dt);
    this.stone.update(dt);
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
    this.box?.update(dt);
    if (this.box?.done) {
      this.box = null;
      this.news.push('box-gone');
    }
    return this.news.splice(0);
  }

  sparkle(): void {
    const at: Pt[] = [[150, 200], [252, 214], [146, 296], [246, 306], [200, 250]];
    this.sparks = at.map(([x, y], i) => ({ x, y, at: this.clock + i * 0.13, size: 14 + (i % 3) * 6 }));
  }

  // ------------------------------------------------------------ pictures

  camera(w: number, h: number): Eye {
    return aimAt(FRAME, WORK, w, h);
  }

  /** All of the belly that can be seen in this mirror. */
  private shown(w: number, h: number): Box {
    const { x, y, s } = this.camera(w, h);
    return { x: x - w / s / 2 - MORE, y: y - h / s / 2 - MORE, w: w / s + MORE * 2, h: h / s + MORE * 2 };
  }

  private build(w: number, h: number, dpr: number): void {
    const q = this.camera(w, h).s * dpr;
    setPixelScale(q);
    const belly = plate(this.shown(w, h), q);
    drawBelly(belly, this.look, this.shown(w, h));
    const hood = plate(HOOD_BOX, q);
    drawHood(hood, this.look);
    this.fluff.forget();
    this.cache = { key: `${w} ${h} ${dpr}`, belly: belly.canvas, hood: hood.canvas };
  }

  /** The whole picture, in css pixels. It comes up from below. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number): void {
    this.beat.due = false;
    if (this.cache?.key !== `${w} ${h} ${dpr}`) this.build(w, h, dpr);
    const { belly, hood } = this.cache!;
    const { x, y, s } = this.camera(w, h);
    const lay = (c: HTMLCanvasElement, b: Box) => ctx.drawImage(c, b.x, b.y, b.w, b.h);
    ctx.save();
    ctx.translate(w / 2, h / 2 + (1 - ease(this.view)) * (h + MORE * s));
    ctx.scale(s, s);
    ctx.translate(-x, -y);
    setPixelScale(s * dpr);
    ctx.save();
    this.shake(ctx);
    lay(belly, this.shown(w, h));
    const { stone } = this;
    const deep = stone.out < 0.3;
    if (deep) stone.draw(ctx);
    this.film.draw(ctx);
    lay(hood, HOOD_BOX);
    if (!deep) stone.draw(ctx);
    this.fluff.draw(ctx, s * dpr);
    if (this.step) for (const [dx, tall, k] of [[-20, 74, 0], [4, 92, 2], [25, 66, 4]]) drawStink(ctx, NAVEL[0] + dx, NAVEL[1] - 32, tall, (this.calm ? 0 : this.clock) + k, 0.42);
    ctx.restore();
    this.drawHand(ctx, s * dpr);
    for (const f of this.falling) this.drawFalling(ctx, f, s * dpr);
    drawSparks(ctx, this.sparks, this.clock);
    ctx.restore();
  }

  /** She laughs, the stone pulls at her, or something just came out. */
  private shake(ctx: CanvasRenderingContext2D): void {
    if (this.calm) return;
    const [x, y] = NAVEL;
    const laugh = this.laugh / LAUGH;
    const wobble = this.wobble / WOBBLE;
    const grow = 1 + 0.05 * this.stone.out * (this.stone.gone ? 0 : 1) + 0.035 * wobble ** 2 * Math.sin(this.clock * 34);
    ctx.translate(Math.sin(this.clock * 29) * 2 * laugh, -Math.abs(Math.sin(this.clock * 17)) * 5 * laugh);
    ctx.translate(x, y);
    ctx.scale(grow, grow);
    ctx.translate(-x, -y);
  }

  /** What hangs on the tool. It lies beside the tip, else you would not see it. */
  private drawHand(ctx: CanvasRenderingContext2D, q: number): void {
    const { load, hand } = this.fluff;
    ctx.save();
    if (load) {
      const [dx, dy] = load === 'sweater' ? [-12, 2] : [load.r * -0.55, load.r * -0.6];
      ctx.translate(hand[0] + dx, hand[1] + dy);
      this.fluff.drawLoad(ctx, load, q);
    } else if (this.hooked) {
      const r = coalSize(1);
      ctx.translate(this.hooked[0] - r * 0.6, this.hooked[1] - r * 0.72);
      drawCoal(ctx, r, this.stone.seed);
    }
    ctx.restore();
  }

  private drawFalling(ctx: CanvasRenderingContext2D, f: Falling, q: number): void {
    const { what } = f;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(this.calm ? 0 : f.turn);
    if (what === 'stone') drawCoal(ctx, coalSize(1), this.stone.seed);
    else if (what === 'heap') this.fluff.drawHeap(ctx);
    else if (what === 'sweater' || 'find' in what) this.fluff.drawLoad(ctx, what, q);
    else {
      ctx.fillStyle = what.crumb;
      ctx.fill(ellipse(0, 0, 3.4, 2.5));
    }
    ctx.restore();
  }
}
