import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/game/rng';
import { Dirt } from '../src/render/dirt';
import { Flies, MAX_FLIES } from '../src/render/flies';

const [W, H] = [340, 520];
const FRAME = 1 / 30;

const mirror = (): Dirt => {
  const dirt = new Dirt();
  dirt.resize(W, H);
  return dirt;
};
/** Wipes all of it, line by line. */
const wipeAll = (dirt: Dirt) => {
  for (let n = 0; n < 3; n++) for (let y = 0; y <= H; y += 20) dirt.rub(0, y, W, y, 28);
};

describe('where the mirror is dirty', () => {
  it('knows the places, and forgets them under the cloth', () => {
    const dirt = mirror();
    expect([dirt.share, dirt.pick(() => 0.5)]).toEqual([0, null]);
    dirt.add(100, 200, 30);
    expect(dirt.share).toBeGreaterThan(0.005);
    expect(dirt.share).toBeLessThan(0.05);
    expect([dirt.at(100, 200), dirt.at(250, 400)]).toEqual([true, false]);
    const [x, y] = dirt.pick(() => 0.5)!;
    expect(Math.hypot(x - 100, y - 200)).toBeLessThan(40);
    wipeAll(dirt);
    expect([dirt.share, dirt.at(100, 200)]).toEqual([0, false]);
  });

  it('even the smallest drop is somewhere', () => {
    const dirt = mirror();
    dirt.add(3, 517, 1);
    expect(dirt.at(3, 517)).toBe(true);
  });

  it('a phone that is turned round keeps its dirt', () => {
    const dirt = mirror();
    dirt.add(W / 2, H / 2, 20);
    dirt.resize(500, 300);
    expect(dirt.at(250, 150)).toBe(true);
    dirt.clear();
    expect(dirt.share).toBe(0);
  });
});

