import { describe, expect, it } from "vitest";
import { activeWords, buildExam, buildFreeRound, FREE_ROUND_SIZE, listenChoices, mistakeForms, mistakeList, score, sortTags, wordsWithTags, type FreeItem } from "../src/lib/practice";
import type { Card, ConjCard, ReviewLog, Result, VerbForm, Word } from "../src/lib/types";

const word = (id: string, p: Partial<Word> = {}): Word => ({ id, spanish: id, german: `de-${id}`, article: null, wordType: "noun", tags: [], createdAt: 0, ...p });
const cardsOf = (w: Word, state: Card["state"] = "review"): Card[] =>
  (["es-de", "de-es"] as const).map((direction) => ({ id: `${w.id}-${direction}`, wordId: w.id, direction, state, box: 1, due: 0, lapses: 0, reps: 1 }));

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("tags", () => {
  it("sorts Unidades by number, first", () => {
    expect(sortTags(["Lektion 3", "Unidad 10", "Unidad 2", "false friend", "Unidad 2"])).toEqual(["Unidad 2", "Unidad 10", "false friend", "Lektion 3"]);
  });

  it("wordsWithTags: any of the tags, paused words left out", () => {
    const a = word("a", { tags: ["Unidad 1"] });
    const b = word("b", { tags: ["Unidad 2"] });
    const c = word("c", { tags: ["Unidad 1"] });
    const cards = [...cardsOf(a), ...cardsOf(b), ...cardsOf(c, "suspended")];
    expect(wordsWithTags([a, b, c], cards, ["Unidad 1"]).map((w) => w.id)).toEqual(["a"]);
    expect(wordsWithTags([a, b, c], cards, ["Unidad 1", "Unidad 2"]).map((w) => w.id)).toEqual(["a", "b"]);
  });

  it("activeWords: all words except paused ones (listening without tags)", () => {
    const a = word("a");
    const b = word("b");
    expect(activeWords([a, b], [...cardsOf(a), ...cardsOf(b, "suspended")]).map((w) => w.id)).toEqual(["a"]);
  });
});

describe("exam", () => {
  const words = Array.from({ length: 8 }, (_, i) => word(`w${i}`, { tags: ["Unidad 1"] }));
  const cards = words.flatMap((w) => cardsOf(w, "new")); // also words that are not learned yet

  it("one direction: every word exactly once", () => {
    const exam = buildExam(words, cards, "de-es", rnd);
    expect(exam.length).toBe(8);
    expect(new Set(exam.map((c) => c.wordId)).size).toBe(8);
    expect(exam.every((c) => c.direction === "de-es")).toBe(true);
  });

  it("both directions: each word twice, at least 5 cards apart", () => {
    const exam = buildExam(words, cards, "both", rnd);
    expect(exam.length).toBe(16);
    for (const w of words) {
      const pos = exam.map((c, i) => (c.wordId === w.id ? i : -1)).filter((i) => i >= 0);
      expect(pos[1] - pos[0] - 1).toBeGreaterThanOrEqual(5);
    }
  });

  it("does not change the cards (learning plan stays the same)", () => {
    const before = JSON.stringify(cards);
    buildExam(words, cards, "both", rnd);
    expect(JSON.stringify(cards)).toBe(before);
  });

  it("score: almost counts as right, wrong words listed once", () => {
    const answers: { wordId: string; result: Result }[] = [
      { wordId: "a", result: "correct" },
      { wordId: "b", result: "almost" },
      { wordId: "c", result: "wrong" },
      { wordId: "c", result: "wrong" },
    ];
    expect(score(answers)).toEqual({ answers: 4, good: 2, percent: 50, wrongWordIds: ["c"] });
    expect(score([]).percent).toBe(0);
  });
});

