import { describe, expect, it } from "vitest";
import type { Backup } from "../src/db";
import { mergeBackups } from "../src/lib/merge";
import { CHATBOT_PROMPT, EXAMPLE_ROWS } from "../src/lib/chatbotPrompt";
import { ARTICLES, CSV_HEADER, TYPES, parseCsv } from "../src/lib/csv";
import { DEFAULT_SETTINGS, type Card, type ConjCard, type ReviewLog, type VerbForm, type Word } from "../src/lib/types";

const word = (id: string, p: Partial<Word> = {}): Word => ({ id, spanish: id, german: "x", article: null, wordType: "noun", tags: [], createdAt: 1, ...p });
const card = (id: string, wordId: string, p: Partial<Card> = {}): Card => ({ id, wordId, direction: "es-de", state: "new", box: 0, due: 0, lapses: 0, reps: 0, ...p });
const log = (id: string, cardId: string): ReviewLog => ({ id, cardId, timestamp: 1, result: "correct", userAnswer: "", responseTimeMs: 1 });
const form = (id: string, wordId: string, p: Partial<VerbForm> = {}): VerbForm => ({ id, wordId, tense: "presente", person: "yo", form: "tengo", irregular: true, ...p });
const conj = (id: string, wordId: string, p: Partial<ConjCard> = {}): ConjCard => ({ id, wordId, state: "new", box: 0, due: 0, lapses: 0, reps: 0, ...p });
const backup = (p: Partial<Backup>): Backup => ({
  app: "vokabeltrainer",
  version: 1,
  exportedAt: 0,
  words: [],
  cards: [],
  logs: [],
  settings: DEFAULT_SETTINGS,
  verbForms: [],
  conjCards: [],
  exams: [],
  ...p,
});
const ids = (xs: { id: string }[]) => xs.map((x) => x.id).sort();

describe("mergeBackups (iPhone + iPad)", () => {
  it("keeps words from both devices; the newer edit wins", () => {
    const local = backup({ words: [word("a"), word("b", { german: "alt", updatedAt: 5 })] });
    const incoming = backup({ words: [word("b", { german: "neu", updatedAt: 9 }), word("c")] });
    const m = mergeBackups(local, incoming);
    expect(ids(m.words)).toEqual(["a", "b", "c"]);
    expect(m.words.find((w) => w.id === "b")!.german).toBe("neu");
    // and the other way round: the local edit is newer
    expect(mergeBackups(incoming, local).words.find((w) => w.id === "b")!.german).toBe("neu");
  });

  it("the card answered last wins; all logs are kept", () => {
    const local = backup({ words: [word("a")], cards: [card("c1", "a", { lastReviewed: 10, box: 2 })], logs: [log("l1", "c1")] });
    const incoming = backup({ words: [word("a")], cards: [card("c1", "a", { lastReviewed: 20, box: 3 })], logs: [log("l1", "c1"), log("l2", "c1")] });
    const m = mergeBackups(local, incoming);
    expect(m.cards).toEqual([card("c1", "a", { lastReviewed: 20, box: 3 })]);
    expect(ids(m.logs)).toEqual(["l1", "l2"]);
    expect(mergeBackups(incoming, local).cards[0].box).toBe(3);
  });

  it("the same word added on both devices is kept once, with its own cards", () => {
    const local = backup({ words: [word("a", { spanish: "mesa" })], cards: [card("ca", "a")] });
    const incoming = backup({
      words: [word("b", { spanish: "Mesa " })],
      cards: [card("cb", "b")],
      logs: [log("lb", "cb")],
      verbForms: [form("fb", "b")],
      conjCards: [conj("fb", "b")],
    });
    const m = mergeBackups(local, incoming);
    expect(ids(m.words)).toEqual(["a"]);
    expect(ids(m.cards)).toEqual(["ca"]);
    expect(m.logs).toEqual([]);
    expect(m.verbForms).toEqual([]);
    expect(m.conjCards).toEqual([]);
  });

  it("verb forms: union, same verb + tense + person kept once; settings stay local", () => {
    const local = backup({ words: [word("v")], verbForms: [form("f1", "v")], conjCards: [conj("f1", "v")], settings: { ...DEFAULT_SETTINGS, fontSize: 26 } });
    const incoming = backup({
      words: [word("v")],
      verbForms: [form("f2", "v"), form("f3", "v", { person: "tu", form: "tienes" })],
      conjCards: [conj("f2", "v"), conj("f3", "v")],
      settings: { ...DEFAULT_SETTINGS, fontSize: 30 },
    });
    const m = mergeBackups(local, incoming);
    expect(ids(m.verbForms)).toEqual(["f1", "f3"]);
    expect(ids(m.conjCards)).toEqual(["f1", "f3"]);
    expect(m.settings.fontSize).toBe(26);
  });

  it("test dates from both devices", () => {
    const e = (id: string) => ({ id, date: "2027-01-20", tags: ["Unidad 1"] });
    const m = mergeBackups(backup({ exams: [e("x")] }), backup({ exams: [e("x"), e("y")] }));
    expect(ids(m.exams)).toEqual(["x", "y"]);
  });

  it("merging a backup with itself changes nothing", () => {
    const b = backup({ words: [word("a")], cards: [card("c", "a", { lastReviewed: 3 })], logs: [log("l", "c")], verbForms: [form("f", "a")], conjCards: [conj("f", "a")] });
    expect(mergeBackups(b, b)).toEqual(b);
  });
});

describe("chatbot prompt", () => {
  it("names the exact CSV header that parseCsv reads", () => {
    expect(CHATBOT_PROMPT).toContain(CSV_HEADER);
    // parseCsv skips this header line and reads the columns in this order
    const [row] = parseCsv(`${CSV_HEADER}\nmesa;Tisch;la;noun;La mesa es grande.;Der Tisch ist groß.;Unidad 3`, []);
    expect(row.word).toEqual({ spanish: "mesa", german: "Tisch", article: "la", wordType: "noun", exampleEs: "La mesa es grande.", exampleDe: "Der Tisch ist groß.", tags: ["Unidad 3"] });
  });

  it("the example in the prompt imports without errors", () => {
    const rows = parseCsv(`${CSV_HEADER}\n${EXAMPLE_ROWS.join("\n")}`, []);
    expect(rows.length).toBe(EXAMPLE_ROWS.length);
    expect(rows.every((r) => r.status === "new")).toBe(true);
    expect(rows[0].word!.german).toBe("Tisch; Schreibtisch");
    expect(rows.find((r) => r.word!.spanish === "estudiante")!.word!.article).toBeNull();
  });

  it("lists exactly the articles and word types the app accepts", () => {
    expect(CHATBOT_PROMPT).toContain(ARTICLES.join(", "));
    expect(CHATBOT_PROMPT).toContain(TYPES.join(", "));
  });
});
