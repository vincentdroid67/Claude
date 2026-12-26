import { describe, expect, it } from 'vitest';
import { CONTESTS, JUDGES, contestsAt, judgeById } from '../src/data/contests';
import { AWAY } from '../src/data/places';
import { PRODUCTS, STARTER_PRODUCTS, productById } from '../src/data/catalog';
import { MAX_POINTS, PRIZES, contestNow, contestant, cupsOf, enteredToday, judgeLook, lacking, ranking, verdictOf, win } from '../src/game/contest';
import { EMPTY_ANALYSIS, checkReq, evaluate, type Analysis } from '../src/game/evaluate';
import { missingFor, productsFor, reqLabel } from '../src/game/orders';
import { faceMetrics } from '../src/game/spots';
import { defaultSave, normalize, type SaveData, type Trip } from '../src/game/save';
import { PLACE_KISSES } from '../src/game/stars';

const ALL = PRODUCTS.map((p) => p.id);
const saveWith = (patch: Partial<SaveData>): SaveData => ({ ...defaultSave(77), ...patch });
const at = (trip: Partial<Trip>, more: Partial<SaveData> = {}): SaveData => {
  const save = saveWith({ place: 'strand', day: 14, stars: 2, dayStars: 2, ...more });
  return { ...save, trips: { ...save.trips, strand: { ...save.trips.strand, kisses: 60, stars: 2, read: true, ...trip } } };
};
/** everything the first theme asks for, and nothing more */
const DONE: Analysis = {
  ...EMPTY_ANALYSIS,
  pimplesTotal: 5,
  lips: { coverage: 0.9, family: 'orange' },
  gloss: 0.6,
  eyes: { coverage: [0.8, 0.8], family: 'gold' },
  cheeks: { coverage: [0.6, 0.6], family: 'pfirsich' },
  foundation: { coverage: 0.8, deltaE: 3 },
};
const points = (a: Analysis, contest = CONTESTS[0], seed = 5) => verdictOf(contest, evaluate(contestant(contest, at({})).reqs, a, { total: 5, popped: 5, cleanPops: 5, messyPops: 0, mirrorGoo: 0 }, 0).results, seed);

describe('contests: the data', () => {
  it('has one contest for each star of a place', () => {
    for (const p of AWAY) {
      expect(contestsAt(p.id)).toHaveLength(p.stars.length);
      expect(contestsAt(p.id)).toHaveLength(PLACE_KISSES.length);
    }
  });

  it('has three different judges, and wishes you can buy everything for', () => {
    for (const c of CONTESTS) {
      expect(new Set(c.judges).size, c.id).toBe(3);
      expect(missingFor([...c.reqs, ...c.judges.map((judge) => ({ kind: 'judge' as const, judge }))], ALL), c.id).toEqual([]);
      for (const q of c.reqs) expect(productsFor(q).some((id) => PRODUCTS.find((p) => p.id === id)!.price >= 0), `${c.id} ${q.kind}`).toBe(true);
    }
  });

  it('gets harder from contest to contest', () => {
    for (const p of AWAY) {
      const best = contestsAt(p.id).map((c) => Math.max(...c.rivals.map((v) => v.points)));
      expect([...best].sort((a, b) => a - b)).toEqual(best);
      expect(new Set(best).size).toBe(best.length);
      expect(Math.max(...best)).toBeLessThan(MAX_POINTS * 3 - 3);
    }
  });

  it('uses every judge, and each of them always looks the same', () => {
    for (const j of JUDGES) {
      expect(CONTESTS.some((c) => c.judges.includes(j.id)), j.id).toBe(true);
      expect(judgeLook(j)).toEqual(judgeLook(j));
      expect(faceMetrics(judgeLook(j)).lipY).toBeGreaterThan(300);
      expect(reqLabel({ kind: 'judge', judge: j.id })).toBe(j.likes);
    }
  });
});

describe('contests: when there is one', () => {
  it('is only at the other places, and comes with the first star there', () => {
    expect(contestNow(saveWith({ stars: 5 }))).toBeUndefined();
    expect(contestNow(at({ stars: 0 }))).toBeUndefined();
    expect(contestNow(at({ stars: 1 }))?.id).toBe('sonnenuntergang');
  });

  it('comes again until you have won it, then the next star brings the next one', () => {
    expect(contestNow(at({ stars: 2 }))?.id).toBe('sonnenuntergang');
    expect(contestNow(at({ stars: 2, won: ['sonnenuntergang'] }))?.id).toBe('piratenbraut');
    expect(contestNow(at({ stars: 2, won: ['sonnenuntergang', 'piratenbraut'] }))).toBeUndefined();
    expect(contestNow(at({ stars: 3, won: ['sonnenuntergang', 'piratenbraut'] }))?.id).toBe('meerjungfrau');
  });

  it('changes every day once you have won all of them', () => {
    const won = CONTESTS.map((c) => c.id);
    const days = [20, 21, 22, 23].map((day) => contestNow(at({ stars: 3, won }, { day }))!.id);
    expect(new Set(days).size).toBe(3);
    expect(days[0]).toBe(days[3]);
  });

  it('is once a day', () => {
    expect(enteredToday(at({}))).toBe(false);
    const c = contestant(CONTESTS[0], at({}));
    expect(enteredToday(at({}, { today: [{ id: c.id, name: 'x', kisses: 2, earned: 30 }] }))).toBe(true);
    expect(enteredToday(at({}, { today: [{ id: 'c123', name: 'x', kisses: 2, earned: 30 }] }))).toBe(false);
  });
});

