import { useState } from "react";
import type { Update } from "./App";
import { NumberField } from "./NumberField";
import { changeSet, currentDay, doneCount, finish, lastSets, openSets, samplePlan, setText, type Day, type Exercise, type State } from "./training";

export function Today({ state, update, goToPlan }: { state: State; update: Update; goToPlan: () => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  if (!state.days.length) {
    return (
      <>
        <h1>Dein Training</h1>
        <p className="lead">Du brauchst zuerst einen Plan.</p>
        <button className="primary" onClick={() => update((s) => ({ ...s, days: samplePlan() }))}>Beispielplan nehmen</button>
        <button className="wide" onClick={goToPlan}>Eigenen Plan anlegen</button>
        <p className="quiet">Du kannst später alles ändern.</p>
      </>
    );
  }

  const count = doneCount(state.active);
  const day = (count === 0 && state.days.find((d) => d.id === chosen)) || currentDay(state)!;
  const end = () => {
    update(finish);
    setChosen(null);
    setMessage(count === 1 ? "Gespeichert: 1 Satz." : `Gespeichert: ${count} Sätze.`);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <div role="status">{message && <p className="notice">{message} Unten steht dein nächstes Training.</p>}</div>
      <h1>{day.name}</h1>
      {state.days.length > 1 && count === 0 && (
        <div className="chips" role="group" aria-label="Trainingstag wählen">
          {state.days.map((d) => (
            <button key={d.id} aria-pressed={d.id === day.id} onClick={() => setChosen(d.id)}>{d.name}</button>
          ))}
        </div>
      )}
      {!day.exercises.length && (
        <>
          <p className="lead">Hier gibt es noch keine Übung.</p>
          <button className="primary" onClick={goToPlan}>Übung hinzufügen</button>
        </>
      )}
      {day.exercises.map((ex) => (
        <ExerciseCard key={ex.id} state={state} day={day} ex={ex} update={(c) => { setMessage(""); update(c); }} />
      ))}
      {count > 0 && <button className="primary" onClick={end}>Training beenden</button>}
    </>
  );
}

function ExerciseCard({ state, day, ex, update }: { state: State; day: Day; ex: Exercise; update: Update }) {
  const [editing, setEditing] = useState<number | null>(null);
  const last = lastSets(state, ex.id);
  const name = ex.name || "Übung ohne Namen";
  return (
    <section aria-label={name}>
      <h2>{name}</h2>
      <p className="quiet">{last ? `Letztes Mal: ${last.map((s) => setText(s, ex.bodyweight)).join(", ")}` : "Erstes Mal. Passe das Gewicht an."}</p>
      <ol className="sets">
        {openSets(state, ex).map((s, i) => {
          const change = (c: Partial<typeof s>) => update((st) => changeSet(st, day, ex, i, c));
          return (
            <li key={i} className={s.done ? "done" : ""}>
              <div className="set-row">
                <button className="target" aria-expanded={editing === i} aria-label={`Satz ${i + 1} ändern: ${setText(s, ex.bodyweight)}`}
                  onClick={() => setEditing(editing === i ? null : i)}>
                  {setText(s, ex.bodyweight)}
                </button>
                <button className="plate" aria-pressed={s.done} aria-label={`Satz ${i + 1} geschafft`}
                  onClick={() => { change({ done: !s.done }); setEditing(null); }}>
                  <svg viewBox="0 0 64 64" aria-hidden="true">
                    <circle className="disc" cx="32" cy="32" r="29" />
                    {s.done ? <path className="tick" d="M19 33l9 9 18-20" /> : <circle className="hole" cx="32" cy="32" r="7" />}
                  </svg>
                </button>
              </div>
              {editing === i && (
                <div className="edit">
                  {!ex.bodyweight && <NumberField label="kg" value={s.w} step={ex.step || 1} onChange={(w) => change({ w })} />}
                  <NumberField label="Wdh." value={s.r} step={1} min={1} whole onChange={(r) => change({ r })} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
