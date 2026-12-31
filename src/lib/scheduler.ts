// FSRS scheduler (spec.md "Wiederholungs-Algorithmus", research.md).
// Pure functions: no database, no UI.
//
// FSRS keeps two numbers per card:
// - stability: days until the chance to remember drops to 90 %
// - difficulty: 1 (easy) … 10 (hard)
// The math comes from the ts-fsrs library (default FSRS-6 weights).
// Days are counted in learning days (see dates.ts), not in exact hours.

import { FSRSAlgorithm, generatorParameters, type FSRSState } from "ts-fsrs";
import type { Card, ReviewLog, Result, Settings } from "./types";
import { addDays, daysBetween, learningDayStart } from "./dates";

/** Anything with a learning state: word cards and verb-form cards. */
type Schedulable = Omit<Card, "direction">;

export interface Scheduler {
  schedule<T extends Schedulable>(card: T, result: Result, now: number, settings: Settings): T;
}

/** Target: you still know a word with 90 % probability when it comes back. */
export const DESIRED_RETENTION = 0.9;
/** A school learner should see every word at least once a year. */
export const MAX_INTERVAL_DAYS = 365;

const fsrs = new FSRSAlgorithm(
  generatorParameters({
    request_retention: DESIRED_RETENTION,
    maximum_interval: MAX_INTERVAL_DAYS,
    enable_fuzz: false, // we use our own ±10 % (fuzzInterval)
    enable_short_term: true, // same-day answers (session retries) update the memory gently
  }),
);

/**
 * "almost" = small typo or missing accent. With LRS that is not a memory gap,
 * so it counts like "correct" (spec: "almost → wie correct").
 */
const RATING: Record<Result, 1 | 3> = { wrong: 1, almost: 3, correct: 3 };

/** Box 1–6 for lists and statistics. Box n ≈ interval of 2^(n-1) days or more. */
export function boxForInterval(days: number): number {
  if (days >= 32) return 6;
  if (days >= 16) return 5;
  if (days >= 8) return 4;
  if (days >= 4) return 3;
  if (days >= 2) return 2;
  return 1;
}

/** ±10 % random spread for intervals of 8 days or more. */
export function fuzzInterval(days: number, random: () => number): number {
  if (days < 8) return days;
  const factor = 1 + (random() * 0.2 - 0.1);
  return Math.min(MAX_INTERVAL_DAYS, Math.max(1, Math.round(days * factor)));
}

/** Days until the next review for a given stability (at 90 % retention: about the stability). */
export function intervalFor(stability: number): number {
  return fsrs.next_interval(stability, 0);
}

/** Chance (0–1) to remember the card now. null for cards without memory data. */
export function retrievability(card: Pick<Card, "stability" | "lastReviewed">, now: number, dayStartsAtHour: number): number | null {
  if (!card.stability || card.lastReviewed === undefined) return null;
  const elapsed = Math.max(0, daysBetween(card.lastReviewed, now, dayStartsAtHour));
  return fsrs.forgetting_curve(elapsed, card.stability);
}

function memoryOf(card: Schedulable): FSRSState | null {
  return card.stability && card.difficulty ? { stability: card.stability, difficulty: card.difficulty } : null;
}

export function createFsrsScheduler(random: () => number = Math.random): Scheduler {
  return {
    schedule(card, result, now, settings) {
      const h = settings.dayStartsAtHour;
      const today = learningDayStart(now, h);
      const memory = memoryOf(card);
      const elapsed = memory && card.lastReviewed !== undefined ? Math.max(0, daysBetween(card.lastReviewed, now, h)) : 0;
      const next = fsrs.next_state(memory, elapsed, RATING[result]);
      const base = {
        ...card,
        stability: next.stability,
        difficulty: next.difficulty,
        reps: card.reps + 1,
        lastReviewed: now,
      };

      // Not learned yet: stays in the session until it is answered right.
      const isNew = card.state === "new" || card.state === "learning";
      if (result === "wrong" && isNew) {
        return { ...base, state: "learning", box: 0, due: now };
      }

      // A lapse = forgotten since an earlier day. A wrong retry on the same day is no new lapse.
      const lapse = result === "wrong" && elapsed > 0;
      const days = fuzzInterval(intervalFor(next.stability), random);
      return {
        ...base,
        state: "review",
        box: boxForInterval(days),
        lapses: card.lapses + (lapse ? 1 : 0),
        due: addDays(today, days),
      };
    },
  };
}

export const fsrsScheduler = createFsrsScheduler();

// ---------- migration from the old Leitner data ----------

/** Old Leitner intervals by box, only used for cards that have no review history. */
const LEITNER_INTERVALS = [0, 1, 2, 4, 8, 16, 32];

/**
 * Cards from version 1 (Leitner) have no stability/difficulty yet.
 * Replay the card's review logs through FSRS to get them.
 * Everything else (state, box, due, lapses, reps) stays exactly as it was,
 * so no learning progress is lost and no card moves.
 */
export function withMemory(card: Card, logs: ReviewLog[], dayStartsAtHour: number): Card {
  // box 0 = never learned (new, learning, or paused before learning): starts fresh like a new card.
  if (card.stability || card.box === 0) return card;
  const settings = { dayStartsAtHour } as Settings;
  const replay = createFsrsScheduler(() => 0.5);
  let c: Card = { ...card, state: "new", stability: undefined, difficulty: undefined, lastReviewed: undefined, reps: 0, lapses: 0 };
  for (const l of [...logs].sort((a, b) => a.timestamp - b.timestamp)) {
    c = replay.schedule(c, l.result, l.timestamp, settings);
  }
  if (c.stability && c.difficulty) {
    return { ...card, stability: c.stability, difficulty: c.difficulty };
  }
  // No logs (e.g. old backup): the last planned interval is the best guess for the stability.
  const planned =
    card.lastReviewed !== undefined ? daysBetween(card.lastReviewed, card.due, dayStartsAtHour) : LEITNER_INTERVALS[card.box] ?? 1;
  return { ...card, stability: Math.max(1, planned), difficulty: fsrs.init_difficulty(3) };
}

/** Apply withMemory to many cards at once. */
export function migrateCards(cards: Card[], logs: ReviewLog[], dayStartsAtHour: number): Card[] {
  const byCard = new Map<string, ReviewLog[]>();
  for (const l of logs) byCard.set(l.cardId, [...(byCard.get(l.cardId) ?? []), l]);
  return cards.map((c) => withMemory(c, byCard.get(c.id) ?? [], dayStartsAtHour));
}
