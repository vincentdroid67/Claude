import { useEffect, useState } from "react";
import { saveSettings } from "../db";
import { navigate, useSettings } from "../hooks";
import { speak, useSpanishVoice } from "../speech";
import type { Settings } from "../lib/types";
import { PageHeader, Section, Toggle } from "../components/ui";

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <div className="flex items-center gap-2">
        <button className="btn" onClick={() => onChange(Math.max(min, value - 1))} aria-label={`${label} weniger`}>−</button>
        <span className="min-w-10 text-center font-bold">{value}</span>
        <button className="btn" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`${label} mehr`}>+</button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const s = useSettings();
  const voice = useSpanishVoice();
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const save = (patch: Partial<Settings>) => void saveSettings(patch);

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
  }, []);

  return (
    <div>
      <PageHeader title="Einstellungen" />

      <Section title="Lernen">
        <NumberField label="Neue Karten pro Tag" value={s.newCardsPerDay} min={0} max={100} onChange={(v) => save({ newCardsPerDay: v })} />
        <NumberField label="Max. Wiederholungen" value={s.maxReviewsPerDay} min={10} max={999} onChange={(v) => save({ maxReviewsPerDay: v })} />
        <NumberField label="Neuer Tag ab (Uhr)" value={s.dayStartsAtHour} min={0} max={12} onChange={(v) => save({ dayStartsAtHour: v })} />
        <div>
          <span className="label">Modus</span>
          <div className="grid grid-cols-2 gap-2">
            <button className={s.studyMode === "type" ? "btn-primary" : "btn"} onClick={() => save({ studyMode: "type" })} aria-pressed={s.studyMode === "type"}>
              ⌨️ Eintippen
            </button>
            <button className={s.studyMode === "flip" ? "btn-primary" : "btn"} onClick={() => save({ studyMode: "flip" })} aria-pressed={s.studyMode === "flip"}>
              🔄 Umdrehen
            </button>
          </div>
          <p className="muted mt-1">Eintippen prüft ehrlicher.</p>
        </div>
      </Section>

      <Section title="Antwort prüfen">
        <NumberField label="Tippfehler erlaubt" value={s.typoTolerance} min={0} max={2} onChange={(v) => save({ typoTolerance: v })} />
        <Toggle label="Artikel ist Pflicht (la mesa)" checked={s.requireArticle} onChange={(v) => save({ requireArticle: v })} />
        <Toggle label="Kürzel: a' → á, n~ → ñ" checked={s.accentShortcuts} onChange={(v) => save({ accentShortcuts: v })} />
      </Section>

      <Section title="Audio">
        <p>
          Spanische Stimme:{" "}
          {voice === null ? "…" : voice ? <b>✓ gefunden</b> : <b className="text-red-700 dark:text-red-300">✗ nicht gefunden</b>}
        </p>
        {voice === false && (
          <p className="muted">iPhone/iPad: Einstellungen → Bedienungshilfen → Gesprochene Inhalte → Stimmen → Spanisch laden.</p>
        )}
        <Toggle label="Automatisch vorlesen" checked={s.autoPlayAudio} onChange={(v) => save({ autoPlayAudio: v })} />
        <div>
          <label className="label" htmlFor="rate">Tempo: {s.speechRate.toFixed(2).replace(".", ",")}</label>
          <input id="rate" type="range" min={0.5} max={1.2} step={0.05} value={s.speechRate} className="w-full accent-orange-700" onChange={(e) => save({ speechRate: Number(e.target.value) })} />
        </div>
        <button className="btn" onClick={() => speak("Hola, ¿qué tal? La mesa es grande.", s.speechRate)}>🔊 Testen</button>
      </Section>

      <Section title="Aussehen">
        <div>
          <label className="label" htmlFor="font">Schriftgröße: {s.fontSize} px</label>
          <input id="font" type="range" min={20} max={32} step={1} value={s.fontSize} className="w-full accent-orange-700" onChange={(e) => save({ fontSize: Number(e.target.value) })} />
        </div>
        <Toggle label="Dunkler Modus" checked={s.darkMode} onChange={(v) => save({ darkMode: v })} />
        <Toggle label="Farben: el = blau, la = rot" checked={s.genderColors} onChange={(v) => save({ genderColors: v })} />
      </Section>

      <Section title="Daten">
        <p>
          Speicher: {persisted ? <b>✓ dauerhaft</b> : <span>normal</span>}
        </p>
        <button className="btn w-full" onClick={() => navigate("/data")}>💾 Backup &amp; Import</button>
      </Section>
    </div>
  );
}
