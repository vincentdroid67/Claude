import { describe, expect, it } from "vitest";
import { daysLeftText, effectiveDue, examDayStart, examDays, examStatus, upcomingExams } from "../src/lib/examPlan";
import { forecast, planDay } from "../src/lib/stats";
import { addDays, learningDayStart } from "../src/lib/dates";
import { DEFAULT_SETTINGS, type Card, type ExamDate, type Word } from "../src/lib/types";

const h = DEFAULT_SETTINGS.dayStartsAtHour;
const at = (day: number, hour = 12) => new Date(2027, 0, day, hour).getTime(); // January 2027
const dayStart = (day: number) => learningDayStart(at(day), h);
const word = (id: string, tags: string[], createdAt = 0): Word => ({ id, spanish: id, german: id, article: null, wordType: "other", tags, createdAt });
const card = (id: string, wordId: string, p: Partial<Card> = {}): Card => ({ id, wordId, direction: "es-de", state: "review", box: 3, due: 0, lapses: 0, reps: 3, ...p });
const exam = (date: string, tags: string[]): ExamDate => ({ id: date, date, tags });

describe("test dates", () => {
  it("examDayStart: the learning day of the date", () => {
    expect(examDayStart("2027-01-20", h)).toBe(dayStart(20));
  });

  it("upcoming: from today on, soonest first", () => {
    const list = upcomingExams([exam("2027-01-30", []), exam("2027-01-05", []), exam("2027-01-10", [])], at(10), h);
    expect(list.map((e) => e.date)).toEqual(["2027-01-10", "2027-01-30"]);
  });

  it("each word gets its next test after today", () => {
    const words = [word("a", ["Unidad 1"]), word("b", ["Unidad 2"]), word("c", [])];
    const days = examDays(words, [exam("2027-01-25", ["Unidad 1", "Unidad 2"]), exam("2027-01-15", ["Unidad 1"]), exam("2027-01-10", ["Unidad 2"])], at(10), h);
    expect(days.get("a")).toBe(dayStart(15));
    expect(days.get("b")).toBe(dayStart(25)); // the test today does not count any more
    expect(days.has("c")).toBe(false);
  });

  it("daysLeftText", () => {
    expect([0, 1, 5].map(daysLeftText)).toEqual(["heute", "morgen", "in 5 Tagen"]);
  });
});

describe("effectiveDue (Cepeda et al. 2008: gap ≈ 20 % of the time left)", () => {
  const s = DEFAULT_SETTINGS; // examSpacing 0.2
  const examDay = dayStart(31);

  it("without a test: the normal due date", () => {
    const c = card("c", "w", { lastReviewed: at(1), due: dayStart(40) });
    expect(effectiveDue(c, undefined, s)).toBe(c.due);
  });

  it("gap = 20 % of the days from the last review to the test", () => {
    const c = card("c", "w", { lastReviewed: at(1), due: dayStart(40) }); // 30 days before the test -> 6 days
    expect(effectiveDue(c, examDay, s)).toBe(dayStart(7));
    expect(effectiveDue(c, examDay, { ...s, examSpacing: 0.1 })).toBe(dayStart(4));
  });

  it("never later than the normal due date", () => {
    const c = card("c", "w", { lastReviewed: at(1), due: dayStart(3) });
    expect(effectiveDue(c, examDay, s)).toBe(dayStart(3));
  });

  it("at least 1 day, at the latest the day before the test", () => {
    const close = card("c", "w", { lastReviewed: at(28), due: dayStart(60) }); // 3 days left -> gap 1
    expect(effectiveDue(close, examDay, s)).toBe(dayStart(29));
    const long = card("c", "w", { lastReviewed: at(1), due: dayStart(90) });
    expect(effectiveDue(long, dayStart(3), s)).toBe(dayStart(2));
  });

  it("after the review on the day before: the normal plan again", () => {
    const c = card("c", "w", { lastReviewed: at(30), due: dayStart(45) });
    expect(effectiveDue(c, examDay, s)).toBe(dayStart(45));
  });

  it("new and learning cards are not changed", () => {
    const c = card("c", "w", { state: "learning", due: at(5) });
    expect(effectiveDue(c, examDay, s)).toBe(c.due);
  });
});

describe("planDay with a test date", () => {
  const words = [word("a", ["Unidad 1"], 2), word("b", ["Unidad 2"], 1)];
  const exams = [exam("2027-01-20", ["Unidad 1"])];

  it("words of the test come earlier; without the date nothing changes", () => {
    const cards = [card("a1", "a", { lastReviewed: at(1), due: dayStart(30) }), card("b1", "b", { lastReviewed: at(1), due: dayStart(30) })];
    const now = at(10);
    expect(planDay(cards, [], words, DEFAULT_SETTINGS, now).reviews).toEqual([]);
    expect(planDay(cards, [], words, DEFAULT_SETTINGS, now, exams).reviews.map((c) => c.id)).toEqual(["a1"]);
    // the forecast shows the earlier date too
    const dueOf = (c: Card) => effectiveDue(c, c.wordId === "a" ? dayStart(20) : undefined, DEFAULT_SETTINGS);
    expect(forecast(cards, now, h, 7, dueOf)[0].count).toBe(1);
  });

  it("new words of the next test come first", () => {
    const cards = [card("b1", "b", { state: "new", box: 0, reps: 0 }), card("a1", "a", { state: "new", box: 0, reps: 0 })];
    const settings = { ...DEFAULT_SETTINGS, newCardsPerDay: 1 };
    expect(planDay(cards, [], words, settings, at(10)).newCards.map((c) => c.id)).toEqual(["b1"]); // older word first
    expect(planDay(cards, [], words, settings, at(10), exams).newCards.map((c) => c.id)).toEqual(["a1"]);
  });

  it("on the day before, every test card comes once more", () => {
    const cards = [card("a1", "a", { lastReviewed: at(18), due: dayStart(25) })];
    expect(planDay(cards, [], words, DEFAULT_SETTINGS, at(18, 20), exams).reviews).toEqual([]);
    expect(planDay(cards, [], words, DEFAULT_SETTINGS, at(19), exams).reviews.map((c) => c.id)).toEqual(["a1"]);
  });
});

describe("examStatus", () => {
  it("counts learned words and warns when the new words do not fit", () => {
    const words = [word("a", ["Unidad 1"]), word("b", ["Unidad 1"]), word("c", ["Unidad 2"])];
    const cards = [
      card("a1", "a"),
      card("a2", "a"),
      card("b1", "b", { state: "new", box: 0 }),
      card("b2", "b", { state: "new", box: 0 }),
      card("c1", "c", { state: "new", box: 0 }),
    ];
    const e = exam("2027-01-12", ["Unidad 1"]);
    const s = examStatus(e, words, cards, DEFAULT_SETTINGS, at(10));
    expect(s).toEqual({ daysLeft: 2, words: 2, learned: 1, newCards: 2, fits: true });
    expect(examStatus(e, words, cards, { ...DEFAULT_SETTINGS, newCardsPerDay: 0 }, at(10)).fits).toBe(false);
  });
});

describe("dates", () => {
  it("addDays and examDayStart agree", () => {
    expect(addDays(examDayStart("2027-01-20", h), -1)).toBe(dayStart(19));
  });
});
