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
