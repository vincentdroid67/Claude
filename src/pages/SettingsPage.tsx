import { useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, saveSettings } from "../db";
import { fileLink, recordingKey } from "../lib/recordings";
import { autoLoadState, foundRecordings, onAutoLoad, startAutoLoad, storedRecording } from "../recordings";
import { navigate, usePersisted, useSettings } from "../hooks";
import { speak, useSpanishVoices } from "../speech";
import { couldSoundBetter, pickVoice, voiceLabel } from "../lib/voices";
import type { Settings, StudyMode, Tense } from "../lib/types";
import { TENSE_LABELS, TENSES } from "../lib/conjugation";
import { Choice, Icon, PageHeader, Section, Toggle } from "../components/ui";

function NumberField({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span>{label}</span>
      <div className="flex items-center gap-1">
        <button className="btn px-0" onClick={() => onChange(Math.max(min, value - 1))} aria-label={`${label}: weniger`}>−</button>
        <span className="min-w-[2.2rem] text-center font-semibold tabular-nums">{value}</span>
        <button className="btn px-0" onClick={() => onChange(Math.min(max, value + 1))} aria-label={`${label}: mehr`}>+</button>
      </div>
    </div>
  );
}

/**
 * Real recordings: the app loads them by itself in the background (App starts it).
 * Here: how many words have a real voice, how many the device voice, the state, and who speaks (licence).
 */
function RealVoices() {
  const texts = useLiveQuery(async () => {
    const [words, forms] = await Promise.all([db.words.toArray(), db.verbForms.toArray()]);
    return [...words.map((w) => w.spanish), ...forms.map((f) => f.form)];
  }, []);
  const state = useSyncExternalStore(onAutoLoad, autoLoadState);
  if (!texts) return null;

  const keys = [...new Set(texts.map(recordingKey).filter((k): k is string => !!k))];
  const real = keys.filter((k) => storedRecording(k)).length;
  const credits = foundRecordings();
  const p = state.progress;
  const stopped = !state.running && (p?.stop === "busy" || p?.stop === "offline");
  const note = state.running
    ? `Lädt im Hintergrund: ${p?.done ?? 0} von ${p?.total ?? keys.length}.`
    : stopped
      ? "Wikimedia antwortet gerade nicht. Die App versucht es beim nächsten Öffnen wieder."
      : "";
  const unsaved = !state.running && p && p.unsaved > 0 ? "Speicher voll: nicht alle gehen ohne Internet." : "";
  // VoiceOver: only the start and the end, not every counted word.
  const spoken = state.running ? "Lädt echte Stimmen." : p && !p.stop ? `Fertig. Echte Stimme: ${real}. iPhone-Stimme: ${keys.length - real}.` : note;

  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[1rem] bg-raised px-4 py-3">
          <div className="text-[2rem] leading-none font-[300] tabular-nums">{real}</div>
          <div className="mt-1 text-mute">Echte Stimme</div>
        </div>
        <div className="rounded-[1rem] bg-raised px-4 py-3">
          <div className="text-[2rem] leading-none font-[300] tabular-nums">{keys.length - real}</div>
          <div className="mt-1 text-mute">iPhone-Stimme</div>
        </div>
      </div>
      <p className="text-mute">Gezählt: Wörter und Verbformen. Sätze spricht immer die iPhone-Stimme.</p>
      {note && <p className="font-semibold">{note}</p>}
      {unsaved && <p className="font-semibold text-almost">{unsaved}</p>}
      <p className="sr-only" role="status">
        {spoken} {unsaved}
      </p>
      {stopped && (
        <button className="btn w-full" onClick={() => startAutoLoad(texts)}>
          Nochmal versuchen
        </button>
      )}
      {credits.length > 0 && (
        <details>
          <summary className="cursor-pointer font-semibold">Wer spricht? ({credits.length})</summary>
          <ul className="mt-2 space-y-1">
            {credits.map(({ word, r }) => (
              <li key={word}>
                <a className="underline" href={fileLink(r.file)} target="_blank" rel="noreferrer">
                  <span lang="es">{word}</span>
                  <span className="sr-only">, Datei bei Wikimedia</span>
                </a>
                : {r.speaker}, {r.license}
              </li>
            ))}
          </ul>
          <p className="mt-2 text-mute">Aufnahmen: Lingua Libre, Wikimedia Commons.</p>
        </details>
      )}
    </>
  );
}

