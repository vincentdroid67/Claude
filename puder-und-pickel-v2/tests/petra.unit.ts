// Botch-Petra across the street: her sign, her pages in the newspaper, her customers, and her end.

import { describe, expect, it } from 'vitest';
import { generateDay, withTroubles, type Customer } from '../src/game/customer';
import { checkReq, EMPTY_ANALYSIS } from '../src/game/evaluate';
import { BOTCHES, LETTERS, PER_LETTER, PETRA_DAY, PETRA_PAGES, PETRA_POINTS, SELF_MADE } from '../src/data/petra';
import { botchToday, duePage, lettersLit, petraBroke, petraLoses, petraOpen, pointsLeft, turnPage, withBotch } from '../src/game/petra';
import { defaultSave, newCounters, normalize, type SaveData } from '../src/game/save';
import { newRegularState, planDay, regularCustomer } from '../src/game/regulars';
import { regularById } from '../src/data/regulars';
import { questDef } from '../src/game/quests';
import { STICKERS } from '../src/game/stickers';
import { STARTER_PRODUCTS } from '../src/data/catalog';

const KINDS = Object.keys(BOTCHES) as (keyof typeof BOTCHES)[];
const LAST = PETRA_PAGES.length - 1;

const saveWith = (patch: Partial<SaveData>): SaveData => ({ ...defaultSave(7), day: PETRA_DAY, ...patch });
const petraWas = { petra: { ...newRegularState(regularById('petra')!), visits: 1, lastDay: 20 } };

describe('the sign of Pfusch-Petra', () => {
  it('loses a letter for every five kisses', () => {
    expect([0, 4, 5, 9, 10, 24, 25, 99].map(lettersLit)).toEqual([5, 5, 4, 4, 3, 1, 0, 0]);
    expect(PETRA_POINTS).toBe(LETTERS * PER_LETTER);
    expect([0, 3, 25, 99].map(pointsLeft)).toEqual([25, 22, 0, 0]);
    expect(petraLoses({ lost: 3, read: 1 }, 2)).toEqual({ lost: 5, read: 1 });
    expect(petraLoses({ lost: 24, read: 5 }, 3)).toEqual({ lost: PETRA_POINTS, read: 5 });
  });

  it('is dark after one to two weeks with one rescue a day', () => {
    expect(Math.ceil(PETRA_POINTS / 3)).toBeGreaterThanOrEqual(7);
    expect(Math.ceil(PETRA_POINTS / 2)).toBeLessThanOrEqual(14);
  });
});

describe('what the newspaper writes about her', () => {
  it('starts on her first day, not before', () => {
    expect(duePage(saveWith({ day: PETRA_DAY - 1 }))).toBeNull();
    expect(duePage(saveWith({}))).toBe(0);
    // an old save is far ahead: she opens now
    expect(duePage(saveWith({ day: 60 }))).toBe(0);
  });

  it('has one page for every letter, one after another', () => {
    const at = (lost: number, read: number) => duePage(saveWith({ petra: { lost, read } }));
    expect(at(4, 1)).toBeNull();
    expect(at(5, 1)).toBe(1);
    expect(at(5, 2)).toBeNull();
    // two letters at once: both pages come
    expect(at(10, 1)).toBe(1);
    expect(at(10, 2)).toBe(2);
    expect(at(25, LETTERS)).toBe(LETTERS);
  });

  it('ends only when Petra was here herself', () => {
    const broke = { lost: PETRA_POINTS, read: LETTERS + 1 };
    expect(duePage(saveWith({ petra: broke }))).toBeNull();
    expect(duePage(saveWith({ petra: broke, regulars: petraWas }))).toBe(LAST);
    expect(duePage(saveWith({ petra: { ...broke, read: LAST + 1 }, regulars: petraWas }))).toBeNull();
  });

  it('gives you her sign on the last page, and only there', () => {
    const before = saveWith({ petra: { lost: 0, read: 0 } });
    const first = turnPage(before);
    expect(first.petra.read).toBe(1);
    expect(first.decor).toEqual(before.decor);
    const last = turnPage(saveWith({ petra: { lost: PETRA_POINTS, read: LAST }, regulars: petraWas }));
    expect(last.petra.read).toBe(LAST + 1);
    expect(last.decor.owned).toContain('petra-schild');
    expect(last.decor.items).toContain('petra-schild');
  });

  it('does not hang the sign up twice', () => {
    const s = saveWith({ petra: { lost: PETRA_POINTS, read: LAST }, regulars: petraWas });
    const has = { ...s, decor: { ...s.decor, owned: [...s.decor.owned, 'petra-schild'] } };
    expect(turnPage(has).decor).toEqual(has.decor);
  });
});

