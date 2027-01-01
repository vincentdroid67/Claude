// The stuffing of a belly button: bits of fluff, one on the other, and the last one is a thread without end.

import { clamp, dist, lerp, type Pt } from './geom';
import { NAVEL } from './navel-art';
import { FINDS, SHAGGY, drawFluff, drawHeap, drawSweater, drawYarn, heapWay, type Find } from './fluff-art';
import { drawThreads } from './wax';
import { plate } from './closeup';
import { lighten, mix } from '../game/color';
import { makeRng, range, shuffle } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

export type FluffEvent = 'rip' | 'sweater';

/** Where they sit, measured from the middle, from the top one to the one right at the bottom. */
const SEATS: readonly { x: number; y: number; r: number }[] = [
  { x: -9, y: -8, r: 29 },
  { x: 18, y: 7, r: 26 },
  { x: -14, y: 14, r: 25 },
  { x: 3, y: 3, r: 24 },
];
/** So near the middle you get hold of something. */
const REACH = 64;
/** So far you have to pull until a bit comes off. */
const TEAR = 60;
/** All of the thread, and where it hangs out a little before you pull. */
const LONG = 420;

interface Fluff {
  at: Pt;
  r: number;
  seed: number;
  color: string;
  find: Find | null;
}

/** What is between the tweezers now: one bit of fluff, or the sweater. */
export type Load = Fluff | 'sweater';

export class Stuffing {
  /** from the top one down, the last one is the thread */
  private bits: Fluff[];
  /** 0 .. 1: so much of the thread is out */
  yarn = 0;
  load: Load | null = null;
  private held = false;
  hand: Pt = [...NAVEL];
  /** how far away the hand was already with this grip */
  private far = 0;
  /** how far the top one is pulled out of its place: 0 .. 1, springs back when you let go */
  private stretch = 0;
  private heap: Pt[];
  private art = new Map<Fluff, HTMLCanvasElement>();

  constructor(
    seed: number,
    private color: string,
  ) {
    const r = makeRng(seed);
    const finds = shuffle(r, FINDS);
    // out of her shirt, with a bit of dust
    const greys = ['#8790AE', '#A98FA0', '#8C9684', '#7F8798'];
    this.bits = SEATS.map((s, i) => ({
      at: [NAVEL[0] + s.x, NAVEL[1] + s.y],
      r: s.r + range(r, -1.5, 1.5),
      seed: Math.floor(r() * 1e6),
      color: mix(lighten(color, 0.15), greys[i], i === 3 ? 0.3 : range(r, 0.45, 0.8)),
      find: finds[i] && i < 3 ? finds[i] : null,
    }));
    this.heap = heapWay(NAVEL, seed + 5);
  }

  get left(): number {
    return this.bits.length;
  }

  get total(): number {
    return SEATS.length;
  }

  /** The one you get hold of now. */
  private get top(): Fluff | undefined {
    return this.bits[0];
  }

  /** Only the thread is left. */
  get isThread(): boolean {
    return this.left === 1;
  }

  /** Something moves by itself. */
  get busy(): boolean {
    return this.held || this.stretch > 0;
  }

  get holding(): boolean {
    return this.held || this.load !== null;
  }

  grab(x: number, y: number): boolean {
    if (!this.top || this.load || dist([x, y], NAVEL) > REACH) return false;
    this.held = true;
    this.hand = [x, y];
    this.far = this.isThread ? dist(this.hand, NAVEL) : 0;
    return true;
  }

  pull(x: number, y: number): FluffEvent | null {
    this.hand = [x, y];
    const { top, held } = this;
    if (!held || !top) return null;
    const far = dist(this.hand, NAVEL);
    if (!this.isThread) {
      this.stretch = clamp(far / TEAR, 0, 1);
      return this.stretch < 1 ? null : this.tear(top);
    }
    this.yarn = Math.min(1, this.yarn + Math.max(0, far - this.far) / LONG);
    this.far = Math.max(this.far, far);
    return this.yarn < 1 ? null : this.tear('sweater');
  }

  private tear(load: Load): FluffEvent {
    this.bits = this.bits.slice(1);
    this.load = load;
    this.held = false;
    this.stretch = 0;
    return load === 'sweater' ? 'sweater' : 'rip';
  }

  /** Returns what falls down now. */
  letGo(): { what: Load; from: Pt } | null {
    const { load, hand } = this;
    this.held = false;
    this.load = null;
    return load && { what: load, from: hand };
  }

  update(dt: number): void {
    if (!this.held) this.stretch = Math.max(0, this.stretch - dt * 6);
  }

  // ------------------------------------------------------------ pictures

  /** Painted once, as sharp as the mirror. */
  private picture(f: Fluff, q: number): HTMLCanvasElement {
    let c = this.art.get(f);
    if (c) return c;
    const half = f.r * SHAGGY;
    const ctx = plate({ x: -half, y: -half, w: half * 2, h: half * 2 }, q);
    drawFluff(ctx, f.r, f.seed, f.color, f.find);
    c = ctx.canvas;
    this.art.set(f, c);
    return c;
  }

  /** The mirror has another size now. */
  forget(): void {
    this.art.clear();
  }

  /** Around (0, 0). */
  drawLoad(ctx: Ctx, load: Load, q: number): void {
    if (load === 'sweater') return drawSweater(ctx, this.color);
    const half = load.r * SHAGGY;
    ctx.drawImage(this.picture(load, q), -half, -half, half * 2, half * 2);
  }

  /** All of the thread that is out. While you pull, the tweezers hold its end. */
  drawHeap(ctx: Ctx): void {
    drawHeap(ctx, this.heap, this.yarn, this.color, this.held ? this.hand : null);
  }

  /** Everything that is still in there, or hangs out of it. */
  draw(ctx: Ctx, q: number): void {
    const { top, held, hand, stretch } = this;
    if (this.yarn && (top || this.load)) this.drawHeap(ctx);
    if (this.load === 'sweater') drawYarn(ctx, this.heap[1], [hand[0] + 6, hand[1] + 50], this.color, 30);
    for (const f of [...this.bits].reverse()) {
      // it sticks: it comes only half of the way
      const k = f === top && !this.isThread ? stretch * 0.55 : 0;
      const at: Pt = [lerp(f.at[0], hand[0], k), lerp(f.at[1], hand[1], k)];
      const grow = f === top && this.isThread ? 1 - 0.55 * this.yarn : 1;
      if (k > 0.02) drawThreads(ctx, f.at, at, f.r * 1.3, 0, stretch, () => f.color);
      ctx.save();
      ctx.translate(...at);
      ctx.rotate(k * 0.5);
      ctx.scale(grow, grow);
      this.drawLoad(ctx, f, q);
      ctx.restore();
    }
    if (held && this.isThread) drawYarn(ctx, NAVEL, hand, this.color, Math.max(0, this.far - dist(hand, NAVEL)) * 0.6);
  }
}