export default function SettingsPage() {
  const s = useSettings();
  const voices = useSpanishVoices();
  const inUse = voices ? pickVoice(voices, s.voiceURI) : null;
  const persisted = usePersisted();
  const save = (patch: Partial<Settings>) => void saveSettings(patch);
  const setMode = (studyMode: StudyMode) => save({ studyMode });
  const toggleTense = (t: Tense) =>
    save({ conjTenses: TENSES.filter((x) => (x === t ? !s.conjTenses.includes(t) : s.conjTenses.includes(x))) });

  return (
    <div>
      <PageHeader title="Einstellungen" back="/" />

      <Section title="Lernen">
        <NumberField label="Neue Wörter pro Tag" value={s.newCardsPerDay} min={0} max={100} onChange={(v) => save({ newCardsPerDay: v })} />
        <NumberField label="Höchstens Wiederholungen" value={s.maxReviewsPerDay} min={10} max={999} onChange={(v) => save({ maxReviewsPerDay: v })} />
        <NumberField label="Neuer Tag ab (Uhr)" value={s.dayStartsAtHour} min={0} max={12} onChange={(v) => save({ dayStartsAtHour: v })} />
        <div>
          <p className="label">Deutsch → Spanisch</p>
          <div className="grid grid-cols-2 gap-2">
            <Choice active={s.studyMode === "type"} onClick={() => setMode("type")}>Eintippen</Choice>
            <Choice active={s.studyMode === "flip"} onClick={() => setMode("flip")}>Umdrehen</Choice>
          </div>
          <p className="mt-2 text-mute">Eintippen prüft Schreibweise und Artikel. Spanisch → Deutsch geht immer ohne Tippen.</p>
        </div>
      </Section>

      <Section title="Verbformen">
        <p className="label">Diese Zeiten trägt die App bei jedem Verb ein</p>
        <div className="grid grid-cols-2 gap-2">
          {TENSES.map((t) => (
            <Choice key={t} active={s.conjTenses.includes(t)} onClick={() => toggleTense(t)}>
              {TENSE_LABELS[t]}
            </Choice>
          ))}
        </div>
        <p className="mt-2 text-mute">Pro Zeit 6 Formen je Verb. Abgewählt? Schon eingetragene Formen bleiben.</p>
      </Section>

      <Section title="Antwort prüfen">
        <NumberField label="Erlaubte Tippfehler" value={s.typoTolerance} min={0} max={2} onChange={(v) => save({ typoTolerance: v })} />
        <Toggle label="Artikel ist Pflicht (la mesa)" checked={s.requireArticle} onChange={(v) => save({ requireArticle: v })} />
        <Toggle label="Kürzel: a' wird á, n~ wird ñ" checked={s.accentShortcuts} onChange={(v) => save({ accentShortcuts: v })} />
      </Section>

      <Section title="Audio">
        {voices === null && <p>Spanische Stimme: wird gesucht</p>}
        {voices?.length === 0 && (
          <p>
            Spanische Stimme: <b className="text-bad">✗ nicht gefunden</b>
          </p>
        )}
        {voices && voices.length > 0 && (
          <div>
            <label className="label" htmlFor="voice">
              Stimme
            </label>
            <select id="voice" className="field" value={inUse && s.voiceURI === inUse.voiceURI ? s.voiceURI : ""} onChange={(e) => save({ voiceURI: e.target.value })}>
              <option value="">Automatisch</option>
              {voices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {voiceLabel(v)}
                </option>
              ))}
            </select>
            {inUse && <p className="mt-2 text-mute">Jetzt: {voiceLabel(inUse)}</p>}
          </div>
        )}
        {voices !== null && couldSoundBetter(inUse) && (
          <div className="rounded-[1rem] bg-almost/10 px-4 py-3">
            <p className="font-semibold text-almost">{inUse ? "Klingt die Stimme wie ein Roboter?" : "So lädst du eine Stimme:"}</p>
            {inUse && <p>Lade eine bessere. Sie ist kostenlos.</p>}
            <ol className="mt-1 list-decimal space-y-1 pl-6">
              <li>iPhone-Einstellungen öffnen</li>
              <li>Bedienungshilfen → Gesprochene Inhalte → Stimmen (in neuem iOS vielleicht: Lesen & Sprechen)</li>
              <li>Spanisch → Spanien</li>
              <li>Stimme mit „Premium“ laden. Gibt es keine? Dann „Verbessert“.</li>
              <li>Diese App ganz schließen und neu öffnen</li>
            </ol>
            <p className="mt-2 text-mute">Nicht gefunden? Oben in den Einstellungen nach „Stimmen“ suchen.</p>
          </div>
        )}
        <Toggle label="Automatisch vorlesen" checked={s.autoPlayAudio} onChange={(v) => save({ autoPlayAudio: v })} />
        <div>
          <label className="label" htmlFor="rate">Tempo: {s.speechRate.toFixed(2).replace(".", ",")}</label>
          <input id="rate" type="range" min={0.5} max={1.2} step={0.05} value={s.speechRate} className="h-[2.1rem] w-full" onChange={(e) => save({ speechRate: Number(e.target.value) })} />
        </div>
        <button className="btn" onClick={() => speak("Hola, ¿qué tal? La mesa es grande.", s.speechRate)}>
          <Icon name="speaker" /> Testen
        </button>
      </Section>

      <Section title="Echte Stimmen">
        <Toggle label="Echte Stimmen (Internet)" checked={s.realRecordings} onChange={(v) => save({ realRecordings: v })} />
        <p className="text-mute">Muttersprachler von Wikimedia. Die App lädt sie von selbst, solange sie offen ist. WLAN ist besser.</p>
        {s.realRecordings && <RealVoices />}
      </Section>

      <Section title="Aussehen">
        <div>
          <label className="label" htmlFor="font">Schriftgröße: {s.fontSize} px</label>
          <input id="font" type="range" min={20} max={32} step={1} value={s.fontSize} className="h-[2.1rem] w-full" onChange={(e) => save({ fontSize: Number(e.target.value) })} />
        </div>
        <Toggle label="Farben: el blau, la rot" checked={s.genderColors} onChange={(v) => save({ genderColors: v })} />
        <Toggle label="Silben farbig (ven·ta·na)" checked={s.syllableColors} onChange={(v) => save({ syllableColors: v })} />
      </Section>

      <Section title="Daten">
        <p>
          Speicher:{" "}
          {persisted === true ? (
            <b className="text-good">✓ dauerhaft geschützt</b>
          ) : persisted === false ? (
            <b className="text-bad">✗ nicht geschützt</b>
          ) : (
            <span>unbekannt</span>
          )}
        </p>
        {persisted === false && <p className="text-mute">Ist der Speicher voll, kann iOS deine Daten löschen. Mach regelmäßig ein Backup.</p>}
        <button className="btn w-full" onClick={() => navigate("/data")}>
          <Icon name="save" /> Backup und Import
        </button>
      </Section>

      <p className="mb-4 text-mute">Planer: FSRS. Ziel: 90 % behalten. Gründe stehen in research.md.</p>
    </div>
  );
}
