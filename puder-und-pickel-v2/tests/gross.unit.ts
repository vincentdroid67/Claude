// The two grossest jobs: who stinks from the mouth, and who has a stone in the belly button.

import { describe, expect, it } from 'vitest';
import { generateDay, withTroubles, type Customer } from '../src/game/customer';
import { DEEP_DAY, dirtyNavel, dirtyThroat, withDeep } from '../src/game/gross';
import { EMPTY_ANALYSIS, checkReq, evaluate } from '../src/game/evaluate';
import { missingFor, reqLabel } from '../src/game/orders';
import { STARTER_PRODUCTS } from '../src/data/catalog';
import { ADULT } from '../src/game/back';

const BASES = Array.from({ length: 30 }, (_, i) => i + 1);
const DAYS = Array.from({ length: 24 }, (_, i) => i + 1);
const days = BASES.flatMap((base) =>
  DAYS.map((day) => {
    const before = generateDay(day, STARTER_PRODUCTS, base, [], base % 6);
    return { day, base, before, after: withDeep(day, before, base) };
  }),
);
const deep = (cs: Customer[]): Customer[] => cs.filter((c) => c.throat || c.navel);

describe('a stinking throat and a full belly button', () => {
  it('come on most days from day 3 on, one at a time, and take turns', () => {
    for (const { day, after } of days) {
      expect(deep(after).length).toBeLessThanOrEqual(day < DEEP_DAY ? 0 : 1);
      for (const c of deep(after)) expect([!!c.throat, !!c.navel]).toEqual(day % 2 ? [true, false] : [false, true]);
    }
    const late = days.filter((d) => d.day >= DEEP_DAY);
    for (const odd of [0, 1]) {
      const these = late.filter((d) => d.day % 2 === odd);
      const share = these.filter((d) => deep(d.after).length).length / these.length;
      expect(share).toBeGreaterThan(0.7);
      expect(share).toBeLessThan(0.97);
    }
  });

  it('change nothing else about the day, and pay for the trouble', () => {
    for (const { before, after } of days)
      after.forEach((c, i) => {
        if (!c.throat && !c.navel) return expect(c).toBe(before[i]);
        expect(c.reqs).toEqual([...before[i].reqs, { kind: c.throat ? 'throat' : 'navel' }]);
        expect(c.pay).toBeGreaterThan(before[i].pay + 8);
        expect({ ...c, throat: undefined, navel: undefined, reqs: [], pay: 0 }).toEqual({ ...before[i], throat: undefined, navel: undefined, reqs: [], pay: 0 });
      });
  });

  it('are fair: never in a hurry, never on top of everything else, no bare belly of a child', () => {
    for (const c of days.flatMap((d) => deep(d.after))) expect(['eilig', 'haertefall']).not.toContain(c.trait);
    for (const c of days.flatMap((d) => d.after).filter((x) => x.navel)) expect(c.age).toBeGreaterThanOrEqual(ADULT);
  });

  it('go to somebody who has little to do, and never into a mouth whose teeth are the job already', () => {
    const three = generateDay(5, STARTER_PRODUCTS, 3).map((c) => ({ ...c, age: 30, trait: undefined, reqs: c.reqs.slice(0, 2) }));
    const who = (day: number, change: Partial<Customer>) =>
      BASES.flatMap((base) => {
        const i = withDeep(day, three.map((c, k) => (k === 1 ? { ...c, ...change } : c)), base).findIndex((c) => c.throat || c.navel);
        return i < 0 ? [] : [i];
      });
    expect(who(5, {})).toContain(1);
    for (const change of [{ look: { ...three[1].look, smile: true } }, { trait: 'eilig' }, { trait: 'haertefall' }] as Partial<Customer>[]) expect(who(5, change)).not.toContain(1);
    for (const change of [{ age: 17 }, { ear: true }, { back: true }, { feet: 'corn' }, { cover: 'qualle' }] as Partial<Customer>[]) expect(who(6, change)).not.toContain(1);
    expect(who(6, { look: { ...three[1].look, smile: true } })).not.toContain(1);
  });

  it('come even when everybody is busy already, but not when nobody can', () => {
    const three = generateDay(6, STARTER_PRODUCTS, 3).map((c) => ({ ...c, age: 30, trait: undefined, ear: true }));
    expect(BASES.some((base) => deep(withDeep(6, three, base)).length)).toBe(true);
    const kids = three.map((c) => ({ ...c, age: 16 }));
    for (const base of BASES) expect(withDeep(6, kids, base)).toBe(kids);
  });

  it('are part of every day in the salon', () => {
    let found = 0;
    for (const base of BASES) for (const day of [5, 6, 7, 8]) found += deep(withTroubles(day, generateDay(day, STARTER_PRODUCTS, base), STARTER_PRODUCTS, base, 2)).length;
    expect(found / (BASES.length * 4)).toBeGreaterThan(0.7);
  });
});

describe('the wishes for a fresh breath and a clean belly button', () => {
  const at = (kind: 'throat' | 'navel', n: number) => checkReq({ kind }, { ...EMPTY_ANALYSIS, [kind]: n });

  it('say what is missing', () => {
    expect(reqLabel({ kind: 'throat' })).toBe('Frischer Atem');
    expect([0, 0.4, 0.6].map((n) => at('throat', n).hint)).toEqual(['Vergessen', 'Da stecken noch Brocken', 'Zunge abschaben']);
    expect(at('throat', 1)).toMatchObject({ done: true, hint: null });
    expect(reqLabel({ kind: 'navel' })).toBe('Sauberer Bauchnabel');
    expect([0, 0.4, 0.6].map((n) => at('navel', n).hint)).toEqual(['Vergessen', 'Noch nicht sauber', 'Da steckt noch ein Stein']);
    expect(at('navel', 1)).toMatchObject({ done: true, hint: null });
  });

  it('can be done by everybody, and count as much as the feet', () => {
    const skin = { total: 3, popped: 3, cleanPops: 3, messyPops: 0, mirrorGoo: 0 };
    const score = (kind: 'throat' | 'navel' | 'feet') => evaluate([{ kind }, { kind: 'mascara' }], { ...EMPTY_ANALYSIS, mascara: [1, 1] }, skin, 50).score;
    expect(missingFor([{ kind: 'throat' }, { kind: 'navel' }], [])).toEqual([]);
    expect([score('throat'), score('navel')]).toEqual([score('feet'), score('feet')]);
  });

  it('are added to the order of whoever has them', () => {
    const [c] = generateDay(5, STARTER_PRODUCTS, 3);
    expect([dirtyThroat(c).throat, dirtyThroat(c).reqs.at(-1)]).toEqual([true, { kind: 'throat' }]);
    expect([dirtyNavel(c).navel, dirtyNavel(c).reqs.at(-1)]).toEqual([true, { kind: 'navel' }]);
  });
});
