// IndexedDB storage via Dexie. Everything is saved right away,
// so closing the app never loses progress.

import Dexie, { type Table } from "dexie";
import type { Card, ConjCard, ExamDate, Person, ReviewLog, Settings, Tense, VerbForm, Word } from "./lib/types";
import { DEFAULT_SETTINGS, newId } from "./lib/types";
import type { Scheduler } from "./lib/scheduler";
import { fsrsScheduler, migrateCards } from "./lib/scheduler";
import type { Result } from "./lib/types";
import { duplicateKey, fillableFields, type ExampleFields } from "./lib/csv";
import { PERSONS, regularPresente } from "./lib/conjugation";
import { conjugate } from "./lib/conjugator";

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
  verbForms!: Table<VerbForm, string>;
  conjCards!: Table<ConjCard, string>;
  exams!: Table<ExamDate, string>;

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
    // Version 3: conjugation. Two new, empty tables; existing data is not touched.
    const conj = { verbForms: "id, wordId", conjCards: "id, wordId, state, due" };
    this.version(3).stores({ ...stores, ...conj });
    // Version 4: test dates. One new, empty table; existing data is not touched.
    this.version(4).stores({ ...stores, ...conj, exams: "id" });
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
  // One transaction: two quick changes (e.g. tapping + twice) must not overwrite each other.
  await db.transaction("rw", db.settings, async () => {
    const current = await getSettings();
    await db.settings.put({ ...current, ...patch, id: "main" });
  });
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
  await db.transaction("rw", db.words, db.verbForms, async () => {
    const before = await db.words.get(id);
    await db.words.update(id, { ...input, updatedAt: now });
    if (!before || before.spanish === input.spanish) return;
    // A tense marked done while the old spelling could not be conjugated (data from an older version): fill it again.
    const marked = before.autoTenses ?? [];
    const kept = marked.filter((t) => conjugate(before.spanish, t));
    if (kept.length !== marked.length) await db.words.update(id, { autoTenses: kept });
    // Spelling corrected: forms the app filled in follow it (keeping their progress). Forms you changed stay.
    const filled = await db.verbForms.where("wordId").equals(id).filter((f) => !!f.auto).toArray();
    for (const f of filled) {
      const form = conjugate(input.spanish, f.tense)?.[f.person];
      if (form) await db.verbForms.update(f.id, { form, irregular: isIrregular(input.spanish, f.tense, f.person, form) });
    }
  });
}

/**
 * A word list (CSV): add the new words and fill empty example sentences of words you already have.
 * One transaction: on an error nothing changes. The rule is checked again on the word as it is now.
 * updatedAt stays: a filled sentence must not make this version beat an edit made on the other device
 * (the merge fills empty sentences from both devices instead).
 */
export async function importCsv(fresh: WordInput[], fills: { id: string; pair: ExampleFields }[], now = Date.now()): Promise<{ added: number; filled: number }> {
  return db.transaction("rw", db.words, db.cards, async () => {
    const added = await addWords(fresh, now);
    let filled = 0;
    for (const { id, pair } of fills) {
      const w = await db.words.get(id);
      const patch = w ? fillableFields(w, pair) : null;
      if (!patch) continue;
      await db.words.update(id, patch);
      filled++;
    }
    return { added, filled };
  });
}

/** Save the mnemonic ("Eselsbrücke") of a word, e.g. right after a wrong answer. */
export async function saveMnemonic(id: string, mnemonic: string, now = Date.now()): Promise<void> {
  await db.words.update(id, { mnemonic: mnemonic || undefined, updatedAt: now });
}

export async function deleteWord(id: string): Promise<void> {
  await db.transaction("rw", [db.words, db.cards, db.logs, db.verbForms, db.conjCards], async () => {
    const cardIds = await db.cards.where("wordId").equals(id).primaryKeys();
    const formIds = await db.verbForms.where("wordId").equals(id).primaryKeys(); // = conj card ids
    await db.logs.where("cardId").anyOf([...cardIds, ...formIds]).delete();
    await db.cards.bulkDelete(cardIds);
    await db.conjCards.bulkDelete(formIds);
    await db.verbForms.bulkDelete(formIds);
    await db.words.delete(id);
  });
}

