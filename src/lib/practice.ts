// Extra practice modes (spec.md "Üben"). Pure functions only.
// - Exam (Prüfung): chosen Unidades, every word once, does not touch the learning plan.
// - Listening (Hören): hear the Spanish word, pick the German meaning out of 4.
// - Mistakes (Fehler-Liste): words you often get wrong.

import type { Card, Direction, ReviewLog, Result, Word } from "./types";
import { normalize } from "./checkAnswer";
import { createSession, nextItem, shuffle } from "./session";

/** Tags in a natural order: "Unidad 2" before "Unidad 10". Unidades first. */
export function sortTags(tags: Iterable<string>): string[] {
  const unidad = (t: string) => (/^unidad\b/i.test(t) ? 0 : 1);
  return [...new Set(tags)].sort((a, b) => unidad(a) - unidad(b) || a.localeCompare(b, "de", { numeric: true }));
}

/** Words that are not paused (a paused word has all its cards suspended). */
export function activeWords(words: Word[], cards: Card[]): Word[] {
  const paused = new Set(
    words.filter((w) => {
      const cs = cards.filter((c) => c.wordId === w.id);
      return cs.length > 0 && cs.every((c) => c.state === "suspended");
    }).map((w) => w.id),
  );
  return words.filter((w) => !paused.has(w.id));
}

/** Words with at least one of the tags. Paused words are left out. */
export function wordsWithTags(words: Word[], cards: Card[], tags: string[]): Word[] {
  return activeWords(words, cards).filter((w) => w.tags.some((t) => tags.includes(t)));
}

export type ExamDirection = Direction | "both";

/**
 * Exam questions: one card per word and direction, mixed.
 * With both directions, a word's two cards stay at least 5 cards apart (same rule as learning).
 */
export function buildExam(words: Word[], cards: Card[], direction: ExamDirection, random: () => number = Math.random): Card[] {
  const ids = new Set(words.map((w) => w.id));
  const chosen = cards.filter((c) => ids.has(c.wordId) && (direction === "both" || c.direction === direction));
  const byId = new Map(chosen.map((c) => [c.id, c]));
  // Reuse the session order: every card as a plain question.
  let state = createSession(chosen.map((c) => ({ id: c.id, wordId: c.wordId, state: "review" as const })), [], random);
  const order: Card[] = [];
  for (;;) {
    const r = nextItem(state);
    if (!r.item) break;
    state = r.state;
    order.push(byId.get(r.item.cardId)!);
  }
  return order;
}

export interface Score {
  answers: number;
  good: number; // correct + almost
  percent: number;
  wrongWordIds: string[];
}

export function score(answers: { wordId: string; result: Result }[]): Score {
  const good = answers.filter((a) => a.result !== "wrong").length;
  return {
    answers: answers.length,
    good,
    percent: answers.length ? Math.round((good / answers.length) * 100) : 0,
    wrongWordIds: [...new Set(answers.filter((a) => a.result === "wrong").map((a) => a.wordId))],
  };
}

/**
 * Listening: the right German meaning + up to 3 others, shuffled.
 * Other words of the same type come first, so the choice is not too easy.
 */
export function listenChoices(word: Word, pool: Word[], random: () => number = Math.random, count = 4): string[] {
  const key = (w: Word) => normalize(w.german);
  const seen = new Set([key(word)]);
  const others: Word[] = [];
  for (const w of [...shuffle(pool.filter((p) => p.wordType === word.wordType), random), ...shuffle(pool, random)]) {
    if (others.length >= count - 1) break;
    if (seen.has(key(w))) continue;
    seen.add(key(w));
    others.push(w);
  }
  return shuffle([word.german, ...others.map((w) => w.german)], random);
}

// ---------- mistakes list ----------

/** A word is on the list after 2 wrong answers ... */
export const MISTAKE_MIN_WRONG = 2;
/** ... and leaves it after 3 right answers in a row. */
export const MISTAKE_CLEARED_AFTER = 3;

export interface Mistake {
  word: Word;
  wrong: number; // wrong answers in total
  lastWrong: number; // timestamp
}

/** Words you often get wrong (both directions together), most wrong answers first. Paused words are left out. */
export function mistakeList(words: Word[], cards: Card[], logs: ReviewLog[]): Mistake[] {
  const wordOfCard = new Map(cards.map((c) => [c.id, c.wordId]));
  const byWord = new Map<string, ReviewLog[]>();
  for (const l of logs) {
    const wordId = wordOfCard.get(l.cardId);
    if (wordId) byWord.set(wordId, [...(byWord.get(wordId) ?? []), l]);
  }
  const result: Mistake[] = [];
  for (const w of activeWords(words, cards)) {
    const ls = (byWord.get(w.id) ?? []).sort((a, b) => a.timestamp - b.timestamp);
    const wrong = ls.filter((l) => l.result === "wrong");
    if (wrong.length < MISTAKE_MIN_WRONG) continue;
    let rightInARow = 0;
    for (let i = ls.length - 1; i >= 0 && ls[i].result !== "wrong"; i--) rightInARow++;
    if (rightInARow >= MISTAKE_CLEARED_AFTER) continue;
    result.push({ word: w, wrong: wrong.length, lastWrong: wrong[wrong.length - 1].timestamp });
  }
  return result.sort((a, b) => b.wrong - a.wrong || b.lastWrong - a.lastWrong);
}
