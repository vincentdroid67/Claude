// The other places: when you can go there, what counts where, and who comes.

import { describe, expect, it } from 'vitest';
import { PRODUCTS, STARTER_PRODUCTS } from '../src/data/catalog';
import { contestsAt } from '../src/data/contests';
import { COVERS, COVER_TALK, coverById, type CoverId } from '../src/data/covers';
import { OCCASIONS } from '../src/data/occasions';
import { AWAY, type AwayId } from '../src/data/places';
import { REGULARS } from '../src/data/regulars';
import { COVERS_A_DAY, coverUp, coversToday, withAwayTroubles } from '../src/game/covers';
import { generateDay, type Customer } from '../src/game/customer';
import { customersToday, planned } from '../src/game/day';
import { EMPTY_ANALYSIS, checkReq, evaluate } from '../src/game/evaluate';
import { missingFor, reqLabel } from '../src/game/orders';
import { QUESTS, makeQuests, questDef } from '../src/game/quests';
import { celebrate, countKisses, dawn, freshPlace, homeKisses, isOpen, kissesHere, readAbout, starsHere, travel } from '../src/game/places';
import { GAP, afterVisit, newRegularState, planDay, regularCustomer, whenSheComes } from '../src/game/regulars';
import { defaultSave, normalize, type RegularState, type SaveData } from '../src/game/save';
import { PLACE_KISSES, STAR_KISSES, starFill, starsFor } from '../src/game/stars';
import { STICKERS, newStickers } from '../src/game/stickers';

const ALL = PRODUCTS.map((p) => p.id);
const base = defaultSave(7);

/** Somebody who has been somewhere already. */
const saveWith = (patch: Partial<SaveData>, kisses = 0, away: Partial<Record<AwayId, number>> = {}): SaveData => ({
  ...base,
  ...patch,
  totals: { ...base.totals, kisses, ...patch.totals },
  trips: patch.trips ?? { ...base.trips, ...Object.fromEntries(Object.entries(away).map(([id, n]) => [id, { ...base.trips[id as AwayId], kisses: n }])) },
});

describe('a save and the places', () => {
  it('from before there were places stays at home, with every star it had', () => {
    const { place: _place, trips: _trips, ...old } = saveWith({ stars: 3, dayStars: 3, day: 20 }, 97);
    const now = normalize(JSON.parse(JSON.stringify(old)));
    expect(now.place).toBe('salon');
    expect(now.stars).toBe(3);
    expect(homeKisses(now)).toBe(97);
    for (const p of AWAY) expect(now.trips[p.id]).toEqual({ kisses: 0, stars: 0, won: [], read: false });
  });

  it('survives being written and read', () => {
    const save = saveWith({ place: 'strand', stars: 2, trips: { ...base.trips, strand: { kisses: 24, stars: 1, won: [], read: true } } }, 80);
    expect(normalize(JSON.parse(JSON.stringify(save)))).toEqual(save);
  });

  it('is repaired when it is broken', () => {
    const broken = normalize({ ...saveWith({ stars: 2 }, 60), place: 'mond', trips: { strand: { kisses: 'viel', stars: 9, won: [3, 'quatsch'], read: 'ja' }, mond: {} } });
    expect(broken.place).toBe('salon');
    expect(broken.trips).toEqual(base.trips);
    // more kisses at the beach than you have in total cannot be
    const greedy = normalize({ ...saveWith({ stars: 2 }, 60), trips: { strand: { kisses: 500, stars: 3, won: [], read: true } } });
    expect(homeKisses(greedy)).toBe(0);
    expect(greedy.trips.strand.kisses).toBe(60);
    expect(normalize({ ...saveWith({}, 60), trips: 5 }).trips).toEqual(base.trips);
  });
});

