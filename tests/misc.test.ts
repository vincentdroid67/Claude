import { describe, expect, it } from "vitest";
import { applyAccentShortcut } from "../src/lib/accents";
import { backupAdvice } from "../src/lib/backupAdvice";
import { parseCsv } from "../src/lib/csv";
import { accuracy, boxCounts, estimatedRecall, forecast, hardestWords, planDay, streak } from "../src/lib/stats";
import { DEFAULT_SETTINGS, type Card, type ReviewLog, type Word } from "../src/lib/types";

describe("accent shortcuts", () => {
  it("a' -> á and n~ -> ñ", () => {
    expect(applyAccentShortcut("caf'", 4)).toBeNull();
    expect(applyAccentShortcut("cafe'", 5)).toEqual({ value: "café", cursor: 4 });
    expect(applyAccentShortcut("man~ana", 4)).toEqual({ value: "mañana", cursor: 3 });
    expect(applyAccentShortcut("cafe’", 5)).toEqual({ value: "café", cursor: 4 });
  });
});

describe("CSV import", () => {
  const csv = [
    "spanish;german;article;type;exampleEs;exampleDe;tags",
    "mesa;Tisch;la;noun;La mesa es grande.;Der Tisch ist groß.;Lektion 3",
    "tener;haben;;verb;Tengo un perro.;Ich habe einen Hund.;Lektion 3",
    "casa;Haus;la;noun;;;",
    ";ohne spanisch;;;;;",
    "perro;Hund;xx;noun;;;",
    "mesa;Tisch;la;noun;;;",
  ].join("\r\n");

  it("parses rows with status new / duplicate / error", () => {
    const rows = parseCsv(csv, ["Casa"]);
    expect(rows.map((r) => r.status)).toEqual(["new", "new", "duplicate", "error", "error", "duplicate"]);
    expect(rows[0].word).toMatchObject({ spanish: "mesa", article: "la", wordType: "noun", tags: ["Lektion 3"] });
    expect(rows[1].word).toMatchObject({ spanish: "tener", article: null, wordType: "verb" });
    expect(rows[3].error).toBe("Spanisch fehlt");
  });

  it("quoted fields may contain ;", () => {
    const rows = parseCsv('mesa;"Tisch; Schreibtisch";la;noun;"Hola, ¿qué tal?";;"Lektion 3, false friend"', []);
    expect(rows[0].status).toBe("new");
    expect(rows[0].word).toMatchObject({ german: "Tisch; Schreibtisch", exampleEs: "Hola, ¿qué tal?", tags: ["Lektion 3", "false friend"] });
  });

  it("a whole pasted chatbot answer: only the word rows count", () => {
    const answer = [
      "Hier ist deine CSV:",
      "",
      "```csv",
      "spanish;german;article;type;exampleEs;exampleDe;tags",
      "mesa;Tisch;la;noun;;;Unidad 3",
      "```",
      "",
      "Unsicher:",
      "- cuchara (unscharf)",
    ].join("\n");
    const rows = parseCsv(answer, []);
    expect(rows.map((r) => [r.line, r.status, r.word?.spanish])).toEqual([[5, "new", "mesa"]]);
  });

  it("moves a leading article into the article column", () => {
    const rows = parseCsv("la mano;Hand", []);
    expect(rows[0].word).toMatchObject({ spanish: "mano", article: "la", wordType: "noun" });
  });
});

