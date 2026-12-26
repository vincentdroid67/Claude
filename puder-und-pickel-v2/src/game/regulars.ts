// Regulars: who comes today, how she looks, and what she remembers afterwards.

import { REGULARS, type Regular } from '../data/regulars';
import { SKIN_TONES, type Look } from '../render/face';
import { randomLook } from './look';
import { dirtyFeet, dirtyTeeth, generateCustomer, type Customer, type PimpleSpec, type SkinType } from './customer';
import { makeRng, chance, shuffle } from './rng';
import { botchAll } from './petra';
import { coverUp } from './covers';
import { placeById, type AwayId } from '../data/places';
import { tr } from '../i18n';
import type { RegularState, SaveData, Scar } from './save';

/** Days between two visits of the same regular. */
export const GAP = 2;
export const MAX_SCARS = 6;
export const MAX_HEARTS = 5;

export interface Visit {
  id: string;
  chapter: number;
  /** 0, 1 or 2: the time of day on the appointment book */
  slot: number;
}

export function newRegularState(reg: Regular): RegularState {
  return { visits: 0, lastDay: -1, hearts: 1, skin: reg.skin, scars: [], lastKisses: 2 };
}

/** In the album: when somebody comes whom you have not met yet. */
export function whenSheComes(reg: Regular, { day, stars, trips, petra }: Pick<SaveData, 'day' | 'stars' | 'trips' | 'petra'>): string {
  if (reg.rival) return tr(petra.read ? 'Kommt, wenn ihr Schild aus ist.' : 'Noch geheim');
  const n = reg.stars ?? 0;
  const place = placeById(reg.place ?? 'salon');
  if (place) return tr(place.meet[n > trips[place.id].stars ? 0 : 1], { n });
  if (n > stars) return tr('Kommt ab Stern {n}.', { n });
  return reg.unlockDay > day ? tr('Kommt ab Tag {n}.', { n: reg.unlockDay }) : tr('Kommt bald.');
}

/** Which regulars come on a day. Newcomers first, then whoever waited longest. `broke`: Petra has closed her salon, she comes before all others. `away`: where the salon is, and its stars there. */
export function planDay(day: number, regulars: Record<string, RegularState>, seedBase: number, stars = 0, broke = false, away?: { id: AwayId; stars: number }): Visit[] {
  const ready = REGULARS.filter((reg) => reg.place === away?.id && day >= reg.unlockDay && (away?.stars ?? stars) >= (reg.stars ?? 0) && (!reg.rival || broke))
    .map((reg) => ({ reg, st: regulars[reg.id] }))
    .filter(({ reg, st }) => (st?.visits ?? 0) < reg.chapters.length && (!st || st.lastDay < 0 || day - st.lastDay >= GAP))
    .sort((a, b) => Number(!!b.reg.rival) - Number(!!a.reg.rival) || (a.st?.lastDay ?? -1) - (b.st?.lastDay ?? -1) || a.reg.unlockDay - b.reg.unlockDay);
  const r = makeRng((seedBase * 17 + day * 389) >>> 0);
  const n = Math.min(ready.length, day >= 6 && chance(r, 0.5) ? 2 : 1);
  const slots = shuffle(r, [0, 1, 2]);
  return ready.slice(0, n).map(({ reg, st }, i) => ({ id: reg.id, chapter: st?.visits ?? 0, slot: slots[i] }));
}

/** A regular always looks the same. */
export function regularLook(reg: Pick<Regular, 'seed' | 'age' | 'look'>): Look {
  const base = randomLook(makeRng(reg.seed), reg.seed, reg.age);
  const l = reg.look;
  return {
    ...base,
    skin: SKIN_TONES[l.tone],
    hair: l.hair,
    hairColor: l.hairColor,
    brow: l.brow,
    browColor: l.browColor,
    top: l.top,
    neckline: l.neckline,
    earrings: l.earrings,
    eyeColor: l.eyeColor,
    freckles: l.freckles ?? 0,
    ...(l.band ? { band: l.band } : {}),
    age: reg.age,
  };
}

export function skinTypeOf(skin: number): SkinType {
  return skin < 0.35 ? 'unrein' : skin < 0.7 ? 'normal' : 'rein';
}

export function regularCustomer(reg: Regular, st: RegularState, chapter: number, day: number, owned: readonly string[]): Customer {
  const ch = reg.chapters[chapter];
  const seed = (reg.seed * 31 + chapter * 7919 + day * 13) >>> 0;
  const more = reg.problemSkin && st.skin < 0.5 ? 2 : 0;
  let c = generateCustomer(seed, day, owned, ch.occasion, { look: regularLook(reg), skinType: skinTypeOf(st.skin), more });
  if (reg.dirtyTeeth) c = dirtyTeeth(c);
  if (reg.smellyFeet) c = dirtyFeet(c);
  if (reg.cover) c = coverUp(c, reg.cover);
  const wentBadly = chapter > 0 && st.lastKisses <= 1;
  const her: Customer = {
    ...c,
    id: `r-${reg.id}-${chapter}`,
    name: reg.name,
    age: reg.age,
    title: ch.title,
    pay: c.pay * (reg.pays ?? 1),
    wish: wentBadly && ch.wishBad ? ch.wishBad : ch.wish,
    scars: st.scars.map((s) => ({ ...s })),
    regular: { id: reg.id, chapter, of: reg.chapters.length },
  };
  return reg.rival ? botchAll(her) : her;
}

/** What a visit leaves behind: hearts, better or worse skin, scars. */
export function afterVisit(
  st: RegularState,
  visit: { day: number; kisses: number; messy: Pick<PimpleSpec, 'x' | 'y' | 'size' | 'kind'>[] },
): RegularState {
  const hearts = Math.max(0, Math.min(MAX_HEARTS, st.hearts + (visit.kisses === 3 ? 1 : visit.kisses <= 1 ? -1 : 0)));
  const clean = visit.messy.length === 0;
  const skin = Math.max(0, Math.min(1, st.skin + (clean ? 0.2 : -0.1 * visit.messy.length)));
  let scars: Scar[];
  if (clean) {
    // a gentle visit lets old scars fade
    scars = st.scars.map((s) => ({ ...s, depth: s.depth - 1 })).filter((s) => s.depth > 0);
  } else {
    // a torn hair hurts, but leaves no scar
    const fresh = visit.messy.filter((p) => p.kind !== 'haar').map((p) => ({
      x: Math.round(p.x),
      y: Math.round(p.y),
      size: Math.round(p.size * 9) / 10,
      depth: p.kind === 'riesig' || p.kind === 'zyste' || p.kind === 'beule' || p.kind === 'sieb' ? 3 : 2,
    }));
    scars = [...st.scars, ...fresh].slice(-MAX_SCARS);
  }
  return { visits: st.visits + 1, lastDay: visit.day, hearts, skin: Math.round(skin * 100) / 100, scars, lastKisses: visit.kisses };
}
