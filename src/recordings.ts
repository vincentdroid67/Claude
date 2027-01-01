// Real voices in the browser: find, keep and play recordings of native speakers (rules: src/lib/recordings.ts).
// Lookups are remembered in localStorage, audio files in the Cache Storage: after the first time they work offline.
// None of this is learning data: losing it only means looking up again.

import { AudioGone, KNOWN_SPEAKERS, MAX_TITLES, TooBusy, recordingKey, recordingsIn, searchUrl, titleFor, titlesUrl, type Recording } from "./lib/recordings";

const STORE = "recordings-v1"; // word → { r: recording or null, at: time of the lookup }
const VERSION = "recordings-v1-version"; // changes with every write: the parsed store is reused until then
const SPEAKERS = "recording-speakers-v1"; // speakers found so far (asked for directly next time)
const AUDIO_CACHE = "recordings-audio-v1";
const RECHECK_MS = 30 * 86400000; // "no recording" is checked again after 30 days: new ones appear

type Entry = { r: Recording | null; at: number };
type Fetch = (url: string) => Promise<Response>;
const TIMEOUT_MS = 15000; // a hanging connection counts as "not reachable"

/** fetch with a time limit, stopped early by `signal` (the Stopp button). */
function fetchWithin(url: string, signal?: AbortSignal): Promise<Response> {
  const ctrl = new AbortController();
  const stop = () => ctrl.abort();
  const t = setTimeout(stop, TIMEOUT_MS);
  signal?.addEventListener("abort", stop);
  return fetch(url, { signal: ctrl.signal }).finally(() => {
    clearTimeout(t);
    signal?.removeEventListener("abort", stop);
  });
}
const net: Fetch = (url) => fetchWithin(url);

/** This audio file does not load right now (other error than busy or gone): skipped, tried again later. */
class AudioUnavailable extends Error {
  constructor(status: number) {
    super(`Aufnahme nicht geladen (${status})`);
  }
}

/** Audio files kept in the Cache Storage, known without waiting (speak() must decide at once). */
const kept = new Set<string>();

/** Is this recording ready to play at once (file kept on the device)? */
export const isKept = (r: Recording) => kept.has(r.url);

/** Reads which audio files are kept (at the start of the app). */
export async function loadKeptList(): Promise<void> {
  const cache = await audioCache();
  for (const req of (await cache?.keys()) ?? []) kept.add(req.url);
}

/** The parsed store, kept in memory: reading it for every word must not parse the whole list again. */
let memo: { version: string | null; store: Record<string, Entry> } | null = null;

function readStore(): Record<string, Entry> {
  const version = localStorage.getItem(VERSION);
  if (memo && memo.version === version) return memo.store;
  let store: Record<string, Entry> = {};
  try {
    store = JSON.parse(localStorage.getItem(STORE) ?? "{}") as Record<string, Entry>;
  } catch {
    // broken entry: everything is looked up again
  }
  memo = { version, store };
  return store;
}

function writeStore(store: Record<string, Entry>) {
  try {
    localStorage.setItem(STORE, JSON.stringify(store));
    const version = `${Date.now()}-${Math.random()}`;
    localStorage.setItem(VERSION, version);
    memo = { version, store };
  } catch {
    // storage full: it is looked up again next time
  }
}

function remember(word: string, entry: Entry) {
  writeStore({ ...readStore(), [word]: entry });
}

