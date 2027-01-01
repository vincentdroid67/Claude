import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, saveSettings } from "../db";
import { fileLink } from "../lib/recordings";
import { foundRecordings, loadRecordings, type LoadProgress } from "../recordings";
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

/** Look up and download real recordings for all words and verb forms, and say who speaks (licence). */
function RealVoices() {
  const texts = useLiveQuery(async () => {
    const [words, forms] = await Promise.all([db.words.toArray(), db.verbForms.toArray()]);
    return [...words.map((w) => w.spanish), ...forms.map((f) => f.form)];
  }, []);
  const [progress, setProgress] = useState<LoadProgress | null>(null);
  const [running, setRunning] = useState(false);
  const [credits, setCredits] = useState(foundRecordings);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => () => abort.current?.abort(), []); // leaving the page stops it; it goes on next time

  async function load() {
    if (!texts || running) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    setRunning(true);
    const result = await loadRecordings(texts, setProgress, { signal: ctrl.signal });
    setProgress(result);
    setRunning(false);
    setCredits(foundRecordings());
  }

  const status = !progress
    ? credits.length > 0 && `Echte Stimme: ${credits.length} Wörter.`
    : progress.stop === "busy"
      ? "Wikimedia ist gerade überlastet. Tippe später noch einmal."
      : progress.stop === "offline"
        ? "Wikimedia antwortet gerade nicht. Tippe später noch einmal."
        : progress.stop === "cancelled"
          ? "Gestoppt."
          : running
            ? `Geprüft: ${progress.done} von ${progress.total}. Echte Stimme: ${progress.found}.`
            : `Fertig. Echte Stimme: ${progress.found} von ${progress.total}.`;
  // VoiceOver: only the start and the result, not every counted word.
  const spoken = running ? "Lädt." : progress ? status : "";
  const unsaved = !running && progress && progress.unsaved > 0 ? "Speicher voll: nicht alle gehen ohne Internet." : "";

  return (
    <>
      <button className="btn w-full" disabled={!texts?.length && !running} onClick={running ? () => abort.current?.abort() : load}>
        {running ? "Stopp" : "Für alle Wörter laden"}
      </button>
      <p className="text-mute">Etwa 1 Sekunde pro Wort. Lass die Seite offen. Danach gehen die Aufnahmen auch ohne Internet.</p>
      {status && <p className="font-semibold">{status}</p>}
      {unsaved && <p className="font-semibold text-almost">{unsaved}</p>}
      <p className="sr-only" role="status">
        {spoken} {unsaved}
      </p>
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
        <p className="text-mute">Muttersprachler von Wikimedia. Nur einzelne Wörter. Fehlt eine Aufnahme, spricht die iPhone-Stimme.</p>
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
