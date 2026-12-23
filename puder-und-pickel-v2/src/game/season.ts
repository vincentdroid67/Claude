// What time of year it is: feasts, the view from the window, the advent calendar.

import type { View } from '../render/window';
import { placeDecor, type SaveData } from './save';
import { decorById } from '../data/decor';

/** Days as whole numbers, so that summer time cannot shift anything. */
const dayNo = (y: number, month: number, day: number): number => Date.UTC(y, month - 1, day) / 86_400_000;
const today = (d: Date): number => dayNo(d.getFullYear(), d.getMonth() + 1, d.getDate());

/** Easter Sunday in the Gregorian calendar. Fasching depends on it too. */
export function easter(year: number): number {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const e = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - d - (c % 4)) % 7;
  const f = d + e - 7 * Math.floor((a + 11 * d + 22 * e) / 451) + 114;
  return dayNo(year, Math.floor(f / 31), (f % 31) + 1);
}

export type FeastId = 'neujahr' | 'valentin' | 'fasching' | 'ostern' | 'wiesn' | 'halloween' | 'advent' | 'silvester';

export interface Feast {
  id: FeastId;
  /** first and last day */
  days: (year: number) => [number, number];
}

/** The first one that fits counts. */
export const FEASTS: Feast[] = [
  { id: 'neujahr', days: (y) => [dayNo(y, 1, 1), dayNo(y, 1, 6)] },
  { id: 'valentin', days: (y) => [dayNo(y, 2, 12), dayNo(y, 2, 14)] },
  { id: 'fasching', days: (y) => [easter(y) - 60, easter(y) - 47] },
  { id: 'ostern', days: (y) => [easter(y) - 7, easter(y) + 1] },
  { id: 'wiesn', days: (y) => [dayNo(y, 9, 16), dayNo(y, 10, 5)] },
  { id: 'halloween', days: (y) => [dayNo(y, 10, 20), dayNo(y, 11, 1)] },
  { id: 'advent', days: (y) => [dayNo(y, 12, 1), dayNo(y, 12, 26)] },
  { id: 'silvester', days: (y) => [dayNo(y, 12, 27), dayNo(y, 12, 31)] },
];

export function feastOn(date: Date): FeastId | undefined {
  const t = today(date);
  return FEASTS.find((f) => {
    const [from, to] = f.days(date.getFullYear());
    return t >= from && t <= to;
  })?.id;
}

/** What you see through the shop window. */
export function viewOn(date: Date): View {
  const month = date.getMonth() + 1;
  const day = date.getDate();
  if ((month === 12 && day >= 30) || (month === 1 && day === 1)) return 'silvester';
  if (feastOn(date) === 'halloween') return 'halloween';
  return month === 12 || month <= 2 ? 'winter' : month <= 5 ? 'fruehling' : month <= 8 ? 'sommer' : 'herbst';
}

// ---------------------------------------------------------------- advent calendar

export interface Gift {
  /** a product or a piece of decor */
  item?: string;
  /** money, also instead of something you already own */
  money: number;
}

/** What is behind the doors 1 to 24. The things in here cannot be bought. */
export const GIFTS: Gift[] = [
  { money: 10 },
  { money: 10 },
  { money: 15 },
  { item: 'zimt-gloss', money: 20 },
  { money: 10 },
  { item: 'papierstern', money: 20 },
  { money: 10 },
  { item: 'lippen-gluehwein', money: 20 },
  { money: 10 },
  { money: 15 },
  { item: 'birnen-zucker', money: 20 },
  { money: 10 },
  { item: 'eis-glitzer', money: 20 },
  { money: 10 },
  { money: 15 },
  { item: 'stern-strass', money: 20 },
  { money: 10 },
  { money: 15 },
  { money: 10 },
  { item: 'palette-winter', money: 20 },
  { money: 15 },
  { money: 20 },
  { money: 20 },
  { item: 'christbaum', money: 30 },
];

/** The last door you may open today. Null outside December. You can catch up until New Year's Eve. */
export function doorOn(date: Date): number | null {
  return date.getMonth() === 11 ? Math.min(24, date.getDate()) : null;
}

/** The doors you opened this year. */
export const openedDoors = (save: SaveData, date: Date): readonly number[] => (save.advent.year === date.getFullYear() ? save.advent.opened : []);

/** Doors you could open now. */
export function waitingDoors(save: SaveData, date: Date): number {
  const last = doorOn(date) ?? 0;
  // someone who sets the phone back in time has already opened later doors
  return last - openedDoors(save, date).filter((d) => d <= last).length;
}

export const ownsGift = (save: SaveData, item: string): boolean => save.owned.includes(item) || save.decor.owned.includes(item);

/** Opens a door: the gift goes straight into the salon. Null when it stays shut. */
export function openDoor(save: SaveData, door: number, date: Date): { save: SaveData; gift: Gift; got: 'item' | 'money' } | null {
  const last = doorOn(date);
  const opened = openedDoors(save, date);
  const gift = GIFTS[door - 1];
  if (!gift || last === null || door > last || opened.includes(door)) return null;
  const next = { ...save, advent: { year: date.getFullYear(), opened: [...opened, door] } };
  if (!gift.item || ownsGift(save, gift.item)) return { save: { ...next, money: save.money + gift.money }, gift, got: 'money' };
  if (!decorById(gift.item)) return { save: { ...next, owned: [...save.owned, gift.item] }, gift, got: 'item' };
  return { save: placeDecor({ ...next, decor: { ...save.decor, owned: [...save.decor.owned, gift.item] } }, gift.item), gift, got: 'item' };
}
