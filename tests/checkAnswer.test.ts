import { describe, expect, it } from "vitest";
import { checkAnswer, checkConjugation, expandAlternatives, levenshtein } from "../src/lib/checkAnswer";
import type { Card, Direction, Word } from "../src/lib/types";
import { DEFAULT_SETTINGS } from "../src/lib/types";

const settings = DEFAULT_SETTINGS;

function word(p: Partial<Word>): Word {
  return { id: "w", spanish: "", german: "", article: null, wordType: "other", tags: [], createdAt: 0, ...p };
}
function card(direction: Direction): Card {
  return { id: "c", wordId: "w", direction, state: "review", box: 1, due: 0, lapses: 0, reps: 0 };
}

const manana = word({ spanish: "mañana", german: "morgen", wordType: "adverb" });
const mesa = word({ spanish: "mesa", german: "Tisch; Schreibtisch", article: "la", wordType: "noun" });

describe("checkAnswer – acceptance criteria from spec.md", () => {
  it('"morgen" (de-es), input manana -> almost, hint "ñ fehlt"', () => {
    const r = checkAnswer("manana", card("de-es"), manana, settings);
    expect(r.result).toBe("almost");
    expect(r.hints).toContain("ñ fehlt");
  });

  it('"Tisch" (de-es), input mesa -> wrong, hint "Artikel fehlt: la"', () => {
    const r = checkAnswer("mesa", card("de-es"), mesa, settings);
    expect(r.result).toBe("wrong");
    expect(r.hints).toContain("Artikel fehlt: la");
  });

  it('"Tisch" (de-es), input el mesa -> wrong, hint "Genus falsch"', () => {
    const r = checkAnswer("el mesa", card("de-es"), mesa, settings);
    expect(r.result).toBe("wrong");
    expect(r.hints).toContain("Genus falsch");
  });

  it('"Tisch" (de-es), input "  La   Mesa " -> correct', () => {
    expect(checkAnswer("  La   Mesa ", card("de-es"), mesa, settings).result).toBe("correct");
  });

  it('"mesa" (es-de), solution "Tisch; Schreibtisch", input schreibtisch -> correct', () => {
    const r = checkAnswer("schreibtisch", card("es-de"), mesa, settings);
    expect(r.result).toBe("correct");
    expect(r.expected).toBe("Schreibtisch");
  });

  it('"(sich) erinnern", input erinnern -> correct', () => {
    const w = word({ spanish: "acordarse", german: "(sich) erinnern", wordType: "verb" });
    expect(checkAnswer("erinnern", card("es-de"), w, settings).result).toBe("correct");
    expect(checkAnswer("sich erinnern", card("es-de"), w, settings).result).toBe("correct");
  });

  it("entonzes instead of entonces -> almost (1 typo, >= 5 letters)", () => {
    const w = word({ spanish: "entonces", german: "dann", wordType: "adverb" });
    expect(checkAnswer("entonzes", card("de-es"), w, settings).result).toBe("almost");
  });

  it("sol instead of sal -> wrong (short word, no tolerance)", () => {
    const w = word({ spanish: "sal", german: "Salz", wordType: "other" });
    expect(checkAnswer("sol", card("de-es"), w, settings).result).toBe("wrong");
  });

  it("conjugation hablar · él · indefinido, input hablo -> wrong (accent is mandatory)", () => {
    expect(checkConjugation("hablo", "habló").result).toBe("wrong");
    expect(checkConjugation("habló", "habló").result).toBe("correct");
  });
});

describe("checkAnswer – more cases", () => {
  it("removes ¿ ¡ . , ! ?", () => {
    const w = word({ spanish: "¿Qué tal?", german: "Wie geht's", wordType: "phrase" });
    expect(checkAnswer("que tal", card("de-es"), w, settings).result).toBe("almost");
    expect(checkAnswer("qué tal", card("de-es"), w, settings).result).toBe("correct");
  });

  it("German article does not matter in direction es-de", () => {
    expect(checkAnswer("der Tisch", card("es-de"), mesa, settings).result).toBe("correct");
  });

  it("requireArticle = false accepts the noun alone", () => {
    const r = checkAnswer("mesa", card("de-es"), mesa, { ...settings, requireArticle: false });
    expect(r.result).toBe("correct");
  });

  it("accepts una for la (same gender)", () => {
    expect(checkAnswer("una mesa", card("de-es"), mesa, settings).result).toBe("correct");
  });

  it("missing accent on a vowel gives a hint", () => {
    const w = word({ spanish: "café", german: "Kaffee", article: "el", wordType: "noun" });
    const r = checkAnswer("el cafe", card("de-es"), w, settings);
    expect(r.result).toBe("almost");
    expect(r.hints).toContain("Akzent fehlt: é");
  });

  it("empty input is wrong", () => {
    expect(checkAnswer("   ", card("es-de"), mesa, settings).result).toBe("wrong");
  });

  it("typo tolerance 0 turns typos into wrong", () => {
    const w = word({ spanish: "entonces", german: "dann", wordType: "adverb" });
    expect(checkAnswer("entonzes", card("de-es"), w, { ...settings, typoTolerance: 0 }).result).toBe("wrong");
  });

  it("diff marks the changed letter", () => {
    const w = word({ spanish: "entonces", german: "dann", wordType: "adverb" });
    const r = checkAnswer("entonzes", card("de-es"), w, settings);
    const changed = r.diff.filter((d) => d.op !== "same");
    expect(changed).toEqual([{ op: "changed", input: "z", expected: "c" }]);
  });

  it("expandAlternatives handles ; and brackets", () => {
    expect(expandAlternatives("(sich) erinnern; merken")).toEqual(["sich erinnern", "erinnern", "merken"]);
  });

  it("levenshtein", () => {
    expect(levenshtein("kitten", "sitting")).toBe(3);
    expect(levenshtein("", "abc")).toBe(3);
  });
});
