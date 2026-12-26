import { describe, expect, it } from 'vitest';
import type { CoverEvent, CoverTool } from '../src/render/covers/cover';
import { TwoSteps } from '../src/render/covers/steps';
import type { HeldUp } from '../src/render/leftovers';

/** A cover with two pieces for each tool. No picture, only the order of things. */
class Plain extends TwoSteps {
  readonly steps = ['finger', 'pinsel'] as const satisfies readonly CoverTool[];
  readonly focus = { x: 200, y: 250, z: 1 };
  first = 2;
  second = 2;
  get halfway(): boolean {
    return !this.first;
  }
  get clean(): boolean {
    return this.halfway && !this.second;
  }
  protected readonly moving = false;
  get left(): number {
    return this.first || this.second;
  }
  get treated(): number {
    return 1 - this.second / 2;
  }
  get state(): number {
    return 1 - (this.first + this.second) / 4;
  }
  down(): null {
    return null;
  }
  move(): null {
    return null;
  }
  up(): void {}
  draw(): void {}
  drawOver(): void {}
  protected live(): CoverEvent[] {
    return [];
  }
  /** Something is held up for half a second. */
  hold(): void {
    let left = 0.5;
    this.shown = { update: (dt: number) => (left -= dt), get done() { return left <= 0; } } as unknown as HeldUp;
  }
}

const run = (c: Plain, seconds: number): CoverEvent[] => Array.from({ length: Math.round(seconds * 20) }, () => c.update(0.05)).flat();

describe('a cover with two tools', () => {
  it('starts with the first one and waits', () => {
    const c = new Plain(false);
    expect(c.step).toBe('finger');
    expect(run(c, 2)).toEqual([]);
    expect(c.busy).toBe(false);
  });

  it('goes on to the second one when the harvest has been shown', () => {
    const c = new Plain(false);
    c.first = 0;
    c.hold();
    expect(c.step).toBe('finger');
    expect(c.busy).toBe(true);
    expect(run(c, 2)).toEqual(['next']);
    expect(c.step).toBe('pinsel');
  });

  it('is done once, after everything has faded', () => {
    const c = new Plain(false);
    c.first = 0;
    c.second = 0;
    expect(c.step).toBe('pinsel');
    expect(c.busy).toBe(true);
    expect(run(c, 4)).toEqual(['done']);
    expect(c.step).toBeNull();
    expect(c.busy).toBe(false);
  });

  it('does not ask for a tool any more when the harvest comes at the end', () => {
    const c = new Plain(false);
    c.first = 0;
    c.second = 0;
    c.hold();
    expect(run(c, 4)).toEqual(['done']);
  });
});
