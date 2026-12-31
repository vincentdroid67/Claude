import "fake-indexeddb/auto";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  VocabDB,
  useDatabase,
  db,
  addWord,
  addWords,
  updateWord,
  saveMnemonic,
  findDuplicate,
  saveExam,
  deleteExam,
  getLastBackupAt,
  setLastBackupAt,
  requestPersistentStorage,
  persistRequestDone,
  importCsv,
  autoFillVerbForms,
  fillVerbForms,
  saveVerbForms,
  saveSettings,
  setSuspended,
} from "../src/db";
import { newId, type Word } from "../src/lib/types";

const mesa: Omit<Word, "id" | "createdAt"> = { spanish: "mesa", german: "Tisch", article: "la", wordType: "noun", tags: [] };

describe("words in the database", () => {
  it("addWords adds every word with its two new cards", async () => {
    useDatabase(new VocabDB("t-addwords"));
    const n = await addWords([mesa, { ...mesa, spanish: "silla", german: "Stuhl" }], 1000);
    expect(n).toBe(2);
    const words = (await db.words.toArray()).sort((a, b) => a.createdAt - b.createdAt);
    // the order of the list is kept through createdAt
    expect(words.map((w) => [w.spanish, w.createdAt])).toEqual([
      ["mesa", 1000],
      ["silla", 1001],
    ]);
    const cards = await db.cards.toArray();
    expect(cards.map((c) => `${c.wordId}|${c.direction}`).sort()).toEqual(
      words.flatMap((w) => [`${w.id}|de-es`, `${w.id}|es-de`]).sort(),
    );
    expect(cards.every((c) => c.state === "new")).toBe(true);
  });

  it("addWords with an empty list adds nothing", async () => {
    useDatabase(new VocabDB("t-addwords-empty"));
    expect(await addWords([])).toBe(0);
    expect(await db.words.count()).toBe(0);
  });

  it("updateWord changes the word, keeps createdAt and records the edit time", async () => {
    useDatabase(new VocabDB("t-update"));
    const w = await addWord(mesa);
    await updateWord(w.id, { ...mesa, german: "Tisch; Schreibtisch" }, 5000);
    const after = await db.words.get(w.id);
    expect(after?.german).toBe("Tisch; Schreibtisch");
    expect(after?.updatedAt).toBe(5000); // the merge of two devices needs it
    expect(after?.createdAt).toBe(w.createdAt);
  });

  it("saveMnemonic stores a mnemonic; an empty one removes it", async () => {
    useDatabase(new VocabDB("t-mnemonic"));
    const w = await addWord(mesa);
    await saveMnemonic(w.id, "mesa → Messe-Tisch", 10);
    expect((await db.words.get(w.id))?.mnemonic).toBe("mesa → Messe-Tisch");
    await saveMnemonic(w.id, "", 20);
    const after = await db.words.get(w.id);
    expect(after?.mnemonic).toBeUndefined();
    expect(after?.updatedAt).toBe(20);
  });

  it("findDuplicate ignores case and spaces, and skips the word being edited", async () => {
    useDatabase(new VocabDB("t-duplicate"));
    const w = await addWord(mesa);
    expect((await findDuplicate("  Mesa "))?.id).toBe(w.id);
    expect(await findDuplicate("mesa", w.id)).toBeUndefined();
    expect(await findDuplicate("silla")).toBeUndefined();
    expect(await findDuplicate("   ")).toBeUndefined();
  });
});

