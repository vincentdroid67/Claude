import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Update } from "./App";
import { BACKUP_TEXT, saveBackup, sharesFiles } from "./backup";
import { Bar } from "./Bar";
import { focusTitle } from "./focus";
import { calm, nativeSwitch } from "./glass";
import { LensBar } from "./LensBar";
import { NumberField } from "./NumberField";
import { keep } from "./store";
import { BACKUP_AFTER, changeSet, currentDay, dayLabel, doneCount, easier, finish, isForgotten, lastEntry, notBackedUp, notBackedUpText, openSets, planText, repsText, setsText, setText, startPlan, weightMissing, weightText, type Day, type Exercise, type State } from "./training";

const CHOSEN = "gym-tag";

export function Today({ state, saved, update, goToPlan }: { state: State; saved: boolean; update: Update; goToPlan: () => void }) {
  // Kept for this visit, because an update can reload the page.
  const [chosen, setChosen] = useState(() => sessionStorage.getItem(CHOSEN));
  useEffect(() => { keep(sessionStorage, CHOSEN, chosen ?? ""); }, [chosen]);
  // Only one exercise is open. null = the next one that is not finished, "" = none
  const [opened, setOpened] = useState<string | null>(null);
  const timer = useRef(0);
  const [message, setMessage] = useState("");
  const [heard, setHeard] = useState("");
  // Only right after a workout. Stays while the next one begins, so no set moves under the finger.
  const [remind, setRemind] = useState(false);
  const [trouble, setTrouble] = useState("");

  if (!state.days.length) {
    return (
      <>
        <Bar title="Dein Training" />
        <p className="lead">Du brauchst zuerst einen Plan.</p>
        <button className="primary glass" onClick={() => { update((s) => ({ ...s, days: startPlan() })); focusTitle(); }}>Plan mit 2 Tagen nehmen</button>
        <button className="wide" onClick={goToPlan}>Eigenen Plan anlegen</button>
        <p className="quiet">Du kannst später alles ändern.</p>
      </>
    );
  }

  const count = doneCount(state.active);
  const day = (count === 0 && state.days.find((d) => d.id === chosen)) || currentDay(state)!;
  // The ring shows this plan only. "count" also has ticked sets of exercises that were deleted meanwhile.
  const sets = day.exercises.flatMap((ex) => openSets(state, ex));
  const openId = opened ?? day.exercises.find((ex) => openSets(state, ex).some((s) => !s.done))?.id;
  const show = (id: string | null) => { clearTimeout(timer.current); setOpened(id); };
  // After the last set of an exercise: leave its green tick in sight for a moment, then open the next one.
  const finished = (ex: Exercise) => {
    show(ex.id);
    setHeard(`${ex.name} geschafft.`);
    timer.current = window.setTimeout(() => {
      setOpened(null);
      requestAnimationFrame(() => document.querySelector<HTMLElement>('.exercise[aria-expanded="true"], .end')?.focus({ preventScroll: true }));
    }, 900);
  };
  const left = sets.filter((s) => !s.done).length;
  const isNew = state.sessions.filter((s) => state.days.some((d) => d.id === s.dayId)).length < 2;
  const end = () => {
    update(finish);
    setChosen(null);
    show(null);
    setRemind(true);
    setMessage(count === 1 ? "Gespeichert: 1 Satz." : `Gespeichert: ${count} Sätze.`);
    window.scrollTo(0, 0);
    focusTitle();
  };

  const secure = async () => {
    setTrouble("");
    const outcome = await saveBackup(state, update);
    if (outcome !== "saved") return setTrouble(BACKUP_TEXT[outcome]);
    setMessage(BACKUP_TEXT.saved);
    focusTitle();
  };

  return (
    <>
      <Bar title={dayLabel(day)}>
        {sets.length > 0 && <Ring done={sets.filter((s) => s.done).length} total={sets.length} />}
      </Bar>
      {sets.length > 0 && <p className="lead">{left === 0 ? "Alles geschafft!" : left === 1 ? "Noch 1 Satz" : `Noch ${left} Sätze`}</p>}
      <div role="status">{message && saved && <p className="notice">{message}{count === 0 && ` Nächstes Mal: ${dayLabel(day)}.`}</p>}</div>
      {remind && notBackedUp(state) >= BACKUP_AFTER && (
        <section aria-label="Sicherung">
          <p>{notBackedUpText(notBackedUp(state))}{sharesFiles && " Tippe auf den Knopf, dann auf „In Dateien sichern“."}</p>
          <button className="wide" onClick={() => void secure()}>Sicherung speichern</button>
          <p role="status">{trouble}</p>
        </section>
      )}
      <p className="unseen" role="status">{heard}</p>
      {isForgotten(state.active, Date.now()) && (
        <section aria-label="Offenes Training">
          <p>Dieses Training vom {new Date(state.active!.date).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" })} ist noch offen.</p>
          <button className="primary glass" onClick={end}>Altes Training beenden</button>
        </section>
      )}
      {/* Stays in place while training. Otherwise the first tick would push all sets up, under the finger. */}
      {state.days.length > 1 && <DayPicker days={state.days} value={day.id} disabled={count > 0} onPick={(id) => { setChosen(id); show(null); }} />}
      {!day.exercises.length && (
        <>
          <p className="lead">Hier gibt es noch keine Übung.</p>
          <button className="primary glass" onClick={goToPlan}>Übung hinzufügen</button>
        </>
      )}
      {day.exercises.map((ex) => (
        <ExerciseCard key={ex.id} state={state} day={day} ex={ex} isNew={isNew} open={ex.id === openId} toggle={() => show(ex.id === openId ? "" : ex.id)}
          update={(c) => { setMessage(""); update(c); }} stay={() => show(ex.id)} ticked={(last) => { setHeard(""); if (last) finished(ex); else show(ex.id); }} />
      ))}
      {count > 0 && <button className="primary glass end" onClick={end}>Training beenden</button>}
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

/** "2 × 10 kg": the numbers large, the unit behind them small */
function Amount({ text, children }: { text: string; children?: ReactNode }) {
  const [, number, unit] = /^(.*\d)(\D*)$/.exec(text)!;
  return <span className="amount"><strong>{number}</strong>{unit}{children}</span>;
}

const KG = { plain: "kg", pair: "kg je Hantel", extra: "kg extra" };

interface CardProps { state: State; day: Day; ex: Exercise; isNew: boolean; open: boolean; toggle: () => void; stay: () => void; update: Update; ticked: (last: boolean) => void }

/** Closed: name and what to do. Open: one row for every set. */
function ExerciseCard({ state, day, ex, isNew, open, toggle, stay, update, ticked }: CardProps) {
  const [editing, setEditing] = useState<number | null>(null);
  const card = useRef<HTMLElement>(null);
  const last = lastEntry(state, ex.id);
  const name = ex.name || "Übung ohne Namen";
  const sets = openSets(state, ex);
  const done = sets.filter((s) => s.done).length;
  const next = sets.findIndex((s) => !s.done);
  const wasOpen = useRef(open);
  useEffect(() => {
    if (open === wasOpen.current) return; // open from the start: the page stays at its top
    wasOpen.current = open;
    if (!open) return setEditing(null);
    // once it has finished opening
    const timer = setTimeout(() => card.current?.scrollIntoView({ block: "nearest", behavior: calm() ? "auto" : "smooth" }), 550);
    return () => clearTimeout(timer);
  }, [open]);
  return (
    <section ref={card} aria-label={name}>
      <h2>
        <button className={`exercise${next < 0 ? " finished" : ""}`} aria-expanded={open} onClick={toggle}>
          {name}
          <span className="quiet">{next < 0 ? "Geschafft" : open || !done ? planText(sets, ex) : `${done} von ${sets.length} Sätzen geschafft`}</span>
          {next < 0 && <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 7.8" /></svg>}
        </button>
      </h2>
      {open && (
        <div className="unfold"><div>
          {ex.hint && <p>{ex.hint}</p>}
          {last && <p className="quiet">Zuletzt: {setsText(last.sets, last)}</p>}
          {easier(state, ex) && <p className="tip">3 Trainings ohne Fortschritt. Heute etwas leichter.</p>}
          {sets.some((s) => weightMissing(ex, s)) ? <p className="tip">Trag zuerst dein Gewicht ein.</p>
            : isNew && <p className="tip">Satz gemacht? Tippe auf den Kreis.</p>}
          <ol className="sets">
            {sets.map((s, i) => {
              const change = (c: Partial<typeof s>) => update((st) => changeSet(st, day, ex, i, c));
              const missing = weightMissing(ex, s);
              return (
                <li key={i} className={i === next ? "next" : undefined}>
                  <div className="set-row">
                    <button className="target" aria-expanded={editing === i} aria-label={`Satz ${i + 1} ändern: ${missing ? "Gewicht fehlt, " : ""}${setText(s, ex)}`}
                      onClick={() => { stay(); setEditing(editing === i ? null : i); }}>
                      <span className="nr">Satz {i + 1}</span>
                      {missing && <span className="missing">Gewicht?</span>}
                      {!ex.bodyweight && s.w > 0 && <Amount text={weightText(s.w, ex)} />}
                      <Amount text={repsText(s.r, ex)}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 13.6V17h3.4l8.1-8.1-3.4-3.4zM12.2 4.4l1.5-1.5a1.2 1.2 0 0 1 1.7 0l1.7 1.7a1.2 1.2 0 0 1 0 1.7l-1.5 1.5z" /></svg></Amount>
                    </button>
                    <label className="plate">
                      <input type="checkbox" {...nativeSwitch} aria-label={`Satz ${i + 1} geschafft`} checked={s.done}
                        onChange={(e) => { change({ done: e.target.checked }); setEditing(null); ticked(e.target.checked && done === sets.length - 1); }} />
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5l4.2 4.2L18.5 7.8" /></svg>
                    </label>
                  </div>
                  {editing === i && (
                    <div className="unfold"><div>
                      {!ex.bodyweight && <NumberField label={KG[ex.load ?? "plain"]} value={s.w} step={ex.step || 1} onChange={(w) => change({ w })} />}
                      <NumberField label={ex.seconds ? "Sekunden" : "Mal"} value={s.r} step={ex.seconds ? 5 : 1} min={1} whole onChange={(r) => change({ r })} />
                    </div></div>
                  )}
                </li>
              );
            })}
          </ol>
        </div></div>
      )}
    </section>
  );
}
