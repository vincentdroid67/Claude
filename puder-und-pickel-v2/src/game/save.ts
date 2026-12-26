// Game progress in localStorage. Everything is optional: the game also runs without storage.

import { PRODUCTS, STARTER_PRODUCTS, productById } from '../data/catalog';
import { TOOLS, toolById } from '../data/tools';
import { DECOR, DEFAULT_DECOR, decorById, type DecorSlot } from '../data/decor';
import { OCCASIONS } from '../data/occasions';
import { faceList, type FaceDesign } from './faces';
import type { FeastId } from './season';
import { PLACE_KISSES, starsFor } from './stars';
import { NO_TRIP, homeKisses } from './places';
import { AWAY, type AwayId, type PlaceId } from '../data/places';
import { COVERS, type CoverId } from '../data/covers';
import { contestsAt } from '../data/contests';
import type { View } from '../render/window';
import { NIGHT } from '../data/monsters';
import { PETRA_PAGES, PETRA_POINTS } from '../data/petra';
import { MOTIFS, type Motif } from '../data/motifs';
import { phoneLanguage, type Lang } from '../i18n';

export interface Photo {
  id: string;
  name: string;
  title: string;
  kisses: number;
  day: number;
  img: string; // small picture as data URL
  /** the same face before you started */
  before?: string;
  /** made without an order: no kisses */
  free?: boolean;
}

export interface DayResult {
  id: string;
  name: string;
  kisses: number;
  earned: number;
}

/** What the game counts: per day (for the daily tasks) and in total (for the stickers). */
export const COUNTER_KEYS = [
  'customers',
  'pimples',
  'cleanPops',
  'mitesser',
  'beulen',
  'riesig',
  'zysten',
  'haare',
  'kisses',
  'threeKiss',
  'earned',
  'lipsRed',
  'glitter',
  'cleanMirror',
  'noOuch',
  'steamed',
  'regulars',
  'difficult',
  'promi',
  'questsDone',
  'free',
  'browshapes',
  'plucked',
  'masks',
  'strips',
  'feasts',
  'teeth',
  'bits',
  'siebe',
  'maden',
  'popel',
  'eiter',
  'ohren',
  'schmalz',
  'kneifer',
  'monster',
  'haerte',
  'fuesse',
  'huehneraugen',
  'kaese',
  'pfusch',
  'ruecken',
  'wachs',
  'vulkan',
  'sonnenbrand',
  'stacheln',
  'seepocken',
  'qualle',
  'haut',
  'contests',
  'tens',
] as const;
export type CounterKey = (typeof COUNTER_KEYS)[number];
export type Counters = Record<CounterKey, number>;

export interface Totals extends Counters {
  cleanStreak: number;
  bestCleanStreak: number;
  /** only squeezing: the most millilitres in one go */
  bestSqueeze: number;
}

export interface Scar {
  x: number;
  y: number;
  size: number;
  depth: number; // 1 light .. 3 deep
}

/** What a regular customer remembers between visits. */
export interface RegularState {
  visits: number;
  lastDay: number;
  hearts: number; // 0..5
  skin: number; // 0 bad .. 1 great
  scars: Scar[];
  lastKisses: number;
}

export interface Quest {
  id: string;
  target: number;
  reward: number;
  done: boolean;
}

/** What has happened at one of the other places. */
export interface Trip {
  kisses: number;
  /** stars you have celebrated there */
  stars: number;
  /** contests you have won there */
  won: string[];
  /** the newspaper has told you about it */
  read: boolean;
}

export interface SaveData {
  v: 2;
  day: number;
  money: number;
  /** Products and tools. */
  owned: string[];
  /** What you owned when the day began: keeps the day's customers the same after shopping. */
  dayOwned: string[];
  /** Stars of the salon you have already celebrated, and how many you had when the day began. */
  stars: number;
  dayStars: number;
  seedBase: number;
  today: DayResult[];
  /** The night shift has begun: this is what it looks like outside. It decides which monsters come. */
  night: View | null;
  photos: Photo[];
  totals: Totals;
  dayStats: Counters;
  settings: { sound: boolean; vibration: boolean; lang: Lang };
  decor: { owned: string[]; wall: string; table: string; bulbs: string; items: string[] };
  regulars: Record<string, RegularState>;
  /** Which regulars come today, which feast it is, who botched a face, whether somebody has a bad back, and what covers the faces at another place, fixed when the day begins. */
  plan: { day: number; visits: { id: string; chapter: number; slot: number }[]; feast?: FeastId; botch?: 'petra' | 'selbst'; back?: boolean; covers?: CoverId[] } | null;
  quests: { day: number; list: Quest[]; bonus: boolean };
  stickers: string[];
  /** faces you built yourself, newest first */
  faces: FaceDesign[];
  /** doors of the advent calendar, for one year */
  advent: { year: number; opened: number[] };
  /** Botch-Petra across the street: the points she has lost, and how many pages about her you have read */
  petra: { lost: number; read: number };
  /** the ones you have made so far */
  tattoos: Motif[];
  /** where the salon is now */
  place: PlaceId;
  trips: Record<AwayId, Trip>;
}

