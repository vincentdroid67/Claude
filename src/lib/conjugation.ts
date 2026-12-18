// Conjugation (spec.md "Konjugationsmodus"). Pure functions, no database.

import type { ConjCard, Person, Tense, VerbForm } from "./types";

export const PERSONS: Person[] = ["yo", "tu", "el", "nosotros", "vosotros", "ellos"];

export const PERSON_LABELS: Record<Person, string> = {
  yo: "yo",
  tu: "tú",
  el: "él / ella",
  nosotros: "nosotros",
  vosotros: "vosotros",
  ellos: "ellos / ellas",
};

export const TENSES: Tense[] = ["presente", "indefinido", "imperfecto", "futuro", "perfecto"];

export const TENSE_LABELS: Record<Tense, string> = {
  presente: "Presente",
  indefinido: "Indefinido",
  imperfecto: "Imperfecto",
  futuro: "Futuro",
  perfecto: "Perfecto",
};

const ENDINGS = {
  ar: ["o", "as", "a", "amos", "áis", "an"],
  er: ["o", "es", "e", "emos", "éis", "en"],
  ir: ["o", "es", "e", "imos", "ís", "en"],
};

const REFLEXIVE = ["me", "te", "se", "nos", "os", "se"];

/**
 * Regular present tense of an -ar / -er / -ir verb, e.g. "hablar" -> hablo, hablas, ...
 * Reflexive verbs ("ducharse") get me / te / se / nos / os / se.
 * Returns null if the word is no simple infinitive (e.g. "ir", "tener que").
 * Irregular verbs (tener, querer, ...) come out wrong: the user checks every form (spec).
 */
export function regularPresente(infinitive: string): Record<Person, string> | null {
  let base = infinitive.trim().toLowerCase();
  const reflexive = /(ar|er|ir)se$/.test(base);
  if (reflexive) base = base.slice(0, -2);
  const m = /^([a-zñáéíóúü]+)(ar|er|ir)$/.exec(base);
  if (!m) return null;
  const stem = m[1];
  const ending = m[2] as keyof typeof ENDINGS;
  const forms = PERSONS.map((_, i) => {
    let form = stem + ENDINGS[ending][i];
    // Spelling rule: g -> j before o (escoger -> escojo, dirigir -> dirijo).
    if (i === 0 && ending !== "ar" && stem.endsWith("g")) form = stem.slice(0, -1) + "jo";
    return reflexive ? `${REFLEXIVE[i]} ${form}` : form;
  });
  return Object.fromEntries(PERSONS.map((p, i) => [p, forms[i]])) as Record<Person, string>;
}

/** New forms per session: two verbs with six forms each. */
export const NEW_FORMS_PER_SESSION = 12;

export interface ConjPlan {
  reviews: ConjCard[];
  fresh: ConjCard[]; // learning first, then new forms
}

/** What to practise now: due forms, forms still in learning, and some new ones (verb by verb, yo to ellos). */
export function planConj(cards: ConjCard[], forms: VerbForm[], now: number, newLimit = NEW_FORMS_PER_SESSION): ConjPlan {
  const formById = new Map(forms.map((f) => [f.id, f]));
  const order = (c: ConjCard) => {
    const f = formById.get(c.id);
    return f ? TENSES.indexOf(f.tense) * PERSONS.length + PERSONS.indexOf(f.person) : 0;
  };
  const reviews = cards.filter((c) => c.state === "review" && c.due <= now).sort((a, b) => a.due - b.due);
  const learning = cards.filter((c) => c.state === "learning");
  const newCards = cards
    .filter((c) => c.state === "new" && formById.has(c.id))
    .sort((a, b) => a.wordId.localeCompare(b.wordId) || order(a) - order(b))
    .slice(0, newLimit);
  return { reviews, fresh: [...learning, ...newCards] };
}
