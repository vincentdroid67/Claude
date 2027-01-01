import { describe, expect, it } from 'vitest';
import type { PimpleSpec } from '../src/game/customer';
import { LEEWAY, SMALL_ROW, isPerfect, untilShow } from '../src/game/perfect';
import type { Goo } from '../src/render/goo';
import { PimpleSim, type PimpleEvent } from '../src/render/pimples';
import { SlowMotion } from '../src/render/slowmo';

const FRAME = 1 / 60;
/** As big as they are on a face. */
const SIZE: Partial<Record<PimpleSpec['kind'], number>> = { riesig: 16, beule: 10, sieb: 13 };

describe('time in the mirror', () => {
  const run = (slow: SlowMotion, seconds: number) => {
    let inside = 0;
    for (let i = 0; i < Math.round(seconds / FRAME); i++) inside += slow.step(FRAME);
    return inside;
  };

  it('runs like always when nothing special happens', () => {
    const slow = new SlowMotion();
    expect(slow.step(FRAME)).toBe(FRAME);
    expect([slow.on, slow.depth]).toEqual([false, 0]);
  });

  it('gets slow for a while and then catches up by itself', () => {
    const slow = new SlowMotion();
    slow.start(2);
    run(slow, 0.3);
    expect(slow.on).toBe(true);
    expect(slow.depth).toBeGreaterThan(0.9);
    // a quarter of the time or less
    expect(run(slow, 1)).toBeLessThan(0.3);
    run(slow, 2);
    expect([slow.on, slow.depth]).toEqual([false, 0]);
    expect(slow.step(FRAME)).toBe(FRAME);
  });

  it('ends at once when somebody does not want to wait', () => {
    const slow = new SlowMotion();
    slow.start(3);
    run(slow, 0.5);
    slow.stop();
    expect(slow.on).toBe(false);
    run(slow, 0.8);
    expect(slow.depth).toBe(0);
  });
});

describe('squeezing perfectly', () => {
  /** Squeezes all of them one after the other. `press`: how hard, second by second. */
  const squeeze = (kinds: PimpleSpec['kind'][], press: (t: number) => number, calm = false) => {
    const fat: number[] = [];
    const goo = { spurt: () => {}, fling: () => {}, burst: (_x: number, _y: number, _k: string, big: number) => fat.push(big) } as unknown as Goo;
    const sim = new PimpleSim(kinds.map((kind, i) => ({ kind, x: 100 + i * 60, y: 100, size: SIZE[kind] ?? 5 })), goo, [], calm);
    const events: PimpleEvent[] = [];
    for (const p of sim.pimples) {
      sim.active = p;
      sim.pressure = 0;
      for (let t = 0; t < 60 && !p.popped; t += FRAME) {
        sim.pinchTarget = press(t);
        events.push(...sim.update(FRAME));
      }
    }
    const pops = events.flatMap((e) => (e.type === 'pop' ? [e.perfect] : []));
    return { sim, pops, fat, swells: events.filter((e) => e.type === 'swell').length };
  };
  const steady = () => 0.55;

  it('a big one swells up first and then bursts like never before', () => {
    const { pops, fat, swells, sim } = squeeze(['beule'], steady);
    expect([pops, swells, fat.length]).toEqual([[true], 1, 1]);
    expect(sim.pimples[0].messy).toBe(false);
  });

  it('the bigger it is, the more flies around', () => {
    expect(squeeze(['riesig'], steady).fat[0]).toBeGreaterThan(squeeze(['pustel', 'pustel', 'pustel'], steady).fat[0]);
  });

  it('a slip out of the green is not perfect', () => {
    const { pops, swells } = squeeze(['beule'], (t) => (t > 1 && t < 2 ? 0.1 : 0.55));
    expect([pops, swells]).toEqual([[false], 0]);
  });

  it('too hard is not perfect', () => {
    const { pops, swells } = squeeze(['beule'], (t) => (t > 1 && t < 1.8 ? 0.95 : 0.55));
    expect([pops, swells]).toEqual([[false], 0]);
  });

  it('a tiny wobble is forgiven', () => {
    expect(isPerfect({ off: LEEWAY * 0.8 })).toBe(true);
    expect(isPerfect({ off: LEEWAY * 1.1 })).toBe(false);
  });

  it('of the small ones every third in a row gets the big show', () => {
    const { pops, swells } = squeeze(['pustel', 'mitesser', 'pustel', 'pustel'], steady);
    expect(pops).toEqual([true, true, true, true]);
    expect(swells).toBe(1);
    expect([1, 2, 3, 4].map((row) => untilShow('pustel', row))).toEqual([2, 1, 0, 2]);
    expect(untilShow('riesig', 1)).toBe(0);
    expect(SMALL_ROW).toBe(3);
  });

  it('a mistake starts the row again', () => {
    let n = 0;
    const sloppy = (t: number) => {
      if (t === 0) n++;
      return n === 3 && t > 0.6 && t < 1.2 ? 0 : 0.55;
    };
    expect(squeeze(['pustel', 'pustel', 'pustel', 'pustel', 'pustel'], sloppy).swells).toBe(0);
  });

  it('whoever asked for less motion gets the big splash, but no show', () => {
    const { pops, swells, fat } = squeeze(['riesig'], steady, true);
    expect([pops, swells, fat.length]).toEqual([[true], 0, 1]);
  });

  it('on a back only the giant gets a show, and only the red counts for it', () => {
    const goo = { spurt: () => {}, burst: () => {} } as unknown as Goo;
    const sim = new PimpleSim([{ kind: 'vulkan', x: 100, y: 100, size: 40 }], goo);
    const [p] = sim.pimples;
    sim.active = p;
    const events: PimpleEvent[] = [];
    // after every part the finger has to let go and press again
    for (let t = 0; t < 60 && !p.popped; t += FRAME) {
      sim.pinchTarget = t % 3 < 1 ? 0 : 0.55;
      events.push(...sim.update(FRAME));
    }
    expect(events.filter((e) => e.type === 'swell')).toHaveLength(1);
    sim.show = false;
    expect(events.some((e) => e.type === 'pop' && e.perfect)).toBe(true);
  });

  it('whoever walks away while it swells still gets it out', () => {
    const { sim } = squeeze([], steady);
    expect(sim.finish()).toEqual([]);
    const goo = { spurt: () => {}, burst: () => {} } as unknown as Goo;
    const one = new PimpleSim([{ kind: 'beule', x: 100, y: 100, size: 10 }], goo);
    one.active = one.pimples[0];
    for (let t = 0; t < 30 && !one.pimples[0].swell; t += FRAME) {
      one.pinchTarget = 0.55;
      one.update(FRAME);
    }
    expect(one.pimples[0].popped).toBe(false);
    expect(one.finish()).toMatchObject([{ type: 'pop', clean: true, perfect: true }]);
    expect(one.pimples[0].popped).toBe(true);
  });
});
