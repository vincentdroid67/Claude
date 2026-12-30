import { useState, type ChangeEvent } from "react";
import type { Update } from "./App";
import { Bar } from "./Bar";
import { focusTitle } from "./focus";
import { keep, parseState, PREVIOUS_KEY } from "./store";
import { addStartPlan, emptyState, fmt, progress, setsText, type Kind, type Point, type Session, type State } from "./training";

const longDate = (t: number) => new Date(t).toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long", year: "numeric" });
const shortDate = (t: number) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "numeric" });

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
          <p className="quiet">{best(curve.unit, curve.kind)} pro Training</p>
          {curve.points.length > 1
            ? <Chart key={exId} points={curve.points} unit={curve.unit} />
            : <p>Bisher {fmt(curve.points[0].value)} {curve.unit}. Ab dem zweiten Training kommt die Kurve.</p>}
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

const best = (unit: string, kind: Kind) =>
  unit === "Sekunden" ? "Längste Zeit" : unit === "Mal" ? "Bester Satz"
    : kind.load === "extra" ? "Meistes Extra-Gewicht" : kind.load === "pair" ? "Schwerster Satz, eine Hantel" : "Schwerster Satz";

const W = 340, H = 180, LEFT = 12, RIGHT = 12, TOP = 34, BOTTOM = 30;

function Chart({ points, unit }: { points: Point[]; unit: string }) {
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
      <text x={x(at)} y={H - 8} textAnchor={anchor}>{shortDate(p.date)}</text>
    </svg>
  );
}

async function download(text: string, name: string) {
  const now = new Date();
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  const file = new File([text], `${name}-${day}.json`, { type: "application/json" });
  // iPhone and iPad: the share sheet, with "In Dateien sichern". An app on the home screen has no list of downloads.
  if (CSS.supports("-webkit-touch-callout", "none") && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return; // closed by the person
    }
  }
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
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
    if (next) onState(next);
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
      <p className="quiet">Deine Daten liegen nur auf diesem Gerät.</p>
      <button className="wide" onClick={() => void download(JSON.stringify(state), "gym-log")}>Sicherung speichern</button>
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
