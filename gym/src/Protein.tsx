import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Update } from "./App";
import { Columns } from "./charts";
import { NumberForm } from "./NumberForm";
import type { Deleted } from "./Body";
import { addMeal, dayName, proteinDays, protein, removeMeal } from "./stats";
import { fmt, type Meal, type State } from "./training";

/** Rounded, meat weighed raw. Sources: README. */
const FOOD: [name: string, amount: string, g: number][] = [
  ["Hähnchen", "150 g", 35], ["Rindfleisch", "150 g", 33], ["Hackfleisch", "150 g", 28], ["Thunfisch", "100 g", 25], ["Magerquark", "250 g", 30],
  ["Eier", "2 Stück", 14], ["Shake", "1 Portion", 23], ["Haferflocken", "100 g", 13], ["Milch", "1 Glas", 8],
];
const BAR = "Proteinriegel";

interface Props { state: State; saved: boolean; update: Update; now: number; renew: () => void }
export function ProteinToday({ state, saved, update, now, renew }: Props) {
  const [last, setLast] = useState<number | null>(null); // the entry that "Rückgängig" takes back
  const [undone, setUndone] = useState(false);
  const [asking, setAsking] = useState(false); // how much is in the bar?
  const line = useRef<HTMLParagraphElement>(null);
  const kg = state.weights?.at(-1)?.kg;
  const goal = kg === undefined ? null : protein(kg);
  const eaten = proteinDays(state, now).at(-1)!.g;
  const fresh = state.meals?.find((m) => m.date === last);

  const eat = (g: number, name?: string) => {
    const date = Date.now();
    update((s) => addMeal(s, { date, g, ...(name && { name }) }));
    setLast(date);
    setUndone(false);
    renew();
  };
  const undo = () => {
    flushSync(() => {
      if (last !== null) update((s) => removeMeal(s, last));
      setLast(null);
      setUndone(true);
    });
    line.current?.focus(); // the button is gone now
  };
  const saveBar = (g: number) => {
    flushSync(() => {
      update((s) => ({ ...s, bar: g }));
      eat(g, `${BAR}, 1 Stück`);
      setAsking(false);
    });
    line.current?.focus(); // the form is gone now, and the result is further up
  };

  return (
    <section aria-label="Protein heute">
      <h2>Protein heute</h2>
      <p className="hero">{fmt(eaten)}{"\u00a0g"}</p>
      {goal && (
        <>
          <div className={eaten >= goal.from ? "meter full" : "meter"}><b style={{ width: `${Math.min(100, (eaten / goal.from) * 100)}%` }} /></div>
          <p><strong>{eaten >= goal.from ? "Ziel geschafft." : `Noch ${fmt(goal.from - eaten)}\u00a0g bis zum Ziel.`}</strong></p>
          <p className="quiet">Dein Ziel: {goal.from} bis {goal.to}{"\u00a0g"} am Tag</p>
        </>
      )}
      <div className="said">
        <p role="status" ref={line} tabIndex={-1}>
          {fresh && !saved ? "Nicht gespeichert." : fresh ? <>{fmt(fresh.g)}{"\u00a0g"} eingetragen.<span className="unseen"> Heute zusammen {fmt(eaten)} g.</span></> : undone ? "Rückgängig gemacht." : "Was hast du gegessen?"}
        </p>
        {fresh && <button className="text" onClick={undo}>Rückgängig</button>}
      </div>
      <ul className="foods">
        <li>
          <button aria-expanded={state.bar === undefined ? asking : undefined} onClick={() => (state.bar === undefined ? setAsking(!asking) : eat(state.bar, `${BAR}, 1 Stück`))}>
            <strong>{BAR}</strong> <span>{state.bar === undefined ? "Wert eintragen" : <>1 Stück: <b>+{fmt(state.bar)}{"\u00a0g"}</b></>}</span>
          </button>
        </li>
        {FOOD.map(([name, amount, g]) => <li key={name}><button onClick={() => eat(g, `${name}, ${amount}`)}><strong>{name}</strong> <span>{amount}: <b>+{g}{"\u00a0g"}</b></span></button></li>)}
      </ul>
      {state.bar !== undefined && <button className="text" aria-expanded={asking} onClick={() => setAsking(!asking)}>Riegel-Wert ändern</button>}
      {asking && <AskBar onSave={saveBar} />}
      <NumberForm label="Oder Protein in Gramm" placeholder="z. B. 20" min={1} max={300} button="Eintragen" className="wide" onSave={(g) => eat(g)} />
    </section>
  );
}

function AskBar({ onSave }: { onSave: (g: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => box.current?.querySelector("input")?.focus(), []);
  return (
    <div ref={box}>
      <NumberForm label="Protein pro Riegel in Gramm" placeholder="Auf der Packung: Eiweiß" min={1} max={100} button="Merken und eintragen" className="wide" onSave={onSave} />
    </div>
  );
}

/** The last 7 days. Only worth a look when there is more than today. */
export function ProteinWeek({ state, now }: { state: State; now: number }) {
  const days = proteinDays(state, now);
  const kg = state.weights?.at(-1)?.kg;
  const goal = kg === undefined ? undefined : protein(kg).from;
  if (!days.slice(0, -1).some((d) => d.g > 0)) return null;
  return (
    <section aria-label="Protein pro Tag">
      <h2>Protein pro Tag</h2>
      <p className="quiet">Die letzten 7 Tage</p>
      <Columns label={`Protein${goal === undefined ? "" : `, Ziel ${goal} g`}`} goal={goal} items={days.map((d) => ({ value: d.g, text: `${fmt(d.g)} g`, note: dayName(d.start, now) }))} />
      {goal !== undefined && <p className="quiet">Die Linie ist dein Ziel: {goal}{"\u00a0g"}</p>}
    </section>
  );
}

/** What was entered in the last 7 days, to correct it. */
export function Meals({ state, update, now, done }: { state: State; update: Update; now: number; done: Deleted }) {
  const top = useRef<HTMLElement>(null);
  const from = proteinDays(state, now)[0].start;
  const list = (state.meals ?? []).filter((m) => m.date >= from).reverse();
  if (!list.length) return null;
  const when = (m: Meal) => `${dayName(m.date, now)}, ${new Date(m.date).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`;
  const what = (m: Meal) => `${fmt(m.g)} g Protein${m.name ? ` (${m.name})` : ""}`;
  const remove = (m: Meal) => {
    if (!confirm(`${what(m)} löschen?\n${when(m)}`)) return;
    update((s) => removeMeal(s, m.date));
    done(list.length - 1, top.current);
  };
  return (
    <details>
      <summary ref={top}><strong>Protein-Einträge</strong> <span>Die letzten 7 Tage</span></summary>
      <ul className="pairs">
        {list.map((m) => (
          <li key={m.date}>
            <span><strong>{fmt(m.g)} g Protein</strong><br />{m.name && <>{m.name}<br /></>}{when(m)}</span>
            <button className="text danger" aria-label={`${what(m)}, ${when(m)} löschen`} onClick={() => remove(m)}>Löschen</button>
          </li>
        ))}
      </ul>
    </details>
  );
}
