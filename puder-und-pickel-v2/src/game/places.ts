// The other places: when you may go there, what counts where, and what changes on the way.

import { contestsAt } from '../data/contests';
import { AWAY, placeById, type AwayId, type Place, type PlaceId } from '../data/places';
import { PLACE_KISSES, STAR_KISSES } from './stars';
import type { SaveData, Trip } from './save';

export const NO_TRIP: Trip = { kisses: 0, stars: 0, won: [], read: false };

/** Kisses from the other places fill the stars there, not the ones at home. */
export const homeKisses = ({ totals, trips }: Pick<SaveData, 'totals' | 'trips'>): number => Object.values(trips).reduce((left, t) => left - t.kisses, totals.kisses);

type Here = Pick<SaveData, 'place' | 'trips' | 'totals' | 'stars'>;

export const kissesHere = (save: Here): number => (save.place === 'salon' ? homeKisses(save) : save.trips[save.place].kisses);
export const starsHere = (save: Here): number => (save.place === 'salon' ? save.stars : save.trips[save.place].stars);
export const ladderOf = (place: PlaceId): readonly number[] => (place === 'salon' ? STAR_KISSES : PLACE_KISSES);

const change = (save: SaveData, id: AwayId, patch: Partial<Trip>): SaveData => ({ ...save, trips: { ...save.trips, [id]: { ...save.trips[id], ...patch } } });

/** The kisses of one customer, for the place where she was. The total is counted with everything else. */
export const countKisses = (save: SaveData, kisses: number): SaveData => (save.place === 'salon' ? save : change(save, save.place, { kisses: save.trips[save.place].kisses + kisses }));

/** One more star, where you are. */
export const celebrate = (save: SaveData): SaveData => (save.place === 'salon' ? { ...save, stars: save.stars + 1 } : change(save, save.place, { stars: save.trips[save.place].stars + 1 }));

/** Every contest there is won. */
export const mastered = ({ trips }: Pick<SaveData, 'trips'>, place: AwayId): boolean => trips[place].won.length >= contestsAt(place).length;

export function isOpen(save: Pick<SaveData, 'stars' | 'trips'>, place: PlaceId): boolean {
  const opens = placeById(place)?.opens;
  if (!opens) return true;
  return 'stars' in opens ? save.stars >= opens.stars : mastered(save, opens.after);
}

/** You can go there, and the newspaper has not told you yet. */
export const freshPlace = (save: SaveData): Place | undefined => AWAY.find((p) => isOpen(save, p.id) && !save.trips[p.id].read);

export const readAbout = (save: SaveData, id: AwayId): SaveData => change(save, id, { read: true });

/** Tomorrow: everybody new, and what you have bought counts. */
export const dawn = (save: SaveData): SaveData => ({ ...save, day: save.day + 1, today: [], night: null, dayOwned: [...save.owned], dayStars: save.stars });

/** Packs up the salon. Only before the first customer of a day: at the other place the day starts over with other people. */
export const travel = (save: SaveData, place: PlaceId): SaveData => ({ ...save, place, plan: null, quests: { ...save.quests, day: 0 }, dayOwned: [...save.owned], dayStars: save.stars });
