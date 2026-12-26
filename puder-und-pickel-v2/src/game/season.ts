// What time of year it is: feasts and the view from the window.

import type { View } from '../render/window';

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