describe("listening choices", () => {
  const target = word("mesa", { german: "Tisch" });
  const pool = [target, word("silla", { german: "Stuhl" }), word("casa", { german: "Haus" }), word("perro", { german: "Hund" }), word("comer", { german: "essen", wordType: "verb" }), word("mesa2", { german: "tisch" })];

  it("4 different meanings, the right one included", () => {
    const choices = listenChoices(target, pool, rnd);
    expect(choices.length).toBe(4);
    expect(choices).toContain("Tisch");
    expect(new Set(choices.map((c) => c.toLowerCase())).size).toBe(4); // "tisch" is not offered twice
  });

  it("prefers the same word type", () => {
    for (let i = 0; i < 10; i++) expect(listenChoices(target, pool, rnd)).not.toContain("essen");
  });

  it("works with a small word list", () => {
    expect(listenChoices(target, [target, pool[1]], rnd).sort()).toEqual(["Stuhl", "Tisch"]);
  });
});

describe("mistakes list", () => {
  const a = word("a");
  const b = word("b");
  const cards = [...cardsOf(a), ...cardsOf(b)];
  let t = 0;
  const log = (cardId: string, result: Result): ReviewLog => ({ id: String(++t), cardId, timestamp: t * 1000, result, userAnswer: "", responseTimeMs: 0 });

  it("needs 2 wrong answers, both directions count", () => {
    expect(mistakeList([a], cards, [log("a-es-de", "wrong")])).toEqual([]);
    const list = mistakeList([a], cards, [log("a-es-de", "wrong"), log("a-de-es", "wrong")]);
    expect(list.map((m) => [m.word.id, m.wrong])).toEqual([["a", 2]]);
  });

  it("3 right answers in a row clear a word", () => {
    const logs = [log("a-es-de", "wrong"), log("a-es-de", "wrong"), log("a-es-de", "correct"), log("a-de-es", "almost")];
    expect(mistakeList([a], cards, logs).length).toBe(1);
    expect(mistakeList([a], cards, [...logs, log("a-es-de", "correct")]).length).toBe(0);
  });

  it("most wrong answers first", () => {
    const logs = [log("a-es-de", "wrong"), log("a-es-de", "wrong"), log("b-es-de", "wrong"), log("b-es-de", "wrong"), log("b-de-es", "wrong")];
    expect(mistakeList([a, b], cards, logs).map((m) => m.word.id)).toEqual(["b", "a"]);
  });

  it("paused words are left out", () => {
    const paused = cards.map((c) => (c.wordId === "a" ? { ...c, state: "suspended" as const } : c));
    expect(mistakeList([a], paused, [log("a-es-de", "wrong"), log("a-es-de", "wrong")])).toEqual([]);
  });
});