describe("stats", () => {
  const now = new Date(2026, 11, 17, 15).getTime();
  const day = (d: number, h = 12) => new Date(2026, 11, d, h).getTime();
  const log = (cardId: string, ts: number): ReviewLog => ({ id: cardId + ts, cardId, timestamp: ts, result: "correct", userAnswer: "", responseTimeMs: 0 });
  const card = (p: Partial<Card>): Card => ({ id: "c", wordId: "w", direction: "es-de", state: "review", box: 1, due: 0, lapses: 0, reps: 1, ...p });

  it("streak counts consecutive days", () => {
    expect(streak([log("a", day(17)), log("a", day(16)), log("a", day(15)), log("a", day(13))], now, 4)).toBe(3);
    expect(streak([log("a", day(16)), log("a", day(15))], now, 4)).toBe(2);
    expect(streak([log("a", day(14))], now, 4)).toBe(0);
  });

  it("boxCounts", () => {
    expect(boxCounts([card({ box: 1 }), card({ box: 6 }), card({ box: 6 }), card({ state: "new", box: 0 })])).toEqual([1, 0, 0, 0, 0, 2]);
  });

  it("forecast puts overdue cards on today", () => {
    const f = forecast([card({ due: day(10, 4) }), card({ due: day(19, 4) }), card({ due: day(30, 4) })], now, 4);
    expect(f.map((x) => x.count)).toEqual([1, 0, 1, 0, 0, 0, 0]);
  });

  it("planDay respects the daily limit for new cards", () => {
    const fresh = Array.from({ length: 30 }, (_, i) => card({ id: `n${i}`, wordId: `w${i}`, state: "new", box: 0, reps: 0 }));
    const learnedToday = card({ id: "t", reps: 1, due: day(18, 4) });
    const plan = planDay([...fresh, learnedToday], [log("t", day(17, 10))], [], DEFAULT_SETTINGS, now);
    expect(plan.newCards.length).toBe(9);
    expect(plan.doneToday).toBe(1);
  });

  it("estimatedRecall: fresh memories are near 100 %, old ones lower", () => {
    const fresh = card({ stability: 10, difficulty: 5, lastReviewed: now });
    const old = card({ stability: 2, difficulty: 5, lastReviewed: day(1) });
    expect(estimatedRecall([fresh], now, 4)).toBeCloseTo(1, 2);
    expect(estimatedRecall([old], now, 4)!).toBeLessThan(0.8);
    expect(estimatedRecall([card({ state: "new", box: 0 })], now, 4)).toBeNull();
  });

  it("accuracy: share of right answers in the last days; almost counts as right", () => {
    const logs: ReviewLog[] = [
      log("a", day(17, 10)),
      { ...log("a", day(16)), result: "almost" },
      { ...log("a", day(15)), result: "wrong" },
      { ...log("a", day(5)), result: "wrong" }, // older than 7 days: not counted
      { ...log("a", day(18)), result: "wrong" }, // after now: not counted
    ];
    expect(accuracy(logs, 7, now, 4)).toBeCloseTo(2 / 3);
    expect(accuracy([], 7, now, 4)).toBeNull();
  });

  it("hardestWords adds up both directions, skips deleted words and keeps the limit", () => {
    const word = (id: string): Word => ({ id, spanish: id, german: id, article: null, wordType: "noun", tags: [], createdAt: 0 });
    const cards = [
      card({ id: "1a", wordId: "w1", lapses: 2 }),
      card({ id: "1b", wordId: "w1", direction: "de-es", lapses: 1 }),
      card({ id: "2a", wordId: "w2", lapses: 4 }),
      card({ id: "3a", wordId: "w3", lapses: 0 }),
      card({ id: "9a", wordId: "deleted", lapses: 9 }),
    ];
    const words = [word("w1"), word("w2"), word("w3")];
    expect(hardestWords(cards, words).map((h) => [h.word.id, h.lapses])).toEqual([
      ["w2", 4],
      ["w1", 3],
    ]);
    expect(hardestWords(cards, words, 1).map((h) => h.word.id)).toEqual(["w2"]);
  });

  it("planDay ignores today's answers of a deleted card", () => {
    const fresh = [card({ id: "n1", wordId: "a", state: "new", box: 0, reps: 0 }), card({ id: "n2", wordId: "b", state: "new", box: 0, reps: 0 })];
    const plan = planDay(fresh, [log("gone", day(17, 10))], [], { ...DEFAULT_SETTINGS, newCardsPerDay: 2 }, now);
    expect(plan.newCards.map((c) => c.id)).toEqual(["n1", "n2"]);
  });
});

