// Data model, as defined in spec.md ("Datenmodell").

export type WordType = "noun" | "verb" | "adjective" | "adverb" | "phrase" | "other";
export type Article = "el" | "la" | "los" | "las" | null;

export interface Word {
  id: string;
  spanish: string; // "mesa" (without article)
  german: string; // "Tisch; Schreibtisch" (several answers separated by ;)
  article: Article; // nouns only
  wordType: WordType;
  exampleEs?: string;
  exampleDe?: string;
  mnemonic?: string;
  tags: string[];
  createdAt: number;
  updatedAt?: number; // last edit, used when two devices merge their backups
  autoTenses?: Tense[]; // verbs: tenses the app already filled in (an emptied field stays empty)
}

export type Direction = "es-de" | "de-es";
export type CardState = "new" | "learning" | "review" | "suspended";

export interface Card {
  id: string;
  wordId: string;
  direction: Direction;
  state: CardState;
  box: number; // 0 = not learned yet, 1–6 = memory strength bucket (see boxForInterval)
  due: number; // timestamp when due
  lastReviewed?: number;
  lapses: number;
  reps: number;
  // FSRS memory state (since DB version 2). Missing on cards that were never answered.
  stability?: number; // days until recall chance drops to 90 %
  difficulty?: number; // 1 (easy) … 10 (hard)
}

export type Result = "correct" | "almost" | "wrong";

// ---------- conjugation (since DB version 3) ----------

export type Person = "yo" | "tu" | "el" | "nosotros" | "vosotros" | "ellos";
export type Tense = "presente" | "indefinido" | "imperfecto" | "futuro" | "perfecto";

export interface VerbForm {
  id: string;
  wordId: string; // a Word with wordType "verb"
  tense: Tense;
  person: Person;
  form: string; // "tengo"
  irregular: boolean; // only known for presente: differs from the regular form
  auto?: boolean; // filled in by the app and not changed by the user since
}

/** Learning state of one verb form. id = the VerbForm's id. Same scheduler as word cards. */
export type ConjCard = Omit<Card, "direction">;

export interface ReviewLog {
  id: string;
  cardId: string;
  timestamp: number;
  result: Result;
  userAnswer: string;
  responseTimeMs: number;
}

// ---------- test dates (since DB version 4) ----------

/** A test date. Until then the plan prepares the words with these tags. */
export interface ExamDate {
  id: string;
  date: string; // "YYYY-MM-DD"
  tags: string[]; // e.g. ["Unidad 3"]
}

export type StudyMode = "type" | "flip";

export interface Settings {
  newCardsPerDay: number;
  maxReviewsPerDay: number;
  dayStartsAtHour: number;
  fontSize: number;
  autoPlayAudio: boolean;
  speechRate: number;
  typoTolerance: number;
  requireArticle: boolean;
  // Small additions the spec asks for ("einstellbar"):
  studyMode: StudyMode; // only for German → Spanish. Spanish → German is always "flip" (LRS).
  accentShortcuts: boolean; // a' -> á, n~ -> ñ
  genderColors: boolean; // el = blue, la = red
  examSpacing: number; // before a test: gap = this share of the time left (0.1–0.3)
  conjTenses: Tense[]; // the app fills in these tenses for every verb
  syllableColors: boolean; // Spanish words in coloured syllables (LRS aid)
  voiceURI: string; // chosen Spanish voice; "" = the most natural one on this device
  realRecordings: boolean; // single words: recordings of native speakers from Wikimedia (needs internet the first time)
}

export const DEFAULT_SETTINGS: Settings = {
  newCardsPerDay: 10,
  maxReviewsPerDay: 100,
  dayStartsAtHour: 4,
  fontSize: 22,
  autoPlayAudio: true,
  speechRate: 0.85,
  typoTolerance: 1,
  requireArticle: true,
  studyMode: "type",
  accentShortcuts: true,
  genderColors: true,
  examSpacing: 0.2,
  conjTenses: ["presente"],
  syllableColors: true,
  voiceURI: "",
  realRecordings: true,
};

export const WORD_TYPE_LABELS: Record<WordType, string> = {
  noun: "Nomen",
  verb: "Verb",
  adjective: "Adjektiv",
  adverb: "Adverb",
  phrase: "Ausdruck",
  other: "Sonstiges",
};

export const FALSE_FRIEND_TAG = "false friend";

export function newId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
