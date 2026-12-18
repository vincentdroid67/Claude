// Game progress in localStorage. Everything is optional: the game also runs without storage.

import { STARTER_PRODUCTS, productById } from '../data/catalog';

export interface Photo {
  id: string;
  name: string;
  title: string;
  kisses: number;
  day: number;
  img: string; // small JPEG data URL
}

export interface DayResult {
  id: string;
  name: string;
  kisses: number;
  earned: number;
}

export interface SaveData {
  v: 1;
  day: number;
  money: number;
  owned: string[];
  /** What you owned when the day began: keeps the day's customers the same after shopping. */
  dayOwned: string[];
  seedBase: number;
  today: DayResult[];
  photos: Photo[];
  totals: { customers: number; pimples: number; kisses: number; earned: number };
  settings: { sound: boolean; vibration: boolean };
}

export const SAVE_KEY = 'puder-und-pickel:v1';
export const MAX_PHOTOS = 24;

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function defaultSave(seedBase = Math.floor(Math.random() * 1e9)): SaveData {
  return {
    v: 1,
    day: 1,
    money: 20,
    owned: [...STARTER_PRODUCTS],
    dayOwned: [...STARTER_PRODUCTS],
    seedBase,
    today: [],
    photos: [],
    totals: { customers: 0, pimples: 0, kisses: 0, earned: 0 },
    settings: { sound: true, vibration: true },
  };
}

/** Accepts anything and returns a valid save, keeping what is usable. */
export function normalize(raw: unknown): SaveData {
  const d = defaultSave();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<SaveData>;
  const num = (v: unknown, fallback: number) => (typeof v === 'number' && Number.isFinite(v) ? v : fallback);
  const owned = Array.isArray(r.owned) ? r.owned.filter((id): id is string => typeof id === 'string') : d.owned;
  for (const id of STARTER_PRODUCTS) if (!owned.includes(id)) owned.push(id);
  const valid = (id: string) => {
    try {
      productById(id);
      return true;
    } catch {
      return false;
    }
  };
  const validOwned = owned.filter(valid);
  const dayOwned = Array.isArray(r.dayOwned) ? r.dayOwned.filter((id): id is string => typeof id === 'string' && valid(id)) : validOwned;
  return {
    v: 1,
    day: Math.max(1, Math.floor(num(r.day, 1))),
    money: Math.max(0, Math.floor(num(r.money, d.money))),
    owned: validOwned,
    dayOwned,
    seedBase: Math.floor(num(r.seedBase, d.seedBase)),
    today: Array.isArray(r.today) ? r.today.filter((x) => x && typeof x.id === 'string') : [],
    photos: Array.isArray(r.photos) ? r.photos.filter((p) => p && typeof p.img === 'string').slice(0, MAX_PHOTOS) : [],
    totals: {
      customers: num(r.totals?.customers, 0),
      pimples: num(r.totals?.pimples, 0),
      kisses: num(r.totals?.kisses, 0),
      earned: num(r.totals?.earned, 0),
    },
    settings: {
      sound: typeof r.settings?.sound === 'boolean' ? r.settings.sound : true,
      vibration: typeof r.settings?.vibration === 'boolean' ? r.settings.vibration : true,
    },
  };
}

export function loadSave(store: KeyValueStore | null): SaveData {
  if (!store) return defaultSave();
  try {
    const text = store.getItem(SAVE_KEY);
    return text ? normalize(JSON.parse(text)) : defaultSave();
  } catch {
    return defaultSave();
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

export type BuyResult = { ok: true; save: SaveData } | { ok: false; reason: 'owned' | 'money' };

export function buy(save: SaveData, productId: string): BuyResult {
  const p = productById(productId);
  if (save.owned.includes(p.id)) return { ok: false, reason: 'owned' };
  if (save.money < p.price) return { ok: false, reason: 'money' };
  return { ok: true, save: { ...save, money: save.money - p.price, owned: [...save.owned, p.id] } };
}

export function addPhoto(save: SaveData, photo: Photo): SaveData {
  return { ...save, photos: [photo, ...save.photos.filter((p) => p.id !== photo.id)].slice(0, MAX_PHOTOS) };
}

export function getStore(): KeyValueStore | null {
  try {
    const s = window.localStorage;
    const probe = '__pp_probe__';
    s.setItem(probe, '1');
    s.removeItem(probe);
    return s;
  } catch {
    return null;
  }
}
