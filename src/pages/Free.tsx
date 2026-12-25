import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { useSettings } from "../hooks";
import { buildFreeRound, score, sortTags, type FreeContent, type FreeItem } from "../lib/practice";
import { answerMode } from "../lib/session";
import type { Result, VerbForm, Word } from "../lib/types";
import { Choice, PageHeader, TagPicker } from "../components/ui";
import { Question, Summary, TopBar, WordRows } from "../components/quiz";
import { ConjQuestion, FormRows } from "./Conjugate";

const CONTENT: { value: FreeContent; label: string }[] = [
  { value: "both", label: "Wörter und Verbformen" },
  { value: "words", label: "Nur Wörter" },
  { value: "forms", label: "Nur Verbformen" },
];

/**
 * Free practice: random words and verb forms from everything you have, also ones you know well.
 * Nothing is saved: the learning plan and the statistics stay as they are.
 */
export default function Free() {
  const settings = useSettings();
  const data = useLiveQuery(async () => {
    const [words, cards, forms, conjCards] = await Promise.all([db.words.toArray(), db.cards.toArray(), db.verbForms.toArray(), db.conjCards.toArray()]);
    return { words, cards, forms, conjCards };
  }, []);
  const [tags, setTags] = useState<string[]>([]);
  const [content, setContent] = useState<FreeContent>("both");
  const [round, setRound] = useState<FreeItem[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ wordId: string; result: Result; form?: VerbForm }[]>([]);

  if (!data) return null;
  const wordById = new Map<string, Word>(data.words.map((w) => [w.id, w]));
  const hasForms = data.forms.length > 0;
  const chosen: FreeContent = hasForms ? content : "words";
  const makeRound = () => buildFreeRound(data.words, data.cards, data.forms, data.conjCards, tags, chosen);

  function start() {
    setRound(makeRound());
    setIndex(0);
    setAnswers([]);
  }

  // ---------- setup ----------
  if (!round) {
    const allTags = sortTags(data.words.flatMap((w) => w.tags));
    const size = makeRound().length;
    return (
      <div>
        <PageHeader title="Frei üben" back="/practice" />
        <p className="mb-6 text-mute">Fragen bunt gemischt, auch zu gelernten Wörtern. Zählt nicht für Lernplan und Statistik.</p>
        {hasForms && (
          <>
            <h2 className="mb-3 font-semibold">Was üben?</h2>
            <div className="grid gap-2">
              {CONTENT.map((c) => (
                <Choice key={c.value} active={content === c.value} onClick={() => setContent(c.value)}>
                  {c.label}
                </Choice>
              ))}
            </div>
          </>
        )}
        {allTags.length > 0 && (
          <>
            <h2 className="mt-8 mb-3 font-semibold">Unidad wählen (ohne Auswahl: alle)</h2>
            <TagPicker tags={allTags} selected={tags} onChange={setTags} />
          </>
        )}
        <p className="mt-3 text-mute" role="status">
          {size === 0
            ? data.words.length === 0
              ? "Noch nichts zum Üben. Lege zuerst Wörter an."
              : "Keine Fragen für diese Auswahl. Wähle etwas anderes."
            : `${size} ${size === 1 ? "Frage" : "Fragen"} in dieser Runde`}
        </p>
        <button className="btn-primary mt-8 w-full" disabled={size === 0} onClick={start}>
          Frei üben starten
        </button>
      </div>
    );
  }

  // ---------- result ----------
  if (index >= round.length) {
    const s = score(answers);
    const wrong = answers.filter((a) => a.result === "wrong");
    const wrongForms = wrong.flatMap((a) => (a.form ? [a.form] : []));
    const wrongWords = [...new Set(wrong.filter((a) => !a.form).map((a) => a.wordId))].map((id) => wordById.get(id)).filter((w): w is Word => !!w);
    const mistakes = (wrongWords.length > 0 || wrongForms.length > 0) && (
      <div className="space-y-3">
        {wrongWords.length > 0 && <WordRows words={wrongWords} />}
        {wrongForms.length > 0 && <FormRows forms={wrongForms} words={wordById} />}
      </div>
    );
    return (
      <Summary title="Runde fertig." answers={s.answers} good={s.good} mistakes={mistakes}>
        <div className="grid gap-3">
          <button className="btn-primary w-full" onClick={start}>
            Noch eine Runde
          </button>
          <button className="btn w-full" onClick={() => setRound(null)}>
            Fertig
          </button>
        </div>
      </Summary>
    );
  }

  // ---------- questions (nothing is saved) ----------
  const item = round[index];
  const wordId = item.kind === "word" ? item.card.wordId : item.form.wordId;
  const top = <TopBar done={index} total={round.length} closeTo="/practice" />;
  const onAnswer = (result: Result) => setAnswers((a) => [...a, { wordId, result, form: item.kind === "form" ? item.form : undefined }]);
  const onNext = () => setIndex((i) => i + 1);
  if (item.kind === "form") {
    return <ConjQuestion key={index} form={item.form} verb={wordById.get(wordId)!} top={top} onAnswer={onAnswer} onNext={onNext} />;
  }
  return (
    <Question
      key={index}
      card={item.card}
      word={wordById.get(wordId)!}
      mode={answerMode(item.card.direction, settings)}
      top={top}
      onAnswer={onAnswer}
      onNext={onNext}
    />
  );
}
