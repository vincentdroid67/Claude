// Who has an appointment today. What may still change while you play is decided once, when the day begins.

import { regularById } from '../data/regulars';
import { backToday } from './back';
import { coversToday, withAwayTroubles } from './covers';
import { feastCustomer, generateDay, withTroubles, type Customer } from './customer';
import { botchToday, petraBroke } from './petra';
import { newRegularState, planDay, regularCustomer } from './regulars';
import { feastOn } from './season';
import type { SaveData } from './save';

type Plan = NonNullable<SaveData['plan']>;

/** Petra, bad backs and the feasts are at home. At the other places something covers the faces. */
function freshPlan(save: SaveData): Plan {
  const { day, regulars, seedBase, dayStars, petra, place, trips } = save;
  if (place !== 'salon') return { day, visits: planDay(day, regulars, seedBase, dayStars, false, { id: place, stars: trips[place].stars }), covers: coversToday(save) };
  const botch = botchToday(save);
  return { day, visits: planDay(day, regulars, seedBase, dayStars, petraBroke(petra)), ...(botch ? { botch } : {}), ...(backToday(save) ? { back: true } : {}) };
}

/** The save with a plan for today. The same one when nothing is new. */
export function planned(save: SaveData, now: Date): SaveData {
  const old = save.plan?.day === save.day ? save.plan : null;
  // day 1 stays simple
  const feast = save.place === 'salon' && save.day > 1 ? feastOn(now) : undefined;
  // the feast may still change until the first customer is done
  if (old && (old.feast === feast || save.today.length)) return save;
  const { feast: _over, ...plan } = old ?? freshPlan(save);
  // other customers need other tasks
  return { ...save, plan: { ...plan, ...(feast ? { feast } : {}) }, quests: { ...save.quests, day: 0 } };
}

/** Everybody who comes today, with everything that is wrong with them. */
export function customersToday(save: SaveData): Customer[] {
  const { day, dayOwned, seedBase, dayStars, place, regulars } = save;
  const { visits, feast, botch, back, covers } = save.plan!;
  const theirs = visits.map((v) => regularById(v.id)?.chapters[v.chapter]?.occasion).filter((o): o is string => !!o);
  const list = generateDay(day, dayOwned, seedBase, theirs, dayStars, place);
  const taken = new Set<number>();
  for (const v of visits) {
    const reg = regularById(v.id);
    if (!reg || v.chapter >= reg.chapters.length) continue;
    // a regular pushes out a difficult customer only when there is no other place
    const free = [v.slot, 0, 1, 2].filter((i) => !taken.has(i));
    const slot = free.find((i) => !list[i].trait) ?? free[0];
    taken.add(slot);
    list[slot] = regularCustomer(reg, regulars[v.id] ?? newRegularState(reg), v.chapter, day, dayOwned);
  }
  // while a feast is on, one guest a day gets ready for it. Regulars keep their place.
  if (feast) {
    const free = [1, 2, 0].filter((i) => !list[i].regular);
    const slot = free.find((i) => !list[i].trait) ?? free[0];
    list[slot] = feastCustomer(feast, day, dayOwned, seedBase, list.map((c) => c.name));
  }
  if (place !== 'salon') return withAwayTroubles(day, list, dayOwned, seedBase, dayStars, covers ?? []);
  return withTroubles(day, list, dayOwned, seedBase, dayStars, { botch, back });
}
