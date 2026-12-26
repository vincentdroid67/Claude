// The contests: when there is one, who sits in the chair, and how many points the judges give. Pure functions: easy to test.

import { contestsAt, judgeById, type Contest, type ContestId, type Judge, type RivalId } from '../data/contests';
import { NAMES } from '../data/occasions';
import { AWAY } from '../data/places';
import type { StarShape } from '../data/star-shapes';
import type { Text } from '../i18n';
import type { Look } from '../render/face';
import { placePimples, type Customer } from './customer';
import type { ReqResult } from './evaluate';
import { randomLook } from './look';
import { cheapestFor, missingFor, type Req } from './orders';
import { regularLook } from './regulars';
import { int, makeRng, pick } from './rng';
import type { SaveData } from './save';

/** From one judge. */
export const MAX_POINTS = 10;
/** Money for the first, the second and the third place. */
export const PRIZES = [100, 30, 10] as const;
/** So much of the points is for the theme. The rest is what this judge likes. */
const THEME = 0.6;

/** The contest that is on now. With every star comes the next one, and you can try until you win. After the last one they take turns. */
export function contestNow({ place, trips, day }: Pick<SaveData, 'place' | 'trips' | 'day'>): Contest | undefined {
  if (place === 'salon') return undefined;
  const all = contestsAt(place);
  const { stars, won } = trips[place];
  if (won.length >= all.length) return all[day % all.length];
  return all.slice(0, stars).find((c) => !won.includes(c.id));
}

/** Everything that counts: what belongs to the theme, and what each judge likes. */
const wishes = (contest: Contest): Req[] => [...contest.reqs, ...contest.judges.map((judge) => ({ kind: 'judge' as const, judge }))];

/** What you have to buy before you can do all of it. */
export const lacking = (contest: Contest, owned: readonly string[]): string[] => [...new Set(missingFor(wishes(contest), owned).map((r) => cheapestFor(r)!))];

const mark = (id: string): string => `k-${id}`;

/** One contest a day is enough. */
export const enteredToday = ({ today }: Pick<SaveData, 'today'>): boolean => today.some((d) => d.id.startsWith(mark('')));

/** The model you get for the contest. */
export function contestant(contest: Contest, { seedBase, day }: Pick<SaveData, 'seedBase' | 'day'>): Customer {
  const seed = (seedBase * 2003 + day * 6151) >>> 0;
  const r = makeRng(seed);
  const age = int(r, 19, 48);
  const look = { ...randomLook(r, seed, age), ...(contest.band ? { band: contest.band } : {}) };
  return {
    id: `${mark(contest.id)}-${day}`,
    seed,
    name: pick(r, NAMES),
    age,
    look,
    occasion: contest.id,
    title: contest.title,
    wish: contest.wish,
    reqs: wishes(contest),
    pay: PRIZES[0],
    skinType: 'normal',
    pimples: placePimples(r, look, 'normal', true),
    scars: [],
    contest: contest.id,
  };
}

/** A judge always looks the same. */
export const judgeLook = (j: Judge): Look => regularLook(j);

export interface Vote {
  judge: Judge;
  points: number;
  says: Text;
}

export interface Outcome {
  votes: Vote[];
  /** all votes together */
  mine: number;
  /** in the order of the contest, not of their points */
  rivals: { id: RivalId; points: number }[];
  rank: 1 | 2 | 3;
  prize: number;
}

const limit = (v: number, from: number, to: number): number => Math.min(to, Math.max(from, v));

/** What the judges say. The same face gets the same points every time. */
export function verdictOf(contest: Contest, results: readonly ReqResult[], seed: number): Outcome {
  const theme = results.filter((r) => r.req.kind !== 'judge');
  const met = theme.reduce((sum, r) => sum + r.score, 0) / Math.max(1, theme.length);
  const votes = contest.judges.map((id): Vote => {
    const taste = results.find((r) => r.req.kind === 'judge' && r.req.judge === id)?.score ?? 0;
    const judge = judgeById(id);
    return { judge, points: limit(Math.round(MAX_POINTS * (THEME * met + (1 - THEME) * taste)), 1, MAX_POINTS), says: judge.says[taste >= 0.85 ? 0 : taste >= 0.35 ? 1 : 2] };
  });
  const mine = votes.reduce((sum, v) => sum + v.points, 0);
  const r = makeRng((seed * 5227 + 11) >>> 0);
  // nobody has the same points as you: then you are the better one
  const rivals = contest.rivals.map(({ id, points }) => ({ id, points: points + int(r, -1, 1) })).map((v) => (v.points === mine ? { ...v, points: v.points - 1 } : v));
  const rank = (1 + rivals.filter((v) => v.points > mine).length) as Outcome['rank'];
  return { votes, mine, rivals, rank, prize: PRIZES[rank - 1] };
}

export interface Ranked {
  who: 'you' | RivalId;
  points: number;
}

/** All three salons, the best one first. */
export const ranking = ({ mine, rivals }: Outcome): Ranked[] => [{ who: 'you' as const, points: mine }, ...rivals.map(({ id, points }) => ({ who: id, points }))].sort((a, b) => b.points - a.points);

/** The cups you have won, each with the star of its place. */
export const cupsOf = ({ trips }: Pick<SaveData, 'trips'>): StarShape[] => AWAY.flatMap((p) => trips[p.id].won.map(() => p.star));

/** You have won it. That counts once. */
export function win(save: SaveData, id: ContestId): SaveData {
  const { place, trips } = save;
  if (place === 'salon' || trips[place].won.includes(id)) return save;
  return { ...save, trips: { ...trips, [place]: { ...trips[place], won: [...trips[place].won, id] } } };
}
