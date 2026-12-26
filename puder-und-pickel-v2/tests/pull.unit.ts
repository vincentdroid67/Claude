import { describe, expect, it } from 'vitest';
import { Pull } from '../src/render/covers/pull';

const STEP = 1 / 60;

/** Pulls to the right with a steady finger until it is out, tears or the time is up. */
function drag(speed: number, seconds = 4): { pull: Pull<string>; torn: boolean; time: number } {
  const pull = new Pull('Ei', [100, 100], { long: 38, holds: 68, speed: 2.3 });
  for (let t = STEP; t < seconds; t += STEP) {
    if (pull.to(100 + speed * t, 100)) return { pull, torn: true, time: t };
    pull.come(STEP);
    if (pull.out >= 1) return { pull, torn: false, time: t };
  }
  return { pull, torn: false, time: seconds };
}

describe('pulling something sticky out', () => {
  it('comes out for a slow finger', () => {
    const { pull, torn, time } = drag(90);
    expect(torn).toBe(false);
    expect(pull.out).toBe(1);
    expect(time).toBeLessThan(1.5);
  });

  it('tears for a fast one', () => {
    const { pull, torn } = drag(700);
    expect(torn).toBe(true);
    expect(pull.out).toBeLessThan(0.5);
  });

  it('does not move as long as the finger does not', () => {
    const pull = new Pull('Ei', [100, 100], { long: 38, holds: 68, speed: 2.3 });
    for (let i = 0; i < 60; i++) pull.come(STEP);
    expect(pull.out).toBe(0);
    expect(pull.way).toEqual([0, 0]);
  });

  it('goes the way of the finger', () => {
    const { pull } = drag(90);
    expect(pull.way[0]).toBeCloseTo(38);
    expect(pull.way[1]).toBeCloseTo(0);
  });

  it('tells you now and then that it comes', () => {
    const pull = new Pull('Ei', [0, 0], { long: 38, holds: 68, speed: 2.3 });
    pull.to(0, 60);
    const told = Array.from({ length: 60 }, () => pull.come(STEP)).filter(Boolean).length;
    expect(told).toBeGreaterThan(3);
    expect(told).toBeLessThan(12);
  });

  it('slips back when nobody pulls any more', () => {
    const pull = new Pull('Ei', [0, 0], { long: 38, holds: 68, speed: 2.3 });
    pull.to(0, 40);
    for (let i = 0; i < 12; i++) pull.come(STEP);
    expect(pull.out).toBeGreaterThan(0.2);
    let n = 0;
    while (!pull.slip(STEP) && n < 200) n++;
    expect(pull.out).toBe(0);
    expect(n).toBeLessThan(30);
  });
});
