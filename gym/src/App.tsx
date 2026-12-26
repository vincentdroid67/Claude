import { useEffect, useState, type MouseEvent } from "react";
import { BROKEN_KEY, KEY, keep, load, parseState, save } from "./store";
import type { State } from "./training";
import { Today } from "./Today";
import { Plan } from "./Plan";
import { History, Rescue } from "./History";

const TABS = { today: "Heute", plan: "Plan", history: "Verlauf" } as const;
type Tab = keyof typeof TABS;
export type Update = (change: (s: State) => State) => void;

/** iPhones can keep a number field active while another button is tapped. Leave it first, so its number counts. */
function leaveField(e: MouseEvent) {
  const field = document.activeElement;
  if (field instanceof HTMLInputElement && field !== e.target) field.blur();
}

export default function App() {
  const [initial] = useState(() => load(localStorage));
  const [state, setState] = useState(initial.state);
  const [broken, setBroken] = useState(initial.broken);
  const [saved, setSaved] = useState(true);
  const [tab, setTab] = useState<Tab>("today");

  // Unreadable data stays untouched until the person decides what to do.
  useEffect(() => { if (broken === null) setSaved(save(localStorage, state)); }, [state, broken]);
  // Braces matter: new browsers return a promise here, and React would take it for a clean-up function.
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);
  // A second window saved something: take it over, otherwise this one would overwrite it later.
  useEffect(() => {
    const follow = (e: StorageEvent) => {
      if (e.key !== KEY || e.newValue === null) return;
      try {
        setState(parseState(e.newValue));
        setBroken(null);
      } catch {
        // A newer app version may write a format this window cannot read. Never save over it.
        setBroken(e.newValue);
      }
    };
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, []);

  if (broken !== null) {
    const goOn = (next: State) => {
      keep(localStorage, BROKEN_KEY, broken);
      setState(next);
      setBroken(null);
    };
    return <main><Rescue text={broken} goOn={goOn} /></main>;
  }

  return (
    <div onClickCapture={leaveField}>
      <main>
        {!saved && <p className="notice bad" role="alert">Speichern klappt nicht. Sichere deine Daten jetzt unter Verlauf.</p>}
        {tab === "today" && <Today state={state} saved={saved} update={setState} goToPlan={() => setTab("plan")} />}
        {tab === "plan" && <Plan state={state} update={setState} />}
        {tab === "history" && <History state={state} update={setState} />}
      </main>
      <nav aria-label="Bereiche">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} aria-current={t === tab ? "page" : undefined} onClick={() => setTab(t)}>{TABS[t]}</button>
        ))}
      </nav>
    </div>
  );
}
