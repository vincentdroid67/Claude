// Gap sentences ("Lückensätze", spec.md "Üben"). Pure functions, no database.
// The example sentence of a word gets a gap where the word stands, also as plural or as a verb form:
// "La mesa es grande." → "La ___ es grande." (mesa), "Tengo dos hermanos." → "___ dos hermanos." (Tengo).

import { conjugate } from "./conjugator";
import { TENSES } from "./conjugation";
import { activeWords, wordsWithTags } from "./practice";
import type { Card, Word } from "./types";

export interface Gap {
  before: string;
  answer: string; // exactly as in the sentence, e.g. "Tengo"
  after: string;
}

/** Forms of the word that may stand in a sentence, longest first ("he hablado" before "hablado"). */
function forms(word: Word): string[] {
  const base = word.spanish.trim().toLowerCase();
  const out = new Set([base]);
  if (word.wordType === "verb") {
    for (const tense of TENSES) for (const f of Object.values(conjugate(base, tense) ?? {})) out.add(f);
  } else {
    out.add(`${base}s`);
    out.add(`${base}es`);
    // canción → canciones, alemán → alemanes: the accent goes away in the plural
    const unaccented = base.replace(/[áéíóú](?=[ns]$)/, (v) => "aeiou"["áéíóú".indexOf(v)]);
    if (unaccented !== base) out.add(`${unaccented}es`);
    if (base.endsWith("o")) for (const end of ["a", "os", "as"]) out.add(base.slice(0, -1) + end); // the other gender
    if (base.endsWith("z")) out.add(`${base.slice(0, -1)}ces`); // lápiz → lápices
  }
  return [...out].filter(Boolean).sort((a, b) => b.length - a.length);
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The gap for this word, or null if it has no example sentence or the word is not found in it. */
export function makeGap(word: Word): Gap | null {
  const sentence = word.exampleEs?.trim();
  if (!sentence) return null;
  const lower = sentence.toLowerCase(); // same length: positions stay the same
  for (const f of forms(word)) {
    const m = new RegExp(`(?<!\\p{L})${escapeRegExp(f)}(?!\\p{L})`, "u").exec(lower);
    if (m) {
      const end = m.index + f.length;
      return { before: sentence.slice(0, m.index), answer: sentence.slice(m.index, end), after: sentence.slice(end) };
    }
  }
  return null;
}

export const GAPS_PER_ROUND = 20;

/** A short round: words of the chosen tags (all words if none), only those with a gap, shuffled. Paused words stay out. */
export function buildGapRound(
  words: Word[],
  cards: Card[],
  tags: string[],
  random: () => number = Math.random,
  max = GAPS_PER_ROUND,
): { word: Word; gap: Gap }[] {
  const pool = tags.length ? wordsWithTags(words, cards, tags) : activeWords(words, cards);
  const round = pool.flatMap((word) => {
    const gap = makeGap(word);
    return gap ? [{ word, gap }] : [];
  });
  for (let i = round.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [round[i], round[j]] = [round[j], round[i]];
  }
  return round.slice(0, max);
}