describe('kisses and stars', () => {
  it('count at the place where you are', () => {
    const save = countKisses(saveWith({ place: 'strand', stars: 2 }, 60), 3);
    expect(save.trips.strand.kisses).toBe(3);
    expect(homeKisses({ ...save, totals: { ...save.totals, kisses: 63 } })).toBe(60);
    expect(countKisses(saveWith({ place: 'salon' }, 60), 3).trips).toEqual(base.trips);
  });

  it('fill other stars at every place', () => {
    expect(PLACE_KISSES).toHaveLength(3);
    for (const [i, n] of PLACE_KISSES.entries()) {
      expect(starsFor(n, PLACE_KISSES)).toBe(i + 1);
      expect(starsFor(n - 1, PLACE_KISSES)).toBe(i);
    }
    expect(starsFor(500, PLACE_KISSES)).toBe(3);
    expect(starFill(1, 10, PLACE_KISSES)).toBe(0.5);
    // at home nothing has changed
    expect(starsFor(500)).toBe(STAR_KISSES.length);
  });

  it('are celebrated one after another, where you are', () => {
    const home = celebrate(saveWith({ stars: 1 }, 60));
    expect([home.stars, home.trips.strand.stars]).toEqual([2, 0]);
    const beach = celebrate(saveWith({ place: 'strand', stars: 2 }, 90, { strand: 25 }));
    expect([beach.stars, beach.trips.strand.stars]).toEqual([2, 1]);
    expect(starsHere(beach)).toBe(1);
    expect(kissesHere(beach)).toBe(25);
  });
});

describe('travelling', () => {
  it('starts with the second star at home', () => {
    expect(isOpen(saveWith({ stars: 1 }), 'strand')).toBe(false);
    expect(isOpen(saveWith({ stars: 2 }), 'strand')).toBe(true);
    expect(isOpen(saveWith({}), 'salon')).toBe(true);
  });

  it('is in the newspaper once', () => {
    expect(freshPlace(saveWith({ stars: 1 }))).toBeUndefined();
    const save = saveWith({ stars: 2 });
    expect(freshPlace(save)?.id).toBe('strand');
    expect(freshPlace({ ...save, trips: { ...save.trips, strand: { ...save.trips.strand, read: true } } })).toBeUndefined();
  });

  it('brings other customers and other tasks, and keeps everything else', () => {
    const save = saveWith({ stars: 2, day: 9, money: 55, plan: { day: 9, visits: [] }, quests: { day: 9, list: [], bonus: false }, owned: ALL });
    const there = travel(save, 'strand');
    expect(there).toEqual({ ...save, place: 'strand', plan: null, quests: { ...save.quests, day: 0 }, dayOwned: ALL, dayStars: 2 });
    expect(travel(there, 'salon').place).toBe('salon');
  });

  it('in the evening the next day begins', () => {
    const save = saveWith({ stars: 2, day: 9, today: [{ id: 'a', name: 'A', kisses: 3, earned: 30 }], night: 'sommer' });
    expect(dawn(save)).toEqual({ ...save, day: 10, today: [], night: null, dayOwned: save.owned, dayStars: 2 });
  });
});

describe('the haunted castle', () => {
  const beaten = (won: string[]): SaveData => {
    const save = saveWith({ stars: 3 }, 200, { strand: 95 });
    return { ...save, trips: { ...save.trips, strand: { ...save.trips.strand, stars: 3, won } } } as SaveData;
  };

  it('opens when every contest at the beach is won, and not before', () => {
    const all = contestsAt('strand').map((c) => c.id);
    expect(isOpen(beaten(all.slice(0, 2)), 'schloss')).toBe(false);
    expect(isOpen(beaten(all), 'schloss')).toBe(true);
    // ten stars at home do not help
    expect(isOpen(saveWith({ stars: 5 }), 'schloss')).toBe(false);
  });

  it('is in the newspaper after the beach', () => {
    const save = readAbout(beaten(contestsAt('strand').map((c) => c.id)), 'strand');
    expect(freshPlace(save)?.id).toBe('schloss');
    expect(freshPlace(readAbout(save, 'schloss'))).toBeUndefined();
  });
});

