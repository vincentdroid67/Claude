// Accent helpers for typing (spec.md "Akzent-Leiste").

const ACUTE: Record<string, string> = {
  a: "á", e: "é", i: "í", o: "ó", u: "ú",
  A: "Á", E: "É", I: "Í", O: "Ó", U: "Ú",
};

export const SPANISH_KEYS = ["á", "é", "í", "ó", "ú", "ü", "ñ", "¿", "¡"];
export const GERMAN_KEYS = ["ä", "ö", "ü", "ß"];

/**
 * Typing shortcut: vowel + ' -> á, n + ~ -> ñ.
 * `cursor` is the caret position right after the typed character.
 * Returns null when nothing changes.
 */
export function applyAccentShortcut(
  value: string,
  cursor: number,
): { value: string; cursor: number } | null {
  if (cursor < 2) return null;
  const typed = value[cursor - 1];
  const before = value[cursor - 2];
  let replacement: string | undefined;
  // iOS keyboards may send a curly apostrophe (’) instead of '
  if ((typed === "'" || typed === "’" || typed === "´") && ACUTE[before]) {
    replacement = ACUTE[before];
  } else if (typed === "~" && (before === "n" || before === "N")) {
    replacement = before === "n" ? "ñ" : "Ñ";
  }
  if (!replacement) return null;
  return {
    value: value.slice(0, cursor - 2) + replacement + value.slice(cursor),
    cursor: cursor - 1,
  };
}

/** Insert text at the caret position. */
export function insertAt(
  value: string,
  start: number,
  end: number,
  text: string,
): { value: string; cursor: number } {
  return { value: value.slice(0, start) + text + value.slice(end), cursor: start + text.length };
}
