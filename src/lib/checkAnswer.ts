// Answer checking (spec.md "Antwortprüfung").
// Strict on meaning and article, forgiving on small typos and accents.
// Pure functions only, so everything here is unit-tested.

import type { Card, Result, Settings, Word } from "./types";

export type DiffOp = "same" | "changed" | "extra" | "missing";

/** One column of the letter-by-letter comparison. */
export interface DiffPart {
  op: DiffOp;
  input: string; // letter the user typed ("" if missing)
  expected: string; // letter of the solution ("" if extra)
}

export interface CheckResult {
  result: Result;
  expected: string; // the matching correct solution, for display
  diff: DiffPart[];
  hints: string[];
}

export interface CheckOptions {
  /** Conjugation mode: accents are always mandatory, no typo tolerance. */
  strictAccents?: boolean;
}

// ---------- text helpers ----------

const PUNCTUATION = /[¿¡.,!?]/g;

/** Step 1: trim, lower case, single spaces, remove ¿ ¡ . , ! ? */
export function normalize(s: string): string {
  return s
    .normalize("NFC")
    .toLowerCase()
    .replace(PUNCTUATION, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Remove all diacritics: á -> a, ñ -> n, ü -> u. */
export function stripAccents(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").normalize("NFC");
}

/** Like normalize, but keeps upper/lower case (for the diff display). */
function cleanForDisplay(s: string): string {
  return s.normalize("NFC").replace(PUNCTUATION, "").replace(/\s+/g, " ").trim();
}

/** Levenshtein distance: letters to change, insert or delete. */
export function levenshtein(a: string, b: string): number {
  const x = Array.from(a);
  const y = Array.from(b);
  let prev = Array.from({ length: y.length + 1 }, (_, j) => j);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) {
      const cost = x[i - 1] === y[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[y.length];
}

/**
 * Steps 2 + 3: split at ";" and make text in brackets optional.
 * "(sich) erinnern; merken" -> ["sich erinnern", "erinnern", "merken"]
 */
export function expandAlternatives(field: string): string[] {
  const out: string[] = [];
  const expand = (s: string) => {
    const m = s.match(/\(([^)]*)\)/);
    if (!m || m.index === undefined) {
      const clean = s.replace(/\s+/g, " ").trim();
      if (clean) out.push(clean);
      return;
    }
    const before = s.slice(0, m.index);
    const after = s.slice(m.index + m[0].length);
    expand(before + m[1] + after);
    expand(before + after);
  };
  field.split(";").forEach((part) => expand(part));
  return [...new Set(out)];
}

const GERMAN_ARTICLE = /^(der|die|das|den|dem|ein|eine|einen) /;

/** German answers: the article does not matter (direction es-de). */
function normalizeGerman(s: string): string {
  return normalize(s).replace(GERMAN_ARTICLE, "");
}

// ---------- hints ----------

function accentHints(input: string, expected: string): string[] {
  const inp = Array.from(input);
  const exp = Array.from(expected);
  const hints: string[] = [];
  if (inp.length !== exp.length) return hints;
  for (let i = 0; i < exp.length; i++) {
    const e = exp[i];
    const u = inp[i];
    if (e === u) continue;
    const eHasMark = stripAccents(e) !== e;
    const uHasMark = stripAccents(u) !== u;
    if (eHasMark) {
      if (e === "ñ") hints.push("ñ fehlt");
      else if (uHasMark) hints.push(`Akzent falsch: ${e}`);
      else if ("äöü".includes(e)) hints.push(`Umlaut fehlt: ${e}`);
      else hints.push(`Akzent fehlt: ${e}`);
    } else if (uHasMark) {
      hints.push(`Kein Akzent: ${e}`);
    }
  }
  return [...new Set(hints)];
}

// ---------- matching ----------

interface Match {
  result: Result;
  candidate: string;
  hints: string[];
  distance: number;
}

const RANK: Record<Result, number> = { correct: 0, almost: 1, wrong: 2 };

function matchCandidates(
  input: string,
  candidates: string[],
  norm: (s: string) => string,
  tolerance: number,
  strict: boolean,
): Match {
  const ni = norm(input);
  let best: Match | null = null;

  for (const candidate of candidates) {
    const nc = norm(candidate);
    let m: Match;
    if (ni === nc) {
      m = { result: "correct", candidate, hints: [], distance: 0 };
    } else if (stripAccents(ni) === stripAccents(nc)) {
      // Step 5: only accents differ
      m = {
        result: strict ? "wrong" : "almost",
        candidate,
        hints: accentHints(ni, nc),
        distance: 0,
      };
    } else {
      // Step 6: small typo in a long enough word
      const distance = levenshtein(stripAccents(ni), stripAccents(nc));
      const letters = stripAccents(nc).replace(/\s/g, "").length;
      const isTypo = !strict && letters >= 5 && distance <= tolerance;
      m = {
        result: isTypo ? "almost" : "wrong",
        candidate,
        hints: isTypo ? ["Kleiner Tippfehler"] : [],
        distance,
      };
    }
    if (
      !best ||
      RANK[m.result] < RANK[best.result] ||
      (m.result === best.result && m.distance < best.distance)
    ) {
      best = m;
    }
  }
  return best ?? { result: "wrong", candidate: "", hints: [], distance: Infinity };
}

// ---------- diff ----------

/** Letter-by-letter alignment (case-insensitive, accents count). */
export function diffStrings(input: string, expected: string): DiffPart[] {
  const a = Array.from(cleanForDisplay(input));
  const b = Array.from(cleanForDisplay(expected));
  const eq = (x: string, y: string) => x.toLowerCase() === y.toLowerCase();

  // dp[i][j] = distance between a[0..i) and b[0..j)
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + (eq(a[i - 1], b[j - 1]) ? 0 : 1),
      );
    }
  }

  const parts: DiffPart[] = [];
  let i = a.length;
  let j = b.length;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (eq(a[i - 1], b[j - 1]) ? 0 : 1)) {
      const same = eq(a[i - 1], b[j - 1]);
      parts.push({ op: same ? "same" : "changed", input: a[i - 1], expected: b[j - 1] });
      i--;
      j--;
    } else if (j > 0 && dp[i][j] === dp[i][j - 1] + 1) {
      parts.push({ op: "missing", input: "", expected: b[j - 1] });
      j--;
    } else {
      parts.push({ op: "extra", input: a[i - 1], expected: "" });
      i--;
    }
  }
  return parts.reverse();
}

