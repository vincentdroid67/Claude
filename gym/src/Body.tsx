import { useRef, useState, type FormEvent } from "react";
import type { Update } from "./App";
import { Bar } from "./Bar";
import { LineChart } from "./charts";
import { focusTitle } from "./focus";
import { addWeight, dayMonth, fullDate, protein, removeWeight, WEIGHT_MAX, WEIGHT_MIN } from "./stats";
import { fmt, parseNumber, type State, type Weighing } from "./training";

/** Rounded, for a feeling how much it is. Sources: README. */
const FOOD = [["250 g Magerquark", 30], ["150 g Hähnchenbrust", 35], ["100 g Thunfisch", 25], ["100 g Haferflocken", 13], ["2 Eier", 14], ["1 Glas Milch", 8]] as const;

export function Body({ state, saved, update }: { state: State; saved: boolean; update: Update }) {
  const [heard, setHeard] = useState("");
  const list = state.weights ?? [];
  const last = list.at(-1);
  return (
    <>
      <Bar title="Körper" />
      {!last && <p className="lead">Trag dein Gewicht ein. Dann siehst du, wie viel Protein du brauchst.</p>}
      {last && <Protein kg={last.kg} />}
      <section aria-label="Gewicht">
        {last && <h2>Dein Gewicht</h2>}
        <WeightForm last={last} saved={saved} update={update} />
        {last && list.length === 1 && <p>Zuletzt {fmt(last.kg)} kg. Ab dem zweiten Tag kommt die Kurve.</p>}
        {list.length > 1 && <WeightCurve list={list} />}
      </section>
      {last && (
        <details>
          <summary><strong>So viel Protein steckt im Essen</strong> <span>Ungefähre Werte</span></summary>
          <ul className="pairs">{FOOD.map(([name, g]) => <li key={name}><span>{name}</span> <span>{g} g</span></li>)}</ul>
          <p className="quiet">Deine Nieren sind krank? Dann frag zuerst in der Arztpraxis.</p>
        </details>
      )}
      {last && <AllWeights list={list} update={update} done={() => setHeard("Gelöscht.")} />}
      <p className="unseen" role="status">{heard}</p>
    </>
  );
}

function Protein({ kg }: { kg: number }) {
  const p = protein(kg);
  return (
    <section aria-label="Protein">
      <h2>Protein pro Tag</h2>
      <p className="hero">{p.from} bis {p.to}{"\u00a0g"}</p>
      <p>So viel brauchst du ungefähr, damit Muskeln wachsen.</p>
      <p className="quiet">Zum Beispiel {p.meals} Mahlzeiten mit je {p.mealFrom === p.mealTo ? p.mealTo : `${p.mealFrom} bis ${p.mealTo}`}{"\u00a0g"} Protein.</p>
    </section>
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
  const [draft, setDraft] = useState("");
  const [wrong, setWrong] = useState(false);
  const [savedAt, setSavedAt] = useState(0); // the weight the message is about: gone when it is deleted
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const kg = parseNumber(draft), now = Date.now();
    const bad = kg === null || kg < WEIGHT_MIN || kg > WEIGHT_MAX;
    setWrong(bad);
    setSavedAt(0);
    if (bad) return;
    update((s) => addWeight(s, kg, now));
    setDraft("");
    setSavedAt(now);
  };
  return (
    // data-busy: an update must not reload the page now (src/main.tsx)
    <form onSubmit={submit} noValidate data-busy={draft ? "" : undefined}>
      <label className="field">Gewicht heute in kg
        <input inputMode="decimal" autoComplete="off" value={draft} placeholder={last ? `Zuletzt ${fmt(last.kg)}` : "z. B. 72,5"}
          aria-invalid={wrong} aria-describedby={wrong ? "weight-wrong" : undefined}
          onChange={(e) => { setDraft(e.target.value); setWrong(false); setSavedAt(0); }} />
      </label>
      {wrong && <p className="wrong" role="alert" id="weight-wrong">Bitte eine Zahl von {WEIGHT_MIN} bis {WEIGHT_MAX}.</p>}
      <button className="primary glass">Gewicht speichern</button>
      <p role="status">{saved && last?.date === savedAt && `Gespeichert: ${fmt(last.kg)} kg.`}</p>
    </form>
  );
}

function AllWeights({ list, update, done }: { list: Weighing[]; update: Update; done: () => void }) {
  const top = useRef<HTMLElement>(null);
  const remove = (w: Weighing) => {
    if (!confirm(`${fmt(w.kg)} kg vom ${fullDate(w.date)} löschen?`)) return;
    update((s) => removeWeight(s, w.date));
    done();
    if (list.length > 1) top.current?.focus({ preventScroll: true });
    else focusTitle();
  };
  return (
    <details>
      <summary ref={top}><strong>Alle Einträge</strong> <span>Ansehen und löschen</span></summary>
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
