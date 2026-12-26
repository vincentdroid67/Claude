import { useState, type ChangeEvent } from "react";
import type { Update } from "./App";
import { parseState } from "./store";
import { fmt, progress, setText, type Point, type Session, type State } from "./training";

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
    if (confirm(`Training vom ${longDate(session.date)} löschen?`))
      update((s) => ({ ...s, sessions: s.sessions.filter((x) => x.id !== session.id) }));
  };

  return (
    <>
      <h1>Verlauf</h1>
      {!curve && <p className="lead">Hier siehst du nach dem ersten Training, ob du stärker wirst.</p>}
      {curve && (
        <section aria-label="Kurve">
          <label className="field">Übung
            <select value={exId} onChange={(e) => setPicked(e.target.value)}>
              {[...names].map(([id, name]) => <option key={id} value={id}>{name || "Übung ohne Namen"}</option>)}
            </select>
          </label>
          <p className="quiet">{curve.unit === "kg" ? "Schwerster Satz pro Training" : "Meiste Wiederholungen pro Training"}</p>
          {curve.points.length > 1
            ? <Chart key={exId} points={curve.points} unit={curve.unit} />
            : <p>Bisher {fmt(curve.points[0].value)} {curve.unit.replace(".", "")}. Ab dem zweiten Training kommt die Kurve.</p>}
        </section>
      )}
      {[...state.sessions].reverse().map((s) => (
        <details key={s.id}>
          <summary><strong>{s.dayName}</strong> <span>{longDate(s.date)}</span></summary>
          <dl>{s.entries.map((e) => <div key={e.exId}><dt>{e.name}</dt><dd>{e.sets.map((x) => setText(x)).join(", ")}</dd></div>)}</dl>
          <button className="text danger" onClick={() => remove(s)}>Training löschen</button>
        </details>
      ))}
      <Backup state={state} update={update} />
    </>
  );
}

const W = 340, H = 180, LEFT = 12, RIGHT = 12, TOP = 34, BOTTOM = 30;

function Chart({ points, unit }: { points: Point[]; unit: string }) {
  const [index, setIndex] = useState(points.length - 1);
  const at = Math.min(index, points.length - 1);
  const values = points.map((p) => p.value);
  const low = Math.min(...values), span = Math.max(...values) - low;
  const x = (i: number) => LEFT + (i / (points.length - 1)) * (W - LEFT - RIGHT);
  const y = (v: number) => (span ? H - BOTTOM - 8 - ((v - low) / span) * (H - TOP - BOTTOM - 8) : (H + TOP - BOTTOM) / 2);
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
      <polyline points={points.map((q, i) => `${x(i)},${y(q.value)}`).join(" ")} />
      <circle cx={x(at)} cy={y(p.value)} r="6" />
      <text className="value" x={x(at)} y="18" textAnchor={anchor}>{fmt(p.value)} {unit}</text>
      <text x={x(at)} y={H - 8} textAnchor={anchor}>{shortDate(p.date)}</text>
    </svg>
  );
}

function Backup({ state, update }: { state: State; update: Update }) {
  const [message, setMessage] = useState("");
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: "application/json" }));
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    Object.assign(document.createElement("a"), { href: url, download: `gym-log-${day}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  const restore = async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const next = parseState(await file.text());
      if ((state.days.length || state.sessions.length) &&
        !confirm(`Alles ersetzen? Die Datei hat ${next.sessions.length} Trainings, hier sind ${state.sessions.length}.`)) return;
      update(() => next);
      setMessage("Sicherung eingespielt.");
    } catch {
      setMessage("Das ist keine Gym-Sicherung. Nimm eine Datei, die mit „gym-log“ anfängt.");
    } finally {
      input.value = "";
    }
  };
  return (
    <section aria-label="Sicherung">
      <h2>Sicherung</h2>
      <p className="quiet">Deine Daten liegen nur auf diesem Gerät.</p>
      <button className="wide" onClick={download}>Sicherung speichern</button>
      <label className="wide file">Sicherung einspielen<input type="file" accept=".json,application/json" onChange={restore} /></label>
      <p role="status">{message}</p>
    </section>
  );
}
