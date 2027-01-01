// Blisters on the sole: prick them, let them run out, pull off the wet skin.

import { describe, expect, it, vi } from 'vitest';
import { Blisters } from '../src/render/blisters';
import type { Goo } from '../src/render/goo';

const FRAME = 1 / 30;

/** Time goes by. Returns after how many seconds one was empty, null when none was. */
function wait(b: Blisters, seconds: number): number | null {
  let empty: number | null = null;
  for (let t = FRAME; t <= seconds + 1e-6; t += FRAME) if (b.update(FRAME)) empty ??= t;
  return empty;
}

/** Pulls the skin off the one at this place, all the way over it. */
function peel(b: Blisters, x: number, y: number, r: number): ('slip' | 'off' | null)[] {
  expect(b.grab(x - r * 0.8, y)).toBe(true);
  return Array.from({ length: 60 }, (_, i) => b.pull(x - r * 0.8 + ((i + 1) / 60) * r * 4.5, y + i * 0.1));
}

describe('blisters on the sole', () => {
  it('are three, full, and far enough from each other', () => {
    for (let seed = 0; seed < 40; seed++) {
      const b = new Blisters(seed, null, false);
      expect([b.left, b.full, b.state]).toEqual([3, 3, 0]);
      b.bags.forEach((p, i) => b.bags.slice(i + 1).forEach((q) => expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan((p.r + q.r) * 1.08)));
      // and one of them is full of blood
      expect(b.bags.filter((o) => o.kind === 'blood')).toHaveLength(1);
    }
  });

  it('do nothing until the needle goes in', () => {
    const b = new Blisters(3, null, false);
    const [bag] = b.bags;
    expect(wait(b, 5)).toBeNull();
    expect(bag.water).toBe(1);
    // the skin is tight, nobody can pull it
    expect(b.grab(bag.x, bag.y)).toBe(false);
    // and a needle beside them hits nothing
    expect(b.prick(bag.x + bag.r + 30, bag.y + 40)).toBe(false);
    expect(b.full).toBe(3);
  });

  it('run out by themselves, and the water squirts', () => {
    const spurt = vi.fn();
    const b = new Blisters(3, { spurt } as unknown as Goo, false);
    const [bag] = b.bags;
    expect(b.prick(bag.x + 4, bag.y)).toBe(true);
    b.letGo();
    const splash = spurt.mock.calls.length;
    const alone = wait(b, 6)!;
    expect(alone).toBeGreaterThan(1.5);
    expect(alone).toBeLessThan(4);
    expect(bag.water).toBe(0);
    expect(spurt.mock.calls.length).toBeGreaterThan(splash + 8);
    expect(spurt.mock.calls.every((c) => c[2] === 'wasser')).toBe(true);
    expect(b.full).toBe(2);
  });

  it('are empty sooner with a finger on them, and with more holes', () => {
    const time = (holes: number, press: boolean): number => {
      const b = new Blisters(3, null, false);
      const [bag] = b.bags;
      for (let i = 0; i < holes; i++) expect(b.prick(bag.x - 12 + i * 12, bag.y)).toBe(true);
      if (!press) b.letGo();
      return wait(b, 8)!;
    };
    expect(time(1, true)).toBeLessThan(time(1, false) * 0.7);
    expect(time(3, false)).toBeLessThan(time(1, false) * 0.7);
  });

  it('take no second hole at the same place', () => {
    const b = new Blisters(3, null, false);
    const [bag] = b.bags;
    expect(b.prick(bag.x, bag.y)).toBe(true);
    expect(b.prick(bag.x + 2, bag.y)).toBe(false);
    expect(bag.holes).toHaveLength(1);
  });

  it('lose their skin in one piece when they are empty, and then it heals', () => {
    for (const calm of [false, true]) {
      const b = new Blisters(7, null, calm);
      for (const bag of b.bags) {
        b.prick(bag.x, bag.y);
        b.letGo();
        wait(b, 4);
        const got = peel(b, bag.x, bag.y, bag.r);
        expect(got).toContain('slip');
        expect(got.filter((g) => g === 'off')).toHaveLength(1);
        expect(bag.off).toBe(true);
        b.letGo();
        // nothing is there any more
        expect(b.grab(bag.x, bag.y)).toBe(false);
      }
      expect([b.left, b.state]).toEqual([0, 1]);
      expect(b.busy).toBe(true);
      wait(b, 4);
      expect(b.busy).toBe(false);
      expect(b.bags.every((o) => o.raw === 0)).toBe(true);
    }
  });

  it('keep what is loose when you let go', () => {
    const b = new Blisters(7, null, false);
    const [bag] = b.bags;
    b.prick(bag.x, bag.y);
    wait(b, 4);
    b.grab(bag.x - 20, bag.y);
    b.pull(bag.x + 10, bag.y);
    const { share } = bag.peel;
    expect(share).toBeGreaterThan(0.1);
    b.letGo();
    wait(b, 1);
    expect(bag.peel.share).toBe(share);
    expect(b.left).toBe(3);
  });
});
