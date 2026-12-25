// The story of Botch-Petra. Every kiss from a customer you save takes a point from her. Without points her sign goes dark.

import { BOTCHES, LETTERS, PER_LETTER, PETRA_DAY, PETRA_PAGES, PETRA_POINTS, PETRA_SIGN, SELF_MADE, type BotchKind } from '../data/petra';
import { chance, makeRng, shuffle } from './rng';
import { placeDecor, type SaveData } from './save';
import type { Customer } from './customer';

/** Who botched the face: Petra, or the customer herself. */
export type Botcher = 'petra' | 'selbst';

type PetraState = SaveData['petra'];

const PETRA_KINDS = Object.keys(BOTCHES) as Exclude<BotchKind, 'mehl'>[];
/** So much is wrong with a botched face. */
const KINDS_AT_ONCE = 4;
/** Money for wiping it all off. */
const BOTCH_PAY = 10;
/** When the story is over: on so many days somebody did it herself. */
const SELF_SHARE = 0.4;

export const lettersLit = (lost: number): number => Math.max(0, LETTERS - Math.floor(lost / PER_LETTER));

export const pointsLeft = (lost: number): number => Math.max(0, PETRA_POINTS - lost);

/** She has opened, and her sign is not dark yet. */
export const petraOpen = ({ lost, read }: PetraState): boolean => read > 0 && lost < PETRA_POINTS;

/** The newspaper said that she had to close: now she comes herself. */
export const petraBroke = ({ read }: PetraState): boolean => read > LETTERS;

/** You saved one of her customers. */
export const petraLoses = (petra: PetraState, kisses: number): PetraState => ({ ...petra, lost: Math.min(PETRA_POINTS, petra.lost + kisses) });

/** The page of the newspaper that is waiting for you, if there is one. */
export function duePage(save: SaveData): number | null {
  const { lost, read } = save.petra;
  if (read === 0) return save.day >= PETRA_DAY ? 0 : null;
  if (read <= LETTERS) return LETTERS - lettersLit(lost) >= read ? read : null;
  if (read < PETRA_PAGES.length) return save.regulars.petra?.visits ? read : null;
  return null;
}

/** You have read the page. With the last one you get her sign. */
export function turnPage(save: SaveData): SaveData {
  const read = save.petra.read + 1;
  const next = { ...save, petra: { ...save.petra, read } };
  if (read < PETRA_PAGES.length || save.decor.owned.includes(PETRA_SIGN)) return next;
  return placeDecor({ ...next, decor: { ...save.decor, owned: [...save.decor.owned, PETRA_SIGN] } }, PETRA_SIGN);
}

/** Does somebody with a botched face come today, and whose work is it? */
export function botchToday(save: SaveData): Botcher | undefined {
  if (petraOpen(save.petra)) return 'petra';
  if (save.petra.read < PETRA_PAGES.length) return undefined;
  return chance(makeRng((save.seedBase * 809 + save.day * 7001) >>> 0), SELF_SHARE) ? 'selbst' : undefined;
}

/** The make-up in her face has to go first. */
export const botchUp = (c: Customer, kinds: BotchKind[], petra: boolean, wish: string): Customer => ({
  ...c,
  wish,
  botched: { kinds, petra },
  reqs: [{ kind: 'botch' }, ...c.reqs],
  pay: c.pay + BOTCH_PAY,
});

/** Petra has botched her own face as well, with everything she knows. */
export const botchAll = (c: Customer): Customer => botchUp(c, [...PETRA_KINDS], false, c.wish);

const able = (c: Customer): boolean => !c.regular && c.trait !== 'eilig' && c.trait !== 'haertefall' && c.trait !== 'promi';

/** How much there is to do already. A feast guest only when nobody else is free. */
const work = (c: Customer): number => c.reqs.length + (c.look.smile || c.ear || c.feet ? 5 : 0) + (c.trait ? 20 : 0) + (c.feast ? 100 : 0);

/** One customer of the day comes with a botched face. Own dice, so everybody else stays the same. */
export function withBotch(day: number, customers: Customer[], seedBase: number, by?: Botcher): Customer[] {
  if (!by) return customers;
  const r = makeRng((seedBase * 701 + day * 9001) >>> 0);
  const order = shuffle(r, customers.map((_, i) => i)).filter((i) => able(customers[i]));
  if (!order.length) return customers;
  const who = order.reduce((best, i) => (work(customers[i]) < work(customers[best]) ? i : best));
  // every day something else is the worst
  const turn = seedBase + day;
  const main = PETRA_KINDS[turn % PETRA_KINDS.length];
  const others = shuffle(r, PETRA_KINDS.filter((k) => k !== 'orange' && k !== main));
  const kinds: BotchKind[] = by === 'petra' ? [...new Set([main, 'orange' as const, ...others])] : ['mehl', ...others];
  const lines = by === 'petra' ? BOTCHES[main] : SELF_MADE;
  const line = lines[(by === 'petra' ? Math.floor(turn / PETRA_KINDS.length) : turn) % lines.length];
  return customers.map((c, i) => (i === who ? botchUp(c, kinds.slice(0, KINDS_AT_ONCE), by === 'petra', line) : c));
}
