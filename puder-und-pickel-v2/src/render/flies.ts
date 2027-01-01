// Flies: they come when the mirror stays dirty, sit down on the pus and sip it. Everything in pixels of the screen.

import { drawBigFly } from './fly-art';
import type { Dirt } from './dirt';
import { clamp, type Pt } from './geom';
import { GOO_COLORS } from './goo';

export const MAX_FLIES = 5;
/** So much of the mirror has to be dirty for that many seconds until the first one smells it. Then another one comes at every so many seconds. */
const SMELLS = 0.02;
const [FIRST, NEXT] = [6, 4.5];
/** One more for every so much dirt. */
const EACH = 0.03;
/** Pixels per second. */
const SPEED = 250;
/** So close a hand may come. */
const SCARED = 44;
/** In units of the drawing: so close a finger has to hit, so long is the trunk, and so big a sip. */
const [HIT, TRUNK, GULP] = [17, 11, 7];
/** So often one that sits there takes a sip, and after so many of them it wants another place. */
const SIP = 0.9;
const SIPS = 4;
/** Seconds to appear and to go, for people who asked for less motion. */
const FADE = 0.4;
/** As long as they only sit there so many pictures a second do. */
const SITTING = 1 / 20;

export interface Fly {
  x: number;
  y: number;
  /** where it looks, 0 is up */
  turn: number;
  state: 'air' | 'sits';
  /** seconds in this state */
  t: number;
  /** where it wants to go. Out of the picture: it does not come back */
  goal: Pt;
  leaves: boolean;
  sips: number;
  /** how full it is: 0 thin .. 1 as round as a berry */
  full: number;
  /** 0..1, only for people who asked for less motion */
  seen: number;
  seed: number;
}

export class Flies {
  list: Fly[] = [];
  calm = false;
  /** so many pixels is one unit of the drawing: on a big mirror they are bigger */
  size = 1;
  /** a new one is here, or one takes off */
  onBuzz?: () => void;
  onSip?: () => void;
  private smelt = 0;
  private nextIn = FIRST;
  private sinceDrawn = 0;

  constructor(
    private dirt: Dirt,
    private bite: (x: number, y: number, r: number) => void,
    private rng: () => number = Math.random,
  ) {}

  get count(): number {
    return this.list.length;
  }

  clear(): void {
    this.list = [];
    this.smelt = 0;
    this.nextIn = FIRST;
  }

  /** Returns true when there is something new to see. */
  update(dt: number, w: number, h: number): boolean {
    const before = this.count;
    this.size = clamp(Math.min(w, h) / 260, 1, 1.9);
    this.smell(dt, w, h);
    for (const f of this.list) this.live(f, dt, w, h);
    this.list = this.list.filter((f) => !(f.leaves && (this.calm ? f.seen <= 0 : f.state === 'air' && near(f, f.goal, 20))));
    if (!this.count) return before > 0;
    this.sinceDrawn += dt;
    const fast = this.list.some((f) => f.state === 'air' || (this.calm && (f.leaves || f.seen < 1)));
    if (!fast && (this.calm || this.sinceDrawn < SITTING) && before === this.count) return false;
    this.sinceDrawn = 0;
    return true;
  }

  /** Does the smell bring another one? */
  private smell(dt: number, w: number, h: number): void {
    const { share } = this.dirt;
    if (share < SMELLS) {
      this.smelt = 0;
      this.nextIn = FIRST;
      if (!share) for (const f of this.list) this.leave(f, w, h);
      return;
    }
    this.smelt += dt;
    if (this.smelt < this.nextIn) return;
    this.smelt = 0;
    this.nextIn = NEXT * (0.7 + this.rng() * 0.6);
    if (this.count >= Math.min(MAX_FLIES, 1 + Math.floor(share / EACH))) return;
    const goal = this.dirt.pick(this.rng)!;
    const [x, y] = this.calm ? goal : this.outside(w, h);
    this.list = [...this.list, { x, y, goal, turn: this.rng() * 6.28, state: this.calm ? 'sits' : 'air', t: 0, leaves: false, sips: 0, full: 0, seen: 0, seed: Math.floor(this.rng() * 1000) }];
    this.onBuzz?.();
  }

