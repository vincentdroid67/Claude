import { useState } from "react";
import type { Update } from "./App";
import { focusTitle } from "./focus";
import { NumberField } from "./NumberField";
import { dayLabel, newExercise, newId, removeDay, setBodyweight, setText, topReps, type Day, type Exercise, type State } from "./training";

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
      <h1 tabIndex={-1}>Dein Plan</h1>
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
                    <span>{ex.sets} Sätze, {ex.repMin} bis {topReps(ex)} Wdh.</span>
                  </button>
                  {open === ex.id && <ExerciseForm ex={ex} change={change} setBodyweight={(on) => update((s) => setBodyweight(s, ex.id, on))} remove={() => removeExercise(day, ex)} close={() => { setOpen(null); document.getElementById(rowId(ex))?.focus(); }} />}
                </li>
              );
            })}
          </ul>
          <button className="wide" onClick={() => addExercise(day)}>Übung hinzufügen</button>
          <button className="text danger" onClick={() => askRemoveDay(day)}>Tag löschen</button>
        </section>
      ))}
      <button className={state.days.length ? "wide" : "primary"} onClick={addDay}>Trainingstag hinzufügen</button>
    </>
  );
}

function ExerciseForm({ ex, change, setBodyweight, remove, close }: { ex: Exercise; change: (c: Partial<Exercise>) => void; setBodyweight: (on: boolean) => void; remove: () => void; close: () => void }) {
  return (
    <div className="form">
      <label className="field">Übung
        <input autoFocus={!ex.name} value={ex.name} placeholder="z. B. Bankdrücken" onChange={(e) => change({ name: e.target.value })} />
      </label>
      <label className="check">
        <input type="checkbox" checked={ex.bodyweight} onChange={(e) => setBodyweight(e.target.checked)} />
        Ohne Gewicht, z. B. Klimmzug
      </label>
      <NumberField label="Sätze" value={ex.sets} step={1} min={1} max={20} whole onChange={(sets) => change({ sets })} />
      <NumberField label="Wdh. von" value={ex.repMin} step={1} min={1} whole onChange={(repMin) => change({ repMin })} />
      <NumberField label="Wdh. bis" value={ex.repMax} step={1} min={1} whole onChange={(repMax) => change({ repMax })} />
      {!ex.bodyweight && (
        <>
          <NumberField label="Start (kg)" value={ex.startWeight} step={2.5} onChange={(startWeight) => change({ startWeight })} />
          <NumberField label="Schritt (kg)" value={ex.step} step={0.5} min={0.5} onChange={(step) => change({ step })} />
          <p className="quiet">Schaffst du überall {topReps(ex)} Wdh.? Dann kommen {setText({ w: ex.step, r: 1 }).replace(/ ×.*/, "")} dazu.</p>
        </>
      )}
      <button className="wide" onClick={close}>Fertig</button>
      <button className="text danger" onClick={remove}>Übung löschen</button>
    </div>
  );
}
