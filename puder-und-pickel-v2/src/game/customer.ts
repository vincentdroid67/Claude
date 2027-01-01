// Builds customers: who they are, what they want, how bad their skin is today.

import { makeRng, pick, int, range, chance, shuffle, pickWeighted, type Rng } from './rng';
import { randomLook } from './look';
import { faceMetrics, pimpleSpots, underHair } from './spots';
import { OCCASIONS, NAMES, type Occasion } from '../data/occasions';
import { TRAITS, PROMI_NAMES, PROMI_OCCASIONS, PROMI_WISHES, hurryTime, type Trait } from '../data/traits';
import { TREATMENTS, isTreatment, missingFor, type Req, type Treatment } from './orders';
import { strayHairs } from './strays';
import { PAY_PER_STAR, PROMI_STAR } from './stars';
import type { Look } from '../render/face';
import { BROW_TYPES } from '../data/brows';
import type { SaveData, Scar } from './save';
import type { FeastId } from './season';
import { withBotch } from './petra';
import { withBack } from './back';
import { withDeep } from './gross';
import type { BotchKind } from '../data/petra';
import type { CoverId } from '../data/covers';
import type { ContestId } from '../data/contests';
import type { PlaceId } from '../data/places';

export type PimpleKind = 'pustel' | 'mitesser' | 'beule' | 'riesig' | 'zyste' | 'haar' | 'sieb' | 'made' | 'popel' | 'vulkan' | 'schorf';

export interface PimpleSpec {
  kind: PimpleKind;
  x: number;
  y: number;
  size: number;
  /** hairs and boogers: length. False for a plain chin hair without a bump */
  len?: number;
  bump?: boolean;
  /** boogers only: how far it is from the nostril to the lip */
  lip?: number;
}

/** One hair next to a brow. */
export interface Stray {
  x: number;
  y: number;
  angle: number;
  len: number;
  width: number;
}

/** The rare ones, added on top of the normal pimples. */
export interface Extras {
  riesig: boolean;
  zyste: boolean;
  haare: number;
  chinHairs: number;
  /** more normal pimples than the skin type gives */
  more?: number;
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
  /** difficult customers */
  trait?: Trait;
  /** hairs around the brows that should go */
  strays?: Stray[];
  /** the nose is full of tiny blackheads */
  pores?: boolean;
  /** tonsil stones in her throat, and a thick coat on the tongue */
  throat?: boolean;
  /** one ear is blocked */
  ear?: boolean;
  /** something from another place lies on her face */
  cover?: CoverId;
  /** her back is full of pimples and fur */
  back?: boolean;
  /** fluff, gunk and a black stone in her belly button */
  navel?: boolean;
  /** her feet are a disaster, and this is the worst about them */
  feet?: FeetKind;
  /** somebody did her make-up, and how! What went wrong, and whether it was Petra */
  botched?: { kinds: BotchKind[]; petra: boolean };
  /** in a hurry: seconds you have */
  timeLimit?: number;
  /** a regular customer: which part of her story this is */
  regular?: { id: string; chapter: number; of: number };
  /** gets ready for a feast */
  feast?: FeastId;
  /** your model at a contest */
  contest?: ContestId;
}

/** Parts of a customer that stay the same, for regulars. */
export interface Fixed {
  look: Look;
  skinType: SkinType;
  /** more pimples than the skin type gives */
  more: number;
}

function ageFor(r: Rng, o: Occasion): number {
  const [a, b] = o.ages;
  // younger customers are a bit more common inside the range
  return Math.round(a + (b - a) * r() ** 1.4);
}

/** What grows where when it is nothing special. */
function plainKind(r: Rng, zone: string): PimpleKind {
  if ((zone === 'nase' || zone === 'kinn') && chance(r, 0.55)) return 'mitesser';
  return zone === 'stirn' && chance(r, 0.18) ? 'mitesser' : 'pustel';
}

const plainSize = (r: Rng, kind: PimpleKind): number => (kind === 'mitesser' ? range(r, 2.6, 3.4) : range(r, 4.6, 7));

