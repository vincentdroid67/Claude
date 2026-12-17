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
}

export type Direction = "es-de" | "de-es";
export type CardState = "new" | "learning" | "review" | "suspended";

export interface Card {
  id: string;
  wordId: string;
  direction: Direction;
  state: CardState;
  box: number; // Leitner box 0–6 (0 = new)
  due: number; // timestamp when due
  lastReviewed?: number;
  lapses: number;
  reps: number;
}

export type Result = "correct" | "almost" | "wrong";

export interface ReviewLog {
  id: string;
  cardId: string;
  timestamp: number;
  result: Result;
  userAnswer: string;
  responseTimeMs: number;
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
  darkMode: boolean;
  // Small additions the spec asks for ("einstellbar"):
  studyMode: StudyMode; // "Umdrehen" mode is optional, typing is default
  accentShortcuts: boolean; // a' -> á, n~ -> ñ
  genderColors: boolean; // el = blue, la = red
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
  darkMode: false,
  studyMode: "type",
  accentShortcuts: true,
  genderColors: true,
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
