import { useState } from "react";
import type { Update } from "./App";
import { Bar } from "./Bar";
import { focusTitle } from "./focus";
import { nativeSwitch } from "./glass";
import { NumberField } from "./NumberField";
import { dayLabel, newExercise, newId, removeDay, repsText, setKind, topReps, weightText, type Day, type Exercise, type State } from "./training";

export function Plan({ state, update }: { state: State; update: Update }) {
  const [open, setOpen] = useState<string | null>(null);
  const rowId = (ex: Exercise) => `uebung-${ex.id}`;
  const setDay = (id: string, change: (d: Day) => Day) =>
    update((s) => ({ ...s, days: s.days.map((d) => (d.id === id ? change(d) : d)) }));

  const addDay = () => update((s) => ({ ...s, days: [...s.days, { id: newId(), name: `Tag ${s.days.length + 1}`, exercises: [] }] }));
  const askRemoveDay = (day: Day) => {
    if (!confirm(`„${dayLabel(day)}“ löschen? Dein Verlauf bleibt.`)) return;
    update((s) => removeDay(s, day.id));
    focusTitle();
  };
  const addExercise = (day: Day) => {
    const ex = newExercise();
    setDay(day.id, (d) => ({ ...d, exercises: [...d.exercises, ex] }));
    setOpen(ex.id);
  };
  const removeExercise = (day: Day, ex: Exercise) => {
    if (ex.name && !confirm(`„${ex.name}“ löschen? Dein Verlauf bleibt.`)) return;
    setDay(day.id, (d) => ({ ...d, exercises: d.exercises.filter((e) => e.id !== ex.id) }));
    focusTitle();
  };

  return (
    <>
      <Bar title="Dein Plan" />
      {!state.days.length && <p className="lead">Lege deinen ersten Trainingstag an.</p>}
      {state.days.map((day) => (
        <section key={day.id} aria-label={dayLabel(day)}>
          <label className="field">Name des Tages
            <input value={day.name} onChange={(e) => setDay(day.id, (d) => ({ ...d, name: e.target.value }))} />
          </label>
          <ul className="plan-list">
            {day.exercises.map((ex) => {
              const change = (c: Partial<Exercise>) =>
                setDay(day.id, (d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === ex.id ? { ...e, ...c } : e)) }));
              return (
                <li key={ex.id}>
                  <button id={rowId(ex)} className="plan-row" aria-expanded={open === ex.id} onClick={() => setOpen(open === ex.id ? null : ex.id)}>
                    <strong>{ex.name || "Neue Übung"}</strong>
                    <span>{ex.sets === 1 ? "1 Satz, " : `${ex.sets} Sätze, je `}{repsText(ex.repMin < topReps(ex) ? `${ex.repMin} bis ${topReps(ex)}` : ex.repMin, ex)}</span>
                  </button>
                  {open === ex.id && <ExerciseForm ex={ex} change={change} setKind={(kind) => update((s) => setKind(s, ex.id, kind))} remove={() => removeExercise(day, ex)} close={() => { setOpen(null); document.getElementById(rowId(ex))?.focus(); }} />}
                </li>
              );
            })}
          </ul>
          <button className="wide" onClick={() => addExercise(day)}>Übung hinzufügen</button>
          <button className="text danger" onClick={() => askRemoveDay(day)}>Tag löschen</button>
        </section>
      ))}
      <button className={state.days.length ? "wide" : "primary glass"} onClick={addDay}>Trainingstag hinzufügen</button>
    </>
  );
}

const LOADS = { plain: "Stange, Gerät oder Kabel", pair: "2 Hanteln", extra: "Körper + Extra-Gewicht", none: "Nur der Körper" };

function ExerciseForm({ ex, change, setKind, remove, close }: { ex: Exercise; change: (c: Partial<Exercise>) => void; setKind: (kind: Partial<Exercise>) => void; remove: () => void; close: () => void }) {
  const unit = ex.seconds ? "Sekunden" : "Mal";
  const more = ex.seconds ? 5 : 1;
  return (
    <div className="unfold form"><div>
      <label className="field">Übung
        <input autoFocus={!ex.name} value={ex.name} placeholder="z. B. Bankdrücken" onChange={(e) => change({ name: e.target.value })} />
      </label>
      <label className="field">Gewicht
        <select value={ex.bodyweight ? "none" : ex.load ?? "plain"} onChange={(e) => {
          const load = e.target.value;
          setKind({ bodyweight: load === "none", load: load === "pair" || load === "extra" ? load : undefined });
        }}>
          {Object.entries(LOADS).map(([id, text]) => <option key={id} value={id}>{text}</option>)}
        </select>
      </label>
      <label className="switch">Sekunden zählen
        <input type="checkbox" {...nativeSwitch} className={nativeSwitch ? undefined : "toggle"} checked={!!ex.seconds}
          onChange={(e) => setKind(e.target.checked ? { seconds: true, repMin: 30, repMax: 30 } : { seconds: undefined, repMin: 8, repMax: 12 })} />
      </label>
      <NumberField label="Sätze" value={ex.sets} step={1} min={1} max={20} whole onChange={(sets) => change({ sets })} />
      <NumberField label={`${unit}, mindestens`} value={ex.repMin} step={more} min={1} whole onChange={(repMin) => change({ repMin })} />
      <NumberField label={`${unit}, höchstens`} value={ex.repMax} step={more} min={1} whole onChange={(repMax) => change({ repMax })} />
      {ex.bodyweight ? <p className="quiet">{ex.repMin < topReps(ex) ? `Nächstes Training: ${more} mehr. Höchstens ${repsText(topReps(ex), ex)}.` : "Diese Zahl bleibt immer gleich."}</p> : (
        <>
          <NumberField label="Erstes Gewicht (kg)" value={ex.startWeight} step={2.5} onChange={(startWeight) => change({ startWeight })} />
          <NumberField label="Steigern um (kg)" value={ex.step} step={0.5} min={0.5} onChange={(step) => change({ step })} />
          <p className="quiet">Alle Sätze {repsText(topReps(ex), ex)} geschafft? Dann {weightText(ex.step)} mehr{ex.load === "pair" && " je Hantel"}.</p>
        </>
      )}
      <button className="wide" onClick={close}>Fertig</button>
      <button className="text danger" onClick={remove}>Übung löschen</button>
    </div></div>
  );
}
