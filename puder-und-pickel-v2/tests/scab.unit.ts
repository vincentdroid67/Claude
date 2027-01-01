import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PimpleSpec } from '../src/game/customer';
import { area } from '../src/render/geom';
import type { Goo } from '../src/render/goo';
import { PimpleSim, type PimpleEvent } from '../src/render/pimples';
import { Scab } from '../src/render/scab';

const FRAME = 1 / 60;
const SIZE = 15;

/** Drags a finger from one point to the other, so many units a second. */
function drag(scab: Scab, from: [number, number], to: [number, number], speed: number): { seconds: number; end: 'tear' | 'off' | null } {
  const way = Math.hypot(to[0] - from[0], to[1] - from[1]);
  expect(scab.grab(...from)).toBe(true);
  for (let done = 0; done < way; ) {
    done = Math.min(way, done + speed * FRAME);
    const k = done / way;
    const end = scab.pull(from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k, FRAME);
    if (end) return { seconds: done / speed, end };
  }
  scab.release();
  return { seconds: way / speed, end: null };
}

describe('a scab', () => {
  it('comes off in one piece when you are slow', () => {
    for (let seed = 1; seed < 20; seed++) {
      const scab = new Scab(SIZE, seed);
      const { seconds, end } = drag(scab, [-SIZE * 0.8, 0], [SIZE * 4, 6], 35);
      expect(end).toBe('off');
      expect(seconds).toBeGreaterThan(0.8);
      expect([scab.torn, scab.share]).toEqual([false, 1]);
    }
  });

  it('tears when you are fast, and the rest still sticks', () => {
    for (const from of [[-12, 0], [0, 12], [9, -8]] as [number, number][]) {
      const scab = new Scab(SIZE, 4);
      const whole = area(scab.outline);
      const { end } = drag(scab, from, [-from[0] * 6, -from[1] * 6], 260);
      expect(end).toBe('tear');
      scab.snap();
      expect(scab.torn).toBe(true);
      expect(scab.share).toBeGreaterThan(0.05);
      expect(scab.share).toBeLessThan(0.95);
      expect(area(scab.outline)).toBeCloseTo(whole * (1 - scab.share), 0);
      // what is left comes off slowly, from any side
      const [x, y] = scab.middle;
      expect(drag(scab, [x, y], [x + 50, y + 20], 30).end).toBe('off');
      expect(scab.share).toBe(1);
    }
  });

  it('warns you before it tears', () => {
    const scab = new Scab(SIZE, 2);
    scab.grab(-10, 0);
    let warned = 0;
    for (let x = -10, i = 1; i < 200; i++) {
      x += 120 * FRAME;
      const end = scab.pull(x, 0, FRAME);
      if (scab.tight > 0.4 && !warned) warned = i;
      if (end) {
        expect(end).toBe('tear');
        expect((i - warned) * FRAME).toBeGreaterThan(0.08);
        break;
      }
    }
    expect(warned).toBeGreaterThan(0);
  });

  it('a short jerk is forgiven', () => {
    const scab = new Scab(SIZE, 2);
    scab.grab(-10, 0);
    let x = -10;
    let end: string | null = null;
    for (let i = 0; i < 400 && !end; i++) {
      x += (i % 20 < 2 ? 150 : 30) * FRAME;
      end = scab.pull(x, Math.sin(i) * 0.4, FRAME);
    }
    expect([end, scab.torn]).toEqual(['off', false]);
  });

  it('what is loose stays loose when you let go', () => {
    const scab = new Scab(SIZE, 7);
    drag(scab, [-11, 0], [14, 0], 30);
    const half = scab.share;
    expect(half).toBeGreaterThan(0.2);
    expect(half).toBeLessThan(0.9);
    expect(scab.grab(80, 80)).toBe(false);
    drag(scab, [14, 0], [20, 0], 30);
    expect(scab.share).toBeGreaterThan(half);
  });
});

describe('a scab on a face', () => {
  const sizes: number[] = [];
  const goo = { spurt: vi.fn(), burst: vi.fn(), fling: vi.fn() } as unknown as Goo;
  const spec: PimpleSpec = { kind: 'schorf', x: 120, y: 250, size: SIZE };
  let sim: PimpleSim;

  beforeEach(() => {
    sizes.length = 0;
    sim = new PimpleSim([spec], goo);
    sim.active = sim.hit(spec.x + 4, spec.y - 4);
  });

  /** Pulls to the right with this speed until something happens. */
  const pull = (speed: number): PimpleEvent[] => {
    const all: PimpleEvent[] = [];
    let [x, now] = [spec.x - 10, 1000];
    expect(sim.grab(x, spec.y, now)).toBe(true);
    for (let i = 0; i < 600 && sim.active?.grip; i++) {
      x += speed * FRAME;
      now += FRAME * 1000;
      all.push(...sim.pull(x, spec.y, now));
      sim.update(FRAME);
    }
    return all;
  };

  it('is found with the finger, and only there', () => {
    expect(sim.active?.kind).toBe('schorf');
    expect(sim.grab(spec.x + 60, spec.y, 1000)).toBe(false);
  });

  it('slowly: clean, with pus under it, and the crust falls down', () => {
    const events = pull(32);
    const [p] = sim.pimples;
    // you hear and feel how it cracks
    expect(events.filter((e) => e.type === 'crack').length).toBeGreaterThan(8);
    expect(events.filter((e) => e.type !== 'crack')).toMatchObject([{ type: 'pop', clean: true }]);
    expect([p.popped, p.messy, sim.left]).toEqual([true, false, 0]);
    expect(p.residue).toBeGreaterThan(0.5);
    expect(sim.sticky).toBe('pus');
    expect(sim.busy).toBe(true);
    for (let i = 0; i < 300; i++) sim.update(FRAME);
    for (let i = 0; i < 12; i++) for (let y = 230; y < 330; y += 10) for (let x = 90; x < 160; x += 10) sim.wipe(x, y, 20);
    expect(sim.sticky).toBeNull();
  });

  it('fast: a warning, it tears and bleeds, and the rest has to come off too', () => {
    const first = pull(130);
    expect(first.map((e) => e.type).filter((t) => t !== 'crack')).toEqual(['tight', 'ouch']);
    const [p] = sim.pimples;
    expect([p.popped, sim.ouches, sim.left]).toEqual([false, 1, 1]);
    expect(p.progress).toBeGreaterThan(0.1);
    for (let i = 0; i < 200; i++) sim.update(FRAME);
    expect(sim.sticky).toBe('blood');
    // that can be wiped off at once
    for (let i = 0; i < 6; i++) for (let y = 240; y < 320; y += 8) for (let x = 90; x < 150; x += 8) sim.wipe(x, y, 20);
    expect(sim.sticky).toBeNull();
    const second = pull(32);
    expect(second[second.length - 1]).toMatchObject({ type: 'pop', clean: false });
    expect([p.popped, p.messy, p.blood]).toEqual([true, true, 1]);
  });

  it('does not feel a squeeze', () => {
    sim.holding = true;
    for (let i = 0; i < 200; i++) expect(sim.update(FRAME)).toEqual([]);
    expect(sim.pimples[0].popped).toBe(false);
  });
});
