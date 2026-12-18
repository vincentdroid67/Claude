// Merge two backups, e.g. iPhone + iPad (spec.md "Sync"). Pure function.
// No account, no server: the backup file travels by AirDrop.

import type { Backup } from "../db";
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
 * - words: the newer edit wins. A word added on both devices (same Spanish, other id) is kept once (the local one).
 * - cards and verb-form cards: the one answered last wins (it has the newest learning state).
 * - review logs: all of them.
 * - verb forms: local wins; the same verb + tense + person from the other device is kept once.
 * - test dates: from both devices.
 * - settings: stay as they are on this device.
 * Limit: something deleted on one device comes back if the other device still has it.
 */
export function mergeBackups(local: Backup, incoming: Backup): Backup {
  const localIds = new Set(local.words.map((w) => w.id));
  const localKeys = new Set(local.words.map((w) => duplicateKey(w.spanish)));
  const skippedWords = new Set(incoming.words.filter((w) => !localIds.has(w.id) && localKeys.has(duplicateKey(w.spanish))).map((w) => w.id));
  const keep = <T extends { wordId: string }>(items: T[]) => items.filter((x) => !skippedWords.has(x.wordId));

  const formKey = (f: Backup["verbForms"][number]) => `${f.wordId}|${f.tense}|${f.person}`;
  const localFormIds = new Set(local.verbForms.map((f) => f.id));
  const localFormKeys = new Set(local.verbForms.map(formKey));
  const skippedForms = new Set(incoming.verbForms.filter((f) => !localFormIds.has(f.id) && localFormKeys.has(formKey(f))).map((f) => f.id));

  const incomingCards = keep(incoming.cards);
  const incomingConj = keep(incoming.conjCards).filter((c) => !skippedForms.has(c.id));
  const knownCards = new Set([...local.cards, ...incomingCards, ...local.conjCards, ...incomingConj].map((c) => c.id));

  return {
    ...local,
    words: unite(
      local.words,
      incoming.words.filter((w) => !skippedWords.has(w.id)),
      (a, b) => (edited(b) > edited(a) ? b : a),
    ),
    cards: unite(local.cards, incomingCards, (a, b) => (reviewed(b) > reviewed(a) ? b : a)),
    logs: unite(local.logs, incoming.logs.filter((l) => knownCards.has(l.cardId))),
    verbForms: unite(local.verbForms, keep(incoming.verbForms).filter((f) => !skippedForms.has(f.id))),
    conjCards: unite(local.conjCards, incomingConj, (a, b) => (reviewed(b) > reviewed(a) ? b : a)),
    exams: unite(local.exams, incoming.exams),
  };
}