describe("backup advice on the start page", () => {
  const now = new Date(2026, 11, 25, 12).getTime();
  const daysAgo = (d: number) => now - d * 86400000;

  it("not protected: a red warning after 7 days without backup", () => {
    expect(backupAdvice(10, false, null, now)).toBe("unprotected");
    expect(backupAdvice(10, false, daysAgo(8), now)).toBe("unprotected");
    expect(backupAdvice(10, false, daysAgo(3), now)).toBeNull();
  });

  it("protected or unknown: the normal reminder after 14 days", () => {
    expect(backupAdvice(10, true, daysAgo(8), now)).toBeNull();
    expect(backupAdvice(10, true, daysAgo(15), now)).toBe("reminder");
    expect(backupAdvice(10, null, null, now)).toBe("reminder");
  });

  it("no words: nothing to back up", () => {
    expect(backupAdvice(0, false, null, now)).toBeNull();
  });
});

describe("CSV import fills empty example sentences", () => {
  const mine = (p: Partial<{ exampleEs: string; exampleDe: string }> = {}) => ({ id: "w1", spanish: "mesa", article: "la" as const, german: "Tisch; Schreibtisch", ...p });
  const row = "mesa;Tisch;la;noun;La mesa es grande.;Der Tisch ist groß.;Unidad 1";

  it("a word without sentences gets both", () => {
    const [r] = parseCsv(row, [mine()]);
    expect(r.status).toBe("fill");
    expect(r.fill?.id).toBe("w1");
    expect(r.fill?.fields).toEqual({ exampleEs: "La mesa es grande.", exampleDe: "Der Tisch ist groß." });
  });

  it("never overwrites; the German half only goes to the same Spanish sentence", () => {
    expect(parseCsv(row, [mine({ exampleEs: "Otra frase.", exampleDe: "Ein anderer Satz." })])[0].status).toBe("duplicate");
    expect(parseCsv(row, [mine({ exampleEs: "Otra frase." })])[0].status).toBe("duplicate"); // other sentence: no translation added
    expect(parseCsv(row, [mine({ exampleEs: "la mesa es grande" })])[0].fill?.fields).toEqual({ exampleDe: "Der Tisch ist groß." });
    expect(parseCsv(row, [mine({ exampleDe: "Der Tisch ist groß." })])[0].fill?.fields).toEqual({ exampleEs: "La mesa es grande." });
  });

  it("a row without sentence, a plain text list, a word twice in the list: doppelt", () => {
    expect(parseCsv("mesa;Tisch;la", [mine()])[0].status).toBe("duplicate");
    expect(parseCsv(row, ["mesa"])[0].status).toBe("duplicate");
    expect(parseCsv(`${row}\n${row}`, [mine()]).map((r) => r.status)).toEqual(["fill", "duplicate"]);
  });

  it("a later row of the same word can still fill it", () => {
    expect(parseCsv(`mesa;Tisch;la\n${row}`, [mine()]).map((r) => r.status)).toEqual(["duplicate", "fill"]);
  });

  it("only the same word: same article and a shared German meaning", () => {
    const capital = { id: "k", spanish: "capital", article: "el" as const, german: "das Kapital" };
    const hauptstadt = "capital;Hauptstadt;la;noun;Madrid es la capital.;Madrid ist die Hauptstadt.;";
    expect(parseCsv(hauptstadt, [capital])[0].status).toBe("duplicate"); // la capital ≠ el capital
    expect(parseCsv("capital;Kapital;el;noun;El capital crece.;Das Kapital wächst.;", [capital])[0].status).toBe("fill");
    // two words you have with this Spanish text and the same meaning: unclear, nothing is filled
    expect(parseCsv(row, [mine(), { ...mine(), id: "w2" }])[0].status).toBe("duplicate");
  });
});
