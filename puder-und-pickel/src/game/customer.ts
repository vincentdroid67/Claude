// Builds customers: who they are, what they want, how bad their skin is today.

import { makeRng, pick, int, range, chance, shuffle, pickWeighted, type Rng } from './rng';
import { randomLook } from './look';
import { pimpleSpots } from './spots';
import { OCCASIONS, NAMES, type Occasion } from '../data/occasions';
import { missingFor, type Req } from './orders';
import type { Look } from '../render/face';

export type PimpleKind = 'pustel' | 'mitesser' | 'beule';

export interface PimpleSpec {
  kind: PimpleKind;
  x: number;
  y: number;
  size: number;
}

export type SkinType = 'rein' | 'normal' | 'unrein';

export interface Customer {
  id: string;
  seed: number;
  name: string;
  age: number;
  look: Look;
  occasion: string;
  title: string;
  wish: string;
  reqs: Req[];
  pay: number;
  skinType: SkinType;
  pimples: PimpleSpec[];
}

function ageFor(r: Rng, o: Occasion): number {
  const [a, b] = o.ages;
  // younger customers are a bit more common inside the range
  return Math.round(a + (b - a) * r() ** 1.4);
}

export function placePimples(r: Rng, look: Look, skin: SkinType, wantBeule: boolean): PimpleSpec[] {
  const count = skin === 'rein' ? int(r, 2, 3) : skin === 'normal' ? int(r, 4, 6) : int(r, 7, 9);
  const spots = shuffle(r, pimpleSpots(look));
  const out: PimpleSpec[] = [];
  let beules = 0;
  for (const s of spots) {
    if (out.length >= count) break;
    const [x, y] = s.at;
    const jx = x + range(r, -4, 4);
    const jy = y + range(r, -4, 4);
    if (out.some((p) => Math.hypot(p.x - jx, p.y - jy) < 20)) continue;
    let kind: PimpleSpec['kind'] = 'pustel';
    if ((s.zone === 'nase' || s.zone === 'kinn') && chance(r, 0.55)) kind = 'mitesser';
    else if (s.zone === 'stirn' && chance(r, 0.18)) kind = 'mitesser';
    if (wantBeule && beules === 0 && s.zone !== 'nase' && out.length >= 1) {
      kind = 'beule';
      beules++;
    }
    const size = kind === 'beule' ? range(r, 10, 12.5) : kind === 'mitesser' ? range(r, 2.6, 3.4) : range(r, 4.6, 7);
    out.push({ kind, x: jx, y: jy, size });
  }
  return out;
}

export function generateCustomer(seed: number, day: number, owned: readonly string[], forceOccasion?: string): Customer {
  const r = makeRng(seed);
  const candidates = OCCASIONS.filter((o) => o.minDay <= day);
  const occasion = forceOccasion
    ? OCCASIONS.find((o) => o.id === forceOccasion)!
    : pickWeighted(r, candidates, (o) => {
        const missing = missingFor(o.build(makeRng(seed + 7)), owned).length;
        return missing === 0 ? 3 : day >= 3 ? 0.6 : 0.15;
      });
  const reqs = occasion.build(makeRng(seed + 7));
  const age = ageFor(r, occasion);
  const look = randomLook(r, seed, age);
  const skinType: SkinType = pickWeighted<SkinType>(r, ['rein', 'normal', 'unrein'], (t) =>
    t === 'rein' ? 1 : t === 'normal' ? 2 : day >= 2 ? 1.4 : 0.6,
  );
  const wantBeule = skinType === 'unrein' ? chance(r, 0.7) : chance(r, day >= 2 ? 0.25 : 0.1);
  const pimples = placePimples(r, look, skinType, wantBeule);
  return {
    id: `c${seed}`,
    seed,
    name: pick(r, NAMES),
    age,
    look,
    occasion: occasion.id,
    title: occasion.title,
    wish: pick(r, occasion.wishes),
    reqs,
    pay: occasion.pay + int(r, 0, 5),
    skinType,
    pimples,
  };
}

/** The appointment book for one day. Day 1 starts gentle. */
export function generateDay(day: number, owned: readonly string[], seedBase: number): Customer[] {
  const out: Customer[] = [];
  const used = new Set<string>();
  for (let i = 0; i < 3; i++) {
    let seed = (seedBase * 7919 + day * 101 + i * 17) >>> 0;
    let c: Customer;
    let tries = 0;
    do {
      const force = day === 1 && i === 0 ? 'date' : undefined;
      c = generateCustomer(seed, day, owned, force);
      seed = (seed + 1013) >>> 0;
      tries++;
    } while ((used.has(c.name) || used.has(c.occasion)) && tries < 12);
    if (day === 1 && i === 0) {
      c.skinType = 'rein';
      c.pimples = c.pimples.filter((p) => p.kind !== 'beule').slice(0, 3);
    }
    used.add(c.name);
    used.add(c.occasion);
    out.push(c);
  }
  return out;
}
