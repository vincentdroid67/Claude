// Merge two backups, e.g. iPhone + iPad (spec.md "Sync"). Pure function.
// No account, no server: the backup file travels by AirDrop.

import type { Backup } from "../db";
import type { Tense } from "./types";
import { duplicateKey } from "./csv";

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
 * - words: the newer edit wins.
 * - a word added on both devices (same Spanish, other id) is kept once, under the local id.
 *   Its cards, verb forms and logs from the other device move over to the local word.
 * - cards and verb-form cards: the one answered last wins (it has the newest learning state).
 * - review logs: all of them.
 * - verb forms: the same verb + tense + person is kept once (local text wins, the learning state is merged).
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
  for (const f of incoming.verbForms.map((f) => ({ ...f, wordId: wordId(f.wordId) }))) {
    const mine = localFormIds.has(f.id) ? undefined : localFormByKey.get(formKey(f));
    if (mine) cardMap.set(f.id, mine);
    else incomingForms.push(f);
  }
  const incomingConj = incoming.conjCards.map((c) => ({ ...c, id: cardMap.get(c.id) ?? c.id, wordId: wordId(c.wordId) }));
  const knownCards = new Set([...local.cards, ...incomingCards, ...local.conjCards, ...incomingConj].map((c) => c.id));
  const incomingLogs = incoming.logs
    .map((l) => (cardMap.has(l.cardId) ? { ...l, cardId: cardMap.get(l.cardId)! } : l))
    .filter((l) => knownCards.has(l.cardId));

  const later = <T extends { lastReviewed?: number }>(a: T, b: T) => (reviewed(b) > reviewed(a) ? b : a);
  // Tenses the app already filled in, from both devices (so an emptied field stays empty after the merge).
  const filledTenses = new Map<string, Tense[]>();
  for (const w of [...local.words, ...incoming.words]) {
    const id = wordId(w.id);
    filledTenses.set(id, [...new Set([...(filledTenses.get(id) ?? []), ...(w.autoTenses ?? [])])]);
  }
  const words = unite(
    local.words,
    incoming.words.filter((w) => !wordMap.has(w.id)),
    (a, b) => (edited(b) > edited(a) ? b : a),
  ).map((w) => (filledTenses.get(w.id)?.length ? { ...w, autoTenses: filledTenses.get(w.id) } : w));
  return {
    ...local,
    words,
    cards: unite(local.cards, incomingCards, later),
    logs: unite(local.logs, incomingLogs),
    verbForms: unite(local.verbForms, incomingForms),
    conjCards: unite(local.conjCards, incomingConj, later),
    exams: unite(local.exams, incoming.exams),
  };
}
