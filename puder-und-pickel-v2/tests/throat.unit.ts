// A throat full of tonsil stones: press them out, leave the uvula alone, scrape the tongue.

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { Goo } from '../src/render/goo';
import type { Throat as Gullet, ThroatEvent } from '../src/render/throat';
import { rows, stubPaper } from './paper';

beforeAll(stubPaper);
afterAll(() => vi.unstubAllGlobals());

const FRAME = 1 / 30;
const LOOK = { seed: 7, skin: { base: '#E8B08A', shade: '#C98E72', light: '#F6D9C2', lip: '#C67576', blush: '#E68A80' } };

async function open(calm = false, seed = LOOK.seed) {
  const { Throat, UVULA } = await import('../src/render/throat');
  const goo = { spurt: vi.fn() };
  const throat: Gullet = new Throat({ ...LOOK, seed } as never, goo as unknown as Goo, calm);
  /** so many seconds with the finger where it is */
  const wait = (seconds: number): ThroatEvent[] => Array.from({ length: Math.round(seconds / FRAME) }, () => throat.update(FRAME)).flat();
  /** Presses one stone out, as a calm finger does. Returns what happened and how long it took. */
  const squeeze = (i: number): { events: ThroatEvent[]; seconds: number; taps: number } => {
    const s = throat.stones[i];
    const events: ThroatEvent[] = [];
    let [seconds, taps, down] = [0, 0, false];
    while (!s.gone && seconds < 20) {
      if (!down && throat.pressure < 0.05) {
        throat.press(s.x, s.y);
        taps++;
        down = true;
      } else if (throat.pressure > 0.7) {
        throat.letGo();
        down = false;
      }
      events.push(...throat.update(FRAME));
      seconds += FRAME;
    }
    return { events, seconds, taps };
  };
  const all = () => {
    throat.stones.forEach((_, i) => {
      squeeze(i);
      throat.letGo();
      wait(0.5);
    });
  };
  const scrape = () => {
    for (let n = 0; n < 12 && throat.coat; n++) {
      const way = rows(92, 288, 216, 130, 18);
      way.slice(1).forEach((p, i) => throat.scrape(...way[i], ...p));
    }
    throat.letGo();
  };
  throat.openTo(1);
  wait(1);
  return { throat, goo, wait, squeeze, all, scrape, UVULA };
}

