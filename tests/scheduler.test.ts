import { describe, expect, it } from "vitest";
import { boxForInterval, createFsrsScheduler, fuzzInterval, intervalFor, MAX_INTERVAL_DAYS, migrateCards, retrievability, withMemory } from "../src/lib/scheduler";
import { addDays, daysBetween, learningDayKey, learningDayStart } from "../src/lib/dates";
import type { Card, ReviewLog, Result } from "../src/lib/types";
import { DEFAULT_SETTINGS } from "../src/lib/types";

const settings = DEFAULT_SETTINGS;
const fsrs = createFsrsScheduler(() => 0.5); // 0.5 -> no fuzz
const now = new Date(2026, 11, 17, 15, 0).getTime(); // 17 Dec 2026, 15:00 local
const today = learningDayStart(now, 4);
const day = (n: number) => addDays(now, n);

function card(p: Partial<Card>): Card {
  return { id: "c", wordId: "w", direction: "es-de", state: "new", box: 0, due: 0, lapses: 0, reps: 0, ...p };
}

/** Answer a card several times; each step is [days after start, result]. */
function play(steps: [number, Result][], start = card({})): Card {
  return steps.reduce((c, [d, r]) => fsrs.schedule(c, r, day(d), settings), start);
}

describe("FSRS scheduler", () => {
  it("new card + correct -> review, gets memory data, due in ≥ 1 day", () => {
    const c = fsrs.schedule(card({}), "correct", now, settings);
    expect(c).toMatchObject({ state: "review", reps: 1, lapses: 0, lastReviewed: now });
    expect(c.stability).toBeGreaterThan(1);
    expect(c.difficulty).toBeGreaterThanOrEqual(1);
    expect(daysBetween(now, c.due, 4)).toBeGreaterThanOrEqual(1);
    expect(c.due).toBe(addDays(today, intervalFor(c.stability!)));
  });

  it("new card + wrong -> stays learning, due now, no lapse", () => {
    const c = fsrs.schedule(card({}), "wrong", now, settings);
    expect(c).toMatchObject({ state: "learning", box: 0, lapses: 0, due: now });
  });

  it("new card: wrong, then right in the same session -> due tomorrow", () => {
    const c = play([[0, "wrong"], [0, "correct"]]);
    expect(c.state).toBe("review");
    expect(c.due).toBe(addDays(today, 1));
  });

  it("almost counts like correct (typos are not punished)", () => {
    const a = play([[0, "correct"], [3, "almost"]]);
    const b = play([[0, "correct"], [3, "correct"]]);
    expect(a.due).toBe(b.due);
    expect(a.stability).toBe(b.stability);
  });

  it("intervals grow with every right answer on a later day", () => {
    let c = fsrs.schedule(card({}), "correct", now, settings);
    let last = daysBetween(now, c.due, 4);
    let t = 0;
    for (let i = 0; i < 4; i++) {
      t += daysBetween(day(t), c.due, 4);
      c = fsrs.schedule(c, "correct", day(t), settings);
      const ivl = daysBetween(day(t), c.due, 4);
      expect(ivl).toBeGreaterThan(last);
      last = ivl;
    }
  });

  it("forgetting a learned card: lapse + 1, much shorter interval", () => {
    const learned = play([[0, "correct"], [2, "correct"], [10, "correct"]]);
    const before = learned.stability!;
    const c = fsrs.schedule(learned, "wrong", day(40), settings);
    expect(c.lapses).toBe(1);
    expect(c.state).toBe("review");
    expect(c.stability!).toBeLessThan(before);
    expect(daysBetween(day(40), c.due, 4)).toBeGreaterThanOrEqual(1);
  });

  it("a wrong retry on the same day is no second lapse", () => {
    const learned = play([[0, "correct"], [3, "correct"]]);
    const c = play([[20, "wrong"], [20, "wrong"]], learned);
    expect(c.lapses).toBe(1);
  });

  it("never plans further than one year", () => {
    let c = card({});
    let t = 0;
    for (let i = 0; i < 15; i++) {
      c = fsrs.schedule(c, "correct", day(t), settings);
      t += daysBetween(day(t), c.due, 4);
    }
    expect(daysBetween(c.lastReviewed!, c.due, 4)).toBeLessThanOrEqual(MAX_INTERVAL_DAYS);
    expect(c.box).toBe(6);
  });

  it("learning at 1:30 at night counts for the previous day", () => {
    const night = new Date(2026, 11, 18, 1, 30).getTime();
    const c = fsrs.schedule(card({}), "correct", night, settings);
    const ivl = intervalFor(c.stability!);
    expect(c.due).toBe(addDays(new Date(2026, 11, 17, 4, 0).getTime(), ivl));
  });

  it("retrievability is about 90 % when the card is due", () => {
    const c = play([[0, "correct"], [2, "correct"], [8, "correct"]]);
    const r = retrievability(c, c.due, 4)!;
    expect(r).toBeGreaterThan(0.85);
    expect(r).toBeLessThan(0.95);
    expect(retrievability(card({}), now, 4)).toBeNull();
  });
});

