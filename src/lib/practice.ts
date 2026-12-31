// Extra practice modes (spec.md "Üben"). Pure functions only.
// - Exam (Prüfung): chosen Unidades, every word once, does not touch the learning plan.
// - Listening (Hören): hear the Spanish word, pick the German meaning out of 4.
// - Mistakes (Fehler-Liste): words you often get wrong.
// - Free practice (Frei üben): random words and verb forms, nothing is saved.

import type { Card, ConjCard, Direction, ReviewLog, Result, VerbForm, Word } from "./types";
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

export type FreeContent = "words" | "forms" | "both";
export type FreeItem = { kind: "word"; card: Card } | { kind: "form"; form: VerbForm };
export const FREE_ROUND_SIZE = 20;

const wordOf = (item: FreeItem) => (item.kind === "word" ? item.card.wordId : item.form.wordId);

/**
 * Free practice ("Frei üben"): random questions from everything you have, learned or not.
 * Words, verb forms or both (then about half and half). Paused words stay out.
 * The same word never comes twice in a row. Nothing is saved: the plan and the statistics stay as they are.
 */
export function buildFreeRound(
  words: Word[],
  cards: Card[],
  forms: VerbForm[],
  conjCards: ConjCard[],
  tags: string[],
  content: FreeContent,
  random: () => number = Math.random,
  size = FREE_ROUND_SIZE,
): FreeItem[] {
  const pool = new Set((tags.length ? wordsWithTags(words, cards, tags) : activeWords(words, cards)).map((w) => w.id));
  const pausedForms = new Set(conjCards.filter((c) => c.state === "suspended").map((c) => c.id));
  const wordItems: FreeItem[] =
    content === "forms" ? [] : shuffle(cards.filter((c) => pool.has(c.wordId) && c.state !== "suspended"), random).map((card) => ({ kind: "word", card }));
  const formItems: FreeItem[] =
    content === "words" ? [] : shuffle(forms.filter((f) => pool.has(f.wordId) && !pausedForms.has(f.id)), random).map((form) => ({ kind: "form", form }));
  const wanted = content === "both" ? Math.ceil(size / 2) : size;
  const nWords = Math.min(wordItems.length, Math.max(wanted, size - formItems.length));
  const nForms = Math.min(formItems.length, size - nWords);
  return spreadOut(shuffle([...wordItems.slice(0, nWords), ...formItems.slice(0, nForms)], random));
}

/** Order so that the same word never comes twice in a row: next is the word with the most questions left. */
function spreadOut(items: FreeItem[]): FreeItem[] {
  const left = [...items];
  const out: FreeItem[] = [];
  while (left.length) {
    const prev = out.length ? wordOf(out[out.length - 1]) : null;
    const count = new Map<string, number>();
    for (const x of left) count.set(wordOf(x), (count.get(wordOf(x)) ?? 0) + 1);
    let best = -1;
    for (let i = 0; i < left.length; i++) {
      if (wordOf(left[i]) === prev) continue;
      if (best < 0 || count.get(wordOf(left[i]))! > count.get(wordOf(left[best]))!) best = i;
    }
    out.push(left.splice(Math.max(best, 0), 1)[0]); // only one word left: it has to repeat
  }
  return out;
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

/** Wrong answers of one word or verb form, or null when it is not (or no longer) on the list. */
function mistakeOf(logs: ReviewLog[]): { wrong: number; lastWrong: number } | null {
  const ls = [...logs].sort((a, b) => a.timestamp - b.timestamp);
  const wrong = ls.filter((l) => l.result === "wrong");
  if (wrong.length < MISTAKE_MIN_WRONG) return null;
  let rightInARow = 0;
  for (let i = ls.length - 1; i >= 0 && ls[i].result !== "wrong"; i--) rightInARow++;
  if (rightInARow >= MISTAKE_CLEARED_AFTER) return null;
  return { wrong: wrong.length, lastWrong: wrong[wrong.length - 1].timestamp };
}

/** Logs grouped by a key (word id, verb form id); logs without a key are left out. */
function groupLogs(logs: ReviewLog[], keyOf: (l: ReviewLog) => string | undefined): Map<string, ReviewLog[]> {
  const out = new Map<string, ReviewLog[]>();
  for (const l of logs) {
    const key = keyOf(l);
    if (!key) continue;
    const list = out.get(key);
    if (list) list.push(l);
    else out.set(key, [l]);
  }
  return out;
}

const byMostWrong = (a: { wrong: number; lastWrong: number }, b: { wrong: number; lastWrong: number }) => b.wrong - a.wrong || b.lastWrong - a.lastWrong;

/** Words you often get wrong (both directions together), most wrong answers first. Paused words are left out. */
export function mistakeList(words: Word[], cards: Card[], logs: ReviewLog[]): Mistake[] {
  const wordOfCard = new Map(cards.map((c) => [c.id, c.wordId]));
  const byWord = groupLogs(logs, (l) => wordOfCard.get(l.cardId));
  const result: Mistake[] = [];
  for (const w of activeWords(words, cards)) {
    const m = mistakeOf(byWord.get(w.id) ?? []);
    if (m) result.push({ word: w, ...m });
  }
  return result.sort(byMostWrong);
}

export interface FormMistake {
  form: VerbForm;
  wrong: number;
  lastWrong: number;
}

/** Verb forms you often get wrong, same rule as words. Paused forms are left out. */
export function mistakeForms(forms: VerbForm[], conjCards: ConjCard[], logs: ReviewLog[]): FormMistake[] {
  const active = new Set(conjCards.filter((c) => c.state !== "suspended").map((c) => c.id));
  const byForm = groupLogs(logs, (l) => (active.has(l.cardId) ? l.cardId : undefined));
  const result: FormMistake[] = [];
  for (const form of forms) {
    const m = active.has(form.id) ? mistakeOf(byForm.get(form.id) ?? []) : null;
    if (m) result.push({ form, ...m });
  }
  return result.sort(byMostWrong);
}
