import { describe, expect, it } from "vitest";
import { afterAnswer, afterPreview, applyAnswer, createSession, isRetry, nextItem, type SessionItem, type SessionState } from "../src/lib/session";
import { createLeitnerScheduler } from "../src/lib/scheduler";
import type { Card, Result } from "../src/lib/types";
import { DEFAULT_SETTINGS } from "../src/lib/types";

const fixed = () => 0.5;

function cards(n: number, state: Card["state"], prefix = "w"): Card[] {
  return Array.from({ length: n }, (_, i) => ({
    id: `${prefix}${i}-c`, wordId: `${prefix}${i}`, direction: "es-de" as const,
    state, box: state === "new" ? 0 : 1, due: 0, lapses: 0, reps: 0,
  }));
}

/** Play through a session; `answer` decides the result per item. */
function run(state: SessionState, answer: (item: SessionItem, n: number) => Result) {
  const shown: SessionItem[] = [];
  for (let n = 0; n < 500; n++) {
    const r = nextItem(state);
    if (!r.item) break;
    state = r.state;
    shown.push(r.item);
    state = r.item.kind === "preview" ? afterPreview(state, r.item, fixed) : afterAnswer(state, r.item, answer(r.item, n), fixed);
  }
  return shown;
}

describe("session order", () => {
  it("shows reviews first, then new cards", () => {
    const s = createSession(cards(3, "review", "r"), cards(2, "new", "n"), fixed);
    const shown = run(s, () => "correct");
    expect(shown.slice(0, 3).every((i) => i.wordId.startsWith("r"))).toBe(true);
  });

  it("new card: preview first, then quiz after 3–5 other cards", () => {
    // random ≈ 1 keeps the given order, so the new card comes first
    const s2 = createSession([], [...cards(1, "new", "n"), ...cards(8, "learning", "x")], () => 0.999);
    const shown = run(s2, () => "correct");
    const p = shown.findIndex((i) => i.cardId === "n0-c" && i.kind === "preview");
    const q = shown.findIndex((i) => i.cardId === "n0-c" && i.kind === "quiz");
    expect(p).toBeGreaterThanOrEqual(0);
    expect(q - p - 1).toBeGreaterThanOrEqual(3);
    expect(q - p - 1).toBeLessThanOrEqual(5);
  });

  it("new card answered wrong comes back after 3–5 cards in the same session", () => {
    const s = createSession(cards(10, "review", "r"), [], fixed);
    let failedAt = -1;
    const shown = run(s, (item, n) => {
      if (item.cardId === "r0-c" && failedAt < 0) {
        failedAt = n;
        return "wrong";
      }
      return "correct";
    });
    const idx = shown.map((i, n) => (i.cardId === "r0-c" ? n : -1)).filter((n) => n >= 0);
    expect(idx.length).toBe(2);
    const between = idx[1] - idx[0] - 1;
    expect(between).toBeGreaterThanOrEqual(3);
    expect(between).toBeLessThanOrEqual(5);
  });

  it("keeps at least 5 other cards between both directions of a word", () => {
    const pairs: Card[] = [];
    for (let i = 0; i < 6; i++) {
      for (const direction of ["es-de", "de-es"] as const) {
        pairs.push({ id: `w${i}-${direction}`, wordId: `w${i}`, direction, state: "review", box: 1, due: 0, lapses: 0, reps: 0 });
      }
    }
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const shown = run(createSession(pairs, [], rnd), () => "correct");
    expect(shown.length).toBe(12);
    for (let i = 0; i < 6; i++) {
      const pos = shown.map((it, n) => (it.wordId === `w${i}` ? n : -1)).filter((n) => n >= 0);
      expect(pos[1] - pos[0] - 1).toBeGreaterThanOrEqual(5);
    }
  });

  it("previews a word only once when both directions are new", () => {
    const both: Card[] = (["es-de", "de-es"] as const).map((direction) => ({
      id: `n-${direction}`, wordId: "n", direction, state: "new", box: 0, due: 0, lapses: 0, reps: 0,
    }));
    const shown = run(createSession(cards(12, "review"), both, fixed), () => "correct");
    expect(shown.filter((i) => i.kind === "preview").length).toBe(1);
    expect(shown.filter((i) => i.wordId === "n" && i.kind === "quiz").length).toBe(2);
  });
});

describe("applyAnswer", () => {
  const settings = DEFAULT_SETTINGS;
  const scheduler = createLeitnerScheduler(fixed);
  const now = new Date(2026, 11, 17, 15).getTime();

  it("box 5 + wrong -> box 1, lapses + 1, and the card comes again in this session", () => {
    const c: Card = { id: "c", wordId: "w", direction: "es-de", state: "review", box: 5, due: 0, lapses: 0, reps: 3 };
    const updated = applyAnswer(c, "wrong", false, now, settings, scheduler);
    expect(updated).toMatchObject({ box: 1, lapses: 1 });
    let s = createSession([c, ...cards(6, "review")], [], fixed);
    const r = nextItem(s);
    s = afterAnswer(r.state, { cardId: "c", wordId: "w", kind: "quiz" }, "wrong", fixed);
    expect(isRetry(s, "c")).toBe(true);
    expect(s.queue.some((i) => i.cardId === "c")).toBe(true);
  });

  it("retry of a review card does not move it up again", () => {
    const c: Card = { id: "c", wordId: "w", direction: "es-de", state: "review", box: 1, due: 0, lapses: 1, reps: 4 };
    const updated = applyAnswer(c, "correct", true, now, settings, scheduler);
    expect(updated.box).toBe(1);
    expect(updated.reps).toBe(5);
  });

  it("retry of a new card: 1× right -> review, box 1", () => {
    const c: Card = { id: "c", wordId: "w", direction: "es-de", state: "learning", box: 0, due: 0, lapses: 0, reps: 1 };
    expect(applyAnswer(c, "correct", true, now, settings, scheduler)).toMatchObject({ state: "review", box: 1 });
  });
});
