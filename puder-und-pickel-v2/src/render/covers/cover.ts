// What lies on a face at another place, and has to come off before the pimples.
// Every one of them is a small world of its own. This is all the game knows about it.

import type { HeldUp } from '../leftovers';

export type CoverTool = 'finger' | 'zange' | 'spachtel' | 'gel' | 'essig';

/**
 * What just happened, for the sounds and for what she says.
 * grab: you hold something, slip: it comes, rip: too fast, out: one piece is off, pop: a blister bursts,
 * crack: one piece breaks, work: gel or vinegar does its job, next: this step is done, done: all of it.
 */
export type CoverEvent = 'grab' | 'slip' | 'rip' | 'out' | 'pop' | 'crack' | 'work' | 'next' | 'done';

export interface Cover {
  /** the tools for it, in this order */
  readonly steps: readonly CoverTool[];
  /** what has to be done next, null: nothing any more */
  readonly step: CoverTool | null;
  /** untouched 0 .. 1 gone */
  readonly state: number;
  /** so many pieces are left for the tool of this step */
  readonly left: number;
  /** how much of what gel or vinegar have to do is done, 0 .. 1 */
  readonly treated: number;
  /** centimetres of the piece that came off last, and of all of them */
  readonly cm?: { last: number; all: number };
  readonly busy: boolean;
  /** held up to the mirror for a moment */
  readonly shown: HeldUp | null;
  /** Where the camera goes, in units of the face. */
  readonly focus: { x: number; y: number; z: number };
  /** A finger comes down. Null: there is nothing. */
  down(tool: CoverTool, x: number, y: number): CoverEvent | null;
  move(tool: CoverTool, x: number, y: number): CoverEvent | null;
  up(): void;
  update(dt: number): CoverEvent[];
  /** What it has done to the skin itself, below the eyes and the pimples. */
  drawSkin(ctx: CanvasRenderingContext2D): void;
  /** What lies on the skin, below the hair. */
  draw(ctx: CanvasRenderingContext2D): void;
  /** What is loose or falls, above the hair. */
  drawOver(ctx: CanvasRenderingContext2D): void;
}
