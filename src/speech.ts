// Spanish audio. Single words: a real recording of a native speaker when there is one (src/recordings.ts).
// Everything else: the Web Speech API (free, built into the browser), with the voice chosen in the settings
// or the most natural one (src/lib/voices.ts).

import { useEffect, useState } from "react";
import { pickVoice, spanishVoices } from "./lib/voices";
import { recordingKey } from "./lib/recordings";
import { findRecording, playRecording, stopRecording, storedRecording } from "./recordings";

/** Set by App from the settings ("" = choose automatically). */
let chosenVoiceURI = "";
export function setPreferredVoice(voiceURI: string) {
  chosenVoiceURI = voiceURI;
}

/** Set by App from the settings: use real recordings for single words. */
let realRecordings = true;
export function setRealRecordings(on: boolean) {
  realRecordings = on;
}

/** How long a first lookup may take before the device voice speaks (the recording is there next time). */
const LOOKUP_WAIT_MS = 1500;
let current = 0; // the newest speak() call; an older one must not speak any more

function allVoices(): SpeechSynthesisVoice[] {
  return typeof speechSynthesis === "undefined" ? [] : speechSynthesis.getVoices();
}

/** The voice that speaks now. */
export function currentVoice(): SpeechSynthesisVoice | null {
  return pickVoice(allVoices(), chosenVoiceURI);
}

export function speak(text: string, rate: number) {
  if (!text.trim()) return;
  const me = ++current;
  stopRecording();
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  if (realRecordings && recordingKey(text)) void speakReal(text, rate, me);
  else speakWithVoice(text, rate);
}

/** A real recording if there is one; otherwise, or when anything fails, the device voice. */
async function speakReal(text: string, rate: number, me: number) {
  try {
    let r = storedRecording(text);
    if (r === undefined) {
      const lookup = findRecording(text);
      lookup.catch(() => undefined); // offline or too busy: tried again next time
      r = await Promise.race([lookup, new Promise<undefined>((done) => setTimeout(done, LOOKUP_WAIT_MS))]);
    }
    if (me !== current) return; // something else is spoken meanwhile
    if (r) {
      await playRecording(r, rate, () => me === current);
      return;
    }
  } catch {
    // offline, too busy, or the browser did not play it: the device voice speaks
  }
  if (me === current) speakWithVoice(text, rate);
}

function speakWithVoice(text: string, rate: number) {
  if (typeof speechSynthesis === "undefined") return;
  const u = new SpeechSynthesisUtterance(text);
  const voice = currentVoice();
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "es-ES";
  u.rate = rate;
  speechSynthesis.speak(u);
}

/** Spanish voices on this device, best first. null = still loading (the list comes late in some browsers). */
export function useSpanishVoices(): SpeechSynthesisVoice[] | null {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[] | null>(() => {
    const list = spanishVoices(allVoices());
    return list.length ? list : null;
  });
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") {
      setVoices([]);
      return;
    }
    const synth = speechSynthesis; // the same object for adding and removing the listener
    const update = () => setVoices(spanishVoices(synth.getVoices()));
    const loadedOrEmpty = () => setVoices((v) => (v?.length ? v : spanishVoices(synth.getVoices())));
    synth.addEventListener?.("voiceschanged", update);
    const t = setTimeout(loadedOrEmpty, 1500); // some browsers never fire the event
    if (synth.getVoices().length) update();
    return () => {
      synth.removeEventListener?.("voiceschanged", update);
      clearTimeout(t);
    };
  }, []);
  return voices;
}

/** null = still checking, true/false = Spanish voice found or not. */
export function useSpanishVoice(): boolean | null {
  const voices = useSpanishVoices();
  return voices === null ? null : voices.length > 0;
}
