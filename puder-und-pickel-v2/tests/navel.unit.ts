// A belly button nobody has ever cleaned: fluff, a thread without end, gunk, and a stone right at the bottom.

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Goo } from '../src/render/goo';
import type { Navel as Button, NavelEvent } from '../src/render/navel';
import { makeRng } from '../src/game/rng';
import { stubPaper } from './paper';

beforeAll(stubPaper);
afterAll(() => vi.unstubAllGlobals());

const FRAME = 1 / 30;
const LOOK = { seed: 7, top: '#B3123B', hairColor: '#3A2418', skin: { base: '#E8B08A', shade: '#C98E72', light: '#F6D9C2', lip: '#C67576', blush: '#E68A80' } };

async function open(calm = false, seed = LOOK.seed) {
  const { Navel, NAVEL } = await import('../src/render/navel');
  const goo = { spurt: vi.fn() };
  const navel: Button = new Navel({ ...LOOK, seed } as never, goo as unknown as Goo, calm);
  const [x, y] = NAVEL;
  /** so many seconds with the finger where it is */
  const wait = (seconds: number): NavelEvent[] => Array.from({ length: Math.round(seconds / FRAME) }, () => navel.update(FRAME)).flat();
  /** Takes hold in the hole and pulls so far away from it. The finger stays down. */
  const tug = (far: number, turn = 0.8): NavelEvent[] => {
    navel.grab(x, y);
    for (let d = 0; d <= far; d += 6) navel.pull(x + Math.cos(turn) * d, y + Math.sin(turn) * d);
    return navel.update(FRAME);
  };
  const empty = () => {
    for (let n = 0; n < 12 && navel.fluffLeft; n++) {
      tug(200);
      navel.letGo();
      wait(0.3);
    }
  };
  const circles = (rounds: number, r: number): number => {
    let got = 0;
    for (let a = 0; a < rounds * 2 * Math.PI; a += 0.25) got += navel.rub(x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a + 0.25) * r, y + Math.sin(a + 0.25) * r) ?? 0;
    return got;
  };
  const clean = () => {
    for (let n = 0; n < 12 && navel.gunk; n++) for (const r of [8, 26, 44, 58]) circles(1, r);
    navel.letGo();
    wait(1);
  };
  /** The hook goes to and fro so many times. */
  const wiggle = (times: number): NavelEvent[] => {
    navel.pry(x, y);
    for (let i = 0; i < times; i++) for (let k = 0; k <= 4; k++) navel.pry(x + (i % 2 ? 14 - k * 7 : k * 7 - 14), y);
    return navel.update(FRAME);
  };
  navel.openTo(1);
  wait(1);
  return { navel, goo, wait, tug, empty, circles, clean, wiggle, x, y };
}

