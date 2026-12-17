// Spanish audio via the Web Speech API (free, built into the browser).

import { useEffect, useState } from "react";

function findVoice(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === "undefined") return null;
  const voices = speechSynthesis.getVoices();
  const norm = (l: string) => l.replace("_", "-").toLowerCase();
  return (
    voices.find((v) => norm(v.lang) === "es-es") ??
    voices.find((v) => norm(v.lang).startsWith("es")) ??
    null
  );
}

export function speak(text: string, rate: number) {
  if (typeof speechSynthesis === "undefined" || !text.trim()) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = findVoice();
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "es-ES";
  u.rate = rate;
  speechSynthesis.speak(u);
}

/** null = still checking, true/false = Spanish voice found or not. */
export function useSpanishVoice(): boolean | null {
  const [found, setFound] = useState<boolean | null>(() => (findVoice() ? true : null));
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") {
      setFound(false);
      return;
    }
    const update = () => setFound(findVoice() !== null);
    speechSynthesis.addEventListener?.("voiceschanged", update);
    const t = setTimeout(update, 1500); // some browsers never fire the event
    update();
    return () => {
      speechSynthesis.removeEventListener?.("voiceschanged", update);
      clearTimeout(t);
    };
  }, []);
  return found;
}