export const SAVE_KEY = 'puder-und-pickel:v2';
/** Version 1 of the game: read once to carry its progress over, never written. */
export const OLD_SAVE_KEY = 'puder-und-pickel:v1';
export const MAX_PHOTOS = 24;

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function newCounters(): Counters {
  return Object.fromEntries(COUNTER_KEYS.map((k) => [k, 0])) as Counters;
}

export function defaultSave(seedBase = Math.floor(Math.random() * 1e9), lang: Lang = 'de'): SaveData {
  return {
    v: 2,
    day: 1,
    money: 20,
    owned: [...STARTER_PRODUCTS],
    dayOwned: [...STARTER_PRODUCTS],
    stars: 0,
    dayStars: 0,
    seedBase,
    today: [],
    night: null,
    photos: [],
    totals: { ...newCounters(), cleanStreak: 0, bestCleanStreak: 0, bestSqueeze: 0 },
    dayStats: newCounters(),
    settings: { sound: true, vibration: true, lang },
    decor: { owned: [DEFAULT_DECOR.wall, DEFAULT_DECOR.table, DEFAULT_DECOR.bulbs], ...DEFAULT_DECOR, items: [] },
    regulars: {},
    plan: null,
    quests: { day: 0, list: [], bonus: false },
    stickers: [],
    faces: [],
    advent: { year: 0, opened: [] },
    petra: { lost: 0, read: 0 },
    tattoos: [],
    place: 'salon',
    trips: tripList({}, 0),
  };
}

const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

const upTo = (v: unknown, max: number) => Math.min(max, Math.max(0, Math.floor(num(v, 0))));
const text = (v: unknown) => (typeof v === 'string' ? v : '');
const picture = (v: unknown): v is string => typeof v === 'string' && v.startsWith('data:image/');
const kissCount = (v: unknown) => Math.min(3, Math.max(0, Math.round(num(v, 0))));

function dayResults(raw: unknown): DayResult[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(obj)
    .filter((x) => typeof x.id === 'string')
    .map((x) => ({ id: x.id as string, name: text(x.name), kisses: kissCount(x.kisses), earned: num(x.earned, 0) }));
}

function photoList(raw: unknown): Photo[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map(obj)
    .filter((p) => picture(p.img))
    .map((p) => ({
      id: text(p.id),
      name: text(p.name),
      title: text(p.title),
      kisses: kissCount(p.kisses),
      day: num(p.day, 1),
      img: p.img as string,
      ...(picture(p.before) ? { before: p.before } : {}),
      ...(p.free === true ? { free: true } : {}),
    }))
    .slice(0, MAX_PHOTOS);
}

function counters(raw: unknown): Counters {
  const r = obj(raw);
  return Object.fromEntries(COUNTER_KEYS.map((k) => [k, Math.max(0, num(r[k], 0))])) as Counters;
}

function knownItem(id: string): boolean {
  if (toolById(id)) return true;
  try {
    productById(id);
    return true;
  } catch {
    return false;
  }
}

function decorState(raw: unknown): SaveData['decor'] {
  const r = obj(raw);
  const owned = strings(r.owned).filter((id) => decorById(id));
  for (const id of Object.values(DEFAULT_DECOR)) if (!owned.includes(id)) owned.push(id);
  const chosen = (slot: DecorSlot, fallback: string) => {
    const id = r[slot];
    return typeof id === 'string' && owned.includes(id) && decorById(id)?.slot === slot ? id : fallback;
  };
  return {
    owned,
    wall: chosen('wall', DEFAULT_DECOR.wall),
    table: chosen('table', DEFAULT_DECOR.table),
    bulbs: chosen('bulbs', DEFAULT_DECOR.bulbs),
    items: strings(r.items).filter((id, i, all) => owned.includes(id) && decorById(id)?.slot === 'item' && all.indexOf(id) === i),
  };
}

