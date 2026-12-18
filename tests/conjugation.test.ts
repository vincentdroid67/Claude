import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { NEW_FORMS_PER_SESSION, PERSONS, planConj, regularPresente } from "../src/lib/conjugation";
import { checkConjugation } from "../src/lib/checkAnswer";
import { VocabDB, addWord, db, deleteWord, recordConjAnswer, saveVerbForms, setSuspended, useDatabase } from "../src/db";
import { DEFAULT_SETTINGS, type ConjCard, type VerbForm } from "../src/lib/types";

describe("regularPresente", () => {
  it("-ar, -er, -ir", () => {
    expect(Object.values(regularPresente("hablar")!)).toEqual(["hablo", "hablas", "habla", "hablamos", "habláis", "hablan"]);
    expect(Object.values(regularPresente("comer")!)).toEqual(["como", "comes", "come", "comemos", "coméis", "comen"]);
    expect(Object.values(regularPresente("vivir")!)).toEqual(["vivo", "vives", "vive", "vivimos", "vivís", "viven"]);
  });

  it("reflexive verbs get me / te / se / nos / os / se", () => {
    expect(Object.values(regularPresente("ducharse")!)).toEqual(["me ducho", "te duchas", "se ducha", "nos duchamos", "os ducháis", "se duchan"]);
  });

  it("spelling rule g -> j in the yo form", () => {
    expect(regularPresente("escoger")!.yo).toBe("escojo");
    expect(regularPresente("escoger")!.tu).toBe("escoges");
  });

  it("ignores case and spaces around the word", () => {
    expect(regularPresente("  Hablar ")!.yo).toBe("hablo");
  });

  it("null for words that are no simple infinitive", () => {
    expect(regularPresente("ir")).toBeNull();
    expect(regularPresente("tener que")).toBeNull();
    expect(regularPresente("reír")).toBeNull();
    expect(regularPresente("mesa")).toBeNull();
  });

  it("keys are the six persons", () => {
    expect(Object.keys(regularPresente("hablar")!)).toEqual(PERSONS);
  });
});

describe("checkConjugation (spec table)", () => {
  it("hablar · él · indefinido, input hablo -> wrong (accent is required)", () => {
    expect(checkConjugation("hablo", "habló").result).toBe("wrong");
    expect(checkConjugation("habló", "habló").result).toBe("correct");
  });
});

describe("planConj", () => {
  const card = (id: string, p: Partial<ConjCard> = {}): ConjCard => ({ id, wordId: "w", state: "new", box: 0, due: 0, lapses: 0, reps: 0, ...p });
  const form = (id: string, wordId: string, person: VerbForm["person"], tense: VerbForm["tense"] = "presente"): VerbForm => ({ id, wordId, person, tense, form: id, irregular: false });

  it("due reviews, then learning, then new forms verb by verb from yo to ellos", () => {
    const forms = [form("t-el", "tener", "el"), form("t-yo", "tener", "yo"), form("a-yo", "abrir", "yo"), form("t-yo-ind", "tener", "yo", "indefinido")];
    const cards = [
      card("t-el", { wordId: "tener" }),
      card("t-yo", { wordId: "tener" }),
      card("a-yo", { wordId: "abrir" }),
      card("t-yo-ind", { wordId: "tener" }),
      card("due", { state: "review", due: 5 }),
      card("later", { state: "review", due: 500 }),
      card("l", { state: "learning" }),
    ];
    const plan = planConj(cards, forms, 100);
    expect(plan.reviews.map((c) => c.id)).toEqual(["due"]);
    expect(plan.fresh.map((c) => c.id)).toEqual(["l", "a-yo", "t-yo", "t-el", "t-yo-ind"]);
  });

  it("at most NEW_FORMS_PER_SESSION new forms", () => {
    const forms = Array.from({ length: 30 }, (_, i) => form(`f${i}`, `v${i}`, "yo"));
    const plan = planConj(forms.map((f) => card(f.id, { wordId: f.wordId })), forms, 0);
    expect(plan.fresh.length).toBe(NEW_FORMS_PER_SESSION);
  });
});

describe("verb forms in the database", () => {
  it("save, change, empty a field, answer, delete the verb", async () => {
    useDatabase(new VocabDB("test-conj"));
    const word = await addWord({ spanish: "tener", german: "haben", article: null, wordType: "verb", tags: [] }, 0);

    await saveVerbForms(word, "presente", { yo: "tengo", tu: "tienes", nosotros: "tenemos" }, 0);
    let forms = await db.verbForms.toArray();
    expect(forms.length).toBe(3);
    expect(await db.conjCards.count()).toBe(3);
    const yo = forms.find((f) => f.person === "yo")!;
    expect(yo.irregular).toBe(true); // regular would be "teno"
    expect(forms.find((f) => f.person === "nosotros")!.irregular).toBe(false);

    // Answer one form: same scheduler as words, log saved.
    const updated = await recordConjAnswer((await db.conjCards.get(yo.id))!, "correct", "tengo", 900, DEFAULT_SETTINGS, 1000);
    expect(updated.state).toBe("review");
    expect(updated.stability).toBeGreaterThan(0);
    expect(await db.logs.where("cardId").equals(yo.id).count()).toBe(1);

    // Change "tienes" -> "tienes " (same) and empty "nosotros": form + card are gone, yo keeps its progress.
    await saveVerbForms(word, "presente", { yo: "tengo", tu: " tienes ", nosotros: "" }, 2000);
    forms = await db.verbForms.toArray();
    expect(forms.map((f) => f.person).sort()).toEqual(["tu", "yo"]);
    expect(forms.find((f) => f.person === "tu")!.form).toBe("tienes");
    expect(await db.conjCards.count()).toBe(2);
    expect((await db.conjCards.get(yo.id))!.state).toBe("review");

    // Other tenses are separate.
    await saveVerbForms(word, "indefinido", { yo: "tuve" }, 3000);
    expect(await db.verbForms.count()).toBe(3);

    // Pausing the verb pauses its forms too; resuming brings back the learning state.
    await setSuspended(word.id, true);
    expect((await db.conjCards.toArray()).every((c) => c.state === "suspended")).toBe(true);
    await setSuspended(word.id, false);
    expect((await db.conjCards.get(yo.id))!.state).toBe("review");
    expect((await db.conjCards.toArray()).filter((c) => c.state === "new").length).toBe(2);

    await deleteWord(word.id);
    expect(await db.verbForms.count()).toBe(0);
    expect(await db.conjCards.count()).toBe(0);
    expect(await db.logs.count()).toBe(0);
  });
});