export function placePimples(r: Rng, look: Look, skin: SkinType, wantBeule: boolean, extras: Extras = NO_EXTRAS): PimpleSpec[] {
  const count = (skin === 'rein' ? int(r, 2, 3) : skin === 'normal' ? int(r, 4, 6) : int(r, 7, 9)) + (extras.more ?? 0);
  const spots = shuffle(r, pimpleSpots(look));
  const out: PimpleSpec[] = [];
  let beules = 0;
  for (const s of spots) {
    if (out.length >= count) break;
    const [x, y] = s.at;
    const jx = x + range(r, -4, 4);
    const jy = y + range(r, -4, 4);
    if (out.some((p) => Math.hypot(p.x - jx, p.y - jy) < 20)) continue;
    let kind = plainKind(r, s.zone);
    if (wantBeule && !extras.riesig && beules === 0 && s.zone !== 'nase' && out.length >= 1) {
      kind = 'beule';
      beules++;
    }
    const size = kind === 'beule' ? range(r, 10, 12.5) : plainSize(r, kind);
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

export function generateCustomer(seed: number, day: number, owned: readonly string[], forceOccasion?: string, fixed?: Fixed, place: PlaceId = 'salon'): Customer {
  const r = makeRng(seed);
  const candidates = OCCASIONS.filter((o) => o.minDay <= day && !o.feast && (o.place ?? 'salon') === place);
  const occasion = forceOccasion
    ? OCCASIONS.find((o) => o.id === forceOccasion)!
    : pickWeighted(r, candidates, (o) => {
        const missing = missingFor(o.build(makeRng(seed + 7)), owned).length;
        return missing === 0 ? 3 : day >= 3 ? 0.6 : 0.15;
      });
  const reqs = occasion.build(makeRng(seed + 7));
  const age = fixed ? fixed.look.age : ageFor(r, occasion);
  const look = fixed ? fixed.look : { ...randomLook(r, seed, age), ...(occasion.place && occasion.band ? { band: occasion.band } : {}) };
  const skinType: SkinType = fixed
    ? fixed.skinType
    : pickWeighted<SkinType>(r, ['rein', 'normal', 'unrein'], (t) => (t === 'rein' ? 1 : t === 'normal' ? 2 : day >= 2 ? 1.4 : 0.6));
  const wantBeule = skinType === 'unrein' ? chance(r, 0.7) : chance(r, day >= 2 ? 0.25 : 0.1);
  // rare pimples: the giant one from day 3, cysts and hairs only once you have the tool for them
  const extras: Extras = {
    riesig: wantBeule && day >= 3 && chance(r, 0.3),
    zyste: owned.includes('dampf') && chance(r, skinType === 'unrein' ? 0.5 : skinType === 'normal' ? 0.3 : 0.12),
    haare: owned.includes('pinzette') && chance(r, 0.4) ? 1 : 0,
    chinHairs: owned.includes('pinzette') && age >= 50 && chance(r, 0.6) ? int(r, 1, 2) : 0,
    more: fixed?.more ?? 0,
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

/** Thin and strong brows at once: nobody can do that. */
const thinBrows = (q: Req): boolean => q.kind === 'browshape' && q.shape === 'schmal';

/** Extra wishes for a picky customer. All of them go with "Nicht zu viel". */
const PICKY_EXTRAS: Req[] = [
  { kind: 'mascara' },
  { kind: 'gloss' },
  { kind: 'brows' },
  { kind: 'highlight' },
  { kind: 'contour' },
  { kind: 'cheeks', family: 'rosa' },
  { kind: 'liner', wing: false },
  { kind: 'lashes' },
];

/** Wishes that still fit her order, mixed. You own something for each of them. */
function moreWishes(c: Customer, r: Rng, owned: readonly string[]): Req[] {
  const subtle = c.reqs.some((q) => q.kind === 'subtle');
  const thin = c.reqs.some(thinBrows);
  return shuffle(r, PICKY_EXTRAS).filter(
    (q) => !c.reqs.some((x) => x.kind === q.kind) && !(subtle && q.kind === 'lashes') && !(thin && q.kind === 'brows') && missingFor([q], owned).length === 0,
  );
}

/** Turns a customer into a difficult one. Null when that would not be fair with what you own. */
export function makeDifficult(c: Customer, trait: Trait, r: Rng, owned: readonly string[], day: number): Customer | null {
  switch (trait) {
    case 'eilig':
      return { ...c, trait, timeLimit: hurryTime(c.reqs.length, c.pimples.length) };
    case 'notfall': {
      // only when the order says the skin must be clean, else the pimples would not matter
      if (!c.reqs.some((q) => q.kind === 'clean')) return null;
      const pimples = placePimples(r, c.look, 'unrein', true, { riesig: true, zyste: owned.includes('dampf') && chance(r, 0.5), haare: 0, chinHairs: 0, more: 3 });
      return { ...c, trait, skinType: 'unrein', pimples };
    }
    case 'waehlerisch': {
      const extra = moreWishes(c, r, owned).slice(0, 2);
      if (extra.length < 2) return null;
      return { ...c, trait, reqs: [...c.reqs, ...extra] };
    }
    case 'empfindlich':
      return { ...c, trait };
    case 'promi': {
      const options = PROMI_OCCASIONS.filter((id) => {
        const o = OCCASIONS.find((x) => x.id === id)!;
        return o.minDay <= day && missingFor(o.build(makeRng(c.seed + 7)), owned).length === 0;
      });
      if (!options.length) return null;
      const star = generateCustomer(c.seed, day, owned, pick(r, options));
      return { ...star, trait, name: pick(r, PROMI_NAMES), wish: pick(r, PROMI_WISHES) };
    }
    case 'haertefall': {
      if (c.look.hair === 'kopftuch') return null;
      // everything at once. With a long order on top she would sit here all day
      const makeup = c.reqs.filter((q) => q.kind !== 'clean' && q.kind !== 'browshape' && !isTreatment(q)).slice(0, 3);
      const skin = placePimples(r, c.look, 'normal', true, { riesig: false, zyste: owned.includes('dampf'), haare: 0, chinHairs: 0 });
      let worst = dirtyFeet(dirtyEar(dirtyTeeth({ ...c, trait, skinType: 'unrein', pimples: skin, strays: undefined, pores: undefined, reqs: [{ kind: 'clean' }, ...makeup] })));
      worst = plant(worst, r, 'riesig', range(r, 14, 16.5));
      worst = plant(worst, r, 'sieb', range(r, 12.5, 14.5));
      return runnyNose(plant(worst, r, 'made', range(r, 9, 10.5)), r);
    }
  }
}

/** Money for a wish that comes on top of the occasion. */
const WISH_PAY = 6;

/** Some want something done to the face itself. Own dice, so everything else about the day stays the same. */
export function addWishes(c: Customer, owned: readonly string[]): Customer {
  const r = makeRng((c.seed ^ 0x5eed1) >>> 0);
  const wishes: Req[] = [];
  if (chance(r, 0.25)) {
    const strong = c.reqs.some((q) => q.kind === 'brows');
    const shapes = BROW_TYPES.filter((b) => b.id !== c.look.brow && b.id !== 'zusammen' && !(strong && b.id === 'schmal'));
    wishes.push({ kind: 'browshape', shape: pick(r, shapes).id });
  }
  let done = c;
  const treatments = (Object.keys(TREATMENTS) as Treatment[]).filter((t) => owned.includes(TREATMENTS[t]));
  if (treatments.length && chance(r, 0.45)) {
    const kind = pick(r, treatments);
    const hairs = kind === 'pluck' ? strayHairs(c.look, r) : null;
    if (hairs) done = { ...c, ...hairs };
    if (kind === 'strip') done = { ...c, pores: true };
    if (kind !== 'pluck' || hairs) wishes.push({ kind });
  }
  const doable = wishes.filter((q) => missingFor([q], owned).length === 0);
  return { ...done, reqs: [...c.reqs, ...doable], pay: c.pay + doable.length * WISH_PAY };
}

/** Money for a whole mouth of clean teeth. */
const TEETH_PAY = 12;

/** Would a pimple here be under the open mouth? */
export const atMouth = (look: Look, p: { x: number; y: number; size: number }): boolean => {
  const { lipY } = faceMetrics(look);
  return Math.abs(p.x - 200) < 46 + p.size && p.y > lipY - 14 - p.size && p.y < lipY + 22 + p.size;
};

/** She smiles, and her teeth are disgusting. */
export function dirtyTeeth(c: Customer): Customer {
  return {
    ...c,
    look: { ...c.look, smile: true },
    pimples: c.pimples.filter((p) => !atMouth(c.look, p)),
    scars: c.scars.filter((s) => !atMouth(c.look, s)),
    reqs: [...c.reqs, { kind: 'teeth' }],
    pay: c.pay + TEETH_PAY,
  };
}

/** From day 2 on somebody with dirty teeth comes every day, now and then two. Never in a hurry: this takes time. */
export function withTeeth(day: number, customers: Customer[], seedBase: number): Customer[] {
  if (day < 2) return customers;
  const r = makeRng((seedBase * 211 + day * 4003) >>> 0);
  const able = shuffle(r, customers.map((_, i) => i)).filter((i) => customers[i].trait !== 'eilig' && !customers[i].look.smile && dirtyTeeth(customers[i]).pimples.length > 0);
  // if possible somebody without a long list, and never before everybody else when her back is bad too
  const full = (c: Customer) => (c.reqs.length > 5 ? 1 : 0) + (c.back ? 2 : 0);
  able.sort((a, b) => full(customers[a]) - full(customers[b]));
  const chosen = able.slice(0, chance(r, 0.35) ? 2 : 1);
  return customers.map((c, i) => (chosen.includes(i) ? dirtyTeeth(c) : c));
}

/** Money for an ear that hears again. */
const EAR_PAY = 10;

export function dirtyEar(c: Customer): Customer {
  return { ...c, ear: true, reqs: [...c.reqs, { kind: 'ear' }], pay: c.pay + EAR_PAY };
}

/** From day 2 on somebody with a blocked ear comes on most days. Never in a hurry, not together with the teeth or a bad back, and a headscarf stays on. */
export function withEar(day: number, customers: Customer[], seedBase: number): Customer[] {
  if (day < 2) return customers;
  const r = makeRng((seedBase * 419 + day * 6007) >>> 0);
  const able = shuffle(r, customers.map((_, i) => i)).filter((i) => customers[i].trait !== 'eilig' && !customers[i].ear && !customers[i].back && !customers[i].look.smile && customers[i].look.hair !== 'kopftuch');
  if (!able.length || (day > 2 && chance(r, 0.2))) return customers;
  able.sort((a, b) => Number(customers[a].reqs.length > 5) - Number(customers[b].reqs.length > 5));
  return customers.map((c, i) => (i === able[0] ? dirtyEar(c) : c));
}

/** Money for two beautiful feet. */
const FEET_PAY = 14;
/** One of them is on every bad foot: a corn, blisters, or a nail that grew into the toe. Every day another one. */
export const FEET_KINDS = ['corn', 'blisters', 'ingrown'] as const;
export type FeetKind = (typeof FEET_KINDS)[number];

export function dirtyFeet(c: Customer, kind: FeetKind = FEET_KINDS[c.look.seed % FEET_KINDS.length]): Customer {
  return { ...c, feet: kind, reqs: [...c.reqs, { kind: 'feet' }], pay: c.pay + FEET_PAY };
}

/** From the first star on the salon has a room for feet, and every day somebody needs it. Never in a hurry, and if possible not together with the teeth or an ear. */
export function withFeet(day: number, customers: Customer[], seedBase: number, stars: number): Customer[] {
  if (stars < 1 || customers.some((c) => c.feet)) return customers;
  const r = makeRng((seedBase * 613 + day * 3001) >>> 0);
  const able = shuffle(r, customers.map((_, i) => i)).filter((i) => customers[i].trait !== 'eilig');
  // the teeth or an ear take as long as five more wishes
  const busy = (c: Customer) => c.reqs.length + (c.look.smile || c.ear ? 5 : 0);
  able.sort((a, b) => busy(customers[a]) - busy(customers[b]));
  return customers.map((c, i) => (i === able[0] ? dirtyFeet(c, FEET_KINDS[day % FEET_KINDS.length]) : c));
}

/** A few more ordinary pimples, as far as there is room. */
function morePimples(c: Customer, r: Rng, n: number): Customer {
  const pimples = [...c.pimples];
  for (const { at, zone } of shuffle(r, pimpleSpots(c.look))) {
    if (pimples.length >= c.pimples.length + n) break;
    const kind = plainKind(r, zone);
    const p = { kind, x: at[0] + range(r, -4, 4), y: at[1] + range(r, -4, 4), size: plainSize(r, kind) };
    if (pimples.some((q) => Math.hypot(q.x - p.x, q.y - p.y) < (q.size > 7 ? q.size * 1.6 + p.size + 10 : 20))) continue;
    if ((c.look.smile && atMouth(c.look, p)) || underHair(c.look, p.x, p.y)) continue;
    pimples.push(p);
  }
  return { ...c, pimples };
}

/** What the stars of the salon do: more pimples, now and then one more wish, and more money. Own dice, so a salon without stars stays as it is. */
export function withStars(stars: number, customers: Customer[], owned: readonly string[], seed: number): Customer[] {
  if (!stars) return customers;
  const r = makeRng(seed >>> 0);
  return customers.map((c) => {
    const pay = (extra: number) => Math.round((c.pay + extra) * (1 + stars * PAY_PER_STAR));
    // it cannot get any worse
    if (c.trait === 'haertefall') return { ...c, pay: pay(0) };
    const more = morePimples(c, r, Math.ceil(stars / 2));
    const wishes = chance(r, stars * 0.15) && c.reqs.length < 7 ? moreWishes(c, r, owned).slice(0, 1) : [];
    const reqs = [...c.reqs, ...wishes];
    return { ...more, reqs, pay: pay(wishes.length * WISH_PAY), ...(c.timeLimit ? { timeLimit: hurryTime(reqs.length, more.pimples.length) } : {}) };
  });
}

/** What was fixed when the day began: who has botched a face, and whether somebody shows you her back. */
export type Guests = Pick<NonNullable<SaveData['plan']>, 'botch' | 'back'>;

/** Everything that is wrong with the customers of a day, besides the pimples they came with. */
export function withTroubles(day: number, customers: Customer[], owned: readonly string[], seedBase: number, stars: number, { botch, back }: Guests = {}): Customer[] {
  // a back takes long: the others get the teeth and the ear, and on such a day nobody needs new feet
  const bare = back ? withBack(day, customers, seedBase) : customers;
  const dirty = withEar(day, withGross(day, withTeeth(day, bare, seedBase), seedBase), seedBase);
  const all = bare === customers ? withFeet(day, dirty, seedBase, stars) : dirty;
  return withBotch(day, withStars(stars, withDeep(day, all, seedBase), owned, seedBase * 523 + day * 8011), seedBase, botch);
}

/** Boogers are not pimples. */
export const isSpot = (p: { kind: PimpleKind }): boolean => p.kind !== 'popel';

/** Turns a pimple into something worse, or finds a free place for it. Not where the mouth opens. */
export function plant(c: Customer, r: Rng, kind: PimpleKind, size: number): Customer {
  const room = size * 1.2 + 14;
  const spots = shuffle(r, pimpleSpots(c.look))
    .filter((s) => s.zone === 'wange' || s.zone === 'stirn')
    .map((s) => ({ x: s.at[0], y: s.at[1], size }))
    .filter((p) => !c.look.smile || !atMouth(c.look, p));
  if (!spots.length) return c;
  // the place where the fewest others have to go
  const near = (p: PimpleSpec, s: { x: number; y: number }) => Math.hypot(p.x - s.x, p.y - s.y) < room + p.size;
  const crowd = (s: { x: number; y: number }) => c.pimples.filter((p) => near(p, s)).length;
  const at = spots.reduce((best, s) => (crowd(s) < crowd(best) ? s : best));
  return { ...c, pimples: [...c.pimples.filter((p) => !near(p, at)), { kind, ...at }] };
}

/** Something hangs out of the nose. */
export function runnyNose(c: Customer, r: Rng): Customer {
  const { tipY, lipY } = faceMetrics(c.look);
  const side = chance(r, 0.5) ? 1 : -1;
  const y = tipY + 3;
  const lip = lipY - 9.5 * c.look.lipTop + 1 - y;
  return { ...c, pimples: [...c.pimples, { kind: 'popel', x: 200 + side * 6.75 * c.look.noseW, y, size: 4, len: range(r, 46, 58), lip }] };
}

/** From day 2 on it gets really disgusting: a snotty nose every day, often a sieve or a thick scab, from day 3 a maggot. Never for somebody in a hurry. */
export function withGross(day: number, customers: Customer[], seedBase: number): Customer[] {
  if (day < 2) return customers;
  const r = makeRng((seedBase * 337 + day * 5009) >>> 0);
  const out = [...customers];
  const able = shuffle(r, out.map((_, i) => i).filter((i) => out[i].trait !== 'eilig' && out[i].trait !== 'haertefall'));
  const sieve = chance(r, 0.6);
  const maggot = day >= 3 && chance(r, 0.6);
  if (sieve) out[able[0]] = plant(out[able[0]], r, 'sieb', range(r, 12.5, 14.5));
  // a maggot needs a steady hand: not for sensitive skin
  const host = [...able].reverse().find((i) => out[i].trait !== 'empfindlich');
  if (maggot && host !== undefined) out[host] = plant(out[host], r, 'made', range(r, 9, 10.5));
  for (const i of shuffle(r, able).slice(0, chance(r, 0.4) ? 2 : 1)) out[i] = runnyNose(out[i], r);
  // a scab is for somebody who has nothing that bad yet
  const well = able.find((i) => !out[i].pimples.some((p) => p.kind === 'sieb' || p.kind === 'made'));
  if (chance(r, 0.7) && well !== undefined) out[well] = plant(out[well], r, 'schorf', range(r, 15, 18.5));
  return out;
}

/** Somebody on the way to a feast. Never wants something you cannot do yet. */
export function feastCustomer(feast: FeastId, day: number, owned: readonly string[], seedBase: number, names: readonly string[] = []): Customer {
  const looks = OCCASIONS.filter((o) => o.feast === feast);
  // every day another look
  const occasion = looks[(seedBase + day) % looks.length];
  let seed = (seedBase * 6007 + day * 271) >>> 0;
  let c = generateCustomer(seed, day, owned, occasion.id);
  while (names.includes(c.name)) c = generateCustomer(++seed, day, owned, occasion.id);
  const missing = missingFor(c.reqs, owned);
  const reqs = c.reqs.filter((q) => !missing.includes(q));
  // on the first days a lot is left out: then the basics count, so that three wishes remain
  for (const kind of ['clean', 'mascara'] as const) if (reqs.length < 3 && !reqs.some((q) => q.kind === kind)) reqs.push({ kind });
  return { ...c, id: `f${seed}`, feast, look: { ...c.look, band: occasion.band }, reqs };
}

/** They only come to the salon at home. */
const CITY: readonly Trait[] = ['promi', 'haertefall'];

/** The appointment book for one day. Day 1 starts gentle. `taken`: occasions the regulars bring today. */
export function generateDay(day: number, owned: readonly string[], seedBase: number, taken: readonly string[] = [], stars = 0, place: PlaceId = 'salon'): Customer[] {
  const out: Customer[] = [];
  const used = new Set<string>(taken);
  for (let i = 0; i < 3; i++) {
    let seed = (seedBase * 7919 + day * 101 + i * 17) >>> 0;
    let c: Customer;
    let tries = 0;
    do {
      const force = day === 1 && i === 0 ? 'date' : undefined;
      c = generateCustomer(seed, day, owned, force, undefined, place);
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
  // day 1 stays simple
  if (day >= 2) out.forEach((c, i) => (out[i] = addWishes(c, owned)));
  // from day 3 one customer a day can be difficult. With stars there is always one, and more and more often a second one
  const tr = makeRng((seedBase * 131 + day * 977) >>> 0);
  const difficult = (slot: number) => {
    const options = TRAITS.filter((t) => t.minDay <= day && (t.stars ?? 0) <= stars && !out.some((o) => o.trait === t.id) && (place === 'salon' || !CITY.includes(t.id)));
    for (let tries = 0; tries < 4; tries++) {
      const trait = pickWeighted(tr, options, (t) => t.weight * (t.id === 'promi' && stars >= PROMI_STAR ? 4 : 1)).id;
      const hard = makeDifficult(out[slot], trait, tr, owned, day);
      // a challenge, never a trap: you can always do the whole order
      if (hard && missingFor(hard.reqs, owned).length === 0 && !out.some((o, i) => i !== slot && o.occasion === hard.occasion)) {
        out[slot] = hard;
        break;
      }
    }
  };
  if (day >= 3 && chance(tr, stars ? 1 : day >= 5 ? 0.85 : 0.6)) {
    const slot = int(tr, day === 3 ? 1 : 0, 2);
    difficult(slot);
    if (stars >= 2 && chance(tr, (stars - 1) * 0.25)) difficult((slot + 1) % 3);
  }
  return out;
}
