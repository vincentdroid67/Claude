// Real voices in the browser: find, keep and play recordings of native speakers (rules: src/lib/recordings.ts).
// Lookups are remembered in localStorage, audio files in the Cache Storage: after the first time they work offline.
// None of this is learning data: losing it only means looking up again.

import { KNOWN_SPEAKERS, MAX_TITLES, TooBusy, recordingKey, recordingsIn, searchUrl, titleFor, titlesUrl, type Recording } from "./lib/recordings";

const STORE = "recordings-v1"; // word → { r: recording or null, at: time of the lookup }
const SPEAKERS = "recording-speakers-v1"; // speakers found so far (asked for directly next time)
const AUDIO_CACHE = "recordings-audio-v1";
const RECHECK_MS = 30 * 86400000; // "no recording" is checked again after 30 days: new ones appear

type Entry = { r: Recording | null; at: number };
type Fetch = (url: string) => Promise<Response>;
const net: Fetch = (url) => fetch(url);

function readStore(): Record<string, Entry> {
  try {
    return JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, Entry>;
  } catch {
    return {};
  }
}

function remember(word: string, entry: Entry) {
  const store = readStore();
  store[word] = entry;
  try {
    localStorage.setItem(STORE, JSON.stringify(store));
  } catch {
    // storage full: it is looked up again next time
  }
}

/** The known speakers first (in their order), then the ones found later. */
export function speakers(): string[] {
  let learned: string[] = [];
  try {
    learned = JSON.parse(localStorage.getItem(SPEAKERS) ?? "[]") as string[];
  } catch {
    // broken entry: start again
  }
  return [...new Set([...KNOWN_SPEAKERS, ...learned])].slice(0, MAX_TITLES);
}

function learnSpeaker(speaker: string) {
  const list = speakers();
  if (list.includes(speaker) || list.length >= MAX_TITLES) return;
  try {
    localStorage.setItem(SPEAKERS, JSON.stringify([...list.filter((s) => !KNOWN_SPEAKERS.includes(s)), speaker]));
  } catch {
    // storage full
  }
}

/** A stored lookup: the recording, null (none found lately, or no single word), undefined (not looked up yet). */
export function storedRecording(text: string, now = Date.now()): Recording | null | undefined {
  const word = recordingKey(text);
  if (!word) return null;
  const e = readStore()[word];
  if (!e) return undefined;
  if (e.r) return e.r;
  return now - e.at > RECHECK_MS ? undefined : null;
}

/** Every recording found so far, for the credits. */
export function foundRecordings(): { word: string; r: Recording }[] {
  return Object.entries(readStore())
    .flatMap(([word, e]) => (e.r ? [{ word, r: e.r }] : []))
    .sort((a, b) => a.word.localeCompare(b.word, "es"));
}

async function getJson(url: string, get: Fetch): Promise<unknown> {
  const res = await get(url);
  if (res.status === 429 || res.status === 503) throw new TooBusy();
  if (!res.ok) throw new Error(`Wikimedia antwortet mit ${res.status}`);
  return res.json();
}

/** First the word by each known speaker (one fast request), then a search by any speaker. */
async function lookUp(word: string, get: Fetch): Promise<Recording | null> {
  const list = speakers();
  const exact = recordingsIn(await getJson(titlesUrl(list.map((s) => titleFor(s, word))), get), word, list);
  if (exact.length) return exact[0];
  return recordingsIn(await getJson(searchUrl(word), get), word, list)[0] ?? null;
}

/**
 * The recording for a word: stored, or looked up now (and stored).
 * Network errors and TooBusy are thrown and nothing is stored, so it is tried again later.
 */
export async function findRecording(text: string, get: Fetch = net, now = Date.now()): Promise<Recording | null> {
  const stored = storedRecording(text, now);
  if (stored !== undefined) return stored;
  const word = recordingKey(text)!;
  const r = await lookUp(word, get);
  remember(word, { r, at: now });
  if (r) learnSpeaker(r.speaker);
  return r;
}

async function audioCache(): Promise<Cache | null> {
  try {
    return typeof caches === "undefined" ? null : await caches.open(AUDIO_CACHE);
  } catch {
    return null;
  }
}