/** Forget a stored lookup (its audio file is gone): the word is looked up again next time. */
export function forgetRecording(text: string) {
  const word = recordingKey(text);
  if (!word) return;
  const store = { ...readStore() };
  delete store[word];
  writeStore(store);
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

/**
 * The audio file: from the cache, or downloaded and kept for offline use.
 * saved: false when it could not be kept (storage full, no Cache Storage): it needs the internet next time.
 * Throws AudioGone when the file no longer exists.
 */
async function audioBlob(r: Recording, get: Fetch): Promise<{ blob: Blob; saved: boolean }> {
  const cache = await audioCache();
  const hit = await cache?.match(r.url);
  if (hit) {
    kept.add(r.url);
    return { blob: await hit.blob(), saved: true };
  }
  const res = await get(r.url);
  if (res.status === 404 || res.status === 410) throw new AudioGone();
  if (res.status === 429 || res.status === 503) throw new TooBusy();
  if (!res.ok) throw new AudioUnavailable(res.status);
  let saved = false;
  if (cache) {
    try {
      await cache.put(r.url, res.clone());
      saved = true;
      kept.add(r.url);
    } catch {
      // storage full: downloaded again next time
    }
  }
  return { blob: await res.blob(), saved };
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
  const { blob } = await audioBlob(r, get);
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

/**
 * iPhone/iPad allow sound only after a tap: a tap unlocks the player and the device voice for later sounds.
 * touchend and click count as a tap for the browser (touching down does not). Stays on until it worked.
 */
export function unlockAudioOnFirstTap() {
  if (typeof window === "undefined" || typeof Audio === "undefined") return;
  const events = ["touchend", "click"] as const;
  const done = () => events.forEach((e) => window.removeEventListener(e, unlock, true));
  let voicePrimed = false;
  function unlock() {
    if (!voicePrimed && typeof speechSynthesis !== "undefined") {
      voicePrimed = true;
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      speechSynthesis.speak(u); // the first speak() must be inside a tap on iPhone
    }
    const p = getPlayer();
    if (!p.paused) return done(); // already playing: unlocked
    p.src = silence();
    p.play()
      .then(done)
      .catch((e: Error) => {
        if (e.name !== "NotAllowedError") done(); // e.g. stopped at once by a word: it was allowed
      });
  }
  events.forEach((e) => window.addEventListener(e, unlock, true));
}

/** Look up and keep a recording in the background (speak() does not wait): ready next time. */
export function prepareRecording(text: string): void {
  findRecording(text)
    .then((r) => (r && !isKept(r) ? audioBlob(r, net) : undefined))
    .catch((e) => {
      if (e instanceof AudioGone) forgetRecording(text);
      // offline or too busy: tried again next time
    });
}

// ---------- loading many at once ----------

export interface LoadProgress {
  done: number;
  total: number;
  found: number;
  unsaved: number; // found, but not kept for offline use (storage full)
  stop?: "busy" | "offline" | "cancelled";
}

const wait = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal?.aborted) return resolve();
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
  { get, pause = 800, busyWait = 30000, signal }: { get?: Fetch; pause?: number; busyWait?: number; signal?: AbortSignal } = {},
): Promise<LoadProgress> {
  const load: Fetch = get ?? ((url) => fetchWithin(url, signal)); // Stopp also stops the request in flight
  const words = [...new Set(texts.map(recordingKey).filter((w): w is string => !!w))];
  const p: LoadProgress = { done: 0, total: words.length, found: 0, unsaved: 0 };
  onProgress({ ...p });
  for (const word of words) {
    if (signal?.aborted) return { ...p, stop: "cancelled" };
    const needsNet = storedRecording(word) === undefined;
    for (let attempt = 0; ; attempt++) {
      try {
        const r = await findRecording(word, load);
        if (r) {
          const saved = isKept(r) || (await audioBlob(r, load)).saved; // already on the device: nothing to do
          p.found++;
          if (!saved) p.unsaved++;
        }
        break;
      } catch (e) {
        if (e instanceof AudioUnavailable) break; // this file only: the next words still load
        if (e instanceof AudioGone) {
          forgetRecording(word); // looked up again next time; go on with the next word
          break;
        }
        if (signal?.aborted) return { ...p, stop: "cancelled" };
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

// ---------- automatic loading in the background ----------

export interface AutoLoad {
  running: boolean;
  progress: LoadProgress | null;
}

let auto: AutoLoad = { running: false, progress: null };
let autoStop: AbortController | null = null;
let autoNext: string[] | null = null; // words that came while a run was going
const listeners = new Set<() => void>();

function setAuto(next: AutoLoad) {
  auto = next;
  listeners.forEach((l) => l());
}

/** For useSyncExternalStore: the state of the background loading. */
export const autoLoadState = () => auto;
export function onAutoLoad(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Load recordings for these words in the background (App starts it; nobody has to tap anything).
 * One run at a time: words that come during a run are loaded right after it.
 * Too busy or not reachable: it stops and the next start of the app tries again.
 */
export function startAutoLoad(texts: string[], options: { get?: Fetch; pause?: number; busyWait?: number } = {}): void {
  if (auto.running) {
    autoNext = texts;
    return;
  }
  const ctrl = new AbortController();
  autoStop = ctrl;
  setAuto({ running: true, progress: null });
  loadRecordings(texts, (progress) => setAuto({ running: true, progress }), { ...options, signal: ctrl.signal })
    .catch((): LoadProgress => ({ done: 0, total: 0, found: 0, unsaved: 0, stop: "offline" }))
    .then((progress) => {
      setAuto({ running: false, progress });
      const next = autoNext;
      autoNext = null;
      if (next && progress.stop !== "busy" && progress.stop !== "offline") startAutoLoad(next, options);
    });
}

/** Stop the background loading (switched off, or the app closes). */
export function stopAutoLoad() {
  autoNext = null;
  autoStop?.abort();
}
