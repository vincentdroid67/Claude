import { useEffect, useState, type CSSProperties, type MouseEvent } from "react";
import { BROKEN_KEY, KEY, keep, load, parseState, save } from "./store";
import { focusTitle } from "./focus";
import type { State } from "./training";
import { Today } from "./Today";
import { Plan } from "./Plan";
import { History, Rescue } from "./History";

const TABS = { today: "Heute", plan: "Plan", history: "Verlauf" } as const;
type Tab = keyof typeof TABS;
const ICONS: Record<Tab, string> = {
  today: "M2 12h2M20 12h2M8 12h8M6 7v10M18 7v10", // barbell
  plan: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01", // list
  history: "M3 17l6-6 4 4 8-9M15 6h6v6", // rising line
};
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
      if (!keep(localStorage, BROKEN_KEY, broken) &&
        !confirm("Der Speicher ist voll. Die alten Daten gehen verloren, wenn du sie nicht gespeichert hast. Weiter?")) return;
      setState(next);
      setBroken(null);
    };
    return <main><Rescue text={broken} goOn={goOn} /></main>;
  }

  return (
    <div onClickCapture={leaveField}>
      <main>
        {!saved && <p className="notice bad" role="alert">Speichern klappt nicht. Sichere deine Daten jetzt unter Verlauf.</p>}
        {tab === "today" && <Today state={state} saved={saved} update={setState} goToPlan={() => { setTab("plan"); focusTitle(); }} />}
        {tab === "plan" && <Plan state={state} update={setState} />}
        {tab === "history" && <History state={state} update={setState} />}
      </main>
      <nav aria-label="Bereiche" style={{ "--tab": Object.keys(TABS).indexOf(tab) } as CSSProperties}>
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} aria-current={t === tab ? "page" : undefined} onClick={() => setTab(t)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[t]} /></svg>{TABS[t]}
          </button>
        ))}
      </nav>
    </div>
  );
}