/** The audio file: from the cache, or downloaded and kept for offline use. */
async function audioBlob(r: Recording, get: Fetch): Promise<Blob> {
  const cache = await audioCache();
  const hit = await cache?.match(r.url);
  if (hit) return hit.blob();
  const res = await get(r.url);
  if (!res.ok) throw new Error(`Aufnahme nicht geladen (${res.status})`);
  await cache?.put(r.url, res.clone()).catch(() => undefined); // not kept: downloaded again next time
  return res.blob();
}

// ---------- playing ----------

let player: HTMLAudioElement | null = null;
let playerUrl: string | null = null;
const getPlayer = () => (player ??= new Audio());

export function stopRecording() {
  player?.pause();
}

/** Plays the recording, unless `stillWanted()` says no once the file is there (something else was asked for). */
export async function playRecording(r: Recording, rate: number, stillWanted: () => boolean = () => true, get: Fetch = net): Promise<void> {
  const blob = await audioBlob(r, get);
  if (!stillWanted()) return;
  const p = getPlayer();
  if (playerUrl) URL.revokeObjectURL(playerUrl);
  playerUrl = URL.createObjectURL(blob);
  p.src = playerUrl;
  p.playbackRate = rate;
  await p.play();
}

/** A tenth of a second of silence (a valid WAV file). */
function silence(): string {
  const samples = 800;
  const b = new DataView(new ArrayBuffer(44 + samples));
  const text = (at: number, s: string) => [...s].forEach((c, i) => b.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  b.setUint32(4, 36 + samples, true);
  text(8, "WAVEfmt ");
  b.setUint32(16, 16, true);
  b.setUint16(20, 1, true); // PCM
  b.setUint16(22, 1, true); // mono
  b.setUint32(24, 8000, true);
  b.setUint32(28, 8000, true);
  b.setUint16(32, 1, true);
  b.setUint16(34, 8, true);
  text(36, "data");
  b.setUint32(40, samples, true);
  for (let i = 0; i < samples; i++) b.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([b.buffer], { type: "audio/wav" }));
}

/** iPhone/iPad allow sound only after a tap: the first tap unlocks the player for all later sounds. */
export function unlockAudioOnFirstTap() {
  if (typeof window === "undefined" || typeof Audio === "undefined") return;
  const unlock = () => {
    const p = getPlayer();
    p.src = silence();
    p.play().catch(() => undefined);
  };
  window.addEventListener("pointerdown", unlock, { once: true, capture: true });
}

// ---------- loading many at once ----------

export interface LoadProgress {
  done: number;
  total: number;
  found: number;
  stop?: "busy" | "offline" | "cancelled";
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener("abort", () => {
      clearTimeout(t);
      resolve();
    });
  });

/**
 * Look up and download recordings for many words, one after the other with a pause (Wikimedia asks for that).
 * Stored lookups are skipped, so a stopped run goes on where it stopped.
 * Too busy or not reachable: waits 30 s, tries three times, then stops ("busy" / "offline").
 */
export async function loadRecordings(
  texts: string[],
  onProgress: (p: LoadProgress) => void,
  { get = net, pause = 800, busyWait = 30000, signal }: { get?: Fetch; pause?: number; busyWait?: number; signal?: AbortSignal } = {},
): Promise<LoadProgress> {
  const words = [...new Set(texts.map(recordingKey).filter((w): w is string => !!w))];
  const p: LoadProgress = { done: 0, total: words.length, found: 0 };
  onProgress({ ...p });
  for (const word of words) {
    if (signal?.aborted) return { ...p, stop: "cancelled" };
    const needsNet = storedRecording(word) === undefined;
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await findRecording(word, get);
        if (r) {
          await audioBlob(r, get);
          p.found++;
        }
        break;
      } catch (e) {
        // A "too busy" answer often arrives without the header the browser needs (CORS), so it looks like
        // a network error. Both: wait, try again, then stop.
        if (attempt >= 2) return { ...p, stop: e instanceof TooBusy ? "busy" : "offline" };
        await wait(busyWait, signal);
        if (signal?.aborted) return { ...p, stop: "cancelled" };
      }
    }
    p.done++;
    onProgress({ ...p });
    if (needsNet) await wait(pause, signal);
  }
  return p;
}