describe("verb forms filled in by the app", () => {
  const verb = (spanish: string, german = "x") => addWord({ spanish, german, article: null, wordType: "verb", tags: [] });
  const formsOf = async (wordId: string) =>
    Object.fromEntries((await db.verbForms.where("wordId").equals(wordId).toArray()).map((f) => [`${f.tense}:${f.person}`, f]));

  it("fills the presente of every verb, with a new card per form", async () => {
    useDatabase(new VocabDB("t-fill"));
    const tener = await verb("tener", "haben");
    await addWord(mesa); // not a verb: no forms
    expect(await autoFillVerbForms(["presente"], 1000)).toBe(6);
    const forms = await formsOf(tener.id);
    expect(Object.values(forms).map((f) => f.form).sort()).toEqual(["tengo", "tienes", "tiene", "tenemos", "tenéis", "tienen"].sort());
    expect(forms["presente:yo"].auto).toBe(true);
    expect(forms["presente:yo"].irregular).toBe(true); // tengo ≠ teno
    const cards = await db.conjCards.toArray();
    expect(cards).toHaveLength(6);
    expect(cards.every((c) => c.state === "new" && c.due === 1000 && c.wordId === tener.id)).toBe(true);
  });

  it("runs once per verb and tense: an emptied field stays empty", async () => {
    useDatabase(new VocabDB("t-fill-once"));
    const tener = await verb("tener");
    await autoFillVerbForms(["presente"]);
    expect(await autoFillVerbForms(["presente"])).toBe(0);
    await saveVerbForms((await db.words.get(tener.id))!, "presente", { yo: "", tu: "tienes", el: "tiene", nosotros: "tenemos", vosotros: "tenéis", ellos: "tienen" });
    expect(await autoFillVerbForms(["presente"])).toBe(0);
    expect((await formsOf(tener.id))["presente:yo"]).toBeUndefined();
  });

  it("never replaces a form you entered earlier, and adds only what is missing", async () => {
    useDatabase(new VocabDB("t-fill-keep"));
    const tener = await verb("tener");
    // typed in by hand with an older version of the app (no "done" mark yet)
    await db.verbForms.add({ id: "old", wordId: tener.id, tense: "presente", person: "yo", form: "tengo", irregular: true });
    expect(await autoFillVerbForms(["presente"])).toBe(5);
    const forms = await formsOf(tener.id);
    expect(forms["presente:yo"].id).toBe("old");
    expect(forms["presente:yo"].auto).toBeUndefined();
    expect(forms["presente:tu"].form).toBe("tienes");
  });

  it("saving a tense in the editor counts as decided: emptied fields are not filled in later", async () => {
    useDatabase(new VocabDB("t-fill-decided"));
    const tener = await verb("tener");
    // futuro is not chosen in the settings yet; you fill it in by hand and leave vosotros empty
    await saveVerbForms(tener, "futuro", { yo: "tendré", tu: "tendrás", el: "tendrá", nosotros: "tendremos", ellos: "tendrán" });
    expect(await autoFillVerbForms(["futuro"])).toBe(0);
    expect((await formsOf(tener.id))["futuro:vosotros"]).toBeUndefined();
  });

  it("a verb with a typo gets its forms once the spelling is corrected", async () => {
    useDatabase(new VocabDB("t-fill-typo"));
    const typo = await verb("hablr.");
    expect(await autoFillVerbForms(["presente"])).toBe(0);
    expect((await db.words.get(typo.id))?.autoTenses).toBeUndefined();
    await updateWord(typo.id, { spanish: "hablar", german: "sprechen", article: null, wordType: "verb", tags: [] });
    expect(await autoFillVerbForms(["presente"])).toBe(6);
    expect((await formsOf(typo.id))["presente:yo"].form).toBe("hablo");
  });

  it("a typo verb marked done by the older version is filled in after the correction", async () => {
    useDatabase(new VocabDB("t-fill-typo-old"));
    const typo = await verb("hablr");
    await db.words.update(typo.id, { autoTenses: ["presente"] }); // how the first version left it
    await updateWord(typo.id, { spanish: "hablar", german: "sprechen", article: null, wordType: "verb", tags: [] });
    expect(await autoFillVerbForms(["presente"])).toBe(6);
  });

  it("a newly chosen tense is added; paused words get paused cards", async () => {
    useDatabase(new VocabDB("t-fill-tense"));
    const tener = await verb("tener");
    const hablar = await verb("hablar");
    await setSuspended(hablar.id, true);
    await autoFillVerbForms(["presente"]);
    expect(await autoFillVerbForms(["presente", "indefinido"])).toBe(12);
    expect((await formsOf(tener.id))["indefinido:yo"].form).toBe("tuve");
    const hablarCards = await db.conjCards.where("wordId").equals(hablar.id).toArray();
    expect(hablarCards).toHaveLength(12);
    expect(hablarCards.every((c) => c.state === "suspended")).toBe(true);
    expect((await db.words.get(tener.id))?.autoTenses).toEqual(["presente", "indefinido"]);
  });

  it("no tenses or no infinitive: nothing is added", async () => {
    useDatabase(new VocabDB("t-fill-none"));
    const hay = await verb("hay", "es gibt");
    expect(await autoFillVerbForms([])).toBe(0);
    expect(await autoFillVerbForms(["presente"])).toBe(0);
    expect((await db.words.get(hay.id))?.autoTenses).toBeUndefined(); // not marked: a corrected spelling gets its forms
  });

  it("fillVerbForms uses the tenses from the settings", async () => {
    useDatabase(new VocabDB("t-fill-settings"));
    await verb("hablar");
    await saveSettings({ conjTenses: ["presente", "futuro"] });
    expect(await fillVerbForms()).toBe(12);
  });

  it("a corrected spelling fixes the forms the app filled in, not the ones you changed", async () => {
    useDatabase(new VocabDB("t-fill-fix"));
    const typo = await verb("tner");
    await autoFillVerbForms(["presente"]);
    // "tner" is no known irregular verb: regular forms "tno, tnes …"; you fix one by hand
    await saveVerbForms((await db.words.get(typo.id))!, "presente", { yo: "tno", tu: "tienes", el: "tne", nosotros: "tnemos", vosotros: "tnéis", ellos: "tnen" });
    await updateWord(typo.id, { spanish: "tener", german: "haben", article: null, wordType: "verb", tags: [] });
    const forms = await formsOf(typo.id);
    expect(forms["presente:yo"].form).toBe("tengo");
    expect(forms["presente:tu"].form).toBe("tienes"); // changed by you: kept
    expect(forms["presente:ellos"].form).toBe("tienen");
    expect(await db.conjCards.count()).toBe(6); // the cards (and their progress) stay
  });
});

