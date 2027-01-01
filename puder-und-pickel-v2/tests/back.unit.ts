// The back: who has one, what is on it, and that every order of the tools ends well.

import { describe, expect, it } from 'vitest';
import { PRODUCTS, STARTER_PRODUCTS } from '../src/data/catalog';
import { MOTIFS } from '../src/data/motifs';
import { BACK_DAY, FURS, GIANT, backPimples, backToday, badBack, withBack } from '../src/game/back';
import { generateDay, withTroubles, type Customer } from '../src/game/customer';
import { EMPTY_ANALYSIS, checkReq, evaluate } from '../src/game/evaluate';
import { reqLabel } from '../src/game/orders';
import { QUESTS, makeQuests } from '../src/game/quests';
import { defaultSave, newCounters, normalize } from '../src/game/save';
import { STICKERS, newStickers } from '../src/game/stickers';

describe('what is on the back', () => {
  const backs = Array.from({ length: 200 }, (_, seed) => backPimples(seed * 7919));
  const under = (p: { x: number; y: number }) => FURS.filter(([x, y]) => ((p.x - x) / 52) ** 2 + ((p.y - y) / 32) ** 2 < 1).length;

  it('is many small ones and one giant in the middle', () => {
    for (const list of backs) {
      expect(list).toHaveLength(19);
      expect(list.at(-1)).toEqual({ kind: 'vulkan', ...GIANT });
      const count = (kind: string) => list.filter((p) => p.kind === kind).length;
      expect([count('beule'), count('mitesser'), count('pustel'), count('vulkan')]).toEqual([4, 4, 10, 1]);
    }
  });

  it('lies on the skin, never on top of each other and never on the giant', () => {
    for (const list of backs) {
      const small = list.slice(0, -1);
      for (const [i, p] of small.entries()) {
        // the armpits and the towel are not skin
        expect(p.x).toBeGreaterThan(80);
        expect(p.x).toBeLessThan(320);
        expect(p.y).toBeGreaterThan(105);
        expect(p.y).toBeLessThan(425);
        expect(Math.hypot(p.x - GIANT.x, p.y - GIANT.y)).toBeGreaterThan(GIANT.size + p.size + 20);
        for (const q of small.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.y - q.y)).toBeGreaterThan(p.size + q.size + 2);
      }
    }
  });

  it('hides three small ones under every fur, all others you see at once', () => {
    for (const list of backs) {
      const small = list.slice(0, -1);
      expect(small.filter((p) => under(p) > 0)).toHaveLength(9);
      for (const [x, y] of FURS) expect(small.filter((p) => Math.hypot(p.x - x, p.y - y) < 45)).toHaveLength(3);
    }
  });

  it('is the same again for the same seed, and another for another', () => {
    expect(backPimples(5)).toEqual(backPimples(5));
    expect(backPimples(5)).not.toEqual(backPimples(6));
  });
});

