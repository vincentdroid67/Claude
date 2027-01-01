import { useEffect, useState, type ChangeEvent } from "react";
import type { Update } from "./App";
import { BACKUP_TEXT, download, saveBackup, sharesFiles } from "./backup";
import { Bar } from "./Bar";
import { Bars, Columns, LineChart } from "./charts";
import { focusTitle } from "./focus";
import { LensBar } from "./LensBar";
import { dayMonth, muscles, total, weeks } from "./stats";
import { keep, parseState, PREVIOUS_KEY } from "./store";
import { addStartPlan, backupTime, emptyState, fmt, missingInBackup, progress, setsText, setText, type Curve, type Session, type State } from "./training";

const longDate = (t: number) => new Date(t).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long", year: "numeric" });

export function History({ state, update }: { state: State; update: Update }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [now, setNow] = useState(Date.now);
  // A phone keeps the app open for days: then "Diese Woche" must not stay the old week.
  useEffect(() => {
    const look = () => { if (document.visibilityState === "visible") setNow(Date.now()); };
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, []);
  // newest name wins, so a renamed exercise appears once
  const names = new Map(state.sessions.flatMap((s) => s.entries.map((e) => [e.exId, e.name] as const)));
  for (const ex of state.days.flatMap((d) => d.exercises)) if (names.has(ex.id)) names.set(ex.id, ex.name);
  const exId = picked && names.has(picked) ? picked : names.keys().next().value;
  const curve = exId ? progress(state, exId) : null;

  const remove = (session: Session) => {
    if (!confirm(`Training vom ${longDate(session.date)} löschen?`)) return;
    update((s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== session.id) }));
    focusTitle();
  };

  return (
    <>
      <Bar title="Verlauf" />
      {!curve && <p className="lead">Nach dem ersten Training kommen hier deine Statistiken.</p>}
      {curve && <Totals state={state} />}
      {curve && (
        <section aria-label="Kraft">
          <h2>Deine Kraft</h2>
          <label className="field">Übung
            <select value={exId} onChange={(e) => setPicked(e.target.value)}>
              {[...names].map(([id, name]) => <option key={id} value={id}>{name || "Übung ohne Namen"}</option>)}
            </select>
          </label>
          <p className="quiet">{meaning(curve)}</p>
          {curve.points.length > 1
            ? <LineChart key={exId} points={curve.points} unit={curve.unit} label={`${names.get(exId!)}: von ${fmt(curve.points[0].value)} auf ${fmt(curve.points.at(-1)!.value)} ${curve.unit} in ${curve.points.length} Trainings`}
                note={(i) => `${dayMonth(curve.points[i].date)}${curve.unit === "kg" ? `: ${setText(curve.points[i].set, curve.kind)}` : ""}`} />
            : <p>Bisher {curve.estimated && "etwa "}{fmt(curve.points[0].value)} {curve.unit}. Ab dem zweiten Training kommt die Kurve.</p>}
        </section>
      )}
      {curve && <Weekly state={state} now={now} />}
      <Muscles state={state} now={now} />
      {curve && <h2 className="over">Alle Trainings</h2>}
      {[...state.sessions].reverse().map((s) => (
        <details key={s.id}>
          <summary><strong>{s.dayName}</strong> <span>{longDate(s.date)}</span></summary>
          <dl>{s.entries.map((e) => <div key={e.exId}><dt>{e.name || "Übung ohne Namen"}</dt><dd>{setsText(e.sets, e)}</dd></div>)}</dl>
          <button className="text danger" onClick={() => remove(s)}>Training löschen</button>
        </details>
      ))}
      <Backup state={state} update={update} />
    </>
  );
}

const meaning = ({ unit, kind, estimated }: Curve) =>
  estimated ? `Geschätzt: So viel schaffst du 1 Mal${kind.load === "pair" ? ", je Hantel" : ""}.`
    : `${unit === "Sekunden" ? "Längste Zeit" : unit === "Mal" ? "Bester Satz" : kind.load === "extra" ? "Meistes Extra-Gewicht" : "Schwerster Satz"} pro Training`;

const MEASURES = { kg: "Kilo", sets: "Sätze", days: "Tage" } as const;
type Measure = keyof typeof MEASURES;
const inWords = (n: number, what: Measure) => `${fmt(n)} ${what === "kg" ? "kg" : what === "sets" ? (n === 1 ? "Satz" : "Sätze") : n === 1 ? "Tag" : "Tage"}`;

function Totals({ state }: { state: State }) {
  const sum = total(state.sessions), count = state.sessions.length;
  return (
    <section aria-label="Gesamt" className="tiles">
      <p><strong>{fmt(count)}</strong> {count === 1 ? "Training" : "Trainings"}</p>
      <p><strong>{fmt(sum.sets)}</strong> {sum.sets === 1 ? "Satz" : "Sätze"}</p>
      <p><strong>{fmt(sum.kg)}</strong> kg bewegt</p>
    </section>
  );
}

