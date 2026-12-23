// Treatments on one face: what is on the skin now and what is already done.

import type { FaceGeo } from './face';
import type { Pt } from './geom';
import { FaceMask } from './mask';
import { NoseStrip, Trophy, drawPores, nosePores } from './strip';
import { StrayHairs } from './strays';
import type { Customer } from '../game/customer';
import type { CareState } from '../game/evaluate';

/** A few plugs come out of every nose, many when the pores are full. */
const FEW = 7;
const FULL = 30;

export class Care {
  mask: FaceMask | null = null;
  strip: NoseStrip | null = null;
  trophy: Trophy | null = null;
  maskDone = false;
  stripDone = false;
  readonly strays: StrayHairs;
  /** blackheads too small to squeeze */
  private pores: Pt[];
  private hidden: Pt[];

  constructor(
    private geo: FaceGeo,
    c: Customer,
    private calm: boolean,
  ) {
    this.strays = new StrayHairs(c.strays ?? [], c.look.browColor);
    this.hidden = nosePores(geo, c.pores ? FULL : FEW);
    this.pores = c.pores ? this.hidden : [];
  }

  get state(): CareState {
    return { mask: this.maskDone, strip: this.stripDone, strays: this.strays.hairs.length, straysLeft: this.strays.left };
  }

  /** something sits on the skin: nothing else works there */
  get covered(): boolean {
    return this.mask !== null || this.strip !== null;
  }

  get busy(): boolean {
    return !!this.mask?.busy || this.trophy !== null || this.strays.busy;
  }

  putMask(): FaceMask {
    this.mask = new FaceMask(this.geo);
    return this.mask;
  }

  putStrip(): void {
    this.strip = new NoseStrip(this.geo);
  }

  /** The strip is off: hold it up. `extra`: plugs from bigger blackheads and from steam. */
  showStrip(extra: number): void {
    this.trophy = new Trophy(this.hidden.length + extra, this.geo.look.seed, this.calm);
    this.strip = null;
    this.stripDone = true;
    this.pores = [];
  }

  /** The skin step is over, see Stage.clearFalling. */
  clearFalling(): void {
    this.trophy = null;
    if (this.mask?.phase === 'off') this.mask = null;
    this.strays.clearFalling();
  }

  update(dt: number): 'dry' | 'mask-gone' | 'strip-gone' | null {
    this.strays.update(dt);
    if (this.trophy) {
      this.trophy.update(dt);
      if (this.trophy.done) {
        this.trophy = null;
        return 'strip-gone';
      }
    }
    if (!this.mask) return null;
    const dry = this.mask.update(dt);
    if (this.mask.phase === 'off' && !this.mask.busy) {
      this.mask = null;
      return 'mask-gone';
    }
    return dry;
  }

  /** browLift: the hairs go up together with the brows */
  draw(ctx: CanvasRenderingContext2D, browLift = 0): void {
    if (this.pores.length) drawPores(ctx, this.pores);
    ctx.save();
    ctx.translate(0, -browLift * 6);
    this.strays.draw(ctx);
    ctx.restore();
    this.strip?.draw(ctx);
    this.mask?.draw(ctx);
  }

  drawOver(ctx: CanvasRenderingContext2D): void {
    this.strip?.drawOver(ctx, this.hidden);
    this.mask?.drawOver(ctx);
    this.strays.drawOver(ctx);
  }

  drawGlass(ctx: CanvasRenderingContext2D, w: number, h: number): void {
    this.trophy?.draw(ctx, w, h);
  }
}
