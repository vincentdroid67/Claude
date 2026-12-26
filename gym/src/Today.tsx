import { useState } from "react";
import type { Update } from "./App";
import { focusTitle } from "./focus";
import { NumberField } from "./NumberField";
import { changeSet, currentDay, dayLabel, doneCount, finish, isForgotten, lastEntry, openSets, samplePlan, setsText, setText, type Day, type Exercise, type State } from "./training";

export function Today({ state, saved, update, goToPlan }: { state: State; saved: boolean; update: Update; goToPlan: () => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  if (!state.days.length) {
    return (
      <>
        <h1>Dein Training</h1>
        <p className="lead">Du brauchst zuerst einen Plan.</p>
        <button className="primary" onClick={() => { update((s) => ({ ...s, days: samplePlan() })); focusTitle(); }}>Beispielplan nehmen</button>
        <button className="wide" onClick={goToPlan}>Eigenen Plan anlegen</button>
        <p className="quiet">Du kannst später alles ändern.</p>
      </>
    );
  }

  const count = doneCount(state.active);
  const day = (count === 0 && state.days.find((d) => d.id === chosen)) || currentDay(state)!;
  // The ring shows this plan only. "count" also has ticked sets of exercises that were deleted meanwhile.
  const sets = day.exercises.flatMap((ex) => openSets(state, ex));
  const end = () => {
    update(finish);
    setChosen(null);
    setMessage(count === 1 ? "Gespeichert: 1 Satz." : `Gespeichert: ${count} Sätze.`);
    window.scrollTo(0, 0);
    focusTitle();
  };

  return (
    <>
      <div role="status">{message && saved && <p className="notice">{message} Unten steht dein nächstes Training.</p>}</div>
      <header className="top">
        <h1 tabIndex={-1}>{dayLabel(day)}</h1>
        {sets.length > 0 && <Ring done={sets.filter((s) => s.done).length} total={sets.length} />}
      </header>
      {isForgotten(state.active, Date.now()) && (
        <section aria-label="Offenes Training">
          <p>Dieses Training vom {new Date(state.active!.date).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })} ist noch offen.</p>
          <button className="primary" onClick={end}>Altes Training beenden</button>
        </section>
      )}
      {state.days.length > 1 && count === 0 && (
        <div className="chips" role="group" aria-label="Trainingstag wählen">
          {state.days.map((d) => (
            <button key={d.id} aria-pressed={d.id === day.id} onClick={() => setChosen(d.id)}>{dayLabel(d)}</button>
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

function Ring({ done, total }: { done: number; total: number }) {
  const length = 2 * Math.PI * 29;
  return (
    <div className="ring" role="img" aria-label={`${done} von ${total} Sätzen geschafft`}>
      <svg viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="29" />
        {done > 0 && <circle className="part" cx="32" cy="32" r="29" strokeDasharray={length} strokeDashoffset={length * (1 - done / total)} />}
      </svg>
      {done}/{total}
    </div>
  );
}

function ExerciseCard({ state, day, ex, update }: { state: State; day: Day; ex: Exercise; update: Update }) {
  const [editing, setEditing] = useState<number | null>(null);
  const last = lastEntry(state, ex.id);
  const name = ex.name || "Übung ohne Namen";
  return (
    <section aria-label={name}>
      <h2>{name}</h2>
      <p className="quiet">{last ? `Letztes Mal: ${setsText(last.sets)}` : "Erstes Mal. Passe das Gewicht an."}</p>
      <ol className="sets">
        {openSets(state, ex).map((s, i) => {
          const change = (c: Partial<typeof s>) => update((st) => changeSet(st, day, ex, i, c));
          return (
            <li key={i}>
              <div className="set-row">
                <button className="target" aria-expanded={editing === i} aria-label={`Satz ${i + 1} ändern: ${setText(s, ex.bodyweight)}`}
                  onClick={() => setEditing(editing === i ? null : i)}>
                  <strong>{setText(s, ex.bodyweight)}</strong>
                  <span>ändern <svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5L6 6l4.5-4.5" /></svg></span>
                </button>
                <button className="plate" aria-pressed={s.done} aria-label={`Satz ${i + 1} geschafft`}
                  onClick={() => { change({ done: !s.done }); setEditing(null); }}>
                  <svg key={String(s.done)} viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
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
