// CSV import (spec.md "CSV-Import"). Separator ";".
// spanish;german;article;type;exampleEs;exampleDe;tags

import type { Article, Word, WordType } from "./types";
import { normalize } from "./checkAnswer";

export type CsvRowStatus = "new" | "fill" | "duplicate" | "error";

export type ExampleFields = Pick<Word, "exampleEs" | "exampleDe">;

export interface CsvRow {
  line: number; // 1-based line number in the file
  raw: string;
  status: CsvRowStatus;
  error?: string;
  word?: Omit<Word, "id" | "createdAt">;
  /**
   * status "fill": the word you already have, the empty fields this row fills (for the preview),
   * and the row's whole sentence pair (checked again when saving).
   */
  fill?: { id: string; fields: ExampleFields; pair: ExampleFields };
}

/** A word you already have: its Spanish text, or the whole word (then empty example sentences can be filled). */
export type KnownWord = string | (Pick<Word, "id" | "spanish" | "article" | "german"> & ExampleFields);

/** German meanings for comparing: "der Tisch; Schreibtisch" → ["tisch", "schreibtisch"]. */
const meanings = (german: string) =>
  german
    .split(";")
    .map((m) => normalize(m).replace(/^(der|die|das|ein|eine) /, ""))
    .filter(Boolean);

/** The same word, not only the same Spanish text: same article and at least one shared German meaning ("el capital" ≠ "la capital"). */
const sameWord = (a: Pick<Word, "article" | "german">, b: Pick<Word, "article" | "german">) =>
  (a.article ?? null) === (b.article ?? null) && meanings(a.german).some((m) => meanings(b.german).includes(m));

/** First line of a CSV file. parseCsv reads the columns in this order. */
export const CSV_HEADER = "spanish;german;article;type;exampleEs;exampleDe;tags";
export const ARTICLES = ["el", "la", "los", "las"];
export const TYPES: WordType[] = ["noun", "verb", "adjective", "adverb", "phrase", "other"];

/** Key for duplicate checks: spanish word, case and spaces ignored. */
export function duplicateKey(spanish: string): string {
  return normalize(spanish);
}

const blank = (s?: string) => !s?.trim();
const same = (a?: string, b?: string) => !!a && !!b && normalize(a) === normalize(b);

/**
 * Empty example fields of a word you already have that a list row can fill. Never overwrites.
 * The German half is only added to the same Spanish sentence (and the other way round), so the pair stays a pair.
 */
export function fillableFields(existing: ExampleFields, row: ExampleFields): ExampleFields | null {
  const out: ExampleFields = {};
  if (blank(existing.exampleEs) && blank(existing.exampleDe)) {
    if (!blank(row.exampleEs)) out.exampleEs = row.exampleEs;
    if (!blank(row.exampleDe)) out.exampleDe = row.exampleDe;
  } else if (blank(existing.exampleDe) && !blank(row.exampleDe) && same(existing.exampleEs, row.exampleEs)) {
    out.exampleDe = row.exampleDe;
  } else if (blank(existing.exampleEs) && !blank(row.exampleEs) && same(existing.exampleDe, row.exampleDe)) {
    out.exampleEs = row.exampleEs;
  }
  return Object.keys(out).length ? out : null;
}

export function parseTags(s: string): string[] {
  return [...new Set(s.split(",").map((t) => t.trim()).filter(Boolean))];
}

/** Split one line at ";". A field in "quotes" may contain ";" (e.g. "Tisch; Schreibtisch"). */
export function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cur += ch;
    } else if (ch === '"' && cur.trim() === "") {
      quoted = true;
      cur = "";
    } else if (ch === ";") {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  out.push(cur.trim());
  return out;
}

export function parseCsv(text: string, existing: Iterable<KnownWord>): CsvRow[] {
  const known = new Map<string, KnownWord[]>();
  for (const w of existing) {
    const key = duplicateKey(typeof w === "string" ? w : w.spanish);
    known.set(key, [...(known.get(key) ?? []), w]);
  }
  const seen = new Set<string>(); // words this list already adds or fills
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const rows: CsvRow[] = [];

  lines.forEach((raw, index) => {
    const line = index + 1;
    // A whole chatbot answer may be pasted: text around the CSV, ``` fences,
    // the list of unsure words. A line without ";" is no word row, so it is skipped.
    if (!raw.includes(";") || raw.trim().startsWith("```")) return;
    const cols = splitCsvLine(raw);
    // Skip the header line (wherever it is)
    if (cols[0].toLowerCase() === "spanish") return;

    const [spanishRaw = "", german = "", articleRaw = "", typeRaw = "", exampleEs = "", exampleDe = "", tagsRaw = ""] = cols;
    const err = (error: string): CsvRow => ({ line, raw, status: "error", error });

    // A leading article in the spanish column is moved to the article column.
    let spanish = spanishRaw;
    let article = articleRaw.toLowerCase();
    const m = spanish.match(/^(el|la|los|las)\s+(.+)$/i);
    if (m && !article) {
      article = m[1].toLowerCase();
      spanish = m[2];
    }

    if (!spanish) return rows.push(err("Spanisch fehlt"));
    if (!german) return rows.push(err("Deutsch fehlt"));
    if (article && !ARTICLES.includes(article)) return rows.push(err(`Artikel unbekannt: ${articleRaw}`));

    let wordType: WordType;
    if (typeRaw) {
      if (!TYPES.includes(typeRaw.toLowerCase() as WordType)) return rows.push(err(`Wortart unbekannt: ${typeRaw}`));
      wordType = typeRaw.toLowerCase() as WordType;
    } else {
      wordType = article ? "noun" : "other";
    }

    const word: Omit<Word, "id" | "createdAt"> = {
      spanish,
      german,
      article: wordType === "noun" && article ? (article as Article) : null,
      wordType,
      exampleEs: exampleEs || undefined,
      exampleDe: exampleDe || undefined,
      tags: parseTags(tagsRaw),
    };

    const key = duplicateKey(spanish);
    const mine = known.get(key);
    // Fill only when exactly one word you have is this word (same article, a shared meaning).
    const matches = (mine ?? []).filter((w): w is Exclude<KnownWord, string> => typeof w !== "string" && sameWord(w, word));
    const target = !seen.has(key) && matches.length === 1 ? matches[0] : null;
    const fields = target ? fillableFields(target, word) : null;
    const pair: ExampleFields = { exampleEs: word.exampleEs, exampleDe: word.exampleDe };
    if (target && fields) {
      rows.push({ line, raw, status: "fill", word, fill: { id: target.id, fields, pair } });
      seen.add(key);
    } else if (mine || seen.has(key)) {
      rows.push({ line, raw, status: "duplicate", word }); // a later row of the same word may still fill it
    } else {
      rows.push({ line, raw, status: "new", word });
      seen.add(key);
    }
  });
  return rows;
}