describe("free practice (Frei üben)", () => {
  const form = (id: string, wordId: string): VerbForm => ({ id, wordId, tense: "presente", person: "yo", form: id, irregular: false });
  const conj = (id: string, wordId: string, state: ConjCard["state"] = "new"): ConjCard => ({ id, wordId, state, box: 0, due: 0, lapses: 0, reps: 0 });
  const many = Array.from({ length: 15 }, (_, i) => word(`w${i}`, { tags: [i < 5 ? "Unidad 1" : "Unidad 2"] }));
  const manyCards = many.flatMap((w) => cardsOf(w));
  const verb = word("tener", { wordType: "verb", tags: ["Unidad 1"] });
  const forms = Array.from({ length: 6 }, (_, i) => form(`f${i}`, "tener"));
  const conjCards = forms.map((f) => conj(f.id, "tener"));
  const kinds = (items: FreeItem[]) => items.map((x) => x.kind);
  const wordOf = (x: FreeItem) => (x.kind === "word" ? x.card.wordId : x.form.wordId);

  it("takes learned and new words alike, at most one round", () => {
    const learned = cardsOf(word("old"), "review");
    const fresh = cardsOf(word("new"), "new");
    const round = buildFreeRound([word("old"), word("new")], [...learned, ...fresh], [], [], [], "words", rnd);
    expect(round.map((x) => (x.kind === "word" ? x.card.id : "")).sort()).toEqual([...learned, ...fresh].map((c) => c.id).sort());
    expect(buildFreeRound(many, manyCards, [], [], [], "words", rnd)).toHaveLength(FREE_ROUND_SIZE);
  });

  it("words, verb forms or both (about half and half)", () => {
    const all = [...many, verb];
    const cards = [...manyCards, ...cardsOf(verb)];
    expect(new Set(kinds(buildFreeRound(all, cards, forms, conjCards, [], "words", rnd)))).toEqual(new Set(["word"]));
    expect(kinds(buildFreeRound(all, cards, forms, conjCards, [], "forms", rnd))).toEqual(Array(6).fill("form"));
    const both = buildFreeRound(all, cards, forms, conjCards, [], "both", rnd);
    expect(both).toHaveLength(FREE_ROUND_SIZE);
    expect(kinds(both).filter((k) => k === "form")).toHaveLength(6); // only 6 forms exist: the rest are words
  });

  it("only the chosen Unidad; paused words and paused forms stay out", () => {
    const unidad1 = buildFreeRound([...many, verb], [...manyCards, ...cardsOf(verb)], forms, conjCards, ["Unidad 1"], "words", rnd);
    expect(unidad1.every((x) => ["w0", "w1", "w2", "w3", "w4", "tener"].includes(wordOf(x)))).toBe(true);
    const pausedWord = cardsOf(word("p"), "suspended");
    expect(buildFreeRound([word("p")], pausedWord, [], [], [], "words", rnd)).toEqual([]);
    const pausedForms = conjCards.map((c) => ({ ...c, state: "suspended" as const }));
    expect(buildFreeRound([verb], cardsOf(verb), forms, pausedForms, [], "forms", rnd)).toEqual([]);
  });

  it("the same word never comes twice in a row", () => {
    for (let n = 0; n < 20; n++) {
      const round = buildFreeRound(many.slice(0, 6), manyCards.slice(0, 12), [], [], [], "words", rnd);
      for (let i = 1; i < round.length; i++) expect(wordOf(round[i])).not.toBe(wordOf(round[i - 1]));
    }
  });
});

describe("mistake list: verb forms", () => {
  const f = (id: string): VerbForm => ({ id, wordId: "tener", tense: "indefinido", person: "yo", form: id, irregular: true });
  const c = (id: string, state: ConjCard["state"] = "review"): ConjCard => ({ id, wordId: "tener", state, box: 1, due: 0, lapses: 0, reps: 3 });
  const l = (cardId: string, result: Result, t: number): ReviewLog => ({ id: `${cardId}${t}`, cardId, timestamp: t, result, userAnswer: "", responseTimeMs: 0 });

  it("2× wrong: on the list; 3× right in a row: off again; paused forms stay out", () => {
    const forms = [f("tuve"), f("tuvo"), f("tuvimos"), f("tuviste")];
    const cards = [c("tuve"), c("tuvo"), c("tuvimos"), c("tuviste", "suspended")];
    const logs = [
      l("tuve", "wrong", 1), l("tuve", "wrong", 2), l("tuve", "wrong", 3), // 3× wrong
      l("tuvo", "wrong", 1), l("tuvo", "correct", 2), l("tuvo", "wrong", 4), // 2× wrong, last wrong
      l("tuvimos", "wrong", 1), l("tuvimos", "wrong", 2), l("tuvimos", "correct", 3), l("tuvimos", "almost", 4), l("tuvimos", "correct", 5), // cleared
      l("tuviste", "wrong", 1), l("tuviste", "wrong", 2), // paused
    ];
    expect(mistakeForms(forms, cards, logs).map((m) => [m.form.id, m.wrong])).toEqual([
      ["tuve", 3],
      ["tuvo", 2],
    ]);
  });

  it("logs of word cards do not count for verb forms", () => {
    expect(mistakeForms([f("tuve")], [c("tuve")], [l("other", "wrong", 1), l("other", "wrong", 2)])).toEqual([]);
  });
});
