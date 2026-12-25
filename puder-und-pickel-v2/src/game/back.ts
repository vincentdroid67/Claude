// A back full of pimples: what is on it, who has one, and on which days.

import { chance, makeRng, range, shuffle } from './rng';
import { freest } from './busy';
import type { Customer, PimpleKind, PimpleSpec } from './customer';
import type { SaveData } from './save';
import type { Pt } from '../render/geom';

/** The first one comes on this day. */
export const BACK_DAY = 5;
/** When you have done one: on so many days there is another. */
const SHARE = 0.5;
/** Money for the longest job in the salon. */
const BACK_PAY = 18;
/** It is a bare back: only for grown-ups. */
const ADULT = 18;

/** Where the fur grows: left, right, and at the small of the back. */
export const FURS: readonly Pt[] = [[138, 196], [262, 196], [200, 398]];

/** The giant sits in the middle. */
export const GIANT = { x: 200, y: 262, size: 27 } as const;

/** Three under every fur: you see them when the wax is off. */
const HIDDEN: readonly Pt[] = [[112, 186], [146, 208], [160, 178], [288, 188], [252, 206], [240, 178], [172, 392], [206, 412], [232, 386]];
/** Only some of these, on every back others. */
const OPEN: readonly Pt[] = [[92, 132], [150, 128], [250, 126], [312, 136], [98, 262], [118, 318], [302, 268], [284, 322], [126, 386], [278, 390], [200, 116], [200, 344]];
const OPEN_AT_ONCE = 9;
/** nobody's pimples stand in a row */
const JITTER = 5;

/** What the small ones are, and how big: larger than in a face. All others are the last kind. */
const SMALL: readonly { kind: PimpleKind; n: number; from: number; to: number }[] = [
  { kind: 'beule', n: 4, from: 9, to: 11 },
  { kind: 'mitesser', n: 4, from: 6, to: 7.5 },
  { kind: 'pustel', n: Infinity, from: 7, to: 9 },
];

/** Many small ones, and at the end the giant. The same seed gives the same back. */
export function backPimples(seed: number): PimpleSpec[] {
  const r = makeRng((seed ^ 0xbac) >>> 0);
  const spots = shuffle(r, [...HIDDEN, ...shuffle(r, OPEN).slice(0, OPEN_AT_ONCE)]);
  const kinds = SMALL.flatMap((s) => Array.from({ length: Math.min(s.n, spots.length) }, () => s));
  const small = spots.map(([x, y], i): PimpleSpec => {
    const { kind, from, to } = kinds[i];
    return { kind, x: x + range(r, -JITTER, JITTER), y: y + range(r, -JITTER, JITTER), size: range(r, from, to) };
  });
  return [...small, { kind: 'vulkan', ...GIANT }];
}

/** Does somebody with such a back come today? Every day until you have done the first one. */
export function backToday({ day, seedBase, totals }: Pick<SaveData, 'day' | 'seedBase' | 'totals'>): boolean {
  if (day < BACK_DAY) return false;
  return !totals.ruecken || chance(makeRng((seedBase * 887 + day * 5009) >>> 0), SHARE);
}

export function badBack(c: Customer): Customer {
  return { ...c, back: true, reqs: [...c.reqs, { kind: 'back' }], pay: c.pay + BACK_PAY };
}

/** They have no time for it, or a long list already. */
const NO_ROOM: readonly Customer['trait'][] = ['eilig', 'haertefall', 'waehlerisch'];
const able = (c: Customer): boolean => c.age >= ADULT && !c.regular && !c.feet && !(c.trait && NO_ROOM.includes(c.trait));

/** One customer of the day has such a back. When nobody can, the same list comes back. Own dice, so everybody else stays the same. */
export function withBack(day: number, customers: Customer[], seedBase: number): Customer[] {
  const who = freest(makeRng((seedBase * 941 + day * 6101) >>> 0), customers, able);
  return who === undefined ? customers : customers.map((c, i) => (i === who ? badBack(c) : c));
}
