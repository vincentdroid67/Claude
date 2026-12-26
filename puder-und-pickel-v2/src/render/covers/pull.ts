// Something sticky sits in the skin. The finger goes ahead, and it follows slowly. Too far ahead, and it does not follow any more.

import { clamp, type Pt } from '../geom';

interface Sticky {
  /** so far it has to come until it is off, in units of the face */
  long: number;
  /** so far the finger may be ahead of it */
  holds: number;
  /** so much of it comes out in a second when you pull well, 1 is all of it */
  speed: number;
}

/** The finger is this far ahead when you pull well. */
const WELL = 34;
/** After so much of the way you hear it again. */
const TELLS = 0.12;
/** How fast it is back when you let go, 1 is the whole way in a second. */
const BACK = 6;

export class Pull<T> {
  /** 0 in her .. 1 off */
  out = 0;
  private at: Pt;
  private told = 0;

  constructor(
    readonly what: T,
    private from: Pt,
    private sticky: Sticky,
  ) {
    this.at = from;
  }

  private get ahead(): number {
    return Math.hypot(this.at[0] - this.from[0], this.at[1] - this.from[1]) - this.out * this.sticky.long;
  }

  /** 0 loose .. 1 it nearly tears */
  get strain(): number {
    return clamp(this.ahead / this.sticky.holds, 0, 1);
  }

  /** So far it has come, and in which direction. */
  get way(): Pt {
    const [dx, dy] = [this.at[0] - this.from[0], this.at[1] - this.from[1]];
    const k = (this.out * this.sticky.long) / (Math.hypot(dx, dy) || 1);
    return [dx * k, dy * k];
  }

  /** The finger is here now. True: that was too fast. */
  to(x: number, y: number): boolean {
    this.at = [x, y];
    return this.ahead > this.sticky.holds;
  }

  /** It follows the finger. True: it has come a good bit. */
  come(dt: number): boolean {
    this.out = Math.min(1, this.out + clamp(this.ahead / WELL, 0, 1) * this.sticky.speed * dt);
    if (this.out - this.told < TELLS) return false;
    this.told = this.out;
    return true;
  }

  /** Nobody pulls any more. True: it is back where it was. */
  slip(dt: number): boolean {
    this.out = Math.max(0, this.out - BACK * dt);
    return this.out === 0;
  }
}
