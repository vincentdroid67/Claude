import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { navigate } from "../hooks";
import { MISTAKE_CLEARED_AFTER, MISTAKE_MIN_WRONG, mistakeList } from "../lib/practice";
import { PageHeader } from "../components/ui";
import { WordRows } from "../components/quiz";
import Learn from "./Learn";

async function loadMistakes() {
  const [words, cards, logs] = await Promise.all([db.words.toArray(), db.cards.toArray(), db.logs.toArray()]);
  return mistakeList(words, cards, logs);
}

/** Words you often get wrong. */
export default function Mistakes() {
  const list = useLiveQuery(loadMistakes, []);
  if (!list) return null;

  return (
    <div>
      <PageHeader title="Fehler-Liste" back="/practice" />
      <p className="mb-6 text-mute">
        Ab {MISTAKE_MIN_WRONG}× falsch kommt ein Wort hierher. Nach {MISTAKE_CLEARED_AFTER}× richtig hintereinander ist es wieder weg.
      </p>
      {list.length === 0 ? (
        <p className="panel">Gerade keine Fehler-Wörter. Gut gemacht.</p>
      ) : (
        <>
          <button className="btn-primary mb-6 w-full" onClick={() => navigate("/mistakes/learn")}>
            Alle {list.length} üben
          </button>
          <WordRows
            words={list.map((m) => m.word)}
            aside={(w) => <span className="text-bad tabular-nums">{list.find((m) => m.word.id === w.id)!.wrong}× falsch</span>}
          />
        </>
      )}
    </div>
  );
}

/** Practise the mistakes list. Answers count for the learning plan, like normal learning. */
export function MistakesLearn() {
  // Load the list once, so the session does not change while you learn.
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    loadMistakes().then((list) => setIds(list.map((m) => m.word.id)));
  }, []);
  return ids ? <Learn onlyWordIds={ids} /> : null;
}
