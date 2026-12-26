import { useState, type ReactNode } from "react";
import type { Update } from "./App";
import { Bar } from "./Bar";
import { focusTitle } from "./focus";
import { nativeSwitch } from "./glass";
import { LensBar } from "./LensBar";
import { NumberField } from "./NumberField";
import { changeSet, currentDay, dayLabel, doneCount, finish, isForgotten, lastEntry, openSets, repsText, setsText, setText, startPlan, weightMissing, weightText, type Day, type Exercise, type State } from "./training";

export function Today({ state, saved, update, goToPlan }: { state: State; saved: boolean; update: Update; goToPlan: () => void }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  if (!state.days.length) {
    return (
      <>
        <Bar title="Dein Training" />
        <p className="lead">Du brauchst zuerst einen Plan.</p>
        <button className="primary glass" onClick={() => { update((s) => ({ ...s, days: startPlan(), planned: true })); focusTitle(); }}>Plan mit 2 Tagen nehmen</button>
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
      <Bar title={dayLabel(day)}>
        {sets.length > 0 && <Ring done={sets.filter((s) => s.done).length} total={sets.length} />}
      </Bar>
      <div role="status">{message && saved && <p className="notice">{message} Unten steht dein nächstes Training.</p>}</div>
      {isForgotten(state.active, Date.now()) && (
        <section aria-label="Offenes Training">
          <p>Dieses Training vom {new Date(state.active!.date).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })} ist noch offen.</p>
          <button className="primary glass" onClick={end}>Altes Training beenden</button>
        </section>
      )}
      {/* Stays in place while training. Otherwise the first tick would push all sets up, under the finger. */}
      {state.days.length > 1 && <DayPicker days={state.days} value={day.id} disabled={count > 0} onPick={setChosen} />}
      {!day.exercises.length && (
        <>
          <p className="lead">Hier gibt es noch keine Übung.</p>
          <button className="primary glass" onClick={goToPlan}>Übung hinzufügen</button>
        </>
      )}
      {day.exercises.map((ex) => (
        <ExerciseCard key={ex.id} state={state} day={day} ex={ex} update={(c) => { setMessage(""); update(c); }} />
      ))}
      {count > 0 && <button className="primary glass" onClick={end}>Training beenden</button>}
    </>
  );
}

/** Up to five short names fit into one row. Otherwise the menu of the phone. */
function DayPicker({ days, value, disabled, onPick }: { days: Day[]; value: string; disabled: boolean; onPick: (id: string) => void }) {
  const items = days.map((d) => ({ id: d.id, label: dayLabel(d) }));
  if (days.length <= 5 && Math.max(...items.map((i) => i.label.length)) * days.length <= 38)
    return <LensBar kind="segments" label="Trainingstag wählen" items={items} value={value} disabled={disabled} onPick={onPick} />;
  return (
    <select className="day-menu" aria-label="Trainingstag wählen" value={value} disabled={disabled} onChange={(e) => onPick(e.target.value)}>
      {items.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
    </select>
  );
}

function Ring({ done, total }: { done: number; total: number }) {
  const length = 2 * Math.PI * 29;
  return (
    <div className="ring glass" role="img" aria-label={`${done} von ${total} Sätzen geschafft`}>
      <svg viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="29" />
        {done > 0 && <circle className="part" cx="32" cy="32" r="29" strokeDasharray={length} strokeDashoffset={length * (1 - done / total)} />}
      </svg>
      <span key={done}>{done}/{total}</span>
    </div>
  );
}

/** "2 × 10 kg": the number large, the unit behind the last space small */
function Amount({ text, children }: { text: string; children?: ReactNode }) {
  const cut = text.lastIndexOf("\u00a0");
  return <span className="amount"><strong>{text.slice(0, cut)}</strong>{text.slice(cut)}{children}</span>;
}

const KG = { plain: "kg", pair: "kg je Hantel", extra: "Extra-kg" };
const firstTime = (ex: Exercise) =>
  ex.hint ?? (weightMissing(ex, { w: 0, r: 0 }) ? "Trag beim ersten Satz dein Gewicht ein." : "Tippe auf die Zahl zum Ändern.");

function ExerciseCard({ state, day, ex, update }: { state: State; day: Day; ex: Exercise; update: Update }) {
  const [editing, setEditing] = useState<number | null>(null);
  const last = lastEntry(state, ex.id);
  const name = ex.name || "Übung ohne Namen";
  return (
    <section aria-label={name}>
      <h2>{name}</h2>
      <p className="quiet">{last ? `Letztes Mal: ${setsText(last.sets, last)}` : firstTime(ex)}</p>
      <ol className="sets">
        {openSets(state, ex).map((s, i) => {
          const change = (c: Partial<typeof s>) => update((st) => changeSet(st, day, ex, i, c));
          const missing = weightMissing(ex, s);
          return (
            <li key={i}>
              <div className="set-row">
                <button className="target" aria-expanded={editing === i} aria-label={`Satz ${i + 1} ändern: ${missing ? "Gewicht fehlt, " : ""}${setText(s, ex)}`}
                  onClick={() => setEditing(editing === i ? null : i)}>
                  {missing && <span className="missing">Gewicht?</span>}
                  {!ex.bodyweight && s.w > 0 && <Amount text={weightText(s.w, ex)} />}
                  <Amount text={repsText(s.r, ex)}><svg viewBox="0 0 12 8" aria-hidden="true"><path d="M1.5 1.5L6 6l4.5-4.5" /></svg></Amount>
                </button>
                <label className="plate">
                  <input type="checkbox" {...nativeSwitch} aria-label={`Satz ${i + 1} geschafft`} checked={s.done}
                    onChange={(e) => { change({ done: e.target.checked }); setEditing(null); }} />
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 7.8" /></svg>
                </label>
              </div>
              {editing === i && (
                <div className="unfold"><div>
                  {!ex.bodyweight && <NumberField label={KG[ex.load ?? "plain"]} value={s.w} step={ex.step || 1} onChange={(w) => change({ w })} />}
                  <NumberField label={ex.seconds ? "Sek." : "Wdh."} value={s.r} step={ex.seconds ? 5 : 1} min={1} whole onChange={(r) => change({ r })} />
                </div></div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
