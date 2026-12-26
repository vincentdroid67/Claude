import { useEffect, useState } from "react";
import { load, save } from "./store";
import type { State } from "./training";
import { Today } from "./Today";
import { Plan } from "./Plan";
import { History } from "./History";

const TABS = { today: "Heute", plan: "Plan", history: "Verlauf" } as const;
type Tab = keyof typeof TABS;
export type Update = (change: (s: State) => State) => void;

export default function App() {
  const [initial] = useState(() => load(localStorage));
  const [state, setState] = useState(initial.state);
  const [saved, setSaved] = useState(true);
  const [tab, setTab] = useState<Tab>("today");

  useEffect(() => { setSaved(save(localStorage, state)); }, [state]);
  // Braces matter: new browsers return a promise here, and React would take it for a clean-up function.
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  return (
    <>
      <main>
        {!saved && <p className="notice bad" role="alert">Speichern klappt nicht. Sichere deine Daten unter Verlauf.</p>}
        {initial.broken && <p className="notice bad" role="alert">Die alten Daten waren nicht lesbar. Spiele deine Sicherung unter Verlauf ein.</p>}
        {tab === "today" && <Today state={state} update={setState} goToPlan={() => setTab("plan")} />}
        {tab === "plan" && <Plan state={state} update={setState} />}
        {tab === "history" && <History state={state} update={setState} />}
      </main>
      <nav aria-label="Bereiche">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} aria-current={t === tab ? "page" : undefined} onClick={() => setTab(t)}>{TABS[t]}</button>
        ))}
      </nav>
    </>
  );
}