  private live(f: Fly, dt: number, w: number, h: number): void {
    f.t += dt;
    f.seen = Math.min(1, Math.max(0, f.seen + (f.leaves ? -dt : dt) / FADE));
    if (f.state === 'sits') return this.sit(f, dt, w, h);
    const [gx, gy] = f.goal;
    const d = Math.hypot(gx - f.x, gy - f.y);
    // never in a straight line
    const wobble = Math.min(1, d / 60) * 0.9 * Math.sin(f.t * 9 + f.seed) + Math.min(1, d / 90) * 0.5 * Math.sin(f.t * 23 + f.seed * 2);
    const a = Math.atan2(gy - f.y, gx - f.x) + wobble;
    const step = Math.min(d, SPEED * (f.leaves ? 1.5 : 1) * dt);
    f.x += Math.cos(a) * step;
    f.y += Math.sin(a) * step;
    f.turn = a + Math.PI / 2;
    if (f.leaves || !near(f, f.goal, 4)) return;
    // somebody was here with the cloth in the meantime
    if (!this.dirt.at(...f.goal)) return this.go(f, w, h);
    [f.x, f.y] = f.goal;
    [f.state, f.t, f.sips] = ['sits', 0, 0];
  }

  private sit(f: Fly, dt: number, w: number, h: number): void {
    if (f.leaves) return;
    const due = Math.floor((f.t + dt) / SIP);
    if (due > f.sips) {
      f.sips = due;
      f.full = Math.min(1, f.full + 0.07);
      const trunk = TRUNK * this.size;
      this.bite(f.x + Math.sin(f.turn) * trunk, f.y - Math.cos(f.turn) * trunk, GULP * this.size);
      this.onSip?.();
    }
    // this drop is empty, or the next one looks better
    if (!this.dirt.at(f.x, f.y) || (!this.calm && f.sips > SIPS + (f.seed % 4))) this.go(f, w, h);
  }

  /** To the next drop. There is none: away. */
  private go(f: Fly, w: number, h: number): void {
    const goal = this.dirt.pick(this.rng);
    if (!goal || this.calm) return this.leave(f, w, h);
    if (f.state === 'sits') this.onBuzz?.();
    [f.goal, f.state, f.t] = [goal, 'air', 0];
  }

  private leave(f: Fly, w: number, h: number): void {
    if (f.leaves) return;
    f.leaves = true;
    if (this.calm) return;
    if (f.state === 'sits') this.onBuzz?.();
    [f.goal, f.state, f.t] = [this.outside(w, h), 'air', 0];
  }

  private outside(w: number, h: number): Pt {
    const side = this.rng();
    return side < 0.4 ? [-40, h * this.rng() * 0.7] : side < 0.8 ? [w + 40, h * this.rng() * 0.7] : [w * this.rng(), -40];
  }

  /** A hand comes near: they fly up. */
  shoo(x: number, y: number): void {
    if (this.calm) return;
    for (const f of this.list) {
      if (f.state !== 'sits' || !near(f, [x, y], SCARED)) continue;
      this.onBuzz?.();
      const away = Math.atan2(f.y - y, f.x - x);
      // a loop around the hand, and back to the food
      [f.goal, f.state, f.t] = [[f.x + Math.cos(away) * 120, f.y + Math.sin(away) * 120 - 30], 'air', 0];
    }
  }

  /** Did the finger hit one? Then that was it. */
  swat(x: number, y: number): Fly | null {
    const hit = this.list.find((f) => near(f, [x, y], HIT * this.size) && (!this.calm || !f.leaves)) ?? null;
    if (hit) this.list = this.list.filter((f) => f !== hit);
    return hit;
  }

  draw(ctx: CanvasRenderingContext2D): void {
    for (const f of this.list) {
      ctx.save();
      if (this.calm) ctx.globalAlpha = f.seen;
      ctx.translate(f.x, f.y);
      ctx.rotate(f.turn);
      ctx.scale(this.size, this.size);
      drawBigFly(ctx, { flying: f.state === 'air', sips: f.state === 'sits' && f.t > 0.5, full: f.full }, GOO_COLORS.pus, this.calm ? 0 : f.t + f.seed);
      ctx.restore();
    }
  }
}

const near = (f: Fly, [x, y]: Pt, r: number): boolean => Math.hypot(f.x - x, f.y - y) < r;
