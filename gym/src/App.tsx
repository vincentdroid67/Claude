import { useEffect, useState } from "react";
import { BROKEN_KEY, KEY, keep, load, parseState, save } from "./store";
import { focusTitle, leaveField } from "./focus";
import { calm } from "./glass";
import { LensBar } from "./LensBar";
import { addStartPlan, type State } from "./training";
import { Today } from "./Today";
import { Plan } from "./Plan";
import { History, Rescue } from "./History";
import { Body } from "./Body";

const TABS = { today: "Heute", plan: "Plan", history: "Verlauf", body: "Körper" } as const;
type Tab = keyof typeof TABS;
// Filled shapes, as Apple asks for in tab bars.
const ICONS: Record<Tab, string> = {
  // dumbbell
  today: "M5.6 4.5a1.9 1.9 0 0 1 1.9 1.9v11.2a1.9 1.9 0 0 1-3.8 0V6.4a1.9 1.9 0 0 1 1.9-1.9zM18.4 4.5a1.9 1.9 0 0 1 1.9 1.9v11.2a1.9 1.9 0 0 1-3.8 0V6.4a1.9 1.9 0 0 1 1.9-1.9zM8.6 10.8h6.8v2.4H8.6zM1.9 8.6c.6 0 1 .4 1 1v4.8a1 1 0 0 1-2 0V9.6c0-.6.4-1 1-1zM22.1 8.6c.6 0 1 .4 1 1v4.8a1 1 0 0 1-2 0V9.6c0-.6.4-1 1-1z",
  // sheet with lines
  plan: "M7.2 2.8h9.6a2.6 2.6 0 0 1 2.6 2.6v13.2a2.6 2.6 0 0 1-2.6 2.6H7.2a2.6 2.6 0 0 1-2.6-2.6V5.4a2.6 2.6 0 0 1 2.6-2.6zM8.7 7a.95.95 0 0 0 0 1.9h6.6a.95.95 0 0 0 0-1.9zM8.7 11.05a.95.95 0 0 0 0 1.9h6.6a.95.95 0 0 0 0-1.9zM8.7 15.1a.95.95 0 0 0 0 1.9h3.6a.95.95 0 0 0 0-1.9z",
  // rising bars
  history: "M4.9 13.2a1.8 1.8 0 0 1 1.8 1.8v3.9a1.8 1.8 0 0 1-3.6 0V15a1.8 1.8 0 0 1 1.8-1.8zM12 8.4a1.8 1.8 0 0 1 1.8 1.8v8.7a1.8 1.8 0 0 1-3.6 0v-8.7A1.8 1.8 0 0 1 12 8.4zM19.1 3.3a1.8 1.8 0 0 1 1.8 1.8v13.8a1.8 1.8 0 0 1-3.6 0V5.1a1.8 1.8 0 0 1 1.8-1.8z",
  // person
  body: "M12 2.7a4.1 4.1 0 1 1 0 8.2 4.1 4.1 0 0 1 0-8.2zM12 12.6c4.5 0 7.8 2.5 7.8 6v.9a1.8 1.8 0 0 1-1.8 1.8H6a1.8 1.8 0 0 1-1.8-1.8v-.9c0-3.5 3.3-6 7.8-6z",
};
const ITEMS = (Object.keys(TABS) as Tab[]).map((id) => ({ id, label: TABS[id], icon: ICONS[id] }));
export type Update = (change: (s: State) => State) => void;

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
      setState(addStartPlan(next));
      setBroken(null);
    };
    return <main><Rescue text={broken} goOn={goOn} /></main>;
  }

  return (
    // When the finger is lifted, before the click: otherwise React undoes a tick that this click sets.
    <div onMouseUpCapture={(e) => leaveField(e.target)} onClickCapture={(e) => leaveField(e.target)}>
      <main>
        {!saved && <p className="notice bad" role="alert">Speichern klappt nicht. Sichere deine Daten jetzt unter Verlauf.</p>}
        {tab === "today" && <Today state={state} saved={saved} update={setState} goToPlan={() => { setTab("plan"); focusTitle(); }} />}
        {tab === "plan" && <Plan state={state} update={setState} />}
        {tab === "history" && <History state={state} update={setState} />}
        {tab === "body" && <Body state={state} saved={saved} update={setState} />}
      </main>
      <div className="edge" aria-hidden="true" />
      <LensBar kind="tabs" label="Bereiche" items={ITEMS} value={tab} onPick={(t) => {
        // The open tab again: back to the top, as in every iPhone app.
        if (t === tab) window.scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" });
        setTab(t);
      }} />
    </div>
  );
}
