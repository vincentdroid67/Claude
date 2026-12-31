// What the title page shows of a save. It is read straight from the phone, before the rest of the game is loaded.

import { DEFAULT_DECOR, decorById } from '../data/decor';
import { placeById, type PlaceId } from '../data/places';
import { phoneLanguage, type Lang } from '../i18n';
import { NIGHT_BLUE, mix } from './color';
import type { SaveData } from './save';
import { num, obj, savedText, strings, type KeyValueStore } from './store';

export interface Glance {
  lang: Lang;
  day: number;
  night: boolean;
  /** nobody was here yet and nothing has happened */
  fresh: boolean;
  /** somebody was here: then the stars hang below the name of the game */
  served: boolean;
  place: PlaceId;
  wall: string;
  table: string;
  bulbs: string;
  /** the golden mirror */
  gold: boolean;
}

const isFresh = (served: boolean, someone: boolean, day: number): boolean => !served && !someone && day === 1;

/** What the game knows once it is here. */
export function glanceOf({ settings, day, night, place, decor, totals, today }: SaveData): Glance {
  const served = totals.customers > 0;
  const { wall, table, bulbs, items } = decor;
  return { lang: settings.lang, day, night: !!night, fresh: isFresh(served, today.length > 0, day), served, place, wall, table, bulbs, gold: items.includes('goldspiegel') };
}

/** The save as it is, without any checks. Null: there is none, or it is broken. */
function rawSave(store: KeyValueStore | null): Record<string, unknown> | null {
  try {
    const text = store && savedText(store);
    return text ? obj(JSON.parse(text)) : null;
  } catch {
    return null;
  }
}

/** The same without the game. What makes no sense is what a new player has. */
export function glance(store: KeyValueStore | null): Glance {
  const save = rawSave(store);
  const r = save ?? {};
  const decor = obj(r.decor);
  const chosen = (slot: 'wall' | 'table' | 'bulbs'): string => {
    const id = decor[slot];
    return typeof id === 'string' && decorById(id)?.slot === slot ? id : DEFAULT_DECOR[slot];
  };
  const day = Math.max(1, Math.floor(num(r.day, 1)));
  const served = num(obj(r.totals).customers, 0) > 0;
  const someone = Array.isArray(r.today) && r.today.some((x) => typeof obj(x).id === 'string');
  return {
    lang: save ? (obj(r.settings).lang === 'en' ? 'en' : 'de') : phoneLanguage(),
    day,
    night: typeof r.night === 'string',
    fresh: isFresh(served, someone, day),
    served,
    place: placeById(r.place as PlaceId)?.id ?? 'salon',
    wall: chosen('wall'),
    table: chosen('table'),
    bulbs: chosen('bulbs'),
    gold: strings(decor.items).includes('goldspiegel'),
  };
}

/** Do both write the same on the title page? */
export const sameTitle = (a: Glance, b: Glance): boolean => (['lang', 'day', 'night', 'fresh', 'served'] as const).every((k) => a[k] === b[k]);

/** How the frame of the mirror looks. */
export interface FrameLook {
  /** around the mirror (light, dark) and behind the customer (top, bottom) */
  wall: string[];
  /** see `tableTop` */
  table: string;
  bulbs: string[];
  gold: boolean;
  place: PlaceId;
}

/** On the way only the mirror comes along: wall and table belong to the place. At night the wall is darker. */
export function frameLook({ place, night, wall, table, bulbs, gold }: Glance): FrameLook {
  const away = placeById(place);
  const colors = away?.colors ?? decorById(wall)!.colors;
  return { wall: night ? colors.map((c) => mix(c, NIGHT_BLUE, 0.5)) : [...colors], table: away?.table ?? table, bulbs: decorById(bulbs)!.colors, gold, place };
}
