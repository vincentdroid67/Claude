// The two grossest jobs in the salon: a throat full of tonsil stones, and a belly button nobody has ever cleaned.

import { chance, makeRng } from './rng';
import { ADULT } from './back';
import { freest } from './busy';
import type { Customer } from './customer';

/** From this day on one of them comes, every other day the other one. */
export const DEEP_DAY = 3;
/** On so many days. */
const SHARE = 0.85;
/** Money for a fresh breath, and for an empty belly button. */
const THROAT_PAY = 12;
const NAVEL_PAY = 12;

export function dirtyThroat(c: Customer): Customer {
  return { ...c, throat: true, reqs: [...c.reqs, { kind: 'throat' }], pay: c.pay + THROAT_PAY };
}

export function dirtyNavel(c: Customer): Customer {
  return { ...c, navel: true, reqs: [...c.reqs, { kind: 'navel' }], pay: c.pay + NAVEL_PAY };
}

/** They have no time for it, or everything else already. */
const able = (c: Customer): boolean => c.trait !== 'eilig' && c.trait !== 'haertefall';
/** Dirty teeth are work enough for one mouth. */
export const fitsThroat = (c: Customer): boolean => able(c) && !c.look.smile;
/** It is a bare belly: only for grown-ups. */
export const fitsNavel = (c: Customer): boolean => able(c) && c.age >= ADULT;

/** Whoever has the least to do gets it. Own dice, so everybody else stays the same. */
export function withDeep(day: number, customers: Customer[], seedBase: number): Customer[] {
  const r = makeRng((seedBase * 761 + day * 7013) >>> 0);
  if (day < DEEP_DAY || !chance(r, SHARE)) return customers;
  const [fits, dirty] = day % 2 ? [fitsThroat, dirtyThroat] : [fitsNavel, dirtyNavel];
  const who = freest(r, customers, fits);
  return who === undefined ? customers : customers.map((c, i) => (i === who ? dirty(c) : c));
}
