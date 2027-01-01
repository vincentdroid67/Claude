// The big toe and its nail that grew into the skin. First the pus, then you pull out a piece of nail that does not end.

import { SPLINTER, drawFold, drawPliers, drawSplinter, drawWound } from './toe-art';
import { drawSparks, ease } from './closeup';
import { clamp, dist, type Pt } from './geom';
import type { Goo } from './goo';
import { PimpleSim, type Pimple } from './pimples';

/** Here the skin grew over the edge of the nail. */
export const FOLD: Pt = [61, 380];
const SORE = { kind: 'beule', x: FOLD[0], y: FOLD[1], size: 11.5 } as const;
/** As soon as the pus is out the tip creeps out by itself, so far and in so many seconds. So much is still inside then. */
const [TIP, CREEPS] = [30, 1.1];
const LONG = SPLINTER - TIP;
/** So near to the tip you have to take it. */
const REACH = 28;
/** It holds on: units in a second, however hard you pull. */
const SLOW = 58;
/** Here it gets stuck (share that is out), and then you have to go on pulling for so many seconds. */
const [STUCK, HOLDS] = [[0.36, 0.7], 0.42];
/** You pull when the finger is so many units further than the nail. */
const PULLS = 6;
const HEALS = 2.6;

export type NailEvent = 'crack' | 'out';

export class Ingrown {
  readonly sim: PimpleSim;
  /** the swollen skin with the pus */
  readonly sore: Pimple;
  /** the nail: 0 only the tip .. 1 all of it */
  out = 0;
  /** the tip: 0 .. 1 */
  private peek = 0;
  gone = false;
  /** 1 as it was .. 0 healed */
  private heal = 1;
  /** the finger with the pliers */
  private hand: Pt | null = null;
  /** from the hole to the tip */
  private dir: Pt = [-0.3, 0.954];
  /** how often it got stuck already, and how long you pull at it now */
  private stuck = 0;
  private wait = 0;
  /** 0 .. 1: how hard you pull */
  private tug = 0;
  private falling: { at: Pt; dir: Pt; t: number } | null = null;
  private clock = 0;

  constructor(
    private goo: Goo,
    private calm: boolean,
  ) {
    this.sim = new PimpleSim([SORE], goo, [], calm);
    this.sore = this.sim.pimples[0];
  }

  /** The pus is out, now you see the nail. */
  get open(): boolean {
    return this.sore.popped;
  }

  get holds(): boolean {
    return this.hand !== null;
  }

  /** 0 .. 1: pus and nail */
  get state(): number {
    return this.sore.progress * 0.4 + this.out * 0.6;
  }

  /** So much of it you see. */
  private get seen(): number {
    return TIP * ease(this.peek) + this.out * LONG;
  }

  /** Where you can take the nail. */
  get tip(): Pt {
    const far = this.seen;
    return [FOLD[0] + this.dir[0] * far, FOLD[1] + this.dir[1] * far];
  }

  get busy(): boolean {
    return this.hand !== null || this.falling !== null || (this.open && this.peek < 1) || this.sim.busy || this.sim.holding || this.sim.pressure > 0 || (this.gone && this.heal > 0);
  }

  grab(x: number, y: number): boolean {
    if (!this.open || this.gone || Math.min(dist([x, y], this.tip), dist([x, y], FOLD)) > REACH) return false;
    this.hand = [x, y];
    return true;
  }

  pull(x: number, y: number): void {
    if (this.hand) this.hand = [x, y];
  }

  /** What is out falls. What is not stays as it is. */
  letGo(): void {
    if (this.hand && this.gone) this.falling = { at: this.hand, dir: this.dir, t: 0 };
    this.hand = null;
  }

  update(dt: number): NailEvent | null {
    this.clock += dt;
    if (this.open) this.peek = this.calm ? 1 : Math.min(1, this.peek + dt / CREEPS);
    if (this.gone) this.heal = Math.max(0, this.heal - dt / HEALS);
    if (this.falling) {
      const { at, dir, t } = this.falling;
      this.falling = t > 1.1 ? null : { at, dir, t: t + dt };
    }
    return this.hand && !this.gone ? this.drag(this.hand, dt) : null;
  }