function Weekly({ state, now }: { state: State; now: number }) {
  const [measure, setMeasure] = useState<Measure>("kg");
  const list = weeks(state, now);
  const name = (i: number) => (i === list.length - 1 ? "Diese Woche" : i === list.length - 2 ? "Letzte Woche" : `Woche ab ${dayMonth(list[i].start)}`);
  return (
    <section aria-label="Pro Woche">
      <h2>Pro Woche</h2>
      <LensBar kind="segments" label="Was zeigen?" items={(Object.keys(MEASURES) as Measure[]).map((id) => ({ id, label: MEASURES[id] }))} value={measure} onPick={setMeasure} />
      <Columns label={`Die letzten ${list.length} Wochen`} items={list.map((w, i) => ({ value: w[measure], text: inWords(w[measure], measure), note: name(i) }))} />
    </section>
  );
}

function Muscles({ state, now }: { state: State; now: number }) {
  const list = muscles(state, now);
  if (!list.length) return null;
  return (
    <section aria-label="Muskeln">
      <h2>Sätze pro Muskel</h2>
      <p className="quiet">In den letzten 4 Wochen</p>
      <Bars items={list.map((m) => ({ name: m.name, value: m.sets, text: inWords(m.sets, "sets") }))} />
    </section>
  );
}

function FileButton({ onState }: { onState: (next: State) => void }) {
  const [wrong, setWrong] = useState(false);
  const read = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    let next: State | null = null;
    try {
      next = parseState(await file.text());
    } catch {
      // not a gym log: the message below says so
    }
    input.value = "";
    setWrong(next === null);
    if (next) onState({ ...next, backup: backupTime(next) }); // the file is still there
  };
  return (
    <>
      <label className="wide file">Sicherung einspielen<input type="file" accept=".json,application/json" onChange={read} /></label>
      {wrong && <p className="wrong" role="alert">Das ist keine Gym-Sicherung. Nimm eine Datei, die mit „gym-log“ anfängt.</p>}
    </>
  );
}

const summary = (s: State) => {
  const last = s.sessions.at(-1);
  const weights = s.weights?.length ?? 0;
  return `${last ? `${s.sessions.length} Trainings, letztes: ${longDate(last.date)}` : "kein Training"}, ${weights === 1 ? "1 Gewicht" : `${weights} Gewichte`}`;
};

function Backup({ state, update }: { state: State; update: Update }) {
  const [message, setMessage] = useState("");
  const previous = localStorage.getItem(PREVIOUS_KEY);

  const replace = (next: State, done: string) => {
    if (state.days.length || state.sessions.length || state.weights?.length) {
      if (!confirm(`Alles ersetzen?\n\nNeu: ${summary(next)}\nJetzt: ${summary(state)}`)) return;
      if (!keep(localStorage, PREVIOUS_KEY, JSON.stringify(state))) {
        if (!confirm("Der Speicher ist voll. Du kannst das nicht rückgängig machen. Trotzdem ersetzen?")) return;
        localStorage.removeItem(PREVIOUS_KEY); // an older copy would undo to the wrong state
      }
    }
    update(() => addStartPlan(next)); // a file from an older version does not have it yet
    setMessage(done);
  };
  const undo = () => {
    try {
      replace(parseState(previous!), "Rückgängig gemacht.");
    } catch {
      setMessage("Das geht nicht mehr. Nimm eine Sicherungs-Datei.");
    }
  };
  return (
    <section aria-label="Sicherung">
      <h2>Sicherung</h2>
      <p className="quiet">Deine Daten liegen nur auf diesem Gerät. Löschst du die App, sind sie weg.</p>
      {(state.sessions.length > 0 || !!state.weights?.length) && <p>{missingInBackup(state)}</p>}
      {sharesFiles && <p>Tippe auf den Knopf, dann auf „In Dateien sichern“.</p>}
      <button className="wide" onClick={() => { setMessage(""); void saveBackup(state, update).then((o) => setMessage(BACKUP_TEXT[o])); }}>Sicherung speichern</button>
      <FileButton onState={(next) => replace(next, "Sicherung eingespielt.")} />
      {previous !== null && <button className="text" onClick={undo}>Einspielen rückgängig machen</button>}
      <p role="status">{message}</p>
    </section>
  );
}

/** Shown instead of the app when the saved data cannot be read. */
export function Rescue({ text, goOn }: { text: string; goOn: (next: State) => void }) {
  return (
    <>
      <Bar title="Daten nicht lesbar" />
      <p className="lead">Es wurde nichts gelöscht. Speichere zuerst die alten Daten.</p>
      <button className="primary glass" onClick={() => void download(text, "gym-defekt")}>Alte Daten speichern</button>
      <button className="wide" onClick={() => location.reload()}>Noch einmal versuchen</button>
      <FileButton onState={goOn} />
      <button className="text danger" onClick={() => { if (confirm("Mit leerer App neu anfangen?")) goOn(emptyState()); }}>Neu anfangen</button>
    </>
  );
}