describe('a throat that stinks', () => {
  it('has five stones, then a tongue with a thick coat', async () => {
    const { throat, all, scrape } = await open();
    expect([throat.stones.length, throat.stonesLeft, throat.step, throat.state]).toEqual([5, 5, 'staebchen', 0]);
    all();
    expect([throat.stonesLeft, throat.step]).toEqual([0, 'schaber']);
    expect(throat.state).toBeCloseTo(0.6);
    scrape();
    expect([throat.coat, throat.step]).toEqual([0, null]);
    expect(throat.state).toBeCloseTo(1);
  });

  it('gives a stone to everybody who presses calmly, the fat one needs a second try', async () => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const { throat, squeeze } = await open(false, seed);
      const taps = throat.stones.map((_, i) => {
        const { events, seconds, taps } = squeeze(i);
        expect(events).toEqual(['plop']);
        expect(seconds).toBeLessThan(6);
        throat.letGo();
        return taps;
      });
      expect(Math.max(...taps)).toBe(2);
      expect(taps.filter((n) => n === 1).length).toBeGreaterThanOrEqual(3);
    }
  });

  it('keeps the stone on the swab until the finger goes up', async () => {
    const { throat, squeeze, wait } = await open();
    squeeze(0);
    expect(throat.holds).toBe(true);
    // the next one on this side has to wait
    const [first, ...more] = throat.stones;
    const next = more.find((n) => n.x < 200 === first.x < 200)!;
    throat.press(next.x, next.y);
    wait(1);
    expect([throat.pressure, next.out]).toEqual([0, 0]);
    throat.letGo();
    expect(throat.holds).toBe(false);
    expect(throat.press(next.x, next.y)).toBe(true);
    wait(1);
    expect(next.out).toBeGreaterThan(0);
  });

  it('makes her gag when you press too hard, and then nobody can press for a moment', async () => {
    const { throat, wait, goo } = await open();
    const s = throat.stones.reduce((a, b) => (a.r > b.r ? a : b));
    throat.press(s.x, s.y);
    const events = wait(4);
    expect(events).toEqual(['too-hard']);
    expect(goo.spurt).toHaveBeenCalled();
    expect([throat.pressure, s.gone]).toEqual([0, false]);
    throat.letGo();
    throat.press(s.x, s.y);
    expect(wait(0.3)).toEqual([]);
    throat.letGo();
    wait(1.5);
    expect(throat.press(s.x, s.y)).toBe(true);
    wait(0.5);
    expect(throat.pressure).toBeGreaterThan(0.2);
  });

  it('makes her gag when the swab touches the uvula', async () => {
    const { throat, wait, UVULA } = await open();
    throat.press(130, 210);
    expect(wait(0.1)).toEqual([]);
    // straight across, slowly or in one go: that goes wrong
    for (let x = 140; x <= 270; x += 10) throat.press(x, 210);
    expect(wait(0.1)).toEqual(['uvula']);
    throat.letGo();
    wait(2);
    throat.press(270, 210);
    throat.press(130, 210);
    expect(wait(0.1)).toEqual(['uvula']);
    throat.letGo();
    wait(2);
    expect(throat.press(...UVULA)).toBe(false);
    expect(wait(0.1)).toEqual(['uvula']);
    throat.letGo();
    wait(2);
    // below it there is room, and up in the air nothing happens
    throat.press(130, 260);
    throat.press(270, 260);
    throat.letGo();
    throat.press(130, 210);
    expect(wait(0.1)).toEqual([]);
  });

  it('is never so narrow that a stone cannot be reached without the uvula', async () => {
    for (let seed = 1; seed < 40; seed++) {
      const { throat, wait } = await open(false, seed);
      for (const s of throat.stones)
        for (const [dx, dy] of [[0, 0], [s.x < 200 ? 9 : -9, 0], [0, 10], [0, -10]]) {
          expect(throat.press(s.x + dx, s.y + dy)).toBe(true);
          expect(wait(0.04)).toEqual([]);
          throat.letGo();
          wait(0.1);
        }
    }
  });

  it('lets her swallow the stone that is on the swab when she gags', async () => {
    const { throat, squeeze, wait, scrape, UVULA } = await open();
    squeeze(0);
    throat.press(...UVULA);
    expect(wait(0.1)).toEqual(['uvula', 'swallow']);
    expect([throat.holds, throat.stonesLeft]).toEqual([false, 4]);
    throat.letGo();
    wait(2);
    for (let i = 1; i < 5; i++) {
      squeeze(i);
      throat.letGo();
    }
    scrape();
    // it does not come back
    expect(throat.bag!.stones).toHaveLength(4);
  });

  it('puts everything into one bag at the end, and that is held up for a moment', async () => {
    for (const calm of [false, true]) {
      const { throat, all, scrape, wait } = await open(calm);
      all();
      expect(throat.bag).toBeNull();
      scrape();
      expect(throat.bag!.stones).toHaveLength(5);
      expect(throat.busy).toBe(true);
      expect(wait(5)).toEqual(['bag-gone']);
      expect(throat.bag).toBeNull();
      expect(throat.busy).toBe(false);
    }
  });

  it('gives the tongue free only where the scraper was', async () => {
    const { throat, all } = await open();
    expect(throat.scrape(20, 20, 24, 24)).toBeNull();
    all();
    const before = throat.coat;
    throat.scrape(140, 340, 180, 340);
    expect(throat.coat).toBeLessThan(before);
    expect(throat.coat).toBeGreaterThan(0.5);
    expect(throat.slime).toBeGreaterThan(0);
    throat.letGo();
    expect(throat.slime).toBe(0);
  });

  it('comes close and goes away again, and holds still in between', async () => {
    const { throat, wait } = await open();
    expect([throat.view, throat.turning]).toEqual([1, false]);
    throat.openTo(0);
    expect(throat.turning).toBe(true);
    wait(1);
    expect([throat.view, throat.busy]).toEqual([0, false]);
  });

  it('needs fewer pictures while only the smell moves, and all of them for a finger', async () => {
    const { throat } = await open();
    const pictures = () => Array.from({ length: 60 }, () => (throat.update(1 / 60), throat.busy)).filter(Boolean).length;
    const smell = pictures();
    expect(smell).toBeGreaterThan(10);
    expect(smell).toBeLessThan(21);
    throat.press(throat.stones[0].x, throat.stones[0].y);
    expect(pictures()).toBe(60);
  });
});