describe("boxes and fuzz", () => {
  it("box by interval", () => {
    expect([1, 2, 3, 4, 7, 8, 16, 31, 32, 200].map(boxForInterval)).toEqual([1, 2, 2, 3, 3, 4, 5, 5, 6, 6]);
  });
  it("does not change short intervals", () => {
    expect(fuzzInterval(4, () => 0)).toBe(4);
  });
  it("stays within ±10 %", () => {
    expect(fuzzInterval(32, () => 0)).toBe(29); // 32 * 0.9 = 28.8
    expect(fuzzInterval(32, () => 0.999)).toBe(35); // 32 * 1.1 ≈ 35.2
    expect(fuzzInterval(8, () => 0.5)).toBe(8);
  });
});

describe("migration from Leitner (version 1 data)", () => {
  const log = (ts: number, result: Result = "correct"): ReviewLog => ({ id: String(ts), cardId: "c", timestamp: ts, result, userAnswer: "", responseTimeMs: 0 });
  const old = card({ state: "review", box: 3, due: day(5), lastReviewed: day(1), reps: 3, lapses: 1 });

  it("replays the logs, keeps due, box, reps and lapses", () => {
    const m = withMemory(old, [log(day(-3), "wrong"), log(day(-3)), log(day(-2)), log(day(1))], 4);
    expect(m).toMatchObject({ state: "review", box: 3, due: day(5), reps: 3, lapses: 1, lastReviewed: day(1) });
    expect(m.stability).toBeGreaterThan(0);
    expect(m.difficulty).toBeGreaterThanOrEqual(1);
  });

  it("without logs: stability = last planned interval", () => {
    const m = withMemory(old, [], 4);
    expect(m.stability).toBe(4);
    expect(m.due).toBe(old.due);
  });

  it("leaves new and already migrated cards alone", () => {
    const fresh = card({});
    expect(withMemory(fresh, [], 4)).toBe(fresh);
    const done = { ...old, stability: 7, difficulty: 5 };
    expect(withMemory(done, [log(day(1))], 4)).toBe(done);
  });

  it("migrateCards groups logs by card", () => {
    const other = { ...old, id: "d" };
    const [a, b] = migrateCards([old, other], [log(day(1))], 4);
    expect(a.stability).not.toBe(b.stability); // a from its log, b from the planned interval
    expect(b.stability).toBe(4);
  });
});

describe("learning days", () => {
  it("learning at 1:30 at night counts for the previous day (dayStartsAtHour = 4)", () => {
    const night = new Date(2026, 11, 18, 1, 30).getTime();
    expect(learningDayKey(night, 4)).toBe("2026-12-17");
    expect(learningDayKey(new Date(2026, 11, 18, 4, 0).getTime(), 4)).toBe("2026-12-18");
  });

  it("addDays works across the daylight-saving change", () => {
    const start = new Date(2026, 2, 28, 4, 0).getTime(); // day before DST in Europe
    expect(new Date(addDays(start, 1)).getHours()).toBe(4);
  });
});
