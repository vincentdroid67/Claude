import { describe, expect, it } from "vitest";
import { createLeitnerScheduler, fuzzInterval } from "../src/lib/scheduler";
import { addDays, daysBetween, learningDayKey, learningDayStart } from "../src/lib/dates";
import type { Card } from "../src/lib/types";
import { DEFAULT_SETTINGS } from "../src/lib/types";

const settings = DEFAULT_SETTINGS;
const noFuzz = createLeitnerScheduler(() => 0.5); // 0.5 -> factor 1.0
const now = new Date(2026, 11, 17, 15, 0).getTime(); // 17 Dec 2026, 15:00 local
const today = learningDayStart(now, 4);

function card(p: Partial<Card>): Card {
  return { id: "c", wordId: "w", direction: "es-de", state: "review", box: 1, due: 0, lapses: 0, reps: 0, ...p };
}

describe("Leitner scheduler", () => {
  it("box 2 + correct -> box 3, due in 4 days", () => {
    const c = noFuzz.schedule(card({ box: 2 }), "correct", now, settings);
    expect(c.box).toBe(3);
    expect(c.due).toBe(addDays(today, 4));
    expect(daysBetween(now, c.due, 4)).toBe(4);
  });

  it("box 5 + wrong -> box 1, lapses + 1, due tomorrow", () => {
    const c = noFuzz.schedule(card({ box: 5, lapses: 2 }), "wrong", now, settings);
    expect(c.box).toBe(1);
    expect(c.lapses).toBe(3);
    expect(c.due).toBe(addDays(today, 1));
  });

  it("almost counts like correct", () => {
    const c = noFuzz.schedule(card({ box: 1 }), "almost", now, settings);
    expect(c.box).toBe(2);
    expect(c.due).toBe(addDays(today, 2));
  });

  it("box 6 + correct stays in box 6 with 32 days", () => {
    const c = noFuzz.schedule(card({ box: 6 }), "correct", now, settings);
    expect(c.box).toBe(6);
    expect(c.due).toBe(addDays(today, 32));
  });

  it("new card + correct -> review, box 1, due tomorrow", () => {
    const c = noFuzz.schedule(card({ state: "new", box: 0 }), "correct", now, settings);
    expect(c).toMatchObject({ state: "review", box: 1, reps: 1 });
    expect(c.due).toBe(addDays(today, 1));
  });

  it("new card + wrong -> stays learning, box 0, no lapse", () => {
    const c = noFuzz.schedule(card({ state: "new", box: 0 }), "wrong", now, settings);
    expect(c).toMatchObject({ state: "learning", box: 0, lapses: 0 });
  });

  it("counts reps and sets lastReviewed", () => {
    const c = noFuzz.schedule(card({ reps: 4 }), "correct", now, settings);
    expect(c.reps).toBe(5);
    expect(c.lastReviewed).toBe(now);
  });
});

describe("fuzz (±10 % from 8 days)", () => {
  it("does not change short intervals", () => {
    expect(fuzzInterval(4, () => 0)).toBe(4);
  });
  it("stays within ±10 %", () => {
    expect(fuzzInterval(32, () => 0)).toBe(29); // 32 * 0.9 = 28.8
    expect(fuzzInterval(32, () => 0.999)).toBe(35); // 32 * 1.1 ≈ 35.2
    expect(fuzzInterval(8, () => 0.5)).toBe(8);
  });
});

describe("learning days", () => {
  it("learning at 1:30 at night counts for the previous day (dayStartsAtHour = 4)", () => {
    const night = new Date(2026, 11, 18, 1, 30).getTime();
    expect(learningDayKey(night, 4)).toBe("2026-12-17");
    expect(learningDayKey(new Date(2026, 11, 18, 4, 0).getTime(), 4)).toBe("2026-12-18");
  });

  it("a card answered at 1:30 is due relative to the previous day", () => {
    const night = new Date(2026, 11, 18, 1, 30).getTime();
    const c = noFuzz.schedule(card({ box: 0, state: "new" }), "correct", night, settings);
    expect(c.due).toBe(new Date(2026, 11, 18, 4, 0).getTime());
  });

  it("addDays works across the daylight-saving change", () => {
    const start = new Date(2026, 2, 28, 4, 0).getTime(); // day before DST in Europe
    expect(new Date(addDays(start, 1)).getHours()).toBe(4);
  });
});