describe('a belly button that is full', () => {
  it('holds fluff, then gunk, then a stone', async () => {
    const { navel, empty, clean, wiggle, tug, wait, x, y } = await open();
    expect([navel.fluffLeft, navel.gunk, navel.step, navel.state]).toEqual([4, 1, 'zange', 0]);
    empty();
    expect([navel.fluffLeft, navel.step]).toEqual([0, 'staebchen']);
    expect(navel.state).toBeCloseTo(0.35);
    clean();
    expect([navel.gunk, navel.step]).toEqual([0, 'haken']);
    expect(navel.state).toBeCloseTo(0.6);
    wiggle(12);
    navel.pry(x + 90, y + 40);
    expect(navel.update(FRAME)).toContain('plop');
    expect(navel.step).toBeNull();
    expect(navel.state).toBeCloseTo(1);
    navel.letGo();
    expect(navel.box).not.toBeNull();
    expect(tug(100)).toEqual([]);
    expect(wait(5)).toEqual(['box-gone']);
    expect([navel.box, navel.busy]).toEqual([null, false]);
  });

  it('lets go of a bit of fluff only when you pull far enough', async () => {
    const { navel, tug, wait } = await open();
    expect(tug(30)).toEqual([]);
    expect([navel.holds, navel.fluffLeft]).toEqual([false, 4]);
    navel.letGo();
    wait(0.5);
    expect(tug(30)).toEqual([]);
    navel.letGo();
    expect(tug(90)).toEqual(['rip']);
    expect([navel.holds, navel.fluffLeft]).toEqual([true, 3]);
    // it stays between the tweezers until the finger goes up
    navel.pull(300, 300);
    expect([navel.update(FRAME), navel.fluffLeft]).toEqual([[], 3]);
    navel.letGo();
    expect(navel.holds).toBe(false);
  });

  it('hides something different in three of them, and grabs nothing beside the hole', async () => {
    const { FINDS } = await import('../src/render/navel');
    for (const seed of [1, 2, 3, 4, 5]) {
      const { navel, tug, x } = await open(false, seed);
      expect(navel.grab(x + 120, 120)).toBe(false);
      const found = [0, 1, 2].map(() => {
        expect(tug(90)).toEqual(['rip']);
        const { find } = navel;
        navel.letGo();
        return find;
      });
      expect(new Set(found).size).toBe(3);
      for (const f of found) expect(FINDS).toContain(f);
      expect(navel.find).toBeNull();
    }
  });

  it('ends in a thread that gets longer and longer, and there is a sweater on it', async () => {
    const { navel, tug, wait } = await open();
    for (let i = 0; i < 3; i++) {
      tug(90);
      navel.letGo();
    }
    expect([navel.fluffLeft, navel.yarn]).toEqual([1, 0]);
    expect(tug(150)).toEqual([]);
    const first = navel.yarn;
    expect(first).toBeGreaterThan(0.25);
    expect(first).toBeLessThan(0.6);
    // to and fro does not count twice
    for (const d of [100, 20, 100, 20, 140]) navel.pull(200 + d, 252);
    expect(navel.yarn).toBeCloseTo(first);
    navel.letGo();
    wait(0.5);
    expect(navel.yarn).toBeCloseTo(first);
    let events: NavelEvent[] = [];
    for (let n = 0; n < 3 && !events.length; n++) {
      navel.letGo();
      events = tug(150);
    }
    expect(events).toEqual(['sweater']);
    expect([navel.yarn, navel.holds, navel.fluffLeft]).toEqual([1, true, 0]);
    navel.letGo();
    wait(2);
    expect(navel.step).toBe('staebchen');
  });

  it('gives the gunk only to a swab that gets there, and only when the fluff is out', async () => {
    const { navel, empty, circles } = await open();
    expect(circles(1, 26)).toBe(0);
    expect(navel.gunk).toBe(1);
    empty();
    expect(navel.rub(20, 60, 24, 60)).toBeNull();
    circles(1, 26);
    expect(navel.gunk).toBeLessThan(0.9);
    expect(navel.gunk).toBeGreaterThan(0.25);
  });

  it('is ticklish: she laughs now and then, and it never stops you', async () => {
    const { empty, circles, wait } = await open();
    empty();
    circles(1, 20);
    expect(wait(0.1)).toEqual([]);
    const laughs = Array.from({ length: 8 }, () => {
      circles(1, 50);
      return wait(0.1);
    }).flat();
    expect(laughs.length).toBeGreaterThanOrEqual(2);
    expect(laughs.length).toBeLessThanOrEqual(5);
    expect(new Set(laughs)).toEqual(new Set(['tickle']));
  });

  it('gives the stone to nobody who only pulls', async () => {
    const { navel, empty, clean, wiggle, x, y } = await open();
    expect(navel.pry(x, y)).toBe(false);
    empty();
    expect(navel.pry(x, y)).toBe(false);
    clean();
    expect(navel.pry(x + 150, y)).toBe(false);
    expect(navel.pry(x, y)).toBe(true);
    for (let d = 0; d < 150; d += 5) navel.pry(x + d, y);
    expect([navel.update(FRAME), navel.loose, navel.stoneOut]).toEqual([[], 0, 0]);
    navel.letGo();
    const events = wiggle(4);
    expect(events.every((e) => e === 'crack')).toBe(true);
    expect(events.length).toBeGreaterThanOrEqual(2);
    expect(navel.loose).toBeGreaterThan(0);
    expect(navel.loose).toBeLessThan(1);
  });

  it('keeps the stone as loose as it is when the finger goes up, and takes it back when you let go too early', async () => {
    const { navel, empty, clean, wiggle, wait, x, y } = await open();
    empty();
    clean();
    wiggle(4);
    const { loose } = navel;
    navel.letGo();
    wait(1);
    expect(navel.loose).toBe(loose);
    expect(wiggle(9)).toContain('loose');
    navel.letGo();
    navel.pry(x, y);
    for (let d = 0; d <= 40; d += 5) navel.pry(x, y + d);
    wait(0.1);
    expect(navel.stoneOut).toBeGreaterThan(0.3);
    expect(navel.step).toBe('haken');
    navel.letGo();
    wait(1);
    expect([navel.stoneOut, navel.step]).toEqual([0, 'haken']);
    navel.pry(x, y);
    for (let d = 0; d <= 100; d += 5) navel.pry(x, y + d);
    expect(wait(0.1)).toEqual(['plop']);
  });

  it('can be left with the stone still on the hook: then no box pops up', async () => {
    const { navel, empty, clean, wiggle, wait, x, y } = await open();
    empty();
    clean();
    wiggle(12);
    for (let d = 0; d <= 110; d += 5) navel.pry(x, y + d);
    wait(0.1);
    expect(navel.step).toBeNull();
    navel.openTo(0);
    expect(navel.box).toBeNull();
    wait(2);
    expect([navel.view, navel.holds, navel.busy]).toEqual([0, false, false]);
  });

  it('never goes back to dirty, whatever the finger does', async () => {
    for (const seed of [3, 4, 5]) {
      const { navel, x, y } = await open(seed === 4, seed);
      const r = makeRng(seed);
      const at = (): [number, number] => [x + (r() - 0.5) * 260, y + (r() - 0.5) * 260];
      let best = 0;
      for (let i = 0; i < 4000; i++) {
        const [a, b] = [at(), at()];
        [() => navel.grab(...a), () => navel.pull(...a), () => navel.rub(...a, ...b), () => navel.pry(...a), () => navel.letGo()][Math.floor(r() * 5)]();
        navel.update(FRAME);
        expect(navel.state).toBeGreaterThanOrEqual(best - 1e-9);
        best = navel.state;
      }
      expect(best).toBeCloseTo(1);
    }
  });

  it('comes and goes, and holds still in between when she wants less motion', async () => {
    const { navel, wait } = await open(true);
    expect([navel.view, navel.turning, navel.busy]).toEqual([1, false, false]);
    navel.openTo(0);
    expect(navel.turning).toBe(true);
    wait(1);
    expect([navel.view, navel.busy]).toEqual([0, false]);
  });

  it('needs fewer pictures while only the smell moves, and all of them for a finger', async () => {
    const { navel, x, y } = await open();
    const pictures = () => Array.from({ length: 60 }, () => (navel.update(1 / 60), navel.busy)).filter(Boolean).length;
    const smell = pictures();
    expect(smell).toBeGreaterThan(10);
    expect(smell).toBeLessThan(21);
    navel.grab(x, y);
    expect(pictures()).toBe(60);
  });
});
