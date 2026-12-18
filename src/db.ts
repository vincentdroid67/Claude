// IndexedDB storage via Dexie. Everything is saved right away,
// so closing the app never loses progress.

import Dexie, { type Table } from "dexie";
import type { Card, ReviewLog, Settings, Word } from "./lib/types";
import { DEFAULT_SETTINGS, newId } from "./lib/types";
import type { Scheduler } from "./lib/scheduler";
import { fsrsScheduler, migrateCards } from "./lib/scheduler";
import type { Result } from "./lib/types";
import { duplicateKey } from "./lib/csv";

interface SettingsRow extends Settings {
  id: "main";
}

interface MetaRow {
  key: string;
  value: unknown;
}

export class VocabDB extends Dexie {
  words!: Table<Word, string>;
  cards!: Table<Card, string>;
  logs!: Table<ReviewLog, string>;
  settings!: Table<SettingsRow, string>;
  meta!: Table<MetaRow, string>;

  constructor(name = "vokabeltrainer") {
    super(name);
    const stores = {
      words: "id, spanish, createdAt, *tags",
      cards: "id, wordId, state, due, box",
      logs: "id, cardId, timestamp",
      settings: "id",
      meta: "key",
    };
    this.version(1).stores(stores);
    // Version 2: Leitner -> FSRS. Same tables; every learned card gets
    // stability + difficulty from its review history. Nothing is deleted.
    this.version(2)
      .stores(stores)
      .upgrade(async (tx) => {
        const settings = (await tx.table("settings").get("main")) as Partial<Settings> | undefined;
        const hour = settings?.dayStartsAtHour ?? DEFAULT_SETTINGS.dayStartsAtHour;
        const cards = (await tx.table("cards").toArray()) as Card[];
        const logs = (await tx.table("logs").toArray()) as ReviewLog[];
        await tx.table("cards").bulkPut(migrateCards(cards, logs, hour));
      });
  }
}

export let db = new VocabDB();

/** For tests: use a separate database. */
export function useDatabase(instance: VocabDB) {
  db = instance;
}

// ---------- settings ----------

export async function getSettings(): Promise<Settings> {
  const row = await db.settings.get("main");
  if (!row) return { ...DEFAULT_SETTINGS };
  const { id: _id, ...rest } = row;
  return { ...DEFAULT_SETTINGS, ...rest };
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const current = await getSettings();
  await db.settings.put({ ...current, ...patch, id: "main" });
}

// ---------- words ----------

export type WordInput = Omit<Word, "id" | "createdAt">;

function newCardsFor(wordId: string, now: number): Card[] {
  return (["es-de", "de-es"] as const).map((direction) => ({
    id: newId(),
    wordId,
    direction,
    state: "new",
    box: 0,
    due: now,
    lapses: 0,
    reps: 0,
  }));
}

/** Saving a word automatically creates two cards (es-de and de-es). */
export async function addWord(input: WordInput, now = Date.now()): Promise<Word> {
  const word: Word = { ...input, id: newId(), createdAt: now };
  await db.transaction("rw", db.words, db.cards, async () => {
    await db.words.add(word);
    await db.cards.bulkAdd(newCardsFor(word.id, now));
  });
  return word;
}

export async function addWords(inputs: WordInput[], now = Date.now()): Promise<number> {
  const words: Word[] = inputs.map((w, i) => ({ ...w, id: newId(), createdAt: now + i }));
  await db.transaction("rw", db.words, db.cards, async () => {
    await db.words.bulkAdd(words);
    await db.cards.bulkAdd(words.flatMap((w) => newCardsFor(w.id, w.createdAt)));
  });
  return words.length;
}

export async function updateWord(id: string, input: WordInput, now = Date.now()): Promise<void> {
  await db.words.update(id, { ...input, updatedAt: now });
}

/** Save the mnemonic ("Eselsbrücke") of a word, e.g. right after a wrong answer. */
export async function saveMnemonic(id: string, mnemonic: string, now = Date.now()): Promise<void> {
  await db.words.update(id, { mnemonic: mnemonic || undefined, updatedAt: now });
}