  /** The nail follows the finger, but only slowly, and twice not at all. */
  private drag(hand: Pt, dt: number): NailEvent | null {
    const far = dist(hand, FOLD);
    if (far > REACH / 3) {
      // it turns with you
      const k = 1 - Math.exp(-dt * 9);
      const [x, y] = [this.dir[0] + ((hand[0] - FOLD[0]) / far - this.dir[0]) * k, this.dir[1] + ((hand[1] - FOLD[1]) / far - this.dir[1]) * k];
      const d = Math.hypot(x, y) || 1;
      this.dir = [x / d, y / d];
    }
    const want = far - this.seen;
    this.tug = clamp(want / 40, 0, 1);
    if (want <= PULLS) return null;
    const limit = STUCK[this.stuck] ?? 1;
    this.out = Math.min(limit, this.out + Math.min(want, SLOW * dt) / LONG);
    if (this.out < limit) return null;
    return this.stuck < STUCK.length ? this.crack(dt) : this.pluck(hand);
  }

  /** It does not want to come. Keep on pulling! */
  private crack(dt: number): NailEvent | null {
    this.wait += dt;
    if (this.wait < HOLDS) return null;
    this.wait = 0;
    this.stuck++;
    this.goo.spurt(...FOLD, 'pus', 4, 0.25, 0.3, 1.6);
    return 'crack';
  }

  private pluck(hand: Pt): NailEvent {
    this.out = 1;
    this.gone = true;
    this.hand = hand;
    this.tug = 0;
    this.goo.spurt(...FOLD, 'blood', 9, 0.45, 0.25, 2);
    this.goo.spurt(...FOLD, 'pus', 6, 0.4, 0.35, 2);
    return 'out';
  }

  // ------------------------------------------------------------ pictures

  /** On the toe. `skin`: the color of her foot */
  draw(ctx: CanvasRenderingContext2D, skin: string): void {
    if (this.gone && !this.heal) return;
    ctx.save();
    ctx.globalAlpha *= clamp(this.heal * 1.6, 0, 1);
    // it gets thinner while the pus runs out, and flat when the nail is gone
    const thick = this.gone ? 0.35 * this.heal : this.open ? 0.5 : 1 - 0.35 * this.sore.progress;
    drawFold(ctx, FOLD, skin, thick, this.calm || this.open ? 0 : Math.sin(this.clock * 5.2));
    this.sim.draw(ctx, skin, false, null);
    if (this.open) drawWound(ctx, FOLD, this.gone ? this.heal : 1);
    ctx.restore();
    this.sim.drawOver(ctx);
  }

  /** What sticks out of all that pus, and the pliers. */
  drawOver(ctx: CanvasRenderingContext2D): void {
    if (this.open && !this.gone) {
      const shake = this.calm || !this.tug ? 0 : Math.sin(this.clock * 60) * this.tug * 0.7;
      const [x, y] = this.tip;
      drawSplinter(ctx, [x + shake, y], this.dir, this.seen);
      if (this.hand) drawPliers(ctx, [x + shake, y], this.dir);
      // here it is!
      else drawSparks(ctx, [{ x, y: y - 3, at: 0, size: 10 }], this.calm ? 0.35 : this.clock % 1.4);
    } else if (this.hand) {
      drawSplinter(ctx, this.hand, this.dir, SPLINTER);
      drawPliers(ctx, this.hand, this.dir);
    }
    if (!this.falling) return;
    const { at: [x, y], dir, t } = this.falling;
    ctx.save();
    ctx.globalAlpha *= clamp((1.1 - t) * 3, 0, 1);
    if (!this.calm) {
      ctx.translate(x, y + 420 * t * t - 40 * t);
      ctx.rotate(t * 3.4);
      ctx.translate(-x, -y);
    }
    drawSplinter(ctx, [x, y], dir, SPLINTER);
    ctx.restore();
  }
}