describe('contests: the model', () => {
  it('has the wishes of the theme and one line for each judge', () => {
    for (const contest of CONTESTS) {
      const c = contestant(contest, at({}));
      expect(c.contest).toBe(contest.id);
      expect(c.title).toBe(contest.title);
      expect(c.reqs.filter((q) => q.kind !== 'judge')).toEqual(contest.reqs);
      expect(c.reqs.filter((q) => q.kind === 'judge').map((q) => q.kind === 'judge' && q.judge)).toEqual(contest.judges);
      expect(c.pimples.length).toBeGreaterThan(3);
      expect(c.look.band).toBe(contest.band);
      expect(c.age).toBeGreaterThanOrEqual(18);
    }
  });

  it('is the same person all day and somebody else tomorrow', () => {
    expect(contestant(CONTESTS[0], at({}))).toEqual(contestant(CONTESTS[0], at({})));
    expect(contestant(CONTESTS[0], at({})).look).not.toEqual(contestant(CONTESTS[0], at({}, { day: 15 })).look);
  });
});

describe('contests: what the judges like', () => {
  const taste = (judge: (typeof JUDGES)[number]['id'], patch: Partial<Analysis>) => checkReq({ kind: 'judge', judge }, { ...EMPTY_ANALYSIS, pimplesTotal: 4, pimplesLeft: 4, ...patch }).score;

  it('gives nobody anything for an empty face', () => {
    for (const j of JUDGES) expect(taste(j.id, {}), j.id).toBeLessThan(0.05);
  });

  it('Hanna wants clean skin', () => {
    expect(taste('hanna', { pimplesLeft: 0, foundation: { coverage: 0.8, deltaE: 2 } })).toBe(1);
    expect(taste('hanna', { pimplesLeft: 0 })).toBeCloseTo(0.7);
    expect(taste('hanna', { pimplesLeft: 2, foundation: { coverage: 0.8, deltaE: 2 } })).toBeLessThan(0.7);
  });

  it('Lola wants full lips that shine', () => {
    expect(taste('lola', { lips: { coverage: 0.8, family: 'rot' }, gloss: 0.5 })).toBe(1);
    expect(taste('lola', { lips: { coverage: 0.8, family: 'rot' } })).toBeCloseTo(0.6);
  });

  it('Gitti wants two things that sparkle', () => {
    expect(taste('gitti', { glitter: 10 })).toBeCloseTo(0.5);
    expect(taste('gitti', { glitter: 10, gems: 3 })).toBe(1);
    expect(taste('gitti', { glitter: 10, highlight: 0.03 })).toBe(1);
  });

  it('Bella counts colours', () => {
    const eyes = { coverage: [0.6, 0.6] as [number, number], family: 'gruen' };
    expect(taste('bella', { eyes })).toBeCloseTo(1 / 3);
    expect(taste('bella', { eyes, lips: { coverage: 0.8, family: 'pink' }, cheeks: { coverage: [0.5, 0.5], family: 'rosa' } })).toBe(1);
    expect(taste('bella', { eyes: { ...eyes, family: 'braun' }, lips: { coverage: 0.8, family: 'nude' } })).toBe(0);
  });

  it('Agathe wants eyes with everything', () => {
    const liner = { band: [0.6, 0.6] as [number, number], wing: [0, 0] as [number, number] };
    expect(taste('agathe', { eyes: { coverage: [0.6, 0.6], family: 'blau' }, liner, mascara: [0.7, 0.7] })).toBe(1);
    expect(taste('agathe', { eyes: { coverage: [0.6, 0.6], family: 'blau' }, liner, lashes: 2 })).toBe(1);
    expect(taste('agathe', { mascara: [0.7, 0.7] })).toBeCloseTo(1 / 3);
  });

  it('Gudrun wants hollow cheeks, and tells you that you need something for it', () => {
    expect(taste('gudrun', { contour: 0.03 })).toBe(1);
    expect(taste('gudrun', { contour: 0.015 })).toBeCloseTo(0.5);
    expect(missingFor([{ kind: 'judge', judge: 'gudrun' }], STARTER_PRODUCTS)).toHaveLength(1);
  });

  it('Dora wants dark lips and dark eyes', () => {
    const eyes = { coverage: [0.6, 0.6] as [number, number], family: 'dunkel' };
    expect(taste('dora', { eyes })).toBeCloseTo(0.5);
    expect(taste('dora', { eyes, lips: { coverage: 0.8, family: 'schwarz' } })).toBe(1);
    expect(taste('dora', { eyes: { ...eyes, family: 'gold' }, lips: { coverage: 0.8, family: 'pink' } })).toBe(0);
  });

  it('Berta wants both brows drawn in', () => {
    expect(taste('berta', { brows: [0.5, 0.5] })).toBe(1);
    expect(taste('berta', { brows: [0.5, 0] })).toBe(0);
  });

  it('Zoe wants both sides the same, and more than one thing to compare', () => {
    const cheeks = { coverage: [0.5, 0.5] as [number, number], family: 'rosa' };
    expect(taste('zoe', { cheeks, mascara: [0.8, 0.8] })).toBe(1);
    expect(taste('zoe', { cheeks })).toBeCloseTo(0.5);
    expect(taste('zoe', { cheeks, mascara: [0.8, 0] })).toBeCloseTo(0.5);
  });
});