export async function deleteWord(id: string): Promise<void> {
  await db.transaction("rw", db.words, db.cards, db.logs, async () => {
    const cards = await db.cards.where("wordId").equals(id).toArray();
    const cardIds = cards.map((c) => c.id);
    await db.logs.where("cardId").anyOf(cardIds).delete();
    await db.cards.bulkDelete(cardIds);
    await db.words.delete(id);
  });
}

/** Pause or resume both cards of a word. */
export async function setSuspended(wordId: string, suspended: boolean): Promise<void> {
  await db.transaction("rw", db.cards, async () => {
    const cards = await db.cards.where("wordId").equals(wordId).toArray();
    for (const c of cards) {
      const state = suspended ? "suspended" : c.box === 0 ? "new" : "review";
      await db.cards.update(c.id, { state });
    }
  });
}

export async function findDuplicate(spanish: string, exceptId?: string): Promise<Word | undefined> {
  const key = duplicateKey(spanish);
  if (!key) return undefined;
  const all = await db.words.toArray();
  return all.find((w) => w.id !== exceptId && duplicateKey(w.spanish) === key);
}

// ---------- learning ----------

/** Save one answer: new card state + review log, in one transaction. */
export async function recordAnswer(
  card: Card,
  result: Result,
  userAnswer: string,
  responseTimeMs: number,
  settings: Settings,
  now = Date.now(),
  scheduler: Scheduler = fsrsScheduler,
): Promise<Card> {
  const updated = scheduler.schedule(card, result, now, settings);
  const log: ReviewLog = {
    id: newId(),
    cardId: card.id,
    timestamp: now,
    result,
    userAnswer,
    responseTimeMs,
  };
  await db.transaction("rw", db.cards, db.logs, async () => {
    await db.cards.put(updated);
    await db.logs.add(log);
  });
  return updated;
}

// ---------- backup ----------

export interface Backup {
  app: "vokabeltrainer";
  version: 1;
  exportedAt: number;
  words: Word[];
  cards: Card[];
  logs: ReviewLog[];
  settings: Settings;
}

export async function exportAll(now = Date.now()): Promise<Backup> {
  const [words, cards, logs, settings] = await Promise.all([
    db.words.toArray(),
    db.cards.toArray(),
    db.logs.toArray(),
    getSettings(),
  ]);
  return { app: "vokabeltrainer", version: 1, exportedAt: now, words, cards, logs, settings };
}

export function parseBackup(text: string): Backup {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Keine gültige JSON-Datei.");
  }
  const b = data as Partial<Backup>;
  if (b?.app !== "vokabeltrainer" || !Array.isArray(b.words) || !Array.isArray(b.cards) || !Array.isArray(b.logs)) {
    throw new Error("Das ist kein Backup dieser App.");
  }
  const settings = { ...DEFAULT_SETTINGS, ...(b.settings ?? {}) };
  return {
    app: "vokabeltrainer",
    version: 1,
    exportedAt: b.exportedAt ?? 0,
    words: b.words,
    // Old backups (Leitner) get FSRS memory data, like the database upgrade.
    cards: migrateCards(b.cards, b.logs, settings.dayStartsAtHour),
    logs: b.logs,
    settings,
  };
}

/** Replace all data with the backup. */
export async function importAll(backup: Backup): Promise<void> {
  await db.transaction("rw", [db.words, db.cards, db.logs, db.settings], async () => {
    await Promise.all([db.words.clear(), db.cards.clear(), db.logs.clear(), db.settings.clear()]);
    await db.words.bulkAdd(backup.words);
    await db.cards.bulkAdd(backup.cards);
    await db.logs.bulkAdd(backup.logs);
    await db.settings.put({ ...backup.settings, id: "main" });
  });
}

export async function clearAll(): Promise<void> {
  await db.transaction("rw", [db.words, db.cards, db.logs, db.settings, db.meta], async () => {
    await Promise.all([db.words.clear(), db.cards.clear(), db.logs.clear(), db.settings.clear(), db.meta.clear()]);
  });
}

// ---------- meta ----------

export async function getLastBackupAt(): Promise<number | null> {
  const row = await db.meta.get("lastBackupAt");
  return typeof row?.value === "number" ? row.value : null;
}

export async function setLastBackupAt(ts: number): Promise<void> {
  await db.meta.put({ key: "lastBackupAt", value: ts });
}

/** Ask the browser not to delete our data (important on iPhone/iPad). */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch {
    // not supported
  }
  return false;
}