describe('what covers a face', () => {
  const beach = (day: number, stars: number, done: CoverId[] = [], seedBase = 7): CoverId[] =>
    coversToday({ day, seedBase, place: 'strand', trips: { ...base.trips, strand: { ...base.trips.strand, stars } }, totals: { ...base.totals, ...Object.fromEntries(done.map((id) => [id, 1])) } });
  const known = (stars: number) => COVERS.filter((c) => c.place === 'strand' && c.stars <= stars).map((c) => c.id);

  it('never comes to the salon at home', () => {
    for (let day = 1; day < 30; day++) expect(coversToday({ ...saveWith({ day, stars: 5 }) })).toEqual([]);
  });

  it('comes twice a day, each time something else', () => {
    for (const stars of [0, 1, 2, 3])
      for (let day = 9; day < 40; day++) {
        const today = beach(day, stars, known(stars));
        expect(today).toHaveLength(COVERS_A_DAY);
        expect(new Set(today).size).toBe(COVERS_A_DAY);
        for (const id of today) expect(coverById(id).stars).toBeLessThanOrEqual(stars);
      }
  });

  it('is something you have never seen as soon as there is something', () => {
    for (const { id, stars } of COVERS.filter((c) => c.place === 'strand' && c.stars > 0)) {
      const rest = known(stars).filter((x) => x !== id);
      for (let day = 9; day < 30; day++) expect(beach(day, stars, rest)[0]).toBe(id);
    }
  });

  it('changes from day to day, and everything comes again', () => {
    const seen = new Set<string>();
    for (let day = 9; day < 9 + known(3).length; day++) for (const id of beach(day, 3, known(3))) seen.add(id);
    expect([...seen].sort()).toEqual([...known(3)].sort());
  });

  it('brings money and a line on the order, and never two of them', () => {
    const [c] = generateDay(9, ALL, 3, [], 2, 'strand');
    for (const { id, pay } of COVERS) {
      const her = coverUp(c, id);
      expect(her.cover).toBe(id);
      expect(her.pay).toBe(c.pay + pay);
      expect(her.reqs.at(-1)).toEqual({ kind: 'cover', cover: id });
      expect(reqLabel(her.reqs.at(-1)!).length).toBeGreaterThan(4);
      expect(missingFor(her.reqs.slice(-1), [])).toEqual([]);
    }
  });

  it('counts when it is gone', () => {
    const req = { kind: 'cover', cover: 'sonnenbrand' } as const;
    expect(checkReq(req, { ...EMPTY_ANALYSIS, cover: 0 })).toMatchObject({ done: false, hint: 'Vergessen' });
    expect(checkReq(req, { ...EMPTY_ANALYSIS, cover: 0.6 })).toMatchObject({ done: false, hint: 'Da ist noch was im Gesicht' });
    expect(checkReq(req, { ...EMPTY_ANALYSIS, cover: 1 })).toMatchObject({ done: true, score: 1 });
    const skin = { total: 0, popped: 0, cleanPops: 0, messyPops: 0, mirrorGoo: 0 };
    const score = (cover: number) => evaluate([{ kind: 'mascara' }, req], { ...EMPTY_ANALYSIS, mascara: [1, 1], cover }, skin, 30).score;
    expect(score(1)).toBeGreaterThan(0.99);
    expect(score(0)).toBeCloseTo(1 / 2.5, 2);
  });
});

describe('the plan for a day', () => {
  const advent = new Date(2026, 11, 20);
  const spring = new Date(2026, 3, 20);
  const at = (patch: Partial<SaveData>, now = spring): SaveData => planned(saveWith({ day: 12, stars: 3, dayStars: 3, owned: ALL, dayOwned: ALL, petra: { lost: 3, read: 1 }, ...patch }, 130, { strand: 30 }), now);
  const story = (save: SaveData): string[] => customersToday(save).map((c) => JSON.stringify(c));

  it('is made once a day and kept in the save', () => {
    for (const place of ['salon', 'strand'] as const) {
      const save = at({ place });
      expect(save.plan?.day).toBe(12);
      expect(planned(save, spring)).toBe(save);
      const again = normalize(JSON.parse(JSON.stringify(save)));
      expect(again.plan).toEqual(save.plan);
      expect(story(again)).toEqual(story(save));
    }
  });

  it('leaves Petra, bad backs and the feasts at home', () => {
    const seen = { botch: 0, back: 0, feast: 0 };
    for (let day = 5; day < 45; day++) {
      const home = at({ day }, advent).plan!;
      for (const key of ['botch', 'back', 'feast'] as const) if (home[key]) seen[key]++;
      expect(home.covers).toBeUndefined();
      const save = at({ day, place: 'strand' }, advent);
      expect(Object.keys(save.plan!).sort()).toEqual(['covers', 'day', 'visits']);
      for (const c of customersToday(save)) expect(c.botched ?? c.back ?? c.feast).toBeUndefined();
    }
    for (const n of Object.values(seen)) expect(n).toBeGreaterThan(2);
  });

  it('keeps what covers the faces when you have learned it in between', () => {
    const save = at({ place: 'strand' });
    expect(save.plan!.covers).toHaveLength(COVERS_A_DAY);
    const later = { ...save, today: [{ id: 'x', name: 'X', kisses: 3, earned: 40 }], totals: { ...save.totals, sonnenbrand: 3, stacheln: 2 } };
    expect(planned(later, spring)).toBe(later);
    expect(story(later)).toEqual(story(save));
  });

  it('follows the calendar until the first customer is done', () => {
    const save = at({});
    const feast = planned(save, advent);
    expect(feast.plan?.feast).toBe('advent');
    expect(feast.quests.day).toBe(0);
    expect(planned(feast, spring).plan).toEqual(save.plan);
    const busy = { ...save, today: [{ id: 'x', name: 'X', kisses: 3, earned: 40 }] };
    expect(planned(busy, advent)).toBe(busy);
  });

  it('is another one elsewhere, and at home everybody is still waiting', () => {
    const home = at({});
    const beach = planned(travel(home, 'strand'), spring);
    expect(beach.plan!.covers).toHaveLength(COVERS_A_DAY);
    expect(story(beach)).not.toEqual(story(home));
    expect(story(planned(travel(beach, 'salon'), spring))).toEqual(story(home));
  });

  it('forgets covers that do not belong here', () => {
    const save = at({ place: 'strand' });
    const plan = { ...save.plan!, covers: ['sonnenbrand', 'quatsch', 7] };
    expect(normalize({ ...save, plan }).plan?.covers).toEqual(['sonnenbrand']);
    expect(normalize({ ...save, place: 'salon', plan }).plan?.covers).toBeUndefined();
  });
});