describe('contests: the points', () => {
  it('gives every judge 1 to 10 points and adds them up', () => {
    const best = points(DONE);
    expect(best.votes.map((v) => v.points)).toEqual([10, 10, 10]);
    expect(best.mine).toBe(30);
    expect(best.rank).toBe(1);
    expect(best.prize).toBe(PRIZES[0]);
    const worst = points({ ...EMPTY_ANALYSIS, pimplesTotal: 5, pimplesLeft: 5 });
    expect(worst.votes.map((v) => v.points)).toEqual([1, 1, 1]);
    expect(worst.rank).toBe(3);
    expect(worst.prize).toBe(PRIZES[2]);
  });

  it('lets each judge say what she thinks about her own thing', () => {
    const { votes } = points({ ...DONE, lips: { coverage: 0, family: null }, gloss: 0 });
    expect(votes[0].says).toBe(judgeById('hanna').says[0]);
    expect(votes[1].says).toBe(judgeById('lola').says[2]);
    expect(votes[2].says).toBe(judgeById('bella').says[1]);
    expect(votes[1].points).toBeLessThan(votes[0].points);
  });

  it('can be lost with a sloppy face, and never ends in a draw', () => {
    const half: Analysis = { ...DONE, pimplesLeft: 2, eyes: { coverage: [0.2, 0.1], family: 'gold' }, cheeks: { coverage: [0, 0], family: null }, gloss: 0 };
    for (const contest of CONTESTS) {
      for (let seed = 0; seed < 40; seed++) {
        const res = points(half, contest, seed);
        expect(res.rank).toBeGreaterThan(1);
        for (const v of points(DONE, contest, seed).rivals) expect(v.points).not.toBe(points(DONE, contest, seed).mine);
      }
    }
  });

  it('is the same however often you look at it, and the others are not always equally good', () => {
    expect(points(DONE)).toEqual(points(DONE));
    expect(new Set(Array.from({ length: 20 }, (_, seed) => points(DONE, CONTESTS[1], seed).rivals[0].points)).size).toBeGreaterThan(1);
  });
});

describe('contests: before and after', () => {
  it('tells what you still have to buy, each thing once, and you can buy all of it', () => {
    for (const contest of CONTESTS) {
      const ids = lacking(contest, STARTER_PRODUCTS);
      expect(ids.length, contest.id).toBeGreaterThan(0);
      expect(new Set(ids).size, contest.id).toBe(ids.length);
      for (const id of ids) expect(productById(id).price, id).toBeGreaterThan(0);
      expect(lacking(contest, [...STARTER_PRODUCTS, ...ids]), contest.id).toEqual([]);
    }
  });

  it('puts the best salon on top, and you where your rank says', () => {
    for (const a of [DONE, { ...DONE, gloss: 0, cheeks: { coverage: [0, 0] as [number, number], family: null } }, EMPTY_ANALYSIS]) {
      for (let seed = 0; seed < 20; seed++) {
        const outcome = points(a, CONTESTS[1], seed);
        const list = ranking(outcome);
        expect(list.map((x) => x.points)).toEqual([...list.map((x) => x.points)].sort((x, y) => y - x));
        expect(list).toHaveLength(3);
        expect(list[outcome.rank - 1]).toEqual({ who: 'you', points: outcome.mine });
      }
    }
  });

  it('has one cup for every contest you have won', () => {
    expect(cupsOf(at({}))).toEqual([]);
    expect(cupsOf(at({ won: ['sonnenuntergang', 'piratenbraut'] }))).toEqual(['seestern', 'seestern']);
  });
});

describe('contests: in the save', () => {
  it('writes down a win once', () => {
    const save = win(win(at({}), 'sonnenuntergang'), 'sonnenuntergang');
    expect(save.trips.strand.won).toEqual(['sonnenuntergang']);
  });

  it('keeps what you have won and drops what does not exist', () => {
    const save = win(at({}), 'sonnenuntergang');
    const raw = { ...save, totals: { ...save.totals, kisses: 130 }, trips: { strand: { ...save.trips.strand, won: ['sonnenuntergang', 'sonnenuntergang', 'quatsch', 7] } } };
    expect(normalize(JSON.parse(JSON.stringify(raw))).trips.strand.won).toEqual(['sonnenuntergang']);
  });
});
