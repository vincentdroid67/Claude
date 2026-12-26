import { describe, expect, it } from 'vitest';
import { area, sampleClosed, type Pt } from '../src/render/geom';
import { Peel } from '../src/render/peel';

const SQUARE: Pt[] = [[0, 0], [100, 0], [100, 40], [0, 40]];

describe('a sheet that is pulled off', () => {
  it('goes round a shape with as many points as you ask for', () => {
    const points = sampleClosed(SQUARE, 5);
    expect(points).toHaveLength(20);
    // it goes through every corner
    for (const corner of SQUARE) expect(points).toContainEqual(corner);
  });

  it('knows how big a shape is, whichever way round it is drawn', () => {
    expect(area(SQUARE)).toBe(4000);
    expect(area([...SQUARE].reverse())).toBe(4000);
  });

  it('starts at the side you pull away from', () => {
    const peel = new Peel(SQUARE);
    peel.grab(90, 20);
    expect(peel.length).toBe(0);
    peel.pull(60, 20);
    // the loose part folds over, so the edge moves slower than the finger
    expect(peel.length).toBeGreaterThan(15);
    expect(peel.length).toBeLessThan(30);
    const [a, b] = peel.edge!;
    expect(a[0]).toBeCloseTo(100 - peel.length);
    expect(b[0]).toBeCloseTo(100 - peel.length);
  });

  it('leaves the rest on the skin when it tears', () => {
    const peel = new Peel(SQUARE);
    peel.grab(90, 20);
    peel.pull(23, 20);
    const rest = peel.rest;
    expect(Math.max(...rest.map((p) => p[0]))).toBeCloseTo(100 - peel.length);
    expect(area(rest)).toBeCloseTo((100 - peel.length) * 40);
  });

  it('has no edge and leaves everything before the first tug', () => {
    const peel = new Peel(SQUARE);
    expect(peel.edge).toBeNull();
    expect(area(peel.rest)).toBe(4000);
  });
});
