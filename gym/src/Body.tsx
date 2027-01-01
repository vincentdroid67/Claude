import { Fragment, useRef, useState } from "react";
import type { Update } from "./App";
import { Bar } from "./Bar";
import { LineChart } from "./charts";
import { focusTitle } from "./focus";
import { NumberForm } from "./NumberForm";
import { Meals, ProteinToday, ProteinWeek } from "./Protein";
import { addWeight, dayMonth, fullDate, protein, removeWeight, WEIGHT_MAX, WEIGHT_MIN } from "./stats";
import { fmt, type State, type Weighing } from "./training";
import { useNow } from "./useNow";

/** left: how many entries are still in the list. stay: where to go on while there are some. */
export type Deleted = (left: number, stay: HTMLElement | null) => void;

export function Body({ state, saved, update }: { state: State; saved: boolean; update: Update }) {
  const [heard, setHeard] = useState("");
  const [now, renew] = useNow();
  const list = state.weights ?? [];
  const last = list.at(-1);
  const deleted: Deleted = (left, stay) => {
    setHeard(`Gelöscht. Noch ${left === 1 ? "1 Eintrag" : `${left} Einträge`}.`);
    if (left) stay?.focus({ preventScroll: true });
    else focusTitle();
  };
  // The key keeps what was typed when this moves up after the first weight.
  const eating = (
    <Fragment key="eating">
      <ProteinToday state={state} saved={saved} update={update} now={now} renew={renew} />
      <ProteinWeek state={state} now={now} />
    </Fragment>
  );
  return (
    <>
      <Bar title="Körper" />
      {!last && <p className="lead">Trag dein Gewicht ein. Dann siehst du, wie viel Protein du brauchst.</p>}
      {last && eating}
      <section aria-label="Gewicht">
        {last && <h2>Dein Gewicht</h2>}
        <WeightForm last={last} saved={saved} update={update} />
        {last && list.length === 1 && <p>Zuletzt {fmt(last.kg)} kg. Ab dem zweiten Tag kommt die Kurve.</p>}
        {list.length > 1 && <WeightCurve list={list} />}
      </section>
      {/* without a weight there is no goal yet, but eating can be entered */}
      {!last && eating}
      <Meals state={state} update={update} now={now} done={deleted} />
      {last && <AllWeights list={list} update={update} done={deleted} />}
      {last && <Why kg={last.kg} />}
      <p className="unseen" role="status">{heard}</p>
    </>
  );
}

function Why({ kg }: { kg: number }) {
  const p = protein(kg);
  return (
    <details>
      <summary><strong>Warum dieses Ziel?</strong> <span>Und was sonst wichtig ist</span></summary>
      <ul className="facts">
        <li>Für Muskeln reichen ungefähr 1,6 bis 2{"\u00a0g"} Protein pro Kilo Körpergewicht.</li>
        <li>Zum Beispiel {p.meals} Mahlzeiten mit je {p.mealFrom === p.mealTo ? p.mealTo : `${p.mealFrom} bis ${p.mealTo}`}{"\u00a0g"} Protein.</li>
        <li>Iss auch insgesamt etwas mehr, als du verbrauchst. Steigt dein Gewicht langsam, passt das meistens.</li>
        <li>Die Werte beim Essen sind ungefähr. Fleisch ist roh gewogen. Ein Shake hat 30{"\u00a0g"} Pulver.</li>
        <li>Deine Nieren sind krank? Dann frag zuerst in der Arztpraxis.</li>
      </ul>
    </details>
  );
}

function WeightCurve({ list }: { list: Weighing[] }) {
  const first = list[0], last = list[list.length - 1];
  const change = Math.round((last.kg - first.kg) * 100) / 100;
  const text = change === 0 ? "gleich geblieben" : `${fmt(Math.abs(change))} kg ${change > 0 ? "mehr" : "weniger"}`;
  return (
    <>
      <p className="quiet">Seit {dayMonth(first.date)}: {text}</p>
      {/* a new or deleted weight: back to the newest point */}
      <LineChart key={`${list.length} ${last.date}`} points={list.map((w) => ({ date: w.date, value: w.kg }))} unit="kg" minSpan={4} note={(i) => fullDate(list[i].date)}
        label={`Gewicht: ${fmt(first.kg)} kg am ${fullDate(first.date)}, ${fmt(last.kg)} kg am ${fullDate(last.date)}`} />
    </>
  );
}

function WeightForm({ last, saved, update }: { last?: Weighing; saved: boolean; update: Update }) {
  const [savedAt, setSavedAt] = useState(0); // the weight the message is about: gone when it is deleted
  const save = (kg: number) => {
    const now = Date.now();
    update((s) => addWeight(s, kg, now));
    setSavedAt(now);
  };
  return (
    <NumberForm label="Gewicht heute in kg" placeholder={last ? `Zuletzt ${fmt(last.kg)}` : "z. B. 72,5"} min={WEIGHT_MIN} max={WEIGHT_MAX}
      button="Gewicht speichern" className="primary glass" onSave={save} onType={() => setSavedAt(0)}>
      <p role="status">{saved && last?.date === savedAt && `Gespeichert: ${fmt(last.kg)} kg.`}</p>
    </NumberForm>
  );
}

function AllWeights({ list, update, done }: { list: Weighing[]; update: Update; done: Deleted }) {
  const top = useRef<HTMLElement>(null);
  const remove = (w: Weighing) => {
    if (!confirm(`${fmt(w.kg)} kg vom ${fullDate(w.date)} löschen?`)) return;
    update((s) => removeWeight(s, w.date));
    done(list.length - 1, top.current);
  };
  return (
    <details>
      <summary ref={top}><strong>Gewichts-Einträge</strong> <span>Ansehen und löschen</span></summary>
      <ul className="pairs">
        {[...list].reverse().map((w) => (
          <li key={w.date}>
            <span><strong>{fmt(w.kg)} kg</strong><br />{fullDate(w.date)}</span>
            <button className="text danger" aria-label={`${fmt(w.kg)} kg vom ${fullDate(w.date)} löschen`} onClick={() => remove(w)}>Löschen</button>
          </li>
        ))}
      </ul>
    </details>
  );
}