describe('who comes from Petra', () => {
  const by = (patch: Partial<SaveData>) => botchToday(saveWith(patch));

  it('sends you customers from her first day until the last letter', () => {
    expect(by({ petra: { lost: 0, read: 0 } })).toBeUndefined();
    expect(by({ petra: { lost: 0, read: 1 } })).toBe('petra');
    expect(by({ petra: { lost: 24, read: 5 } })).toBe('petra');
    expect(by({ petra: { lost: 25, read: 5 } })).toBeUndefined();
    expect(petraOpen({ lost: 3, read: 1 })).toBe(true);
    expect(petraOpen({ lost: 25, read: 1 })).toBe(false);
  });

  it('is followed by people who tried it themselves, on some days', () => {
    const days = Array.from({ length: 200 }, (_, i) => by({ day: 20 + i, petra: { lost: 25, read: LAST + 1 }, regulars: petraWas }));
    expect(days.every((d) => d === undefined || d === 'selbst')).toBe(true);
    const share = days.filter(Boolean).length / days.length;
    expect(share).toBeGreaterThan(0.25);
    expect(share).toBeLessThan(0.55);
  });

  const dayOf = (day: number, base: number, botch: 'petra' | 'selbst' | undefined, stars = 2): Customer[] => withTroubles(day, generateDay(day, STARTER_PRODUCTS, base, [], stars), STARTER_PRODUCTS, base, stars, { botch });

  it('is exactly one customer a day, with a line about her own face', () => {
    for (let base = 1; base <= 25; base++)
      for (let day = PETRA_DAY; day < PETRA_DAY + 12; day++) {
        const list = dayOf(day, base, 'petra');
        const hers = list.filter((c) => c.botched);
        expect(hers).toHaveLength(1);
        const c = hers[0];
        expect(c.trait === 'eilig' || c.trait === 'haertefall').toBe(false);
        expect(c.botched!.petra).toBe(true);
        // Petra makes everybody orange
        expect(c.botched!.kinds).toContain('orange');
        expect(new Set(c.botched!.kinds).size).toBe(4);
        // she complains about the worst of it
        expect(BOTCHES[c.botched!.kinds[0] as keyof typeof BOTCHES]).toContain(c.wish);
        expect(c.reqs[0]).toEqual({ kind: 'botch' });
        expect(c.reqs.filter((q) => q.kind === 'botch')).toHaveLength(1);
      }
  });

  it('changes nothing about the others', () => {
    const plain = dayOf(9, 5, undefined);
    const day = dayOf(9, 5, 'petra');
    day.forEach((c, i) => {
      if (!c.botched) expect(c).toEqual(plain[i]);
      else expect(c.pay).toBeGreaterThan(plain[i].pay);
    });
  });

  it('looks different every day', () => {
    const main = Array.from({ length: 12 }, (_, i) => dayOf(PETRA_DAY + i, 5, 'petra').find((c) => c.botched)!.botched!.kinds[0]);
    main.slice(1).forEach((k, i) => expect(k).not.toBe(main[i]));
    expect(new Set(main).size).toBe(KINDS.length);
  });

  it('never takes a regular, and a feast guest only when nobody else is free', () => {
    const [a, b, c] = generateDay(5, STARTER_PRODUCTS, 3);
    const regular = { id: 'lena', chapter: 0, of: 4 };
    const calm = [a, b, c].map((x) => ({ ...x, trait: undefined }));
    const only = withBotch(5, [{ ...calm[0], regular }, { ...calm[1], feast: 'ostern' as never }, { ...calm[2], regular }], 3, 'petra');
    expect(only.map((x) => !!x.botched)).toEqual([false, true, false]);
    const free = withBotch(5, [{ ...calm[0], regular }, { ...calm[1], feast: 'ostern' as never }, calm[2]], 3, 'petra');
    expect(free.map((x) => !!x.botched)).toEqual([false, false, true]);
    const none = calm.map((x) => ({ ...x, regular }));
    expect(withBotch(5, none, 3, 'petra')).toEqual(none);
  });

  it('those who did it themselves do not cost Petra anything', () => {
    const c = dayOf(30, 4, 'selbst').find((x) => x.botched)!;
    expect(c.botched!.petra).toBe(false);
    expect(c.botched!.kinds).toHaveLength(4);
    expect(c.botched!.kinds).toContain('mehl');
    expect(SELF_MADE).toContain(c.wish);
  });
});

