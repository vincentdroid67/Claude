// Choosing the Spanish voice that sounds most natural (spec.md "Audio"). Pure functions.
// iPhone/iPad have simple ("compact"), enhanced and premium voices. Premium sounds much more real,
// but has to be downloaded once in the iOS settings. Novelty voices (Eddy, Grandma …) sound odd: last.

/** The part of a SpeechSynthesisVoice we need (easy to test). */
export interface VoiceInfo {
  name: string;
  lang: string;
  voiceURI: string;
}

export type VoiceQuality = "premium" | "enhanced" | "standard" | "novelty";

const NOVELTY = /eloquence|\b(eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|abuela|abuelo)\b/i;

export function voiceQuality(v: VoiceInfo): VoiceQuality {
  const id = `${v.voiceURI} ${v.name}`.toLowerCase();
  if (NOVELTY.test(id)) return "novelty";
  if (id.includes("premium")) return "premium";
  if (/enhanced|verbessert|erweitert|natural|neural|online|google/.test(id)) return "enhanced";
  return "standard";
}

const RANK: Record<VoiceQuality, number> = { premium: 3, enhanced: 2, standard: 1, novelty: 0 };
const norm = (lang: string) => lang.replace("_", "-").toLowerCase();
const fromSpain = (v: VoiceInfo) => norm(v.lang) === "es-es";

/**
 * Spanish voices, best first: Spain first (the school book uses Spain Spanish), then the best quality.
 * Novelty voices always come last.
 */
export function spanishVoices<T extends VoiceInfo>(voices: T[]): T[] {
  return voices
    .filter((v, i) => norm(v.lang).startsWith("es") && voices.findIndex((x) => x.voiceURI === v.voiceURI) === i) // each voice once
    .sort(
      (a, b) =>
        Number(voiceQuality(a) === "novelty") - Number(voiceQuality(b) === "novelty") ||
        Number(fromSpain(b)) - Number(fromSpain(a)) ||
        RANK[voiceQuality(b)] - RANK[voiceQuality(a)] ||
        a.name.localeCompare(b.name),
    );
}

/** The voice you chose, if it is still on this device; otherwise the best one. null: no Spanish voice. */
export function pickVoice<T extends VoiceInfo>(voices: T[], chosenURI: string): T | null {
  const list = spanishVoices(voices);
  return (chosenURI ? list.find((v) => v.voiceURI === chosenURI) : undefined) ?? list[0] ?? null;
}

/** true: a better voice could be downloaded (the one in use is simple or a novelty voice). */
export const couldSoundBetter = (v: VoiceInfo | null) => !v || RANK[voiceQuality(v)] < RANK.enhanced;

const COUNTRY: Record<string, string> = {
  "es-es": "Spanien",
  "es-mx": "Mexiko",
  "es-us": "USA",
  "es-ar": "Argentinien",
  "es-co": "Kolumbien",
  "es-cl": "Chile",
};
const QUALITY_LABEL: Record<VoiceQuality, string> = { premium: "Premium", enhanced: "verbessert", standard: "einfach", novelty: "Spaß-Stimme" };

/** "Mónica (Spanien, Premium)" */
export function voiceLabel(v: VoiceInfo): string {
  return `${v.name} (${COUNTRY[norm(v.lang)] ?? v.lang}, ${QUALITY_LABEL[voiceQuality(v)]})`;
}
