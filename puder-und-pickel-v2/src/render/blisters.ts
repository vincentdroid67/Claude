// New shoes, far too small: three bags full of water under the skin of her sole. Prick them, let them run out, pull off the wet skin.

import { drawBag, drawDeadSkin, drawRaw, drawStreams, type Stream } from './blister-art';
import { clamp, dist, type Pt } from './geom';
import type { Goo, GooKind } from './goo';
import { Peel } from './peel';
import { makeRng, range } from '../game/rng';

/** In the arch of the foot, there is no hard skin. The last one is full of blood. */
const SPOTS: readonly { x: number; y: number; r: number; kind: GooKind }[] = [
  { x: 201, y: 327, r: 36, kind: 'wasser' },
  { x: 249, y: 268, r: 20, kind: 'wasser' },
  { x: 159, y: 267, r: 17, kind: 'blood' },
];

/** So much runs out of one hole in a second (share of a bag of the size NORMAL), of every further hole, and how much faster under a finger. */
const [FLOW, MORE, PRESSED] = [0.42, 0.32, 1.7];
const NORMAL = 30;
/** With so little water left it is empty. */
const EMPTY = 0.04;
/** Two holes are at least so far apart. */
const APART = 6;
/** With so little skin left the rest lets go by itself. */
const LETS_GO = 0.9;
/** So far beside a blister you may touch. */
const REACH = 14;
/** seconds until the raw skin is healed, until the water on the skin is dry, and between two squirts */
const [HEALS, DRIES, PULSE] = [2.8, 1.6, 0.11];

export interface Bag {
  readonly x: number;
  readonly y: number;
  readonly r: number;
  /** what is in it */
  readonly kind: GooKind;
  readonly seed: number;
  readonly outline: readonly Pt[];
  readonly peel: Peel;
  /** 1 full .. 0 empty */
  water: number;
  holes: Pt[];
  /** it wobbles like jelly when you touch it: 1 .. 0 */
  wobble: number;
  /** the skin is gone */
  off: boolean;
  /** 1 raw .. 0 healed */
  raw: number;
}

/** Never quite round. */
function outlineOf(x: number, y: number, r: number, seed: number): Pt[] {
  return Array.from({ length: 30 }, (_, i): Pt => {
    const a = (i / 30) * Math.PI * 2;
    const d = r * (1 + 0.045 * Math.sin(a * 3 + seed) + 0.03 * Math.sin(a * 5 + seed * 2));
    return [x + Math.cos(a) * d * 1.05, y + Math.sin(a) * d * 0.95];
  });
}

export class Blisters {
  readonly bags: readonly Bag[];
  private streams: Stream[] = [];
  private falling: { bag: Bag; t: number }[] = [];
  private held: Bag | null = null;
  /** the finger lies on this one while it runs out */
  private pressed: Bag | null = null;
  private clock = 0;
  private wait = 0;

  constructor(
    seed: number,
    private goo: Goo | null,
    private calm: boolean,
  ) {
    const r = makeRng(seed ^ 0xb1a5);
    this.bags = SPOTS.map((s) => {
      const [x, y, own] = [s.x + range(r, -3, 3), s.y + range(r, -3, 3), range(r, 0, 9)];
      const outline = outlineOf(x, y, s.r, own);
      return { ...s, x, y, seed: own, outline, peel: new Peel(outline, 1.35, 0.5), water: 1, holes: [], wobble: 0, off: false, raw: 1 };
    });
  }

  // ------------------------------------------------------------ for the game

  /** How many still have to come off. */
  get left(): number {
    return this.bags.filter((b) => !b.off).length;
  }

  /** How many are still closed. */
  get full(): number {
    return this.bags.filter((b) => !b.holes.length).length;
  }

  /** One has run out, and its skin is still there. */
  get empty(): boolean {
    return this.bags.some((b) => !b.off && !b.water);
  }

  /** One is running out right now. */
  get leaks(): boolean {
    return this.bags.some((b) => b.holes.length > 0 && b.water > 0);
  }

  /** How far all of it is, 0 .. 1. */
  get state(): number {
    return this.bags.reduce((sum, b) => sum + (b.off ? 1 : (1 - b.water) * 0.4 + b.peel.share * 0.5), 0) / this.bags.length;
  }

  /** The blister under the finger. */
  at(x: number, y: number): Bag | null {
    const near = (b: Bag): number => dist([b.x, b.y], [x, y]) - b.r;
    const hit = this.bags.filter((b) => !b.off && near(b) < REACH).sort((a, b) => near(a) - near(b));
    return hit[0] ?? null;
  }

  get holds(): boolean {
    return this.held !== null;
  }

  get busy(): boolean {
    return this.streams.length > 0 || this.falling.length > 0 || this.bags.some((b) => b.wobble > 0 || (b.off ? b.raw > 0 : b.holes.length > 0 && b.water > 0));
  }

  // ------------------------------------------------------------ hands

