// The night shift: when the salon is closed, monsters come. Which ones depends on the season outside the window.

import { MONSTERS, NIGHT, type MonsterId, type Wanted } from '../data/monsters';
import type { View } from '../render/window';
import { lighten } from './color';
import { isSpot, placePimples, plant, runnyNose, withStars, type Customer } from './customer';
import { randomLook } from './look';
import { missingFor, type Req } from './orders';
import { chance, int, makeRng, pick, range, shuffle } from './rng';
import { underHair } from './spots';

const SIZE: Record<'riesig' | 'sieb' | 'made', [number, number]> = { riesig: [14, 16.5], sieb: [12.5, 14.5], made: [9, 10.5] };

/** Clean skin, and the make-up she wants, as far as you own something for it. */
function orderOf(wants: Wanted[], owned: readonly string[], seed: number): Req[] {
  const r = makeRng(seed);
  const can = (q: Req) => missingFor([q], owned).length === 0;
  const reqs = wants.flatMap((w): Req[] => {
    if (typeof w === 'string') return [w === 'liner' ? { kind: w, wing: true } : { kind: w }].filter(can);
    const [kind, families] = Object.entries(w)[0] as ['lips' | 'eyes' | 'cheeks', string[]];
    const ok = families.map((family): Req => ({ kind, family })).filter(can);
    return ok.length ? [pick(r, ok)] : [];
  });
  return [{ kind: 'clean' }, ...reqs];
}

export function monster(id: MonsterId, seed: number, owned: readonly string[]): Customer {
  const m = MONSTERS[id];
  const r = makeRng(seed);
  const look = {
    ...randomLook(r, seed, 30),
    freckles: 0,
    mole: null,
    earrings: 'keine' as const,
    ...m.look,
    skin: { id, light: lighten(m.skin.base, 0.45), ...m.skin },
    monster: id,
  };
  let c: Customer = {
    id: `m${seed}`,
    seed,
    name: pick(r, m.names),
    age: int(r, ...m.age),
    look,
    occasion: 'nacht',
    title: m.title,
    wish: pick(r, m.wishes),
    reqs: orderOf(m.wants, owned, seed + 3),
    pay: 45 + int(r, 0, 2) * 5,
    skinType: 'unrein',
    pimples: [],
    scars: [],
  };
  for (const kind of m.worst) {
    if (kind !== 'popel') c = plant(c, r, kind, range(r, ...SIZE[kind]));
    else if (chance(r, 0.8)) c = runnyNose(c, r);
  }
  // and the usual ones: with some room around the big ones, and nothing under the fur
  const big = c.pimples.filter(isSpot);
  const more = placePimples(r, look, 'unrein', true, { riesig: false, zyste: false, haare: 0, chinHairs: 0 }).filter((p) => big.every((b) => Math.hypot(p.x - b.x, p.y - b.y) > b.size * 1.6 + p.size + 10));
  return { ...c, pimples: [...c.pimples, ...more.filter((p) => !underHair(look, p.x, p.y))] };
}

/** Three monsters a night. They fit the season, and nobody comes twice in one night. */
export function nightShift(day: number, view: View, owned: readonly string[], seedBase: number, stars = 0): Customer[] {
  const crew = shuffle(makeRng((seedBase * 53 + day * 7001) >>> 0), [...NIGHT[view]]).slice(0, 3);
  const monsters = crew.map((id, i) => monster(id, (seedBase * 131 + day * 9001 + i * 17) >>> 0, owned));
  return withStars(stars, monsters, owned, seedBase * 541 + day * 8009);
}
