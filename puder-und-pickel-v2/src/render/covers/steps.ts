// What all covers of the castle have in common: two tools, a moment to look at the harvest, and at the end it fades.

import type { HeldUp } from '../leftovers';
import type { Cover, CoverEvent, CoverTool } from './cover';

const FADE_SECONDS = 0.9;

export abstract class TwoSteps implements Cover {
  abstract readonly steps: readonly [CoverTool, CoverTool];
  abstract readonly focus: Cover['focus'];
  abstract readonly state: number;
  abstract readonly left: number;
  abstract readonly treated: number;
  shown: HeldUp | null = null;
  /** seconds since she sat down */
  protected clock = 0;
  /** how far the last traces are gone, 0 .. 1 */
  protected fade = 0;

  constructor(protected calm: boolean) {}

  /** The first tool has nothing left to do. */
  protected abstract readonly halfway: boolean;
  /** The second one neither. */
  protected abstract readonly clean: boolean;
  /** Something moves by itself. */
  protected abstract readonly moving: boolean;
  /** Everything that needs time. */
  protected abstract live(dt: number): CoverEvent[];

  abstract down(tool: CoverTool, x: number, y: number): CoverEvent | null;
  abstract move(tool: CoverTool, x: number, y: number): CoverEvent | null;
  abstract up(): void;
  abstract draw(ctx: CanvasRenderingContext2D): void;
  abstract drawOver(ctx: CanvasRenderingContext2D): void;

  drawSkin(_ctx: CanvasRenderingContext2D): void {}

  get step(): CoverTool | null {
    if (this.fade >= 1) return null;
    // while something is held up, the tool that got it stays in the hand
    if (!this.halfway) return this.steps[0];
    return this.shown && !this.clean ? this.steps[0] : this.steps[1];
  }

  get busy(): boolean {
    return this.shown !== null || this.moving || (this.clean && this.fade < 1);
  }

  update(dt: number): CoverEvent[] {
    this.clock += dt;
    const events = this.live(dt);
    if (this.shown) {
      this.shown.update(dt);
      if (this.shown.done) {
        this.shown = null;
        if (!this.clean) events.push('next');
      }
      return events;
    }
    if (!this.clean || this.fade >= 1) return events;
    this.fade = Math.min(1, this.fade + dt / FADE_SECONDS);
    return this.fade < 1 ? events : [...events, 'done'];
  }
}
