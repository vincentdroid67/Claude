// Merge two backups, e.g. iPhone + iPad (spec.md "Sync"). Pure function.
// No account, no server: the backup file travels by AirDrop.

import type { Backup } from "../db";
import type { Tense } from "./types";
import { duplicateKey, fillableFields } from "./csv";

const edited = (w: { createdAt: number; updatedAt?: number }) => w.updatedAt ?? w.createdAt;
const reviewed = (c: { lastReviewed?: number }) => c.lastReviewed ?? -1;

/** Union by id. When both have an item, `pick` decides (local wins a tie). */
function unite<T extends { id: string }>(local: T[], incoming: T[], pick: (a: T, b: T) => T = (a) => a): T[] {
  const byId = new Map(local.map((x) => [x.id, x]));
  for (const x of incoming) {
    const mine = byId.get(x.id);
    byId.set(x.id, mine ? pick(mine, x) : x);
  }
  return [...byId.values()];
}

/**
 * Everything from both devices, nothing lost:
 * - words: the newer edit wins; an empty example sentence is filled from the other version.
 * - a word added on both devices (same Spanish, other id) is kept once, under the local id.
 *   Its cards, verb forms and logs from the other device move over to the local word.
 * - cards and verb-form cards: the one answered last wins (it has the newest learning state).
 * - review logs: all of them.
 * - verb forms: the same verb + tense + person is kept once; the learning state is merged.
 *   Text: one you typed beats one the app filled in; both from the app: the newer verb spelling wins; else local.
 * - test dates: from both devices.
 * - settings: stay as they are on this device.
 * Limit: something deleted on one device comes back if the other device still has it.
 */
export function mergeBackups(local: Backup, incoming: Backup): Backup {
  // Same Spanish word under another id: the incoming word becomes the local one.
  const localIds = new Set(local.words.map((w) => w.id));
  const localByKey = new Map(local.words.map((w) => [duplicateKey(w.spanish), w.id]));
  const wordMap = new Map<string, string>();
  for (const w of incoming.words) {
    const mine = localByKey.get(duplicateKey(w.spanish));
    if (mine && !localIds.has(w.id)) wordMap.set(w.id, mine);
  }
  const wordId = (id: string) => wordMap.get(id) ?? id;

  // Cards of a moved word take the id of the local card with the same direction.
  // cardMap: incoming card id -> local card id (word cards and verb-form cards; ids are random, so no clash).
  const cardMap = new Map<string, string>();
  const localCardIds = new Map(local.cards.map((c) => [`${c.wordId}|${c.direction}`, c.id]));
  const incomingCards = incoming.cards.map((c) => {
    if (!wordMap.has(c.wordId)) return c;
    const moved = { ...c, wordId: wordId(c.wordId) };
    const id = localCardIds.get(`${moved.wordId}|${c.direction}`);
    if (id) cardMap.set(c.id, id);
    return { ...moved, id: id ?? c.id };
  });

  // Verb forms: the same verb + tense + person keeps the local form (and its card id).
  const formKey = (f: Backup["verbForms"][number]) => `${f.wordId}|${f.tense}|${f.person}`;
  const localFormIds = new Set(local.verbForms.map((f) => f.id));
  const localFormByKey = new Map(local.verbForms.map((f) => [formKey(f), f.id]));
  const incomingForms: Backup["verbForms"] = [];
  const otherVersion = new Map<string, Backup["verbForms"][number]>(); // local form id -> the other device's form
  for (const f of incoming.verbForms.map((f) => ({ ...f, wordId: wordId(f.wordId) }))) {
    const mine = localFormIds.has(f.id) ? f.id : localFormByKey.get(formKey(f));
    if (!mine) {
      incomingForms.push(f);
      continue;
    }
    if (mine !== f.id) cardMap.set(f.id, mine);
    otherVersion.set(mine, f);
  }
  // Which text of a form wins: one you typed beats one the app filled in.
  // Both from the app: the device whose verb spelling is newer (a corrected verb has corrected forms).
  const localWords = new Map(local.words.map((w) => [w.id, w]));
  const incomingWordNewer = new Set(incoming.words.filter((w) => localWords.has(w.id) && edited(w) > edited(localWords.get(w.id)!)).map((w) => w.id));
  const formText = (mine: Backup["verbForms"][number]) => {
    const other = otherVersion.get(mine.id);
    if (!other || !mine.auto || (other.auto && !incomingWordNewer.has(mine.wordId))) return mine;
    return { ...mine, form: other.form, irregular: other.irregular, auto: other.auto };
  };
  const incomingConj = incoming.conjCards.map((c) => ({ ...c, id: cardMap.get(c.id) ?? c.id, wordId: wordId(c.wordId) }));
  const knownCards = new Set([...local.cards, ...incomingCards, ...local.conjCards, ...incomingConj].map((c) => c.id));
  const incomingLogs = incoming.logs
    .map((l) => (cardMap.has(l.cardId) ? { ...l, cardId: cardMap.get(l.cardId)! } : l))
    .filter((l) => knownCards.has(l.cardId));

  const later = <T extends { lastReviewed?: number }>(a: T, b: T) => (reviewed(b) > reviewed(a) ? b : a);
  // Tenses already filled in or decided, from both devices. (A form deleted on one device still comes back
  // if the other device has it: the general limit of merging.)
  const filledTenses = new Map<string, Tense[]>();
  for (const w of [...local.words, ...incoming.words]) {
    const id = wordId(w.id);
    filledTenses.set(id, [...new Set([...(filledTenses.get(id) ?? []), ...(w.autoTenses ?? [])])]);
  }
  // All versions of a word (also the one moved over from the other device), for empty example sentences.
  const versions = new Map<string, Backup["words"]>();
  for (const w of [...local.words, ...incoming.words]) versions.set(wordId(w.id), [...(versions.get(wordId(w.id)) ?? []), w]);
  const withSentences = (w: Backup["words"][number]) => {
    let out = w;
    for (const v of versions.get(w.id) ?? []) {
      const fill = fillableFields(out, v); // only empty fields, the pair stays a pair
      if (fill) out = { ...out, ...fill };
    }
    return out;
  };
  const words = unite(
    local.words,
    incoming.words.filter((w) => !wordMap.has(w.id)),
    (a, b) => (edited(b) > edited(a) ? b : a),
  )
    .map(withSentences)
    .map((w) => (filledTenses.get(w.id)?.length ? { ...w, autoTenses: filledTenses.get(w.id) } : w));
  return {
    ...local,
    words,
    cards: unite(local.cards, incomingCards, later),
    logs: unite(local.logs, incomingLogs),
    verbForms: [...local.verbForms.map(formText), ...incomingForms],
    conjCards: unite(local.conjCards, incomingConj, later),
    exams: unite(local.exams, incoming.exams),
  };
}