describe('flies', () => {
  const visit = (seed = 3, calm = false) => {
    const dirt = mirror();
    const bites: [number, number][] = [];
    const flies = new Flies(dirt, (x, y) => bites.push([x, y]), makeRng(seed));
    flies.calm = calm;
    const wait = (seconds: number, each?: () => void) => {
      for (let t = 0; t < seconds; t += FRAME) {
        flies.update(FRAME, W, H);
        each?.();
      }
    };
    return { dirt, flies, bites, wait };
  };
  const mess = (dirt: Dirt) => {
    for (const [x, y, r] of [[90, 140, 34], [220, 200, 40], [150, 330, 30], [260, 420, 26]]) dirt.add(x, y, r);
  };

  it('nobody comes to a clean mirror, or to a tiny drop', () => {
    const { dirt, flies, wait } = visit();
    wait(40);
    dirt.add(100, 100, 3);
    wait(40);
    expect(flies.count).toBe(0);
  });

  it('they smell it after a while, one after the other, and never too many', () => {
    const { dirt, flies, wait } = visit();
    mess(dirt);
    wait(3);
    expect(flies.count).toBe(0);
    wait(8);
    expect(flies.count).toBeGreaterThan(0);
    let most = 0;
    wait(90, () => (most = Math.max(most, flies.count)));
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThanOrEqual(MAX_FLIES);
  });

  it('whoever cleans at once never sees one', () => {
    const { dirt, flies, wait } = visit();
    for (let n = 0; n < 8; n++) {
      mess(dirt);
      wait(3.5);
      wipeAll(dirt);
      wait(2);
    }
    expect(flies.count).toBe(0);
  });

  it('they land on the dirt and sip', () => {
    for (let seed = 1; seed < 12; seed++) {
      const { dirt, flies, bites, wait } = visit(seed);
      mess(dirt);
      const places: boolean[] = [];
      wait(40, () => {
        for (const f of flies.list) if (f.state === 'sits' && f.t < FRAME * 1.5) places.push(dirt.at(f.x, f.y));
      });
      expect(places.length).toBeGreaterThan(2);
      expect(places.every(Boolean)).toBe(true);
      expect(bites.length).toBeGreaterThan(3);
      for (const [x, y] of bites) expect(x >= 0 && y >= 0 && x <= W && y <= H).toBe(true);
    }
  });

  it('they fly away from a hand, and for good when the mirror is clean', () => {
    const { dirt, flies, wait } = visit();
    mess(dirt);
    wait(25, () => undefined);
    const sitting = () => flies.list.find((f) => f.state === 'sits');
    for (let i = 0; i < 300 && !sitting(); i++) wait(FRAME);
    const f = sitting()!;
    flies.shoo(f.x + 60, f.y);
    expect(f.state).toBe('sits');
    flies.shoo(f.x + 12, f.y + 8);
    expect(f.state).toBe('air');
    wipeAll(dirt);
    wait(6);
    expect(flies.count).toBe(0);
  });

  it('a quick finger hits one', () => {
    const { dirt, flies, wait } = visit();
    mess(dirt);
    for (let i = 0; i < 1200 && !flies.list.some((f) => f.state === 'sits'); i++) wait(FRAME);
    const f = flies.list.find((q) => q.state === 'sits')!;
    const before = flies.count;
    expect(flies.swat(f.x + 40, f.y)).toBeNull();
    expect(flies.swat(f.x + 5, f.y - 6)).toBe(f);
    expect(flies.count).toBe(before - 1);
  });

  it('on a big mirror they are bigger: easier to hit, with a longer trunk and a bigger sip', () => {
    /** How far from its middle you still hit one, and how far away it sips. */
    const fly = (w: number, h: number) => {
      const dirt = new Dirt();
      dirt.resize(w, h);
      for (let i = 0; i < 4; i++) dirt.add(w * (0.2 + i * 0.2), h / 2, w / 8);
      const sips: number[][] = [];
      const flies = new Flies(dirt, (...sip) => sips.push(sip), makeRng(3));
      for (let t = 0; t < 60 && !sips.length; t += FRAME) flies.update(FRAME, w, h);
      const f = flies.list.find((q) => q.sips)!;
      let far = 0;
      while (near(flies, f, far + 1)) far++;
      return { far, trunk: Math.hypot(sips[0][0] - f.x, sips[0][1] - f.y), sip: sips[0][2] };
    };
    const near = (flies: Flies, f: { x: number; y: number }, far: number): boolean => {
      const { list } = flies;
      const hit = flies.swat(f.x + far, f.y) === f;
      flies.list = list;
      return hit;
    };
    const [small, big] = [fly(260, 400), fly(520, 780)];
    expect(small.far).toBe(16);
    for (const what of ['far', 'trunk', 'sip'] as const) expect(big[what] / small[what]).toBeCloseTo(1.9, 0);
  });

  it('with less motion nothing flies: they sit there, and then they are gone', () => {
    const { dirt, flies, wait } = visit(3, true);
    mess(dirt);
    const seen = new Map<object, string>();
    wait(40, () => {
      for (const f of flies.list) {
        const at = `${Math.round(f.x)} ${Math.round(f.y)}`;
        expect(f.state).toBe('sits');
        expect(seen.get(f) ?? at).toBe(at);
        seen.set(f, at);
      }
    });
    expect(seen.size).toBeGreaterThan(1);
    wipeAll(dirt);
    wait(1);
    expect(flies.count).toBe(0);
  });

  it('asks for a new picture only when something moves', () => {
    const { dirt, flies } = visit();
    expect(flies.update(FRAME, W, H)).toBe(false);
    mess(dirt);
    let pictures = 0;
    for (let t = 0; t < 30; t += FRAME) if (flies.update(FRAME, W, H)) pictures++;
    expect(pictures).toBeGreaterThan(100);
    flies.clear();
    expect([flies.count, flies.update(FRAME, W, H)]).toEqual([0, false]);
  });
});