describe("test dates", () => {
  it("deleteExam removes only that date", async () => {
    useDatabase(new VocabDB("t-exams"));
    const a = await saveExam("2027-01-20", ["Unidad 1"]);
    const b = await saveExam("2027-02-03", ["Unidad 2"]);
    await deleteExam(a.id);
    expect((await db.exams.toArray()).map((e) => e.id)).toEqual([b.id]);
  });
});

describe("last backup date", () => {
  it("is null before the first backup, then the saved time", async () => {
    useDatabase(new VocabDB("t-meta"));
    expect(await getLastBackupAt()).toBeNull();
    await setLastBackupAt(123);
    expect(await getLastBackupAt()).toBe(123);
  });
});

describe("persistent storage (the browser must not delete the data)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  const browserStorage = (storage: unknown) => vi.stubGlobal("navigator", { storage });

  it("is true when the data is already protected, without asking again", async () => {
    const persist = vi.fn(async () => true);
    browserStorage({ persisted: async () => true, persist });
    expect(await requestPersistentStorage()).toBe(true);
    expect(persist).not.toHaveBeenCalled();
  });

  it("asks the browser when the data is not protected yet", async () => {
    browserStorage({ persisted: async () => false, persist: async () => true });
    expect(await requestPersistentStorage()).toBe(true);
    browserStorage({ persisted: async () => false, persist: async () => false });
    expect(await requestPersistentStorage()).toBe(false);
  });

  it("is false when the browser has no storage API or the call fails", async () => {
    browserStorage(undefined);
    expect(await requestPersistentStorage()).toBe(false);
    browserStorage({
      persisted: async () => {
        throw new Error("blocked");
      },
      persist: async () => true,
    });
    expect(await requestPersistentStorage()).toBe(false);
  });
});

describe("newId", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses crypto.randomUUID when the browser has it", () => {
    expect(newId()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);
  });

  it("still gives different ids without crypto (old browsers)", () => {
    vi.stubGlobal("crypto", undefined);
    const ids = new Set(Array.from({ length: 50 }, () => newId()));
    expect(ids.size).toBe(50);
  });
});

describe("persist request at the start", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("persistRequestDone waits for the answer of the browser", async () => {
    let grant!: (v: boolean) => void;
    vi.stubGlobal("navigator", { storage: { persisted: async () => false, persist: () => new Promise<boolean>((r) => (grant = r)) } });
    const request = requestPersistentStorage();
    let done = false;
    void persistRequestDone().then(() => (done = true));
    await new Promise((r) => setTimeout(r, 10));
    expect(done).toBe(false); // the start page still waits
    grant(true);
    expect(await request).toBe(true);
    await new Promise((r) => setTimeout(r, 0));
    expect(done).toBe(true);
  });
});

describe("CSV import with example sentences", () => {
  it("adds new words and fills only fields that are still empty; the edit time stays", async () => {
    useDatabase(new VocabDB("t-import-fill"));
    const a = await addWord(mesa);
    const b = await addWord({ ...mesa, spanish: "silla", german: "Stuhl", exampleEs: "Ya tengo una frase." });
    const r = await importCsv(
      [{ ...mesa, spanish: "perro", german: "Hund" }],
      [
        { id: a.id, pair: { exampleEs: "La mesa es grande.", exampleDe: "Der Tisch ist groß." } },
        { id: b.id, pair: { exampleEs: "Otra frase.", exampleDe: "Ein anderer Satz." } }, // has a sentence: only the same one gets a translation
        { id: "gone", pair: { exampleEs: "x" } }, // deleted meanwhile
      ],
      777,
    );
    expect(r).toEqual({ added: 1, filled: 1 });
    const after = await db.words.get(a.id);
    expect(after).toMatchObject({ exampleEs: "La mesa es grande.", exampleDe: "Der Tisch ist groß." });
    expect(after?.updatedAt).toBeUndefined(); // a merge must not prefer this version because of the sentence
    expect((await db.words.get(b.id))?.exampleEs).toBe("Ya tengo una frase."); // never overwritten
    expect(await db.words.count()).toBe(3);
  });
});
