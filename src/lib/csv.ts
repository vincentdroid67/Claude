// CSV import (spec.md "CSV-Import"). Separator ";".
// spanish;german;article;type;exampleEs;exampleDe;tags

import type { Article, Word, WordType } from "./types";
import { normalize } from "./checkAnswer";

export type CsvRowStatus = "new" | "duplicate" | "error";

export interface CsvRow {
  line: number; // 1-based line number in the file
  raw: string;
  status: CsvRowStatus;
  error?: string;
  word?: Omit<Word, "id" | "createdAt">;
}

/** First line of a CSV file. parseCsv reads the columns in this order. */
export const CSV_HEADER = "spanish;german;article;type;exampleEs;exampleDe;tags";
export const ARTICLES = ["el", "la", "los", "las"];
export const TYPES: WordType[] = ["noun", "verb", "adjective", "adverb", "phrase", "other"];

/** Key for duplicate checks: spanish word, case and spaces ignored. */
export function duplicateKey(spanish: string): string {
  return normalize(spanish);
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

export function parseCsv(text: string, existingSpanish: Iterable<string>): CsvRow[] {
  const known = new Set([...existingSpanish].map(duplicateKey));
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
    if (known.has(key)) {
      rows.push({ line, raw, status: "duplicate", word });
    } else {
      known.add(key);
      rows.push({ line, raw, status: "new", word });
    }
  });
  return rows;
}
