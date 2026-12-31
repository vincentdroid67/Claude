// Spanish audio via the Web Speech API (free, built into the browser).
// Which voice: the one chosen in the settings, otherwise the most natural one (src/lib/voices.ts).

import { useEffect, useState } from "react";
import { pickVoice, spanishVoices } from "./lib/voices";

/** Set by App from the settings ("" = choose automatically). */
let chosenVoiceURI = "";
export function setPreferredVoice(voiceURI: string) {
  chosenVoiceURI = voiceURI;
}

function allVoices(): SpeechSynthesisVoice[] {
  return typeof speechSynthesis === "undefined" ? [] : speechSynthesis.getVoices();
}

/** The voice that speaks now. */
export function currentVoice(): SpeechSynthesisVoice | null {
  return pickVoice(allVoices(), chosenVoiceURI);
}

export function speak(text: string, rate: number) {
  if (typeof speechSynthesis === "undefined" || !text.trim()) return;
  speechSynthesis.cancel();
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
