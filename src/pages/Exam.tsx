import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { useSettings } from "../hooks";
import { buildExam, score, sortTags, wordsWithTags, type ExamDirection } from "../lib/practice";
import { answerMode } from "../lib/session";
import type { Card, Result, Word } from "../lib/types";
import { Choice, PageHeader, TagPicker } from "../components/ui";
import { Question, Summary, TopBar, WordRows } from "../components/quiz";

const DIRECTIONS: { value: ExamDirection; label: string }[] = [
  { value: "es-de", label: "Spanisch → Deutsch" },
  { value: "de-es", label: "Deutsch → Spanisch" },
  { value: "both", label: "Beide Richtungen" },
];

/**
 * Exam mode: practise the words of chosen Unidades, no matter when they are due.
 * Nothing is saved to the learning plan (cards and logs stay untouched).
 */
export default function Exam() {
  const settings = useSettings();
  const data = useLiveQuery(async () => {
    const [words, cards] = await Promise.all([db.words.toArray(), db.cards.toArray()]);
    return { words, cards };
  }, []);
  const [tags, setTags] = useState<string[]>([]);
  const [direction, setDirection] = useState<ExamDirection>("de-es");
  const [questions, setQuestions] = useState<Card[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ wordId: string; result: Result }[]>([]);

  if (!data) return null;
  const allTags = sortTags(data.words.flatMap((w) => w.tags));
  const chosen = wordsWithTags(data.words, data.cards, tags);
  const wordById = new Map<string, Word>(data.words.map((w) => [w.id, w]));

  function start(words: Word[]) {
    setQuestions(buildExam(words, data!.cards, direction));
    setIndex(0);
    setAnswers([]);
  }

  // ---------- setup ----------
  if (!questions) {
    return (
      <div>
        <PageHeader title="Prüfung" back="/practice" />
        {allTags.length === 0 ? (
          <p className="text-mute">Gib deinen Wörtern zuerst Tags, z. B. „Unidad 1“.</p>
        ) : (
          <>
            <h2 className="mb-3 font-semibold">Unidad oder Tag wählen</h2>
            <TagPicker tags={allTags} selected={tags} onChange={setTags} />
            <p className="mt-3 text-mute">{chosen.length} Wörter</p>

            <h2 className="mt-8 mb-3 font-semibold">Richtung</h2>
            <div className="grid gap-2">
              {DIRECTIONS.map((d) => (
                <Choice key={d.value} active={direction === d.value} onClick={() => setDirection(d.value)}>
                  {d.label}
                </Choice>
              ))}
            </div>

            <button className="btn-primary mt-8 w-full" disabled={chosen.length === 0} onClick={() => start(chosen)}>
              Prüfung starten
            </button>
            <p className="mt-3 text-mute">Jede Frage kommt einmal. Dein Lernplan ändert sich nicht.</p>
          </>
        )}
      </div>
    );
  }

  // ---------- result ----------
  if (index >= questions.length) {
    const s = score(answers);
    const wrongWords = s.wrongWordIds.map((id) => wordById.get(id)).filter((w): w is Word => !!w);
    return (
      <Summary title="Prüfung fertig." answers={s.answers} good={s.good} mistakes={wrongWords.length > 0 && <WordRows words={wrongWords} />}>
        <div className="grid gap-3">
          {wrongWords.length > 0 && (
            <button className="btn-primary w-full" onClick={() => start(wrongWords)}>
              Falsche nochmal üben
            </button>
          )}
          <button className={wrongWords.length > 0 ? "btn w-full" : "btn-primary w-full"} onClick={() => setQuestions(null)}>
            Fertig
          </button>
        </div>
      </Summary>
    );
  }

  // ---------- questions ----------
  const card = questions[index];
  const word = wordById.get(card.wordId)!;
  return (
    <Question
      key={index}
      card={card}
      word={word}
      mode={answerMode(card.direction, settings)}
      top={<TopBar done={index} total={questions.length} closeTo="/practice" />}
      onAnswer={(result) => setAnswers((a) => [...a, { wordId: card.wordId, result }])}
      onNext={() => setIndex((i) => i + 1)}
    />
  );
}

