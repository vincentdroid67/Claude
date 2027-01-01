// Only squeezing: no order, no end. One terrible face after another.

import { NAMES } from '../data/occasions';
import { isSpot, placePimples, plant, runnyNose, type Customer } from './customer';
import { randomLook } from './look';
import { int, makeRng, pick, range, shuffle } from './rng';

/** the disgusting ones, and how big they get */
const WORST = [['riesig', 14, 16.5], ['sieb', 12.5, 14.5], ['made', 9, 10.5], ['popel', 0, 0], ['schorf', 15, 18.5]] as const;

/** Somebody whose skin is a disaster. The finger is all you need for her. The further you get, the worse it is. */
export function squeezeFace(seed: number, round: number): Customer {
  const r = makeRng(seed);
  const age = int(r, 15, 64);
  const look = randomLook(r, seed, age);
  const worst = shuffle(r, WORST).slice(0, 2 + Math.floor(round / 2));
  let c: Customer = { id: `q${seed}`, seed, name: pick(r, NAMES), age, look, occasion: '', title: '', wish: '', reqs: [], pay: 0, skinType: 'unrein', pimples: [], scars: [] };
  for (const [kind, from, to] of worst) c = kind === 'popel' ? runnyNose(c, r) : plant(c, r, kind, range(r, from, to));
  // the others find room around them
  const big = c.pimples.filter(isSpot);
  const rest = placePimples(r, look, 'unrein', true, { riesig: false, zyste: false, haare: 0, chinHairs: 0, more: Math.min(5, 1 + round) });
  return { ...c, pimples: [...c.pimples, ...rest.filter((p) => big.every((b) => Math.hypot(p.x - b.x, p.y - b.y) > b.size * 1.2 + 14 + p.size))] };
}
