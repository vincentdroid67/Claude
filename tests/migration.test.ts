import "fake-indexeddb/auto";
import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { VocabDB, parseBackup } from "../src/db";
import type { Card, ReviewLog, Word } from "../src/lib/types";

const DAY = 24 * 3600 * 1000;
const t0 = new Date(2026, 11, 10, 12).getTime();

const word: Word = { id: "w", spanish: "mesa", german: "Tisch", article: "la", wordType: "noun", tags: [], createdAt: t0 };
const learned: Card = { id: "a", wordId: "w", direction: "es-de", state: "review", box: 2, due: t0 + 3 * DAY, lastReviewed: t0 + DAY, lapses: 0, reps: 2 };
const fresh: Card = { id: "b", wordId: "w", direction: "de-es", state: "new", box: 0, due: t0, lapses: 0, reps: 0 };
const logs: ReviewLog[] = [
  { id: "l1", cardId: "a", timestamp: t0, result: "correct", userAnswer: "", responseTimeMs: 900 },
  { id: "l2", cardId: "a", timestamp: t0 + DAY, result: "correct", userAnswer: "", responseTimeMs: 800 },
];

/** A database exactly like version 1 of the app (before FSRS). */
async function createV1(name: string) {
  const v1 = new Dexie(name);
  v1.version(1).stores({
    words: "id, spanish, createdAt, *tags",
    cards: "id, wordId, state, due, box",
    logs: "id, cardId, timestamp",
    settings: "id",
    meta: "key",
  });
  await v1.table("words").add(word);
  await v1.table("cards").bulkAdd([learned, fresh]);
  await v1.table("logs").bulkAdd(logs);
  await v1.table("settings").put({ id: "main", fontSize: 26, darkMode: true });
  await v1.table("meta").put({ key: "lastBackupAt", value: t0 });
  v1.close();
}

describe("database upgrade 1 -> 2 (Leitner -> FSRS)", () => {
  it("keeps every word, card, log and setting, and adds FSRS memory data", async () => {
    await createV1("test-migration");
    const db = new VocabDB("test-migration");
    await db.open();
    expect(db.verno).toBe(4);

    expect(await db.words.toArray()).toEqual([word]);
    expect(await db.logs.count()).toBe(2);
    expect((await db.settings.get("main"))?.fontSize).toBe(26);
    expect((await db.meta.get("lastBackupAt"))?.value).toBe(t0);

    const a = (await db.cards.get("a"))!;
    expect(a).toMatchObject({ state: "review", box: 2, due: learned.due, reps: 2, lapses: 0, lastReviewed: learned.lastReviewed });
    expect(a.stability).toBeGreaterThan(0);
    expect(a.difficulty).toBeGreaterThanOrEqual(1);

    expect(await db.cards.get("b")).toEqual(fresh); // new cards stay untouched
    db.close();
  });

  it("old backup files get the same migration on import", () => {
    const backup = parseBackup(JSON.stringify({ app: "vokabeltrainer", version: 1, exportedAt: t0, words: [word], cards: [learned, fresh], logs, settings: {} }));
    expect(backup.cards[0].stability).toBeGreaterThan(0);
    expect(backup.cards[0].due).toBe(learned.due);
    expect(backup.cards[1]).toEqual(fresh);
    expect(backup.verbForms).toEqual([]);
    expect(backup.conjCards).toEqual([]);
    expect(backup.exams).toEqual([]);
  });
});

describe("database upgrade 2 -> 4 (conjugation, test dates)", () => {
  it("keeps all data and adds empty tables for verb forms and test dates", async () => {
    // A database exactly like version 2 (FSRS, no conjugation yet).
    const stores = { words: "id, spanish, createdAt, *tags", cards: "id, wordId, state, due, box", logs: "id, cardId, timestamp", settings: "id", meta: "key" };
    const old = new Dexie("test-migration-3");
    old.version(2).stores(stores);
    const migrated: Card = { ...learned, stability: 3.2, difficulty: 5 };
    await old.table("words").add(word);
    await old.table("cards").bulkAdd([migrated, fresh]);
    await old.table("logs").bulkAdd(logs);
    await old.table("settings").put({ id: "main", fontSize: 26 });
    old.close();

    const db = new VocabDB("test-migration-3");
    await db.open();
    expect(db.verno).toBe(4);
    expect(await db.words.toArray()).toEqual([word]);
    expect(await db.cards.get("a")).toEqual(migrated); // not replayed again
    expect(await db.cards.get("b")).toEqual(fresh);
    expect(await db.logs.count()).toBe(2);
    expect((await db.settings.get("main"))?.fontSize).toBe(26);
    expect(await db.verbForms.count()).toBe(0);
    expect(await db.conjCards.count()).toBe(0);
    expect(await db.exams.count()).toBe(0);
    db.close();
  });

  it("3 -> 4 keeps the verb forms and their cards", async () => {
    const stores = {
      words: "id, spanish, createdAt, *tags",
      cards: "id, wordId, state, due, box",
      logs: "id, cardId, timestamp",
      settings: "id",
      meta: "key",
      verbForms: "id, wordId",
      conjCards: "id, wordId, state, due",
    };
    const old = new Dexie("test-migration-4");
    old.version(3).stores(stores);
    const form = { id: "f", wordId: "w", tense: "presente", person: "yo", form: "tengo", irregular: true };
    const conj = { id: "f", wordId: "w", state: "review", box: 2, due: t0, lapses: 0, reps: 2, stability: 3, difficulty: 5 };
    await old.table("words").add(word);
    await old.table("verbForms").add(form);
    await old.table("conjCards").add(conj);
    old.close();

    const db = new VocabDB("test-migration-4");
    await db.open();
    expect(db.verno).toBe(4);
    expect(await db.words.toArray()).toEqual([word]);
    expect(await db.verbForms.toArray()).toEqual([form]);
    expect(await db.conjCards.toArray()).toEqual([conj]);
    expect(await db.exams.count()).toBe(0);
    db.close();
  });
});
