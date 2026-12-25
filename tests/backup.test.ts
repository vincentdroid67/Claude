import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { VocabDB, useDatabase, addWord, recordAnswer, saveSettings, exportAll, clearAll, importAll, parseBackup, db, getSettings, saveVerbForms, saveExam } from "../src/db";
import { DEFAULT_SETTINGS } from "../src/lib/types";

describe("backup", () => {
  it("export, delete all, import -> all data restored identically", async () => {
    useDatabase(new VocabDB("test-backup"));
    await addWord({ spanish: "mesa", german: "Tisch", article: "la", wordType: "noun", tags: ["Lektion 3"], exampleEs: "La mesa es grande." });
    const tener = await addWord({ spanish: "tener", german: "haben", article: null, wordType: "verb", tags: [] });
    await saveVerbForms(tener, "presente", { yo: "tengo", tu: "tienes" });
    const card = (await db.cards.toArray())[0];
    await recordAnswer(card, "correct", "la mesa", 1200, DEFAULT_SETTINGS);
    await saveSettings({ fontSize: 26, studyMode: "flip", examSpacing: 0.1 });
    await saveExam("2027-01-20", ["Lektion 3"]);

    const before = await exportAll(1);
    const json = JSON.stringify(before);

    await clearAll();
    expect(await db.words.count()).toBe(0);
    expect((await getSettings()).fontSize).toBe(DEFAULT_SETTINGS.fontSize);

    await importAll(parseBackup(json));
    const after = await exportAll(1);
    const sort = <T extends { id: string }>(a: T[]) => [...a].sort((x, y) => x.id.localeCompare(y.id));
    expect(sort(after.words)).toEqual(sort(before.words));
    expect(sort(after.cards)).toEqual(sort(before.cards));
    expect(sort(after.logs)).toEqual(sort(before.logs));
    expect(after.settings).toEqual(before.settings);
    expect(sort(after.verbForms)).toEqual(sort(before.verbForms));
    expect(sort(after.conjCards)).toEqual(sort(before.conjCards));
    expect(after.verbForms.length).toBe(2);
    expect(after.exams).toEqual(before.exams);
    expect(after.exams.length).toBe(1);
    expect(after.words.length).toBe(2);
    expect(after.cards.length).toBe(4);
  });

  it("rejects files that are not a backup", () => {
    expect(() => parseBackup("{}")).toThrow();
    expect(() => parseBackup("not json")).toThrow();
  });

  it("a broken backup changes nothing (the import is one transaction)", async () => {
    useDatabase(new VocabDB("test-broken-import"));
    await addWord({ spanish: "mesa", german: "Tisch", article: "la", wordType: "noun", tags: [] });
    const good = await exportAll(1);
    // two cards with the same id: the second bulkAdd fails after the tables were cleared
    const broken = { ...good, cards: [good.cards[0], good.cards[0]] };
    await expect(importAll(broken)).rejects.toThrow();
    expect(await db.words.count()).toBe(1);
    expect(await db.cards.count()).toBe(2);
  });
});

describe("settings", () => {
  it("two quick changes are both saved", async () => {
    useDatabase(new VocabDB("test-settings-race"));
    await Promise.all([saveSettings({ fontSize: 30 }), saveSettings({ newCardsPerDay: 3 }), saveSettings({ studyMode: "type" })]);
    const s = await getSettings();
    expect([s.fontSize, s.newCardsPerDay, s.studyMode]).toEqual([30, 3, "type"]);
  });
});
