// What covers a face at the other places: which of it comes today, and who has it.

import { COVERS, coverById, type CoverId } from '../data/covers';
import { freest } from './busy';
import { dirtyEar, dirtyFeet, dirtyTeeth, withGross, withStars, type Customer } from './customer';
import { dirtyNavel, dirtyThroat, fitsNavel, fitsThroat } from './gross';
import { makeRng } from './rng';
import type { SaveData } from './save';

/** Two customers a day have one. The third one has something you know from home. */
export const COVERS_A_DAY = 2;

/** What you have never done comes first. Everything else takes turns. */
export function coversToday({ day, seedBase, place, trips, totals }: Pick<SaveData, 'day' | 'seedBase' | 'place' | 'trips' | 'totals'>): CoverId[] {
  if (place === 'salon') return [];
  const known = COVERS.filter((c) => c.place === place && c.stars <= trips[place].stars).map((c) => c.id);
  const fresh = known.filter((id) => !totals[id]);
  const old = known.filter((id) => totals[id]);
  // two further every day, and after a whole round one more: so the pairs change
  const from = old.length ? (seedBase + day * COVERS_A_DAY + Math.floor(day / old.length)) % old.length : 0;
  return [...fresh, ...old.slice(from), ...old.slice(0, from)].slice(0, COVERS_A_DAY);
}

export function coverUp(c: Customer, cover: CoverId): Customer {
  return { ...c, cover, reqs: [...c.reqs, { kind: 'cover', cover }], pay: c.pay + coverById(cover).pay };
}

/** Taking it off needs time. */
const able = (c: Customer): boolean => c.trait !== 'eilig' && !c.cover;

/** Some regulars bring their own. The rest goes to those who have the least to do. */
function withCovers(day: number, customers: Customer[], covers: readonly CoverId[], seedBase: number): Customer[] {
  const r = makeRng((seedBase * 733 + day * 6211) >>> 0);
  const theirs = customers.flatMap((c) => c.cover ?? []);
  const rest = covers.filter((id) => !theirs.includes(id)).slice(0, COVERS_A_DAY - theirs.length);
  return rest.reduce((all, id) => {
    const who = freest(r, all, able);
    return all.map((c, i) => (i === who ? coverUp(c, id) : c));
  }, customers);
}

/** What else she can have, and whether she can have it. */
const STATIONS: readonly { dirty: (c: Customer) => Customer; fits: (c: Customer) => boolean }[] = [
  // something must be left to squeeze, and a headscarf stays on
  { dirty: dirtyTeeth, fits: (c) => dirtyTeeth(c).pimples.length > 0 },
  { dirty: dirtyEar, fits: (c) => c.look.hair !== 'kopftuch' },
  { dirty: (c) => dirtyFeet(c), fits: () => true },
  { dirty: dirtyThroat, fits: fitsThroat },
  { dirty: dirtyNavel, fits: fitsNavel },
];

/** Whoever has a free face gets one of them: every day another one. */
function withStation(day: number, customers: Customer[], seedBase: number): Customer[] {
  const who = customers.findIndex((c) => able(c) && !c.feet);
  if (who < 0) return customers;
  const c = customers[who];
  const fits = STATIONS.filter((s) => s.fits(c));
  const her = fits[(seedBase + day) % fits.length].dirty(c);
  return customers.map((x, i) => (i === who ? her : x));
}

/** Everything that is wrong with the customers of a day at another place. */
export function withAwayTroubles(day: number, customers: Customer[], owned: readonly string[], seedBase: number, stars: number, covers: readonly CoverId[]): Customer[] {
  const all = withGross(day, withStation(day, withCovers(day, customers, covers, seedBase), seedBase), seedBase);
  return withStars(stars, all, owned, seedBase * 523 + day * 8011);
}
