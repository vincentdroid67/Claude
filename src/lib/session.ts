// Order of cards inside one learning session (spec.md "Lernablauf einer Sitzung").
// Pure functions: the state is a plain object, every function returns a new one.

import type { Card, Result, Settings } from "./types";
import type { Scheduler } from "./scheduler";

export type ItemKind = "preview" | "quiz";

export interface SessionItem {
  cardId: string;
  wordId: string;
  kind: ItemKind;
}

interface QueuedItem extends SessionItem {
  /** Earliest step at which this item may be shown (0 = any time). */
  notBefore: number;
  requeued: boolean;
}

export interface SessionState {
  step: number; // how many items were shown so far
  queue: QueuedItem[];
  lastShown: Record<string, { cardId: string; step: number }>; // by wordId
  previewedWords: string[];
  failedCards: string[]; // cards answered wrong in this session
}

/** At least 5 other cards between the two directions of a word. */
export const MIN_GAP_OTHER_DIRECTION = 6;

export type SessionCard = Pick<Card, "id" | "wordId" | "state">;

export function shuffle<T>(items: T[], random: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** 3–5 other cards in between. */
function retryDelay(random: () => number): number {
  return 3 + Math.floor(random() * 3);
}

/**
 * Reviews first, then new cards. Each group is shuffled (not sorted by lesson).
 * New cards start with a one-time preview.
 */
export function createSession(
  reviewCards: SessionCard[],
  newCards: SessionCard[],
  random: () => number = Math.random,
): SessionState {
  const toItem = (c: SessionCard): QueuedItem => ({
    cardId: c.id,
    wordId: c.wordId,
    kind: c.state === "new" ? "preview" : "quiz",
    notBefore: 0,
    requeued: false,
  });
  return {
    step: 0,
    queue: [...shuffle(reviewCards, random), ...shuffle(newCards, random)].map(toItem),
    lastShown: {},
    previewedWords: [],
    failedCards: [],
  };
}

function gapOk(state: SessionState, item: SessionItem): boolean {
  const last = state.lastShown[item.wordId];
  if (!last || last.cardId === item.cardId) return true;
  return state.step - last.step >= MIN_GAP_OTHER_DIRECTION;
}

/** Pick the next item. Returns null when the session is finished. */
export function nextItem(state: SessionState): { state: SessionState; item: SessionItem | null } {
  const q = state.queue;
  if (q.length === 0) return { state, item: null };

  const ready = (it: QueuedItem) => it.notBefore <= state.step;
  const byNotBefore = (a: QueuedItem, b: QueuedItem) => a.notBefore - b.notBefore;

  const pick =
    q.find((it) => it.requeued && ready(it) && gapOk(state, it)) ??
    q.find((it) => !it.requeued && ready(it) && gapOk(state, it)) ??
    [...q].filter((it) => gapOk(state, it)).sort(byNotBefore)[0] ??
    q.find(ready) ??
    [...q].sort(byNotBefore)[0];

  // A word is previewed only once, even if both directions are new.
  let kind = pick.kind;
  if (kind === "preview" && state.previewedWords.includes(pick.wordId)) kind = "quiz";

  const item: SessionItem = { cardId: pick.cardId, wordId: pick.wordId, kind };
  const next: SessionState = {
    ...state,
    step: state.step + 1,
    queue: q.filter((it) => it !== pick),
    lastShown: { ...state.lastShown, [pick.wordId]: { cardId: pick.cardId, step: state.step } },
    previewedWords:
      kind === "preview" ? [...state.previewedWords, pick.wordId] : state.previewedWords,
  };
  return { state: next, item };
}

/** After the preview: the quiz for this card follows after 3–5 other cards. */
export function afterPreview(
  state: SessionState,
  item: SessionItem,
  random: () => number = Math.random,
): SessionState {
  return {
    ...state,
    queue: [
      ...state.queue,
      { ...item, kind: "quiz", notBefore: state.step + retryDelay(random), requeued: true },
    ],
  };
}

/** After an answer: wrong cards come back in this session after 3–5 cards. */
export function afterAnswer(
  state: SessionState,
  item: SessionItem,
  result: Result,
  random: () => number = Math.random,
): SessionState {
  if (result !== "wrong") return state;
  return {
    ...state,
    failedCards: state.failedCards.includes(item.cardId)
      ? state.failedCards
      : [...state.failedCards, item.cardId],
    queue: [
      ...state.queue,
      { ...item, kind: "quiz", notBefore: state.step + retryDelay(random), requeued: true },
    ],
  };
}

export function isRetry(state: SessionState, cardId: string): boolean {
  return state.failedCards.includes(cardId);
}

/**
 * New learning state of a card after an answer.
 * - First answer in this session: the scheduler decides.
 * - Repeat after a mistake: a review card stays in box 1, due tomorrow.
 *   A new card moves to box 1 once it is answered right (spec: "1× richtig").
 */
export function applyAnswer(
  card: Card,
  result: Result,
  retry: boolean,
  now: number,
  settings: Settings,
  scheduler: Scheduler,
): Card {
  if (!retry) return scheduler.schedule(card, result, now, settings);
  if (result !== "wrong" && (card.state === "learning" || card.state === "new")) {
    return scheduler.schedule(card, result, now, settings);
  }
  return { ...card, reps: card.reps + 1, lastReviewed: now };
}