describe('a day at another place', () => {
  const dayAt = (place: AwayId, day: number, seedBase: number, stars = 2, owned: readonly string[] = ALL, covers?: CoverId[]): Customer[] => {
    const trips = { ...base.trips, [place]: { ...base.trips[place], stars: 3 } };
    const today = covers ?? coversToday({ day, seedBase, place, trips, totals: { ...base.totals, ...Object.fromEntries(COVERS.map((c) => [c.id, 1])) } });
    return withAwayTroubles(day, generateDay(day, owned, seedBase, [], stars, place), owned, seedBase, stars, today);
  };
  const days = (run: (customers: Customer[], place: AwayId, day: number, seedBase: number) => void, owned: readonly string[] = ALL): void => {
    for (const { id } of AWAY) for (let seedBase = 1; seedBase < 25; seedBase++) for (let day = 6; day < 22; day++) run(dayAt(id, day, seedBase, 2 + (seedBase % 4), owned), id, day, seedBase);
  };

  it('brings people who are there for a reason of their own', () => {
    for (const { id } of AWAY) expect(OCCASIONS.filter((o) => o.place === id).length).toBeGreaterThanOrEqual(8);
    days((customers, place) => {
      for (const c of customers) expect(OCCASIONS.find((o) => o.id === c.occasion)!.place).toBe(place);
    });
  });

  it('never brings them to the salon at home', () => {
    for (let seedBase = 1; seedBase < 40; seedBase++) for (let day = 1; day < 20; day++) for (const c of generateDay(day, ALL, seedBase, [], 5)) expect(OCCASIONS.find((o) => o.id === c.occasion)!.place).toBeUndefined();
  });

  it('has two covered faces, and somebody with teeth, an ear, feet, a throat or a belly button', () => {
    const stations = { teeth: 0, ear: 0, feet: 0, throat: 0, navel: 0 };
    days((customers) => {
      expect(customers).toHaveLength(3);
      expect(customers.filter((c) => c.cover)).toHaveLength(COVERS_A_DAY);
      for (const c of customers.filter((x) => x.cover)) {
        expect(c.look.smile || c.ear || c.feet || c.throat || c.navel || c.back || c.botched).toBeFalsy();
        expect(c.trait).not.toBe('eilig');
      }
      const old = customers.filter((c) => c.look.smile || c.ear || c.feet || c.throat || c.navel);
      expect(old.length).toBeLessThanOrEqual(1);
      for (const c of old) {
        if (c.look.smile) stations.teeth++;
        if (c.ear) stations.ear++;
        if (c.feet) stations.feet++;
        if (c.throat) stations.throat++;
        if (c.navel) stations.navel++;
        // one of them is enough
        expect([c.look.smile, c.ear, c.feet, c.throat, c.navel].filter(Boolean)).toHaveLength(1);
        if (c.navel) expect(c.age).toBeGreaterThanOrEqual(18);
      }
    });
    for (const n of Object.values(stations)) expect(n).toBeGreaterThan(20);
  });

  it('has nobody from the city: no stars of film and TV, no hopeless cases, no backs', () => {
    days((customers) => {
      for (const c of customers) {
        expect(['promi', 'haertefall']).not.toContain(c.trait);
        expect(c.back).toBeFalsy();
        expect(c.feast).toBeUndefined();
      }
    });
  });

  it('never asks for something you cannot do', () => {
    const owned = [...STARTER_PRODUCTS];
    days((customers) => {
      for (const c of customers) if (c.trait) expect(missingFor(c.reqs, owned)).toEqual([]);
    }, owned);
  });

  it('is the same when you open the game again, and another the next day', () => {
    for (const { id } of AWAY) {
      expect(dayAt(id, 9, 4)).toEqual(dayAt(id, 9, 4));
      expect(dayAt(id, 9, 4)).not.toEqual(dayAt(id, 10, 4));
    }
  });

  it('has regulars of its own, once you have a star there', () => {
    for (const { id } of AWAY) {
      const own = REGULARS.filter((r) => r.place === id);
      expect(own.length).toBeGreaterThanOrEqual(2);
      for (let day = 8; day < 40; day++) {
        expect(planDay(day, {}, 5, 5, true, { id, stars: 0 })).toEqual([]);
        for (const v of planDay(day, {}, 5, 5, true, { id, stars: 3 })) expect(own.map((r) => r.id)).toContain(v.id);
      }
      for (let day = 1; day < 40; day++) for (const v of planDay(day, {}, 5, 5, true)) expect(own.map((r) => r.id)).not.toContain(v.id);
    }
  });

  it('tells you their whole stories, one part after another', () => {
    for (const { id } of AWAY) {
      const own = REGULARS.filter((r) => r.place === id);
      const states: Record<string, RegularState> = {};
      const seen: Record<string, { day: number; chapter: number }[]> = {};
      for (let day = 9; day < 40; day++) {
        for (const v of planDay(day, states, 5, 5, false, { id, stars: 3 })) {
          const reg = own.find((r) => r.id === v.id)!;
          (seen[v.id] ??= []).push({ day, chapter: v.chapter });
          states[v.id] = afterVisit(states[v.id] ?? newRegularState(reg), { day, kisses: 3, messy: [] });
        }
      }
      for (const reg of own) {
        expect(seen[reg.id].map((x) => x.chapter), reg.id).toEqual(reg.chapters.map((_, i) => i));
        for (const [i, visit] of seen[reg.id].entries()) if (i) expect(visit.day - seen[reg.id][i - 1].day).toBeGreaterThanOrEqual(GAP);
      }
    }
  });

  it('gives them what they always have on their face', () => {
    for (const reg of REGULARS.filter((r) => r.cover)) {
      const her = regularCustomer(reg, newRegularState(reg), 0, 12, ALL);
      expect(her.cover).toBe(reg.cover);
      expect(coverById(reg.cover!)).toMatchObject({ place: reg.place });
      // never before you have learned how to do it
      expect(coverById(reg.cover!).stars).toBeLessThanOrEqual(reg.stars!);
      // she does not get a second one, and the day still has two
      const [, a, b] = generateDay(12, ALL, 3, [], 2, reg.place);
      const day = withAwayTroubles(12, [her, a, b], ALL, 3, 2, ['sonnenbrand', 'stacheln']);
      expect(day[0].cover).toBe(reg.cover);
      expect(day.filter((c) => c.cover)).toHaveLength(COVERS_A_DAY);
      expect(new Set(day.flatMap((c) => c.cover ?? [])).size).toBe(COVERS_A_DAY);
    }
  });
});

