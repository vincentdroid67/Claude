// Test dates (spec.md "Prüfungstermin"). Pure functions, no database.
//
// Rule of thumb from Cepeda et al. 2008: before a test, the best gap between
// reviews is about 10–30 % of the time left until the test. The last review
// is on the day before. This only changes WHEN a card is due; the stored
// learning data (FSRS) stays as it is. Delete the date and the normal plan is back.

import type { Card, ExamDate, Settings, Word } from "./types";
import { addDays, daysBetween, learningDayStart } from "./dates";
import { wordsWithTags } from "./practice";

/** The choices for settings.examSpacing. */
export const EXAM_SPACINGS = [0.1, 0.2, 0.3];

/** Start of the learning day of a "YYYY-MM-DD" date. */
export function examDayStart(date: string, dayStartsAtHour: number): number {
  const [y, m, d] = date.split("-").map(Number);
  return learningDayStart(new Date(y, m - 1, d, 12).getTime(), dayStartsAtHour);
}

/** "heute", "morgen", "in 5 Tagen" */
export function daysLeftText(days: number): string {
  if (days <= 0) return "heute";
  if (days === 1) return "morgen";
  return `in ${days} Tagen`;
}

/** Tests from today on, soonest first. */
export function upcomingExams(exams: ExamDate[], now: number, dayStartsAtHour: number): ExamDate[] {
  const today = learningDayStart(now, dayStartsAtHour);
  return exams.filter((e) => examDayStart(e.date, dayStartsAtHour) >= today).sort((a, b) => a.date.localeCompare(b.date));
}

/** For each word: the day of its next test (after today). Words without a test are missing. */
export function examDays(words: Word[], exams: ExamDate[], now: number, dayStartsAtHour: number): Map<string, number> {
  const today = learningDayStart(now, dayStartsAtHour);
  const coming = exams
    .map((e) => ({ tags: e.tags, day: examDayStart(e.date, dayStartsAtHour) }))
    .filter((e) => e.day > today)
    .sort((a, b) => a.day - b.day);
  const result = new Map<string, number>();
  for (const w of words) {
    const exam = coming.find((e) => e.tags.some((t) => w.tags.includes(t)));
    if (exam) result.set(w.id, exam.day);
  }
  return result;
}

/**
 * When a learned card is due while you prepare for a test on `examDay`:
 * gap = settings.examSpacing × days from the last review to the test (at least 1 day),
 * and at the latest on the day before the test. Never later than the normal due date.
 */
export function effectiveDue(card: Card, examDay: number | undefined, settings: Settings): number {
  if (examDay === undefined || card.state !== "review" || card.lastReviewed === undefined) return card.due;
  const h = settings.dayStartsAtHour;
  const last = learningDayStart(card.lastReviewed, h);
  const dayBefore = addDays(examDay, -1);
  if (last >= dayBefore) return card.due; // the last review before the test is done
  const gap = Math.max(1, Math.round(daysBetween(last, examDay, h) * settings.examSpacing));
  return Math.min(card.due, addDays(last, gap), dayBefore);
}

export interface ExamStatus {
  daysLeft: number; // 1 = tomorrow
  words: number;
  learned: number; // words whose cards are all learned
  newCards: number; // cards not learned yet
  fits: boolean; // all new cards can start before the test with today's limit
}

/** How far you are with the words of one test. */
export function examStatus(exam: ExamDate, words: Word[], cards: Card[], settings: Settings, now: number): ExamStatus {
  const h = settings.dayStartsAtHour;
  const daysLeft = daysBetween(now, examDayStart(exam.date, h), h);
  const chosen = wordsWithTags(words, cards, exam.tags);
  const ids = new Set(chosen.map((w) => w.id));
  const own = cards.filter((c) => ids.has(c.wordId) && c.state !== "suspended");
  const notLearned = new Set(own.filter((c) => c.state !== "review").map((c) => c.wordId));
  const newCards = own.filter((c) => c.state !== "review").length;
  return {
    daysLeft,
    words: chosen.length,
    learned: chosen.filter((w) => !notLearned.has(w.id)).length,
    newCards,
    // New cards can start from today until the day before the test.
    fits: newCards <= settings.newCardsPerDay * Math.max(0, daysLeft),
  };
}