describe('who has such a back', () => {
  const save = (day: number, ruecken: number, seedBase = 7) => ({ ...defaultSave(seedBase), day, totals: { ...defaultSave().totals, ruecken } });

  it('nobody in the first days, then every day until you have done one', () => {
    for (let day = 1; day < BACK_DAY; day++) expect(backToday(save(day, 0))).toBe(false);
    for (let day = BACK_DAY; day < 30; day++) expect(backToday(save(day, 0))).toBe(true);
  });

  it('later about every second day', () => {
    const share = [1, 2, 3].flatMap((base) => Array.from({ length: 200 }, (_, i) => backToday(save(BACK_DAY + i, 1, base)))).filter(Boolean).length / 600;
    expect(share).toBeGreaterThan(0.4);
    expect(share).toBeLessThan(0.6);
  });

  const dayOf = (day: number, base: number, back: boolean, stars = 2): Customer[] => withTroubles(day, generateDay(day, STARTER_PRODUCTS, base, [], stars), STARTER_PRODUCTS, base, stars, { back });

  it('is a grown-up with time, at most one a day, and nearly always somebody', () => {
    let found = 0;
    for (let base = 1; base <= 30; base++)
      for (let day = BACK_DAY; day < BACK_DAY + 12; day++) {
        const list = dayOf(day, base, true);
        const hers = list.filter((c) => c.back);
        expect(hers.length).toBeLessThanOrEqual(1);
        found += hers.length;
        for (const c of hers) {
          expect(c.age).toBeGreaterThanOrEqual(18);
          expect(['eilig', 'haertefall', 'waehlerisch']).not.toContain(c.trait);
          expect(c.feet).toBeUndefined();
          expect(c.reqs.filter((q) => q.kind === 'back')).toHaveLength(1);
        }
        for (const c of list) if (!c.back) expect(c.reqs.some((q) => q.kind === 'back')).toBe(false);
      }
    expect(found / 360).toBeGreaterThan(0.85);
  });

  it('comes instead of the feet, and when nobody can, the feet come as always', () => {
    for (let base = 1; base <= 30; base++)
      for (let day = BACK_DAY; day < BACK_DAY + 12; day++) {
        const list = dayOf(day, base, true);
        if (list.some((c) => c.back)) for (const c of list) expect(c.feet && c.trait !== 'haertefall').toBeFalsy();
        else expect(list).toEqual(dayOf(day, base, false));
      }
  });

  it('leaves the ear and the teeth to the others, so that one of them does not get everything', () => {
    let teeth = 0;
    for (let base = 1; base <= 30; base++)
      for (let day = BACK_DAY; day < BACK_DAY + 12; day++) {
        const list = dayOf(day, base, true);
        const hers = list.find((c) => c.back);
        if (!hers) continue;
        expect(hers.ear).toBeUndefined();
        teeth += list.filter((c) => c !== hers && c.look.smile).length;
        // dirty teeth as well only when nobody else can have them
        if (hers.look.smile) expect(list.filter((c) => c !== hers && !c.look.smile && c.trait !== 'eilig')).toEqual([]);
      }
    // the day is not empty because of that
    expect(teeth / 360).toBeGreaterThan(0.85);
  });

  it('leaves the day alone when it is not the day for it', () => {
    expect(dayOf(9, 5, false)).toEqual(withTroubles(9, generateDay(9, STARTER_PRODUCTS, 5, [], 2), STARTER_PRODUCTS, 5, 2));
  });

  it('is never a child, a regular, somebody in a hurry or somebody who wants too much already', () => {
    const three = generateDay(6, STARTER_PRODUCTS, 3).map((c) => ({ ...c, age: 30, trait: undefined }));
    const only = (change: Partial<Customer>) => withBack(6, three.map((c, i) => (i === 1 ? c : { ...c, ...change })), 3).map((c) => !!c.back);
    expect(only({ age: 17 })).toEqual([false, true, false]);
    expect(only({ regular: { id: 'lena', chapter: 0, of: 4 } })).toEqual([false, true, false]);
    expect(only({ trait: 'eilig' })).toEqual([false, true, false]);
    expect(only({ trait: 'haertefall' })).toEqual([false, true, false]);
    expect(only({ trait: 'waehlerisch' })).toEqual([false, true, false]);
    expect(only({ feet: 'corn' })).toEqual([false, true, false]);
    // somebody with dirty teeth only when nobody else is free
    expect(only({ ear: true })).toEqual([false, true, false]);
    // and when all three are like that, nobody
    const nobody: Partial<Customer>[] = [{ age: 17 }, { regular: { id: 'lena', chapter: 0, of: 4 } }, { trait: 'eilig' }, { trait: 'haertefall' }, { trait: 'waehlerisch' }, { feet: 'corn' }];
    for (const change of nobody) {
      const all = three.map((c) => ({ ...c, ...change }));
      expect(withBack(6, all, 3)).toBe(all);
    }
  });

  it('pays for it', () => {
    const [c] = generateDay(6, STARTER_PRODUCTS, 3);
    expect(badBack(c).pay).toBeGreaterThan(c.pay + 14);
    expect(badBack(c).wish).toBe(c.wish);
  });
});