describe('tasks and stickers at another place', () => {
  const away = (day: number, seedBase: number): SaveData => {
    const save = { ...saveWith({ place: 'strand', stars: 2, day, dayOwned: [...ALL], owned: [...ALL] }, 160), seedBase };
    return { ...save, trips: { ...save.trips, strand: { kisses: 95, stars: 3, won: [], read: true } } };
  };
  const tasks = (save: SaveData) => {
    const ready = planned(save, new Date('2026-07-10T12:00:00'));
    const customers = customersToday(ready);
    return { customers, list: makeQuests({ day: ready.day, customers, owned: ready.dayOwned }, ready.seedBase) };
  };
  const about = (id: string): CoverId | undefined => COVERS.find((c) => c.id === questDef(id)?.cover)?.id;

  it('has a task for everything that covers a face', () => {
    for (const c of COVERS) expect(QUESTS.filter((q) => q.cover === c.id)).toHaveLength(1);
  });

  it('gives you one of them every day, and only for a customer who is there', () => {
    for (let seed = 1; seed <= 12; seed++)
      for (let day = 3; day <= 12; day++) {
        const { customers, list } = tasks(away(day, seed));
        expect(new Set(list.map((q) => q.id)).size).toBe(3);
        const mine = list.map((q) => about(q.id)).filter((id) => id !== undefined);
        expect(mine.length).toBeGreaterThan(0);
        for (const id of mine) expect(customers.some((c) => c.cover === id)).toBe(true);
      }
  });

  it('leaves the tasks at home as they are', () => {
    const customers = generateDay(6, ALL, 3);
    for (const q of makeQuests({ day: 6, customers, owned: ALL }, 3)) expect(questDef(q.id)!.cover).toBeUndefined();
  });

  it('has a sticker for everything that covers a face, for the stars there and for the first customer', () => {
    const fresh = (patch: Partial<SaveData>) => newStickers({ ...base, ...patch });
    for (const c of COVERS) {
      const id = STICKERS.find((s) => s.id === c.id)?.id;
      expect(id).toBe(c.id);
      expect(fresh({ totals: { ...base.totals, [c.id]: 1, haut: 199 } }).includes(c.id)).toBe(c.id !== 'sonnenbrand');
    }
    expect(fresh({ totals: { ...base.totals, haut: 200 } })).toContain('sonnenbrand');
    for (const p of AWAY) {
      const trip = (kisses: number, stars: number) => ({ trips: { ...base.trips, [p.id]: { kisses, stars, won: [], read: true } } });
      expect(fresh(trip(0, 0))).not.toContain(p.id);
      expect(fresh(trip(1, 0))).toContain(p.id);
      expect(fresh(trip(60, 2))).not.toContain(`${p.id}-sterne`);
      expect(fresh(trip(95, 3))).toContain(`${p.id}-sterne`);
    }
  });

  it('has a sticker for the story of every regular there', () => {
    for (const reg of REGULARS) expect(STICKERS.some((s) => s.id === `story-${reg.id}`)).toBe(true);
  });

  it('says in the album when somebody comes, at home and elsewhere', () => {
    const line = (id: string, patch: Partial<SaveData> = {}) => whenSheComes(REGULARS.find((r) => r.id === id)!, { ...base, ...patch });
    const trip = (stars: number) => ({ trips: { ...base.trips, strand: { kisses: 50, stars, won: [], read: true } } });
    expect(line('ondina')).toBe('Am Strand, ab Seestern 2.');
    // stars at home do not help there
    expect(line('ondina', { stars: 5 })).toBe('Am Strand, ab Seestern 2.');
    expect(line('ondina', trip(1))).toBe('Am Strand, ab Seestern 2.');
    expect(line('ondina', trip(2))).toBe('Am Strand, kommt bald.');
    expect(line('petra')).toBe('Noch geheim');
    expect(line('petra', { petra: { lost: 0, read: 1 } as SaveData['petra'] })).toBe('Kommt, wenn ihr Schild aus ist.');
    const [late, star] = [REGULARS.find((r) => !r.place && !r.rival && !r.stars && r.unlockDay > 1)!, REGULARS.find((r) => !r.place && r.stars)!];
    expect(line(late.id)).toBe(`Kommt ab Tag ${late.unlockDay}.`);
    expect(line(late.id, { day: 90 })).toBe('Kommt bald.');
    expect(line(star.id, { day: 90 })).toBe(`Kommt ab Stern ${star.stars}.`);
  });

  it('counts from zero in a save from before', () => {
    const { haut: _haut, qualle: _qualle, ...totals } = base.totals;
    const now = normalize(JSON.parse(JSON.stringify({ ...base, totals })));
    expect(now.totals.haut).toBe(0);
    expect(now.totals.qualle).toBe(0);
  });
});

describe('what is said while it comes off', () => {
  it('knows two tools for everything, and every line is short', () => {
    for (const { id } of COVERS) {
      const talk = COVER_TALK[id];
      expect(Object.keys(talk.tools)).toHaveLength(2);
      const lines = [...talk.begin, ...talk.out, ...talk.rip, ...(talk.pop ?? []), ...talk.shown, ...talk.done, ...Object.values(talk.tools).map((t) => t.halt)];
      for (const line of lines) expect(line.length).toBeLessThanOrEqual(48);
    }
  });
});
