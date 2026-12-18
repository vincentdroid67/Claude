// Daily plan and statistics. Pure functions over plain arrays.

import type { Card, ReviewLog, Settings, Word } from "./types";
import { addDays, learningDayKey, learningDayStart } from "./dates";
import { retrievability } from "./scheduler";

export interface DayPlan {
  reviews: Card[]; // due review cards, within today's limit
  newCards: Card[]; // new cards, within today's limit
  learning: Card[]; // new cards that are not learned yet (still in session flow)
  doneToday: number; // distinct cards practiced today
  nextDue: number | null; // next due time if nothing is due now
}

export function planDay(
  cards: Card[],
  logs: ReviewLog[],
  words: Word[],
  settings: Settings,
  now: number,
): DayPlan {
  const todayStart = learningDayStart(now, settings.dayStartsAtHour);
  const todayCounts = new Map<string, number>();
  for (const l of logs) {
    if (l.timestamp >= todayStart && l.timestamp <= now) {
      todayCounts.set(l.cardId, (todayCounts.get(l.cardId) ?? 0) + 1);
    }
  }
  const cardById = new Map(cards.map((c) => [c.id, c]));
  let introducedToday = 0;
  let reviewedToday = 0;
  for (const [cardId, count] of todayCounts) {
    const c = cardById.get(cardId);
    if (!c) continue;
    if (c.reps <= count) introducedToday++;
    else reviewedToday++;
  }

  const created = new Map(words.map((w) => [w.id, w.createdAt]));
  const reviewsDue = cards
    .filter((c) => c.state === "review" && c.due <= now)
    .sort((a, b) => a.due - b.due);
  const reviews = reviewsDue.slice(0, Math.max(0, settings.maxReviewsPerDay - reviewedToday));
  const newCards = cards
    .filter((c) => c.state === "new")
    .sort((a, b) => (created.get(a.wordId) ?? 0) - (created.get(b.wordId) ?? 0) || a.direction.localeCompare(b.direction))
    .slice(0, Math.max(0, settings.newCardsPerDay - introducedToday));
  const learning = cards.filter((c) => c.state === "learning");

  const future = cards.filter((c) => c.state === "review" && c.due > now).map((c) => c.due);
  const nextDue = future.length ? Math.min(...future) : null;

  return { reviews, newCards, learning, doneToday: todayCounts.size, nextDue };
}

/** Learning streak in days. Today counts if there was practice today. */
export function streak(logs: ReviewLog[], now: number, dayStartsAtHour: number): number {
  const days = new Set(logs.map((l) => learningDayKey(l.timestamp, dayStartsAtHour)));
  let day = learningDayStart(now, dayStartsAtHour);
  if (!days.has(learningDayKey(day, dayStartsAtHour))) day = addDays(day, -1);
  let count = 0;
  while (days.has(learningDayKey(day, dayStartsAtHour))) {
    count++;
    day = addDays(day, -1);
  }
  return count;
}

/** Number of cards in boxes 1–6 (index 0 = box 1). Suspended cards are skipped. */
export function boxCounts(cards: Card[]): number[] {
  const counts = [0, 0, 0, 0, 0, 0];
  for (const c of cards) {
    if (c.state === "review" && c.box >= 1 && c.box <= 6) counts[c.box - 1]++;
  }
  return counts;
}

/** Share of correct + almost answers in the last `days` learning days (null = no data). */
export function accuracy(logs: ReviewLog[], days: number, now: number, dayStartsAtHour: number): number | null {
  const from = addDays(learningDayStart(now, dayStartsAtHour), -(days - 1));
  const recent = logs.filter((l) => l.timestamp >= from && l.timestamp <= now);
  if (recent.length === 0) return null;
  const good = recent.filter((l) => l.result !== "wrong").length;
  return good / recent.length;
}

/** Words with the most lapses (both directions added up). */
export function hardestWords(cards: Card[], words: Word[], limit = 10): { word: Word; lapses: number }[] {
  const lapses = new Map<string, number>();
  for (const c of cards) {
    if (c.lapses > 0) lapses.set(c.wordId, (lapses.get(c.wordId) ?? 0) + c.lapses);
  }
  const byId = new Map(words.map((w) => [w.id, w]));
  return [...lapses.entries()]
    .filter(([id]) => byId.has(id))
    .map(([id, n]) => ({ word: byId.get(id)!, lapses: n }))
    .sort((a, b) => b.lapses - a.lapses)
    .slice(0, limit);
}

/** Due review cards per learning day, today (incl. overdue) + the next days. */
export function forecast(cards: Card[], now: number, dayStartsAtHour: number, days = 7): { day: number; count: number }[] {
  const start = learningDayStart(now, dayStartsAtHour);
  const result = Array.from({ length: days }, (_, i) => ({ day: addDays(start, i), count: 0 }));
  for (const c of cards) {
    if (c.state !== "review") continue;
    for (let i = days - 1; i >= 0; i--) {
      if (i === 0 || c.due >= result[i].day) {
        if (i === days - 1 && c.due >= addDays(start, days)) break;
        result[i].count++;
        break;
      }
    }
  }
  return result;
}

/** Average chance (0–1) to remember the learned cards right now. null = nothing learned yet. */
export function estimatedRecall(cards: Card[], now: number, dayStartsAtHour: number): number | null {
  const values = cards
    .filter((c) => c.state === "review")
    .map((c) => retrievability(c, now, dayStartsAtHour))
    .filter((r): r is number => r !== null);
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}
