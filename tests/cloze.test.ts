import { describe, expect, it } from "vitest";
import { buildGapRound, makeGap } from "../src/lib/cloze";
import { checkGap } from "../src/lib/checkAnswer";
import type { Card, Word } from "../src/lib/types";

const word = (spanish: string, exampleEs: string | undefined, p: Partial<Word> = {}): Word => ({
  id: spanish,
  spanish,
  german: "x",
  article: null,
  wordType: "noun",
  tags: [],
  createdAt: 0,
  exampleEs,
  ...p,
});
const gapText = (w: Word) => {
  const g = makeGap(w);
  return g ? `${g.before}___${g.after} = ${g.answer}` : null;
};

describe("makeGap", () => {
  it("finds the word in its example sentence", () => {
    expect(gapText(word("mesa", "La mesa es grande."))).toBe("La ___ es grande. = mesa");
  });

  it("finds plural and the other gender", () => {
    expect(gapText(word("perro", "Tengo dos perros."))).toBe("Tengo dos ___. = perros");
    expect(gapText(word("canción", "Me gustan las canciones."))).toBe("Me gustan las ___. = canciones");
    expect(gapText(word("cansado", "Mi madre está cansada.", { wordType: "adjective" }))).toBe("Mi madre está ___. = cansada");
    expect(gapText(word("lápiz", "Los lápices son rojos."))).toBe("Los ___ son rojos. = lápices");
  });

  it("finds conjugated verb forms, keeping the capital letter", () => {
    expect(gapText(word("tener", "Tengo dos hermanos.", { wordType: "verb" }))).toBe("___ dos hermanos. = Tengo");
    expect(gapText(word("hablar", "Ayer hablé con Ana.", { wordType: "verb" }))).toBe("Ayer ___ con Ana. = hablé");
    // the longest form wins: "he hablado", not only "hablado"
    expect(gapText(word("hablar", "Hoy he hablado mucho.", { wordType: "verb" }))).toBe("Hoy ___ mucho. = he hablado");
  });

  it("only whole words: estar does not match the word esta", () => {
    expect(makeGap(word("estar", "Esta casa es bonita.", { wordType: "verb" }))).toBeNull();
    expect(makeGap(word("mes", "La mesa es grande."))).toBeNull();
  });

  it("no example sentence or the word is not in it → null", () => {
    expect(makeGap(word("mesa", undefined))).toBeNull();
    expect(makeGap(word("mesa", "   "))).toBeNull();
    expect(makeGap(word("silla", "La mesa es grande."))).toBeNull();
  });
});

describe("buildGapRound", () => {
  const card = (wordId: string, state: Card["state"] = "review"): Card => ({ id: wordId, wordId, direction: "es-de", state, box: 1, due: 0, lapses: 0, reps: 1 });
  const words = [
    word("mesa", "La mesa es grande.", { tags: ["Unidad 1"] }),
    word("perro", "Tengo un perro.", { tags: ["Unidad 2"] }),
    word("silla", undefined, { tags: ["Unidad 1"] }),
    word("casa", "Mi casa es tu casa.", { tags: ["Unidad 1"] }),
  ];
  const cards = [card("mesa"), card("perro"), card("silla"), card("casa", "suspended")];

  it("only words with a gap, without paused words; all words when no tag is chosen", () => {
    expect(buildGapRound(words, cards, []).map((r) => r.word.id).sort()).toEqual(["mesa", "perro"]);
    expect(buildGapRound(words, cards, ["Unidad 1"]).map((r) => r.word.id)).toEqual(["mesa"]);
  });

  it("is shuffled and keeps the limit", () => {
    const many = Array.from({ length: 30 }, (_, i) => word(`w${i}`, `Es w${i}.`));
    const round = buildGapRound(many, many.map((w) => card(w.id)), [], () => 0, 20);
    expect(round).toHaveLength(20);
    expect(round[0].word.id).not.toBe("w0");
  });
});

describe("checkGap", () => {
  it("right, missing accent, small typo, wrong", () => {
    expect(checkGap("Tengo", "Tengo").result).toBe("correct");
    expect(checkGap(" tengo ", "Tengo").result).toBe("correct");
    const accent = checkGap("hable", "hablé");
    expect(accent.result).toBe("almost");
    expect(accent.hints.join(" ")).toMatch(/Akzent/);
    expect(checkGap("canciomes", "canciones").result).toBe("almost");
    expect(checkGap("canciomes", "canciones", 0).result).toBe("wrong");
    expect(checkGap("perro", "mesa").result).toBe("wrong");
    expect(checkGap("  ", "mesa").result).toBe("wrong");
  });
});