describe('the wish for a beautiful back', () => {
  const at = (back: number) => checkReq({ kind: 'back' }, { ...EMPTY_ANALYSIS, back });

  it('says what is missing', () => {
    expect(reqLabel({ kind: 'back' })).toBe('Schöner Rücken');
    expect(at(0)).toMatchObject({ done: false, hint: 'Vergessen' });
    expect(at(0.45)).toMatchObject({ done: false, hint: 'Noch nicht sauber' });
    expect(at(0.75)).toMatchObject({ done: false, hint: 'Tattoo stechen' });
    expect(at(1)).toMatchObject({ done: true, hint: null });
  });

  it('counts as much as the teeth or the feet', () => {
    const skin = { total: 3, popped: 3, cleanPops: 3, messyPops: 0, mirrorGoo: 0 };
    const score = (kind: 'back' | 'feet') => evaluate([{ kind }, { kind: 'mascara' }], { ...EMPTY_ANALYSIS, mascara: [1, 1] }, skin, 50).score;
    expect(score('back')).toBeCloseTo(score('feet'));
  });
});

describe('what the game remembers about backs', () => {
  it('knows the tattoos and the day, and forgets nonsense', () => {
    const save = normalize({ ...defaultSave(3), tattoos: ['mond', 'anker', 'rose', 'mond', 7], plan: { day: 6, visits: [], back: true } });
    expect(save.tattoos).toEqual(['rose', 'mond']);
    expect(save.plan).toEqual({ day: 6, visits: [], back: true });
    expect(normalize({ ...defaultSave(3), tattoos: 'mond', plan: { day: 6, visits: [], back: 'ja' } })).toMatchObject({ tattoos: [], plan: { day: 6, visits: [] } });
    expect(normalize({ ...defaultSave(3), plan: { day: 6, visits: [], back: 'ja' } }).plan).not.toHaveProperty('back');
  });

  it('starts from zero in a save from before', () => {
    const { tattoos: _t, ...old } = defaultSave(3);
    const { ruecken: _r, wachs: _w, vulkan: _v, ...totals } = old.totals;
    const save = normalize({ ...old, totals });
    expect(save.tattoos).toEqual([]);
    expect([save.totals.ruecken, save.totals.wachs, save.totals.vulkan]).toEqual([0, 0, 0]);
  });

  it('has tasks for it only when somebody has such a back', () => {
    const customers = generateDay(6, STARTER_PRODUCTS, 3);
    const mine = QUESTS.filter((q) => ['ruecken', 'wachs', 'vulkan'].includes(q.key));
    expect(mine).toHaveLength(3);
    for (const q of mine) {
      expect(q.target({ day: 6, customers, owned: [] })).toBeNull();
      expect(q.target({ day: 6, customers: [badBack(customers[0]), customers[1]], owned: [] })).toBeGreaterThan(0);
    }
    const days = Array.from({ length: 60 }, (_, i) => makeQuests({ day: 6 + i, customers: customers.map((c, k) => (k ? c : badBack(c))), owned: PRODUCTS.map((p) => p.id) }, 5));
    expect(days.some((list) => list.some((q) => q.id === 'ruecken'))).toBe(true);
  });

  it('has a sticker for the back, the wax, the giant and all six tattoos', () => {
    const fresh = (change: object) => newStickers({ ...defaultSave(3), ...change });
    const totals = (change: object) => ({ totals: { ...defaultSave().totals, ...newCounters(), ...change } });
    expect(fresh(totals({ ruecken: 1 }))).toContain('ruecken');
    expect(fresh(totals({ wachs: 9 }))).not.toContain('wachs');
    expect(fresh(totals({ wachs: 10 }))).toContain('wachs');
    expect(fresh(totals({ vulkan: 1 }))).toContain('vulkan');
    expect(fresh({ tattoos: MOTIFS.slice(1) })).not.toContain('tattoos');
    expect(fresh({ tattoos: [...MOTIFS] })).toContain('tattoos');
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
  });
});
