// The stone right at the bottom. Nobody gets it out by pulling: first you have to wiggle it loose.

import { clamp, dist, ellipse, type Pt } from './geom';
import { NAVEL } from './navel-art';
import { coalSize, drawCoal } from './ring-box';

type Ctx = CanvasRenderingContext2D;

export type StoneEvent = 'crack' | 'loose' | 'plop';

/** So near the middle the hook gets hold of it. */
const REACH = 58;
/** So often the hook has to turn round, and so far it has to go in between. */
const TURNS = 8;
const SWING = 9;
/** So far you have to pull it. */
const WAY = 74;

/** It is glued in with this: where, and how big. */
const CRUST: readonly [number, number, number][] = Array.from({ length: 22 }, (_, i) => [(i / 22) * Math.PI * 2, 29 + ((i * 7) % 5), 3.4 + ((i * 5) % 4)]);
const CRUSTY = ['#5A3212', '#8A5A24', '#B98A3E', '#3A1E0C'];

/** Notices when something that goes to and fro turns round. */
class Turns {
  private dir = 0;
  private edge = 0;

  start(v: number): void {
    this.dir = 0;
    this.edge = v;
  }

  /** Returns true at every turn. The first way does not count. */
  move(v: number): boolean {
    const way = v - this.edge;
    if (this.dir && Math.sign(way) === this.dir) this.edge = v;
    else if (Math.abs(way) >= SWING) {
      const turned = this.dir !== 0;
      this.dir = Math.sign(way);
      this.edge = v;
      return turned;
    }
    return false;
  }
}

export class DeepStone {
  /** 0 stuck .. 1 loose */
  loose = 0;
  /** 0 deep in there .. 1 out */
  out = 0;
  gone = false;
  /** the hook is behind it */
  held = false;
  private hand: Pt = [...NAVEL];
  /** where you began to pull */
  private grip: Pt = [...NAVEL];
  private across = new Turns();
  private down = new Turns();

  constructor(readonly seed: number) {}

  get busy(): boolean {
    return !this.gone && (this.held || this.out > 0);
  }

  grab(x: number, y: number): boolean {
    if (this.gone || dist([x, y], NAVEL) > REACH) return false;
    this.held = true;
    this.hand = this.grip = [x, y];
    this.across.start(x);
    this.down.start(y);
    return true;
  }

  /** Moves the hook behind it. */
  move(x: number, y: number): StoneEvent | null {
    if (!this.held || this.gone) return null;
    this.hand = [x, y];
    if (this.loose === 1) {
      this.out = Math.max(this.out, clamp(dist(this.hand, this.grip) / WAY, 0, 1));
      if (this.out < 1) return null;
      this.gone = true;
      this.held = false;
      return 'plop';
    }
    const turns = [this.across.move(x), this.down.move(y)].filter(Boolean).length;
    if (!turns) return null;
    this.loose = Math.min(1, this.loose + turns / TURNS);
    if (this.loose < 1) return 'crack';
    this.grip = this.hand;
    return 'loose';
  }

  letGo(): void {
    this.held = false;
  }

  update(dt: number): void {
    // it slips back
    if (!this.held && !this.gone) this.out = Math.max(0, this.out - dt * 4);
  }

  /** In its place, or on the way out. The looser the more it rocks. */
  draw(ctx: Ctx): void {
    if (this.gone) return;
    const [x, y] = NAVEL;
    const { out, loose, held, hand } = this;
    const rock = held ? clamp((hand[0] - x) / 40, -1, 1) * (0.25 + 0.75 * loose) : 0;
    // what is not broken off yet
    CRUST.forEach(([a, d, r], i) => {
      if (i / CRUST.length < loose) return;
      ctx.fillStyle = CRUSTY[i % CRUSTY.length];
      ctx.fill(ellipse(x + Math.cos(a * 5) * d, y + 6 + Math.sin(a * 5) * d * 0.9, r, r * 0.7, a));
    });
    ctx.save();
    ctx.translate(x + rock * 6 + (hand[0] - x) * out * 0.5, y + 7 + (hand[1] - y) * out * 0.5);
    ctx.rotate(rock * 0.3);
    drawCoal(ctx, coalSize(out), this.seed);
    ctx.restore();
  }
}
