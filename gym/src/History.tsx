import { useState, type ChangeEvent } from "react";
import type { Update } from "./App";
import { BACKUP_TEXT, download, saveBackup, sharesFiles } from "./backup";
import { Bar } from "./Bar";
import { focusTitle } from "./focus";
import { keep, parseState, PREVIOUS_KEY } from "./store";
import { addStartPlan, backupTime, emptyState, fmt, notBackedUp, notBackedUpText, progress, setsText, setText, type Curve, type Session, type State } from "./training";

const longDate = (t: number) => new Date(t).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const shortDate = (t: number) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long" });

export function History({ state, update }: { state: State; update: Update }) {
  const [picked, setPicked] = useState<string | null>(null);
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
      {!curve && <p className="lead">Hier siehst du nach dem ersten Training, ob du stärker wirst.</p>}
      {curve && (
        <section aria-label="Kurve">
          <label className="field">Übung
            <select value={exId} onChange={(e) => setPicked(e.target.value)}>
              {[...names].map(([id, name]) => <option key={id} value={id}>{name || "Übung ohne Namen"}</option>)}
            </select>
          </label>
          <p className="quiet">{meaning(curve)}</p>
          {curve.points.length > 1
            ? <Chart key={exId} curve={curve} />
            : <p>Bisher {curve.estimated && "etwa "}{fmt(curve.points[0].value)} {curve.unit}. Ab dem zweiten Training kommt die Kurve.</p>}
        </section>
      )}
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

const W = 340, H = 160, LEFT = 12, RIGHT = 12, TOP = 34, BOTTOM = 10;

function Chart({ curve: { points, unit, kind } }: { curve: Curve }) {
  const [index, setIndex] = useState(points.length - 1);
  const at = Math.min(index, points.length - 1);
  const values = points.map((p) => p.value);
  const low = Math.min(...values), span = Math.max(...values) - low;
  const x = (i: number) => LEFT + (i / (points.length - 1)) * (W - LEFT - RIGHT);
  const y = (v: number) => (span ? H - BOTTOM - 8 - ((v - low) / span) * (H - TOP - BOTTOM - 8) : (H + TOP - BOTTOM) / 2);
  const line = points.map((q, i) => `${x(i)},${y(q.value)}`).join(" ");
  const p = points[at];
  const anchor = x(at) < 60 ? "start" : x(at) > W - 60 ? "end" : "middle";
  const pick = (clientX: number, box: DOMRect) => {
    const i = Math.round((((clientX - box.left) / box.width) * W - LEFT) / (W - LEFT - RIGHT) * (points.length - 1));
    setIndex(Math.max(0, Math.min(points.length - 1, i)));
  };
  return (
    <>
      <svg className="chart" viewBox={`0 0 ${W} ${H}`} role="img"
        aria-label={`Von ${fmt(values[0])} auf ${fmt(values.at(-1)!)} ${unit} in ${points.length} Trainings`}
        onPointerDown={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}
        onPointerMove={(e) => pick(e.clientX, e.currentTarget.getBoundingClientRect())}>
        <line className="axis" x1={LEFT} x2={W - RIGHT} y1={H - BOTTOM} y2={H - BOTTOM} />
        <line className="axis" x1={x(at)} x2={x(at)} y1={TOP - 8} y2={H - BOTTOM} />
        <defs>
          <linearGradient id="under" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#0091ff" stopOpacity=".42" /><stop offset="1" stopColor="#0091ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon className="area" points={`${LEFT},${H - BOTTOM} ${line} ${W - RIGHT},${H - BOTTOM}`} />
        <polyline points={line} />
        <circle cx={x(at)} cy={y(p.value)} r="6" />
        <text className="value" x={x(at)} y="18" textAnchor={anchor}>{fmt(p.value)} {unit}</text>
      </svg>
      <p className="point">{shortDate(p.date)}{unit === "kg" && `: ${setText(p.set, kind)}`}</p>
    </>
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
  return last ? `${s.sessions.length} Trainings, letztes: ${longDate(last.date)}` : "kein Training";
};

function Backup({ state, update }: { state: State; update: Update }) {
  const [message, setMessage] = useState("");
  const previous = localStorage.getItem(PREVIOUS_KEY);

  const replace = (next: State, done: string) => {
    if (state.days.length || state.sessions.length) {
      if (!confirm(`Alles ersetzen?\n\nNeu: ${summary(next)}\nJetzt: ${summary(state)}`)) return;
      if (!keep(localStorage, PREVIOUS_KEY, JSON.stringify(state))) {
        if (!confirm("Der Speicher ist voll. Du kannst das nicht rückgängig machen. Trotzdem ersetzen?")) return;
        localStorage.removeItem(PREVIOUS_KEY); // an older copy would undo to the wrong state
      }
    }
    update(() => addStartPlan(next)); // a file from an older version does not have it yet
    setMessage(done);
  };
  const open = notBackedUp(state);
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
      {state.sessions.length > 0 && <p>{open ? notBackedUpText(open) : "Alle Trainings sind gesichert."}</p>}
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
