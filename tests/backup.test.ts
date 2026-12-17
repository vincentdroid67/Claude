import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { VocabDB, useDatabase, addWord, recordAnswer, saveSettings, exportAll, clearAll, importAll, parseBackup, db, getSettings } from "../src/db";
import { DEFAULT_SETTINGS } from "../src/lib/types";

describe("backup", () => {
  it("export, delete all, import -> all data restored identically", async () => {
    useDatabase(new VocabDB("test-backup"));
    await addWord({ spanish: "mesa", german: "Tisch", article: "la", wordType: "noun", tags: ["Lektion 3"], exampleEs: "La mesa es grande." });
    await addWord({ spanish: "tener", german: "haben", article: null, wordType: "verb", tags: [] });
    const card = (await db.cards.toArray())[0];
    await recordAnswer(card, "correct", false, "la mesa", 1200, DEFAULT_SETTINGS);
    await saveSettings({ fontSize: 26, darkMode: true });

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
    expect(after.words.length).toBe(2);
    expect(after.cards.length).toBe(4);
  });

  it("rejects files that are not a backup", () => {
    expect(() => parseBackup("{}")).toThrow();
    expect(() => parseBackup("not json")).toThrow();
  });
});
