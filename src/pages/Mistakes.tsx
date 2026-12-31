import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { navigate } from "../hooks";
import { MISTAKE_CLEARED_AFTER, MISTAKE_MIN_WRONG, mistakeForms, mistakeList } from "../lib/practice";
import { PageHeader } from "../components/ui";
import { WordRows } from "../components/quiz";
import Learn from "./Learn";
import { ConjLearn, FormRows } from "./Conjugate";

async function loadMistakes() {
  const [words, cards, logs, forms, conjCards] = await Promise.all([
    db.words.toArray(),
    db.cards.toArray(),
    db.logs.toArray(),
    db.verbForms.toArray(),
    db.conjCards.toArray(),
  ]);
  return { words: mistakeList(words, cards, logs), forms: mistakeForms(forms, conjCards, logs), wordById: new Map(words.map((w) => [w.id, w])) };
}

/** Words and verb forms you often get wrong. */
export default function Mistakes() {
  const list = useLiveQuery(loadMistakes, []);
  if (!list) return null;
  const empty = list.words.length === 0 && list.forms.length === 0;

  return (
    <div>
      <PageHeader title="Fehler-Liste" back="/practice" />
      <p className="mb-6 text-mute">
        Ab {MISTAKE_MIN_WRONG}× falsch kommt ein Wort oder eine Verbform hierher. Nach {MISTAKE_CLEARED_AFTER}× richtig hintereinander ist es wieder weg.
      </p>
      {empty && <p className="panel">Gerade keine Fehler. Gut gemacht.</p>}
      {list.words.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 font-semibold">Wörter</h2>
          <button className="btn-primary mb-4 w-full" onClick={() => navigate("/mistakes/learn")}>
            {list.words.length === 1 ? "Das Wort üben" : `Alle ${list.words.length} Wörter üben`}
          </button>
          <WordRows
            words={list.words.map((m) => m.word)}
            aside={(w) => <span className="text-bad tabular-nums">{list.words.find((m) => m.word.id === w.id)!.wrong}× falsch</span>}
          />
        </section>
      )}
      {list.forms.length > 0 && (
        <section>
          <h2 className="mb-3 font-semibold">Verbformen</h2>
          <button className={`${list.words.length > 0 ? "btn" : "btn-primary"} mb-4 w-full`} onClick={() => navigate("/mistakes/forms")}>
            {list.forms.length === 1 ? "Die Verbform üben" : `Alle ${list.forms.length} Verbformen üben`}
          </button>
          <FormRows forms={list.forms.map((m) => m.form)} words={list.wordById} />
        </section>
      )}
    </div>
  );
}

/** Practise the words of the mistakes list. Answers count for the learning plan, like normal learning. */
export function MistakesLearn() {
  // Load the list once, so the session does not change while you learn.
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    loadMistakes().then((list) => setIds(list.words.map((m) => m.word.id)));
  }, []);
  return ids ? <Learn onlyWordIds={ids} /> : null;
}

/** Practise the verb forms of the mistakes list. Answers count, like the normal verb round. */
export function MistakesFormsLearn() {
  const [ids, setIds] = useState<string[] | null>(null);
  useEffect(() => {
    loadMistakes().then((list) => setIds(list.forms.map((m) => m.form.id)));
  }, []);
  return ids ? <ConjLearn onlyFormIds={ids} back="/mistakes" /> : null;
}