// ---------- main ----------

const SPANISH_ARTICLE = /^(el|la|los|las|un|una|unos|unas) (.*)$/;
const INDEFINITE_TO_DEFINITE: Record<string, string> = {
  un: "el",
  una: "la",
  unos: "los",
  unas: "las",
};

/** Text shown as the Spanish side: "la mesa". */
export function spanishWithArticle(word: Word): string {
  const first = word.spanish.split(";")[0].trim();
  return word.article ? `${word.article} ${first}` : first;
}

export function checkAnswer(
  input: string,
  card: Card,
  word: Word,
  settings: Settings,
  options: CheckOptions = {},
): CheckResult {
  const strict = options.strictAccents ?? false;
  const tolerance = settings.typoTolerance;

  // Direction es-de: answer in German, article does not matter.
  if (card.direction === "es-de") {
    const candidates = expandAlternatives(word.german);
    const m = matchCandidates(input, candidates, normalizeGerman, tolerance, strict);
    const expected = m.candidate || candidates[0] || word.german;
    return {
      result: normalize(input) ? m.result : "wrong",
      expected,
      diff: diffStrings(input, expected),
      hints: m.hints,
    };
  }

  // Direction de-es: answer in Spanish.
  const candidates = expandAlternatives(word.spanish);
  const needsArticle = word.wordType === "noun" && word.article !== null && word.article !== undefined;

  if (!needsArticle) {
    const m = matchCandidates(input, candidates, normalize, tolerance, strict);
    const expected = m.candidate || candidates[0] || word.spanish;
    return {
      result: normalize(input) ? m.result : "wrong",
      expected,
      diff: diffStrings(input, expected),
      hints: m.hints,
    };
  }

  // Noun with article.
  const article = word.article as string;
  const ni = normalize(input);
  const am = ni.match(SPANISH_ARTICLE);
  const typedArticle = am ? (INDEFINITE_TO_DEFINITE[am[1]] ?? am[1]) : null;
  const rest = am ? am[2] : ni;

  const m = matchCandidates(rest, candidates, normalize, tolerance, strict);
  const expected = `${article} ${m.candidate || candidates[0] || word.spanish}`;
  const hints = [...m.hints];
  let result: Result = ni ? m.result : "wrong";

  if (settings.requireArticle) {
    if (!typedArticle) {
      hints.unshift(`Artikel fehlt: ${article}`);
      result = "wrong";
    } else if (typedArticle !== article) {
      hints.unshift("Genus falsch");
      result = "wrong";
    }
  }

  return { result, expected, diff: diffStrings(input, expected), hints };
}

/** Gap sentences: the word as it stands in the sentence. Missing accents and small typos are "almost" (LRS). */
export function checkGap(input: string, expected: string, tolerance = 1): CheckResult {
  const m = matchCandidates(input, [expected], normalize, tolerance, false);
  return { result: normalize(input) ? m.result : "wrong", expected, diff: diffStrings(input, expected), hints: m.hints };
}

/** Conjugation mode: accents are mandatory ("habló" ≠ "hablo"). */
export function checkConjugation(input: string, expectedForm: string): CheckResult {
  const m = matchCandidates(input, expandAlternatives(expectedForm), normalize, 0, true);
  const expected = m.candidate || expectedForm;
  return {
    result: normalize(input) ? m.result : "wrong",
    expected,
    diff: diffStrings(input, expected),
    hints: m.hints,
  };
}
