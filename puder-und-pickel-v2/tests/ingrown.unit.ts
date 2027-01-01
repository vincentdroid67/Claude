// An ingrown nail: first the pus, then a piece of nail that does not end.

import { describe, expect, it, vi } from 'vitest';
import type { Goo } from '../src/render/goo';
import { FOLD, Ingrown, type NailEvent } from '../src/render/ingrown';

const FRAME = 1 / 30;
const goo = () => ({ spurt: vi.fn(), burst: vi.fn() }) as unknown as Goo;

/** So many seconds with the finger where it is. */
function hold(nail: Ingrown, seconds: number): NailEvent[] {
  return Array.from({ length: Math.round(seconds / FRAME) }, () => {
    nail.sim.update(FRAME);
    return nail.update(FRAME);
  }).flatMap((e) => (e ? [e] : []));
}

/** Squeezes the pus out, as a calm finger does. */
function squeeze(nail: Ingrown): number {
  const { sim } = nail;
  let seconds = 0;
  sim.active = nail.sore;
  while (!nail.open && seconds < 20) {
    sim.holding = sim.pressure < (sim.zoneSoft + sim.zoneHard) / 2;
    sim.update(FRAME);
    seconds += FRAME;
  }
  return seconds;
}

describe('an ingrown nail', () => {
  it('is full of pus first, nobody can get hold of the nail', () => {
    const nail = new Ingrown(goo(), false);
    expect([nail.open, nail.gone, nail.out]).toEqual([false, false, 0]);
    expect(nail.grab(...FOLD)).toBe(false);
    expect(squeeze(nail)).toBeLessThan(8);
    expect(nail.open).toBe(true);
    expect(nail.grab(FOLD[0] - 4, FOLD[1] + 8)).toBe(true);
  });

  it('creeps out a little by itself, then you see where to take it', () => {
    for (const calm of [false, true]) {
      const nail = new Ingrown(goo(), calm);
      const shows = () => Math.hypot(nail.tip[0] - FOLD[0], nail.tip[1] - FOLD[1]);
      expect(shows()).toBe(0);
      squeeze(nail);
      expect(shows()).toBe(0);
      hold(nail, 0.5);
      expect(shows()).toBeGreaterThan(10);
      expect(nail.busy).toBe(true);
      hold(nail, 1);
      expect(shows()).toBeCloseTo(30);
      expect(nail.out).toBe(0);
      expect(nail.grab(...nail.tip)).toBe(true);
    }
  });

  it('comes out slowly, gets stuck twice, and then it is off', () => {
    for (const calm of [false, true]) {
      const nail = new Ingrown(goo(), calm);
      squeeze(nail);
      nail.grab(FOLD[0], FOLD[1] + 9);
      // the finger is far away at once, the nail is not
      nail.pull(FOLD[0] - 40, FOLD[1] + 130);
      expect(hold(nail, 0.3)).toEqual([]);
      expect(nail.out).toBeGreaterThan(0.1);
      expect(nail.out).toBeLessThan(0.5);
      const events = hold(nail, 6);
      expect(events).toEqual(['crack', 'crack', 'out']);
      expect([nail.gone, nail.out]).toEqual([true, 1]);
    }
  });

  it('takes at least two seconds, however fast you are', () => {
    const nail = new Ingrown(goo(), false);
    squeeze(nail);
    nail.grab(...nail.tip);
    nail.pull(FOLD[0], FOLD[1] + 900);
    let seconds = 0;
    while (!nail.gone && seconds < 10) {
      nail.update(FRAME);
      seconds += FRAME;
    }
    expect(seconds).toBeGreaterThan(1.8);
    expect(seconds).toBeLessThan(4);
  });

  it('stays where it is when you let go, and never goes back in', () => {
    const nail = new Ingrown(goo(), false);
    squeeze(nail);
    nail.grab(...nail.tip);
    nail.pull(FOLD[0], FOLD[1] + 40);
    hold(nail, 1.5);
    const { out } = nail;
    expect(out).toBeGreaterThan(0.2);
    nail.pull(FOLD[0], FOLD[1] + 5);
    hold(nail, 0.5);
    expect(nail.out).toBe(out);
    nail.letGo();
    hold(nail, 1);
    expect(nail.out).toBe(out);
    // beside the tip there is nothing to get hold of
    expect(nail.grab(FOLD[0] + 70, FOLD[1] - 40)).toBe(false);
    expect(nail.grab(...nail.tip)).toBe(true);
  });

  it('falls when you let go of it, and the toe heals', () => {
    const nail = new Ingrown(goo(), false);
    squeeze(nail);
    nail.grab(...nail.tip);
    nail.pull(FOLD[0] - 20, FOLD[1] + 200);
    hold(nail, 6);
    expect(nail.holds).toBe(true);
    expect(nail.busy).toBe(true);
    nail.letGo();
    expect(nail.holds).toBe(false);
    hold(nail, 4);
    expect(nail.busy).toBe(false);
    expect(nail.sore.popped).toBe(true);
    expect(nail.grab(...FOLD)).toBe(false);
  });
});
