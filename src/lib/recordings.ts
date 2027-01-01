// Real voices: recordings of native speakers from Wikimedia Commons (project Lingua Libre).
// Pure functions only (spec.md "Audio"). File names look like "File:LL-Q1321 (spa)-Rodrigo5260-hablar.wav":
// Q1321 = Spanish, then the speaker, then the word. Licence mostly CC BY-SA 4.0 (credited in the settings).

export interface Recording {
  file: string; // "File:LL-Q1321 (spa)-Rodrigo5260-hablar.wav"
  url: string; // the audio file
  speaker: string;
  license: string;
}

export const API = "https://commons.wikimedia.org/w/api.php";
/** Speakers seen with many common words. Speakers found later are added (they come first next time). */
export const KNOWN_SPEAKERS = ["Rodrigo5260", "Eavqwiki", "GlyphEnjoyer", "Rdrg109", "Guergana", "Marreromarco", "AdrianAbdulBaha"];
/** One request asks for at most 50 titles (limit of the Wikimedia API). */
export const MAX_TITLES = 50;

const ARTICLE = /^(el|la|los|las|un|una|unos|unas) /;

/**
 * The word to look for, as Lingua Libre writes it: lower case, no ¿?¡!.,;, single spaces, without article
 * ("la mesa" → "mesa": recordings with the article hardly exist, so the recording says the word alone).
 * null for longer texts (sentences are not recorded there): at most two words.
 */
export function recordingKey(text: string): string | null {
  const key = text
    .normalize("NFC")
    .toLowerCase()
    .replace(/[¿?¡!.,;:"()…]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(ARTICLE, "");
  if (!key || key.split(" ").length > 2 || /[^a-zñáéíóúü ]/.test(key)) return null;
  return key;
}

export const titleFor = (speaker: string, word: string) => `File:LL-Q1321 (spa)-${speaker}-${word}.wav`;

/** "File:LL-Q1321 (spa)-Rodrigo5260-hablar.wav" → speaker and word; null for other files. */
export function parseTitle(title: string): { speaker: string; word: string } | null {
  const m = /^File:LL-Q1321 \(spa\)-([^-]+)-(.+)\.wav$/.exec(title.replace(/_/g, " "));
  return m ? { speaker: m[1], word: m[2].normalize("NFC").toLowerCase() } : null;
}

const common = { action: "query", format: "json", formatversion: "2", origin: "*", prop: "imageinfo", iiprop: "url|extmetadata", iiextmetadatafilter: "LicenseShortName" };
const url = (params: Record<string, string>) => `${API}?${new URLSearchParams({ ...common, ...params })}`;

/** Ask for exact file names: the word by each known speaker (fast, no search). */
export function titlesUrl(titles: string[]): string {
  return url({ titles: titles.slice(0, MAX_TITLES).join("|") });
}

/** Search for the word by any speaker (slower; Wikimedia may be too busy). */
export function searchUrl(word: string): string {
  return url({ generator: "search", gsrnamespace: "6", gsrlimit: "20", gsrsearch: `intitle:"(spa)" intitle:"-${word}.wav"` });
}

interface ApiPage {
  title: string;
  missing?: boolean;
  imageinfo?: { url: string; extmetadata?: { LicenseShortName?: { value?: string } } }[];
}

export class TooBusy extends Error {
  constructor() {
    super("Wikimedia ist gerade überlastet.");
  }
}

/** The audio file of a stored recording is gone (renamed or deleted on Wikimedia). */
export class AudioGone extends Error {
  constructor() {
    super("Die Aufnahme gibt es nicht mehr.");
  }
}

/**
 * Recordings of `word` in an API answer, in the order of `speakers` (unknown speakers after them).
 * Any error answer throws (TooBusy when Wikimedia asks to try again later), so no wrong "none" is stored.
 */
export function recordingsIn(answer: unknown, word: string, speakers: string[] = []): Recording[] {
  const a = answer as { error?: { code?: string }; query?: { pages?: ApiPage[] } };
  if (a?.error) {
    if (/busy|ratelimit|maxlag/i.test(a.error.code ?? "")) throw new TooBusy();
    throw new Error(`Wikimedia: ${a.error.code ?? "Fehler"}`);
  }
  const found: Recording[] = [];
  for (const p of a?.query?.pages ?? []) {
    const parsed = parseTitle(p.title);
    const info = p.imageinfo?.[0];
    if (p.missing || !parsed || !info?.url || parsed.word !== word) continue;
    found.push({ file: p.title, url: info.url, speaker: parsed.speaker, license: info.extmetadata?.LicenseShortName?.value ?? "siehe Datei" });
  }
  const rank = (r: Recording) => (speakers.includes(r.speaker) ? speakers.indexOf(r.speaker) : speakers.length);
  return found.sort((x, y) => rank(x) - rank(y) || x.speaker.localeCompare(y.speaker));
}

/** The page of the file on Wikimedia (for the credits). */
export const fileLink = (file: string) => `https://commons.wikimedia.org/wiki/${encodeURIComponent(file.replace(/ /g, "_"))}`;
