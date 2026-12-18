// Builds customers: who they are, what they want, how bad their skin is today.

import { makeRng, pick, int, range, chance, shuffle, pickWeighted, type Rng } from './rng';
import { randomLook } from './look';
import { pimpleSpots } from './spots';
import { OCCASIONS, NAMES, type Occasion } from '../data/occasions';
import { missingFor, type Req } from './orders';
import type { Look } from '../render/face';
import type { Scar } from './save';

export type PimpleKind = 'pustel' | 'mitesser' | 'beule' | 'riesig' | 'zyste' | 'haar';

export interface PimpleSpec {
  kind: PimpleKind;
  x: number;
  y: number;
  size: number;
  /** hairs only: length, and false for a plain chin hair without a bump */
  len?: number;
  bump?: boolean;
}

/** The rare ones, added on top of the normal pimples. */
export interface Extras {
  riesig: boolean;
  zyste: boolean;
  haare: number;
  chinHairs: number;
}

const NO_EXTRAS: Extras = { riesig: false, zyste: false, haare: 0, chinHairs: 0 };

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
  scars: Scar[];
}

function ageFor(r: Rng, o: Occasion): number {
  const [a, b] = o.ages;
  // younger customers are a bit more common inside the range
  return Math.round(a + (b - a) * r() ** 1.4);
}

export function placePimples(r: Rng, look: Look, skin: SkinType, wantBeule: boolean, extras: Extras = NO_EXTRAS): PimpleSpec[] {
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
    if (wantBeule && !extras.riesig && beules === 0 && s.zone !== 'nase' && out.length >= 1) {
      kind = 'beule';
      beules++;
    }
    const size = kind === 'beule' ? range(r, 10, 12.5) : kind === 'mitesser' ? range(r, 2.6, 3.4) : range(r, 4.6, 7);
    out.push({ kind, x: jx, y: jy, size });
  }
  // rare ones need more room around them
  const add = (kind: PimpleKind, zones: string[], room: number, spec: Partial<PimpleSpec>) => {
    for (const s of spots) {
      if (!zones.includes(s.zone)) continue;
      const x = s.at[0] + range(r, -3, 3);
      const y = s.at[1] + range(r, -3, 3);
      if (out.some((p) => Math.hypot(p.x - x, p.y - y) < Math.max(20, room))) continue;
      out.push({ kind, x, y, size: 4, ...spec });
      return;
    }
  };
  if (extras.riesig) add('riesig', ['wange', 'stirn', 'kinn'], 32, { size: range(r, 14, 16.5) });
  if (extras.zyste) add('zyste', ['wange', 'kinn', 'stirn'], 26, { size: range(r, 7.5, 9) });
  for (let i = 0; i < extras.haare; i++) add('haar', ['kinn', 'wange'], 22, { size: range(r, 3.2, 4), len: range(r, 26, 38), bump: true });
  for (let i = 0; i < extras.chinHairs; i++) add('haar', ['kinn'], 20, { size: 1.6, len: range(r, 13, 18), bump: false });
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
  // rare pimples: the giant one from day 3, cysts and hairs only once you have the tool for them
  const extras: Extras = {
    riesig: wantBeule && day >= 3 && chance(r, 0.3),
    zyste: owned.includes('dampf') && chance(r, skinType === 'unrein' ? 0.5 : skinType === 'normal' ? 0.3 : 0.12),
    haare: owned.includes('pinzette') && chance(r, 0.4) ? 1 : 0,
    chinHairs: owned.includes('pinzette') && age >= 50 && chance(r, 0.6) ? int(r, 1, 2) : 0,
  };
  const pimples = placePimples(r, look, skinType, wantBeule, extras);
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
    scars: [],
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
      c.pimples = c.pimples.filter((p) => p.kind === 'pustel' || p.kind === 'mitesser').slice(0, 3);
    }
    used.add(c.name);
    used.add(c.occasion);
    out.push(c);
  }
  return out;
}