function regularState(raw: unknown): RegularState | null {
  const r = obj(raw);
  if (typeof r.visits !== 'number') return null;
  const scars = Array.isArray(r.scars)
    ? r.scars
        .map(obj)
        .filter((s) => typeof s.x === 'number' && typeof s.y === 'number')
        .map((s) => ({ x: num(s.x, 0), y: num(s.y, 0), size: num(s.size, 4), depth: Math.min(3, Math.max(1, Math.round(num(s.depth, 1)))) }))
        .slice(0, 6)
    : [];
  return {
    visits: Math.max(0, Math.floor(num(r.visits, 0))),
    lastDay: Math.max(0, Math.floor(num(r.lastDay, 0))),
    hearts: Math.min(5, Math.max(0, Math.round(num(r.hearts, 1)))),
    skin: Math.min(1, Math.max(0, num(r.skin, 0.5))),
    scars,
    lastKisses: Math.min(3, Math.max(0, Math.round(num(r.lastKisses, 2)))),
  };
}

/** The kisses of all trips together are never more than the total. */
function tripList(raw: unknown, total: number): SaveData['trips'] {
  const r = obj(raw);
  let left = total;
  const trip = (id: AwayId): Trip => {
    const t = obj(r[id]);
    const kisses = upTo(t.kisses, left);
    left -= kisses;
    return { ...NO_TRIP, kisses, stars: upTo(t.stars, starsFor(kisses, PLACE_KISSES)), won: contestsAt(id).map((c) => c.id).filter((c) => strings(t.won).includes(c)), read: t.read === true };
  };
  return Object.fromEntries(AWAY.map((p) => [p.id, trip(p.id)])) as SaveData['trips'];
}

function adventState(raw: unknown): SaveData['advent'] {
  const r = obj(raw);
  const opened = Array.isArray(r.opened) ? r.opened.filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= 24) : [];
  return { year: num(r.year, 0), opened: [...new Set(opened)] };
}

/** Accepts anything (also a save of version 1) and returns a valid save, keeping what is usable. */
export function normalize(raw: unknown): SaveData {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Record<string, unknown>;
  const owned = Array.isArray(r.owned) ? strings(r.owned) : d.owned;
  for (const id of STARTER_PRODUCTS) if (!owned.includes(id)) owned.push(id);
  const validOwned = owned.filter(knownItem);
  const dayOwned = Array.isArray(r.dayOwned) ? strings(r.dayOwned).filter(knownItem) : validOwned;
  const totals = obj(r.totals);
  const counted = counters(totals);
  const trips = tripList(r.trips, counted.kisses);
  // a save from before there were stars has none yet: they come one after another when the salon opens
  const stars = upTo(r.stars, starsFor(homeKisses({ totals: { ...d.totals, ...counted }, trips })));
  const settings = obj(r.settings);
  const regulars: Record<string, RegularState> = {};
  for (const [id, v] of Object.entries(obj(r.regulars))) {
    const st = regularState(v);
    if (st) regulars[id] = st;
  }
  const plan = obj(r.plan);
  const quests = obj(r.quests);
  const petra = obj(r.petra);
  const place = AWAY.find((p) => p.id === r.place)?.id ?? 'salon';
  return {
    v: 2,
    day: Math.max(1, Math.floor(num(r.day, 1))),
    money: Math.max(0, Math.floor(num(r.money, d.money))),
    owned: validOwned,
    dayOwned,
    stars,
    dayStars: upTo(r.dayStars, stars),
    seedBase: Math.floor(num(r.seedBase, d.seedBase)),
    today: dayResults(r.today),
    night: typeof r.night === 'string' && Object.hasOwn(NIGHT, r.night) ? (r.night as View) : null,
    photos: photoList(r.photos),
    totals: {
      ...counted,
      cleanStreak: Math.max(0, num(totals.cleanStreak, 0)),
      bestCleanStreak: Math.max(0, num(totals.bestCleanStreak, 0)),
      bestSqueeze: Math.max(0, num(totals.bestSqueeze, 0)),
    },
    dayStats: counters(r.dayStats),
    settings: {
      sound: typeof settings.sound === 'boolean' ? settings.sound : true,
      vibration: typeof settings.vibration === 'boolean' ? settings.vibration : true,
      // a save from before there was a choice stays German
      lang: settings.lang === 'en' ? 'en' : 'de',
    },
    decor: decorState(r.decor),
    regulars,
    plan:
      typeof plan.day === 'number' && Array.isArray(plan.visits)
        ? {
            day: plan.day,
            visits: plan.visits
              .map(obj)
              .filter((v) => typeof v.id === 'string' && typeof v.chapter === 'number')
              .map((v) => ({ id: v.id as string, chapter: v.chapter as number, slot: typeof v.slot === 'number' && v.slot >= 0 && v.slot <= 2 ? Math.round(v.slot) : 1 })),
            ...(OCCASIONS.some((o) => o.feast && o.feast === plan.feast) ? { feast: plan.feast as FeastId } : {}),
            ...(plan.botch === 'petra' || plan.botch === 'selbst' ? { botch: plan.botch } : {}),
            ...(plan.back === true ? { back: true } : {}),
            ...(place !== 'salon' ? { covers: strings(plan.covers).filter((id): id is CoverId => COVERS.some((c) => c.id === id && c.place === place)) } : {}),
          }
        : null,
    quests: {
      day: num(quests.day, 0),
      list: Array.isArray(quests.list)
        ? (quests.list.map(obj).filter((q) => typeof q.id === 'string' && typeof q.target === 'number') as unknown as Quest[]).map((q) => ({
            id: q.id,
            target: q.target,
            reward: num(q.reward, 10),
            done: q.done === true,
          }))
        : [],
      bonus: quests.bonus === true,
    },
    stickers: strings(r.stickers),
    faces: faceList(r.faces),
    advent: adventState(r.advent),
    petra: { lost: upTo(petra.lost, PETRA_POINTS), read: upTo(petra.read, PETRA_PAGES.length) },
    tattoos: MOTIFS.filter((m) => strings(r.tattoos).includes(m)),
    place,
    trips,
  };
}