  /** The needle goes in. Returns false when there is no water under it, or a hole already. */
  prick(x: number, y: number): boolean {
    const bag = this.at(x, y);
    if (!bag || !bag.water) return false;
    // beside it the needle slips onto the blister
    const far = dist([bag.x, bag.y], [x, y]);
    const k = Math.min(1, (bag.r * 0.72) / Math.max(1, far));
    const hole: Pt = [bag.x + (x - bag.x) * k, bag.y + (y - bag.y) * k];
    this.pressed = bag;
    if (bag.holes.some((o) => dist(o, hole) < APART)) return false;
    bag.holes = [...bag.holes, hole];
    bag.wobble = 1;
    this.streams = [...this.streams, { at: hole, kind: bag.kind, len: 0, max: 30 + bag.r * 1.6, w: 1.5 + bag.r * 0.05, left: 1, seed: bag.seed + bag.holes.length, bag }];
    this.goo?.spurt(...hole, bag.kind, 5 + Math.round(bag.r / 4), 0.5, 0.35, 1.3);
    return true;
  }

  /** Is there an empty bag under the finger? Then you have its skin between your fingers now. */
  grab(x: number, y: number): boolean {
    const bag = this.at(x, y);
    if (!bag || bag.water) return false;
    this.held = bag;
    bag.peel.grab(x, y);
    return true;
  }

  /** 'slip': it comes loose. 'off': the skin is off. */
  pull(x: number, y: number): 'slip' | 'off' | null {
    const { held } = this;
    if (!held || !held.peel.pull(x, y)) return null;
    if (held.peel.share < LETS_GO) return 'slip';
    held.off = true;
    held.peel.release();
    this.held = null;
    this.falling = [...this.falling, { bag: held, t: 0 }];
    return 'off';
  }

  /** The finger is up. */
  letGo(): void {
    this.held?.peel.release();
    this.held = this.pressed = null;
  }

  // ------------------------------------------------------------ time

  /** Returns true when one has just run out. */
  update(dt: number): boolean {
    this.clock += dt;
    this.wait -= dt;
    const squirt = this.wait <= 0;
    if (squirt) this.wait = PULSE;
    let empty = false;
    for (const b of this.bags) {
      b.wobble = this.calm ? 0 : Math.max(0, b.wobble - dt * 1.4);
      if (b.off) b.raw = Math.max(0, b.raw - dt / HEALS);
      else if (b.holes.length && b.water) empty = this.drain(b, dt, squirt) || empty;
    }
    this.streams = this.streams.map((s) => ({ ...s, len: Math.min(s.max, s.len + dt * (14 + s.max * 0.9)), left: s.bag.water ? 1 : s.left - dt / DRIES })).filter((s) => s.left > 0);
    this.falling = this.falling.map((f) => ({ ...f, t: f.t + dt / 0.95 })).filter((f) => f.t < 1);
    return empty;
  }

  /** It runs out. Returns true with the last drop. */
  private drain(b: Bag, dt: number, squirt: boolean): boolean {
    const press = this.pressed === b;
    const flow = (FLOW + (b.holes.length - 1) * MORE) * (press ? PRESSED : 1) * (NORMAL / b.r);
    b.water = Math.max(0, b.water - flow * dt);
    if (press) b.wobble = Math.max(b.wobble, 0.35);
    if (b.water < EMPTY) {
      b.water = 0;
      return true;
    }
    if (squirt) for (const hole of b.holes) this.goo?.spurt(...hole, b.kind, 1, 0.1 + 0.5 * b.water, press ? 0.24 : 0.14, 1.1);
    return false;
  }

  // ------------------------------------------------------------ pictures

  /** What sits on the skin. `skin`: the color of the sole. */
  draw(ctx: CanvasRenderingContext2D, skin: string): void {
    for (const b of this.bags) {
      if (b.off ? b.raw > 0 : b.peel.share > 0) drawRaw(ctx, b, b.off ? b.raw : 1);
      if (!b.off) b.peel.stuck(ctx, () => drawBag(ctx, b, skin, this.calm ? 0 : Math.sin(this.clock * 34) * b.wobble));
    }
    drawStreams(ctx, this.streams);
  }

  /** What is loose lies over everything. */
  drawOver(ctx: CanvasRenderingContext2D): void {
    for (const b of this.bags) if (!b.off && b.peel.share > 0) b.peel.loose(ctx, (shade) => drawDeadSkin(ctx, b, shade));
    for (const { bag, t } of this.falling) {
      const [x, y] = bag.outline[0];
      ctx.save();
      ctx.globalAlpha *= clamp(1 - t ** 3, 0, 1);
      if (!this.calm) {
        ctx.translate(x + 20 * t * Math.sin(t * 5), y + 300 * t * t);
        ctx.rotate(t * 0.9);
        ctx.translate(-x, -y);
      }
      bag.peel.loose(ctx, (shade) => drawDeadSkin(ctx, bag, shade));
      ctx.restore();
    }
  }
}