/** Pause or resume a word: both cards, and the cards of its verb forms. */
export async function setSuspended(wordId: string, suspended: boolean): Promise<void> {
  await db.transaction("rw", db.cards, db.conjCards, async () => {
    for (const table of [db.cards, db.conjCards] as Table<ConjCard, string>[]) {
      const cards = await table.where("wordId").equals(wordId).toArray();
      for (const c of cards) {
        const state = suspended ? "suspended" : c.box === 0 ? "new" : "review";
        await table.update(c.id, { state });
      }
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

function answerLog(cardId: string, result: Result, userAnswer: string, responseTimeMs: number, timestamp: number): ReviewLog {
  return { id: newId(), cardId, timestamp, result, userAnswer, responseTimeMs };
}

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
  await db.transaction("rw", db.cards, db.logs, async () => {
    await db.cards.put(updated);
    await db.logs.add(answerLog(card.id, result, userAnswer, responseTimeMs, now));
  });
  return updated;
}

// ---------- conjugation ----------

/** Same as recordAnswer, for a verb form. */
export async function recordConjAnswer(
  card: ConjCard,
  result: Result,
  userAnswer: string,
  responseTimeMs: number,
  settings: Settings,
  now = Date.now(),
): Promise<ConjCard> {
  const updated = fsrsScheduler.schedule(card, result, now, settings);
  await db.transaction("rw", db.conjCards, db.logs, async () => {
    await db.conjCards.put(updated);
    await db.logs.add(answerLog(card.id, result, userAnswer, responseTimeMs, now));
  });
  return updated;
}

/**
 * Save the forms of one tense, as the user confirmed them.
 * New forms get a new card. An emptied field deletes the form, its card and its log.
 * A changed form keeps its card (the learning progress stays).
 */
export async function saveVerbForms(word: Word, tense: Tense, values: Partial<Record<Person, string>>, now = Date.now()): Promise<void> {
  await db.transaction("rw", [db.words, db.verbForms, db.conjCards, db.logs], async () => {
    // You decided about this tense: the app does not fill it in later (an emptied field stays empty).
    const marked = (await db.words.get(word.id))?.autoTenses ?? [];
    if (!marked.includes(tense)) await db.words.update(word.id, { autoTenses: [...marked, tense] });
    const existing = (await db.verbForms.where("wordId").equals(word.id).toArray()).filter((f) => f.tense === tense);
    for (const person of PERSONS) {
      const form = (values[person] ?? "").trim().replace(/\s+/g, " ");
      const old = existing.find((f) => f.person === person);
      if (!form) {
        if (old) {
          await db.logs.where("cardId").equals(old.id).delete();
          await db.conjCards.delete(old.id);
          await db.verbForms.delete(old.id);
        }
        continue;
      }
      const irregular = isIrregular(word.spanish, tense, person, form);
      if (old) {
        // Changed by you: the app no longer touches this form.
        await db.verbForms.put({ ...old, form, irregular, auto: old.auto && old.form === form });
      } else {
        const id = newId();
        await db.verbForms.add({ id, wordId: word.id, tense, person, form, irregular });
        await db.conjCards.add({ id, wordId: word.id, state: "new", box: 0, due: now, lapses: 0, reps: 0 });
      }
    }
  });
}

/** Only known for presente: the form differs from the plain regular one ("tengo" vs "teno"). */
function isIrregular(spanish: string, tense: Tense, person: Person, form: string): boolean {
  const regular = tense === "presente" ? regularPresente(spanish) : null;
  return regular ? regular[person] !== form.toLowerCase() : false;
}

/**
 * The app fills in the verb forms (spec.md "Konjugationsmodus"): every verb, every tense in `tenses`, once.
 * Existing forms are never touched. Afterwards the tense counts as done (word.autoTenses),
 * so a field you emptied stays empty. Paused words get paused verb-form cards.
 * Returns how many forms were added.
 */
export async function autoFillVerbForms(tenses: Tense[], now = Date.now()): Promise<number> {
  if (tenses.length === 0) return 0;
  return db.transaction("rw", [db.words, db.cards, db.verbForms, db.conjCards], async () => {
    const verbs = await db.words.filter((w) => w.wordType === "verb").toArray();
    let added = 0;
    for (const word of verbs) {
      const todo = tenses.filter((t) => !word.autoTenses?.includes(t));
      if (todo.length === 0) continue;
      const existing = await db.verbForms.where("wordId").equals(word.id).toArray();
      const paused = (await db.cards.where("wordId").equals(word.id).toArray()).some((c) => c.state === "suspended");
      const forms: VerbForm[] = [];
      const done: Tense[] = [];
      for (const tense of todo) {
        const conj = conjugate(word.spanish, tense);
        if (!conj) continue; // not a Spanish infinitive (e.g. "hay", or a typo): try again after a correction
        done.push(tense);
        for (const person of PERSONS) {
          if (existing.some((f) => f.tense === tense && f.person === person)) continue;
          const form = conj[person];
          forms.push({ id: newId(), wordId: word.id, tense, person, form, irregular: isIrregular(word.spanish, tense, person, form), auto: true });
        }
      }
      if (done.length === 0) continue;
      await db.verbForms.bulkAdd(forms);
      await db.conjCards.bulkAdd(forms.map((f): ConjCard => ({ id: f.id, wordId: word.id, state: paused ? "suspended" : "new", box: 0, due: now, lapses: 0, reps: 0 })));
      await db.words.update(word.id, { autoTenses: [...(word.autoTenses ?? []), ...done] });
      added += forms.length;
    }
    return added;
  });
}

/** autoFillVerbForms with the tenses from the settings. */
export async function fillVerbForms(now = Date.now()): Promise<number> {
  return autoFillVerbForms((await getSettings()).conjTenses, now);
}

/** fillVerbForms in the background (after saving words). A failure is logged; the next app start tries again. */
export function fillVerbFormsLater(): void {
  fillVerbForms().catch((e) => console.warn("Verbformen konnten nicht eingetragen werden:", e));
}

// ---------- test dates ----------

export async function saveExam(date: string, tags: string[]): Promise<ExamDate> {
  const exam: ExamDate = { id: newId(), date, tags };
  await db.exams.add(exam);
  return exam;
}

export async function deleteExam(id: string): Promise<void> {
  await db.exams.delete(id);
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
  verbForms: VerbForm[]; // since DB version 3; older backups have none
  conjCards: ConjCard[];
  exams: ExamDate[]; // since DB version 4
}

export async function exportAll(now = Date.now()): Promise<Backup> {
  const [words, cards, logs, settings, verbForms, conjCards, exams] = await Promise.all([
    db.words.toArray(),
    db.cards.toArray(),
    db.logs.toArray(),
    getSettings(),
    db.verbForms.toArray(),
    db.conjCards.toArray(),
    db.exams.toArray(),
  ]);
  return { app: "vokabeltrainer", version: 1, exportedAt: now, words, cards, logs, settings, verbForms, conjCards, exams };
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
    verbForms: Array.isArray(b.verbForms) ? b.verbForms : [],
    conjCards: Array.isArray(b.conjCards) ? b.conjCards : [],
    exams: Array.isArray(b.exams) ? b.exams : [],
  };
}

/** Replace all data with the backup. */
export async function importAll(backup: Backup): Promise<void> {
  const tables = [db.words, db.cards, db.logs, db.settings, db.verbForms, db.conjCards, db.exams];
  await db.transaction("rw", tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
    await db.words.bulkAdd(backup.words);
    await db.cards.bulkAdd(backup.cards);
    await db.logs.bulkAdd(backup.logs);
    await db.settings.put({ ...backup.settings, id: "main" });
    await db.verbForms.bulkAdd(backup.verbForms);
    await db.conjCards.bulkAdd(backup.conjCards);
    await db.exams.bulkAdd(backup.exams);
  });
}

export async function clearAll(): Promise<void> {
  const tables = [db.words, db.cards, db.logs, db.settings, db.meta, db.verbForms, db.conjCards, db.exams];
  await db.transaction("rw", tables, async () => {
    await Promise.all(tables.map((t) => t.clear()));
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
let persistRequest: Promise<boolean> = Promise.resolve(false);

/**
 * Ask the browser to keep our data (main.tsx, at the start).
 * persistRequestDone() lets the start page wait for the answer, so it does not warn too early.
 */
export function requestPersistentStorage(): Promise<boolean> {
  persistRequest = askPersistent();
  return persistRequest;
}

/** Resolves once the last request has an answer (never rejects). */
export function persistRequestDone(): Promise<unknown> {
  return persistRequest.catch(() => false);
}

async function askPersistent(): Promise<boolean> {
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