export function loadSave(store: KeyValueStore | null): SaveData {
  const fresh = () => defaultSave(undefined, phoneLanguage());
  if (!store) return fresh();
  try {
    const text = store.getItem(SAVE_KEY) ?? store.getItem(OLD_SAVE_KEY);
    return text ? normalize(JSON.parse(text)) : fresh();
  } catch {
    return fresh();
  }
}

/** Returns false when the browser refused (full or blocked storage). */
export function writeSave(store: KeyValueStore | null, data: SaveData): boolean {
  if (!store) return false;
  try {
    store.setItem(SAVE_KEY, JSON.stringify(data));
    return true;
  } catch {
    // Storage full: drop the oldest photos and try once more.
    try {
      const slim = { ...data, photos: data.photos.slice(0, Math.floor(data.photos.length / 2)) };
      store.setItem(SAVE_KEY, JSON.stringify(slim));
      return true;
    } catch {
      return false;
    }
  }
}

export type BuyResult = { ok: true; save: SaveData } | { ok: false; reason: 'owned' | 'money' | 'stars' | 'unknown' };

/** Puts decor you own into the salon. Extras go up or come down again. */
export function placeDecor(save: SaveData, id: string): SaveData {
  const d = decorById(id);
  if (!d || !save.decor.owned.includes(id)) return save;
  if (d.slot === 'item') {
    const up = save.decor.items.includes(id);
    return { ...save, decor: { ...save.decor, items: up ? save.decor.items.filter((x) => x !== id) : [...save.decor.items, id] } };
  }
  return { ...save, decor: { ...save.decor, [d.slot]: id } };
}

/** Buys a product, a tool or a piece of decor. */
export function buy(save: SaveData, id: string): BuyResult {
  const product = PRODUCTS.find((p) => p.id === id);
  const item = product ?? TOOLS.find((t) => t.id === id) ?? DECOR.find((d) => d.id === id);
  if (!item) return { ok: false, reason: 'unknown' };
  const isDecor = !product && !toolById(id);
  const has = isDecor ? save.decor.owned.includes(id) : save.owned.includes(id);
  if (has) return { ok: false, reason: 'owned' };
  // price 0: comes with the salon; below 0: only as a reward
  if (item.price <= 0) return { ok: false, reason: 'unknown' };
  if (save.stars < (decorById(id)?.stars ?? 0)) return { ok: false, reason: 'stars' };
  if (save.money < item.price) return { ok: false, reason: 'money' };
  const money = save.money - item.price;
  if (isDecor) return { ok: true, save: { ...save, money, decor: { ...save.decor, owned: [...save.decor.owned, id] } } };
  return { ok: true, save: { ...save, money, owned: [...save.owned, id] } };
}

export function addPhoto(save: SaveData, photo: Photo): SaveData {
  return { ...save, photos: [photo, ...save.photos.filter((p) => p.id !== photo.id)].slice(0, MAX_PHOTOS) };
}

export function getStore(): KeyValueStore | null {
  try {
    const s = window.localStorage;
    // a save that is there counts, even if there is no room for anything new right now
    if (s.getItem(SAVE_KEY) ?? s.getItem(OLD_SAVE_KEY)) return s;
    const probe = '__pp_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}
