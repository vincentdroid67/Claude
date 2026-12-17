// Leitner scheduler (spec.md "Wiederholungs-Algorithmus").
// Pure function: no database, no UI. Can be swapped for SM-2 / FSRS later.

import type { Card, Result, Settings } from "./types";
import { addDays, learningDayStart } from "./dates";

export interface Scheduler {
  schedule(card: Card, result: Result, now: number, settings: Settings): Card;
}

/** Days until the next review, by box (index = box). */
export const LEITNER_INTERVALS = [0, 1, 2, 4, 8, 16, 32];
export const MAX_BOX = 6;

/** ±10 % random spread for intervals of 8 days or more. */
export function fuzzInterval(days: number, random: () => number): number {
  if (days < 8) return days;
  const factor = 1 + (random() * 0.2 - 0.1);
  return Math.max(1, Math.round(days * factor));
}

export function createLeitnerScheduler(random: () => number = Math.random): Scheduler {
  return {
    schedule(card, result, now, settings) {
      const today = learningDayStart(now, settings.dayStartsAtHour);
      const base = { ...card, reps: card.reps + 1, lastReviewed: now };

      if (result === "wrong") {
        // A brand-new card was never known, so it is not a "lapse".
        const isNew = card.state === "new" || card.state === "learning";
        if (isNew) {
          return { ...base, state: "learning", box: 0, due: now };
        }
        return {
          ...base,
          state: "review",
          box: 1,
          lapses: card.lapses + 1,
          due: addDays(today, 1),
        };
      }

      // correct or almost: one box up (max 6)
      const box = Math.min(card.box + 1, MAX_BOX);
      const days = fuzzInterval(LEITNER_INTERVALS[box], random);
      return { ...base, state: "review", box, due: addDays(today, days) };
    },
  };
}

export const leitner = createLeitnerScheduler();