describe('Petra herself', () => {
  const petra = regularById('petra')!;

  it('comes only when her salon is closed, and then at once', () => {
    for (let day = 1; day < 40; day++) expect(planDay(day, {}, 5, 5).some((v) => v.id === 'petra')).toBe(false);
    for (let day = 5; day < 40; day++) expect(planDay(day, {}, 5, 5, true)[0].id).toBe('petra');
    expect(planDay(30, petraWas, 5, 5, true).some((v) => v.id === 'petra')).toBe(false);
    expect(petraBroke({ lost: 25, read: LETTERS })).toBe(false);
    expect(petraBroke({ lost: 25, read: LETTERS + 1 })).toBe(true);
  });

  it('did everything wrong with her own face', () => {
    const c = regularCustomer(petra, newRegularState(petra), 0, 20, STARTER_PRODUCTS);
    expect([...c.botched!.kinds].sort()).toEqual([...KINDS].sort());
    expect(c.botched!.petra).toBe(false);
    expect(c.wish).toBe(petra.chapters[0].wish);
    expect(c.reqs[0]).toEqual({ kind: 'botch' });
  });
});

describe('botched faces in the rest of the game', () => {
  it('the order is only right when all of it is off', () => {
    expect(checkReq({ kind: 'botch' }, { ...EMPTY_ANALYSIS, botch: 0.6 }).done).toBe(false);
    expect(checkReq({ kind: 'botch' }, { ...EMPTY_ANALYSIS, botch: 0.6 }).hint).toBe('Mit dem Wattepad abreiben');
    expect(checkReq({ kind: 'botch' }, { ...EMPTY_ANALYSIS, botch: 1 }).done).toBe(true);
  });

  it('there is a task for it, but only when somebody needs it', () => {
    const def = questDef('pfusch')!;
    const customers = generateDay(5, STARTER_PRODUCTS, 3);
    expect(def.target({ day: 5, customers, owned: [] })).toBeNull();
    expect(def.target({ day: 5, customers: withBotch(5, customers, 3, 'petra'), owned: [] })).toBe(1);
  });

  it('there are stickers for one and for ten rescues, and for her story', () => {
    const has = (id: string, patch: Partial<SaveData>) => STICKERS.find((s) => s.id === id)!.has(saveWith(patch));
    const saved = (n: number) => ({ totals: { ...defaultSave(1).totals, pfusch: n } });
    expect([has('pfusch', saved(0)), has('pfusch', saved(1)), has('pfusch-10', saved(9)), has('pfusch-10', saved(10))]).toEqual([false, true, false, true]);
    expect(has('story-petra', {})).toBe(false);
    expect(has('story-petra', { regulars: petraWas })).toBe(true);
    expect(newCounters().pfusch).toBe(0);
  });

  it('old saves start without Petra, broken ones are repaired', () => {
    const { petra: _, ...old } = defaultSave(3);
    expect(normalize(old).petra).toEqual({ lost: 0, read: 0 });
    expect(normalize({ ...old, petra: { lost: 12, read: 3 } }).petra).toEqual({ lost: 12, read: 3 });
    expect(normalize({ ...old, petra: { lost: -4, read: 99 } }).petra).toEqual({ lost: 0, read: PETRA_PAGES.length });
    expect(normalize({ ...old, petra: 'x' }).petra).toEqual({ lost: 0, read: 0 });
    const plan = { day: 3, visits: [], botch: 'petra' };
    expect(normalize({ ...old, plan }).plan).toEqual(plan);
    expect(normalize({ ...old, plan: { ...plan, botch: 'quatsch' } }).plan).toEqual({ day: 3, visits: [] });
  });
});
