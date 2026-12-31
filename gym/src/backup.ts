import type { Update } from "./App";
import { backupTime, type State } from "./training";

/** iPhone and iPad: the share sheet, with "In Dateien sichern". An app on the home screen has no list of downloads. */
export const sharesFiles = CSS.supports("-webkit-touch-callout", "none");
/** saved = handed over, a browser does not tell more. unsure = the share sheet failed, a download was tried instead. */
export type Outcome = "saved" | "closed" | "unsure";

export async function download(text: string, name: string): Promise<Outcome> {
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  const file = new File([text], `${name}-${day}.json`, { type: "application/json" });
  let outcome: Outcome = "saved";
  if (sharesFiles && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return outcome;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return "closed";
      outcome = "unsure";
    }
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return outcome;
}

/** Saves everything to a file and remembers when, so the reminder stops. The file knows it too. */
export async function saveBackup(state: State, update: Update): Promise<Outcome> {
  const backup = backupTime(state);
  const outcome = await download(JSON.stringify({ ...state, backup }), "gym-log");
  if (outcome === "saved") update((s) => ({ ...s, backup }));
  return outcome;
}

export const BACKUP_TEXT: Record<Outcome, string> = {
  saved: "Sicherung gespeichert.",
  closed: "",
  unsure: "Das hat vielleicht nicht geklappt. Versuch es noch einmal.",
};
