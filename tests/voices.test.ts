import { describe, expect, it } from "vitest";
import { couldSoundBetter, pickVoice, spanishVoices, voiceLabel, voiceQuality, type VoiceInfo } from "../src/lib/voices";

// Voice ids like on iPhone/iPad (compact = simple, enhanced, premium), plus Chrome and a novelty voice.
const v = (voiceURI: string, name: string, lang: string): VoiceInfo => ({ voiceURI, name, lang });
const compactES = v("com.apple.voice.compact.es-ES.Monica", "Mónica", "es-ES");
const enhancedES = v("com.apple.voice.enhanced.es-ES.Monica", "Mónica", "es-ES");
const premiumES = v("com.apple.voice.premium.es-ES.Marisol", "Marisol", "es-ES");
const premiumMX = v("com.apple.voice.premium.es-MX.Paulina", "Paulina", "es-MX");
const eddy = v("com.apple.eloquence.es-ES.Eddy", "Eddy (Spanisch (Spanien))", "es-ES");
const german = v("com.apple.voice.premium.de-DE.Anna", "Anna", "de-DE");
const chrome = v("Google español", "Google español", "es_ES");

describe("voice quality", () => {
  it.each([
    [compactES, "standard"],
    [enhancedES, "enhanced"],
    [premiumES, "premium"],
    [eddy, "novelty"],
    [chrome, "enhanced"],
    [v("Microsoft Elvira Online (Natural) - Spanish (Spain)", "Microsoft Elvira Online (Natural)", "es-ES"), "enhanced"],
  ] as const)("%o → %s", (voice, quality) => {
    expect(voiceQuality(voice)).toBe(quality);
  });
});

describe("choosing the voice", () => {
  it("Spain first, then the best quality; novelty voices last; no German voices", () => {
    expect(spanishVoices([eddy, compactES, premiumMX, german, enhancedES, premiumES]).map((x) => x.voiceURI)).toEqual([
      premiumES.voiceURI,
      enhancedES.voiceURI,
      compactES.voiceURI,
      premiumMX.voiceURI,
      eddy.voiceURI,
    ]);
  });

  it("a voice the browser lists twice is shown once", () => {
    expect(spanishVoices([premiumES, { ...premiumES }])).toHaveLength(1);
  });

  it("automatic: the best voice; a chosen voice wins while it is on this device", () => {
    const all = [compactES, enhancedES, premiumMX];
    expect(pickVoice(all, "")).toBe(enhancedES);
    expect(pickVoice(all, premiumMX.voiceURI)).toBe(premiumMX);
    expect(pickVoice(all, "gone-from-this-device")).toBe(enhancedES); // e.g. a backup from the iPad
    expect(pickVoice([german], "")).toBeNull();
  });

  it("a better voice could be downloaded when only a simple or novelty voice is used", () => {
    expect(couldSoundBetter(compactES)).toBe(true);
    expect(couldSoundBetter(eddy)).toBe(true);
    expect(couldSoundBetter(null)).toBe(true);
    expect(couldSoundBetter(enhancedES)).toBe(false);
    expect(couldSoundBetter(premiumES)).toBe(false);
  });

  it("labels say country and quality", () => {
    expect(voiceLabel(premiumES)).toBe("Marisol (Spanien, Premium)");
    expect(voiceLabel(compactES)).toBe("Mónica (Spanien, einfach)");
    expect(voiceLabel(chrome)).toBe("Google español (Spanien, verbessert)");
    expect(voiceLabel(v("x", "Diego", "es-419"))).toBe("Diego (es-419, einfach)");
  });
});
