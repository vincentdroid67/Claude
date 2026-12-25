import { useState, type FormEvent, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { useSettings } from "../hooks";
import { speak } from "../speech";
import { buildGapRound, GAPS_PER_ROUND, type Gap } from "../lib/cloze";
import { checkGap, type CheckResult } from "../lib/checkAnswer";
import { score, sortTags } from "../lib/practice";
import type { Result, Word } from "../lib/types";
import { AccentInput, DiffView, PageHeader, ResultBanner, SpeakButton, TagPicker } from "../components/ui";
import { Actions, Prompt, Screen, Summary, TopBar, WordRows } from "../components/quiz";

/**
 * Gap sentences: the example sentence with a gap where the word stands, and you type the missing word.
 * A practice mode like the exam: nothing is saved to the learning plan.
 */
export default function Cloze() {
  const data = useLiveQuery(async () => {
    const [words, cards] = await Promise.all([db.words.toArray(), db.cards.toArray()]);
    return { words, cards };
  }, []);
  const [tags, setTags] = useState<string[]>([]);
  const [round, setRound] = useState<{ word: Word; gap: Gap }[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ wordId: string; result: Result }[]>([]);

  if (!data) return null;
  const allTags = sortTags(data.words.flatMap((w) => w.tags));

  function start(pool: Word[], chosenTags: string[]) {
    setRound(buildGapRound(pool, data!.cards, chosenTags));
    setIndex(0);
    setAnswers([]);
  }

  // ---------- setup ----------
  if (!round) {
    const available = buildGapRound(data.words, data.cards, tags, () => 0, Infinity).length; // only here, not during the round
    return (
      <div>
        <PageHeader title="Lückensätze" back="/practice" />
        <p className="mb-6 text-mute">Ein Satz mit Lücke. Du tippst das fehlende Wort. Zählt nicht für den Lernplan.</p>
        {allTags.length > 0 && (
          <>
            <h2 className="mb-3 font-semibold">Unidad wählen (ohne Auswahl: alle)</h2>
            <TagPicker tags={allTags} selected={tags} onChange={setTags} />
          </>
        )}
        <p className="mt-3 text-mute" role="status">
          {available === 0
            ? "Keine passenden Sätze. Ein Wort braucht einen spanischen Beispielsatz, in dem es vorkommt."
            : `${Math.min(available, GAPS_PER_ROUND)} Sätze in dieser Runde`}
        </p>
        <button className="btn-primary mt-8 w-full" disabled={available === 0} onClick={() => start(data.words, tags)}>
          Lückensätze starten
        </button>
      </div>
    );
  }

  // ---------- result ----------
  if (index >= round.length) {
    const s = score(answers);
    const wrongWords = round.map((r) => r.word).filter((w) => s.wrongWordIds.includes(w.id));
    return (
      <Summary title="Runde fertig." answers={s.answers} good={s.good} mistakes={wrongWords.length > 0 && <WordRows words={wrongWords} />}>
        <div className="grid gap-3">
          {wrongWords.length > 0 && (
            <button className="btn-primary w-full" onClick={() => start(wrongWords, [])}>
              Falsche nochmal üben
            </button>
          )}
          <button className={wrongWords.length > 0 ? "btn w-full" : "btn-primary w-full"} onClick={() => setRound(null)}>
            Fertig
          </button>
        </div>
      </Summary>
    );
  }

  // ---------- questions ----------
  const { word, gap } = round[index];
  return (
    <ClozeQuestion
      key={index}
      word={word}
      gap={gap}
      top={<TopBar done={index} total={round.length} closeTo="/practice" />}
      onAnswer={(result) => setAnswers((a) => [...a, { wordId: word.id, result }])}
      onNext={() => setIndex((i) => i + 1)}
    />
  );
}

/** The gap: an empty line before the answer, the right word after it. */
function GapSlot({ answer }: { answer: string | null }) {
  return (
    <span className={`inline-block min-w-[3.5em] border-b-[3px] border-jacaranda text-center ${answer ? "text-jacaranda" : ""}`}>
      {answer ?? (
        <>
          <span className="sr-only" lang="de">
            Lücke
          </span>
          <span aria-hidden>{"\u00a0"}</span>
        </>
      )}
    </span>
  );
}

function ClozeQuestion({
  word,
  gap,
  top,
  onAnswer,
  onNext,
}: {
  word: Word;
  gap: Gap;
  top: ReactNode;
  onAnswer: (r: Result) => void;
  onNext: () => void;
}) {
  const settings = useSettings();
  const [input, setInput] = useState("");
  const [check, setCheck] = useState<CheckResult | null>(null);
  const sentence = gap.before + gap.answer + gap.after;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (check || !input.trim()) return;
    const r = checkGap(input, gap.answer, settings.typoTolerance);
    setCheck(r);
    onAnswer(r.result);
    if (settings.autoPlayAudio) speak(sentence, settings.speechRate);
  }

  return (
    <Screen top={top}>
      <Prompt label="Lückensatz">
        <p id="gap-sentence" lang="es" className="text-[1.6rem] leading-snug font-semibold">
          {gap.before}
          <GapSlot answer={check ? gap.answer : null} />
          {gap.after}
        </p>
        <p id="gap-sought" className="mt-4 text-mute">
          Gesucht: <span lang="de" className="font-semibold text-ink">{word.german}</span>
          {word.wordType === "verb" ? " (passende Form)" : ""}
        </p>
      </Prompt>

      {!check ? (
        <form onSubmit={submit} className="mt-8 space-y-4">
          <AccentInput
            value={input}
            onChange={setInput}
            lang="es"
            enterKeyHint="done"
            aria-label="Fehlendes Wort"
            aria-describedby="gap-sentence gap-sought"
            placeholder="Fehlendes Wort"
            className="text-[1.3rem]"
            autoFocus
          />
          <button type="submit" className="btn-primary w-full" disabled={!input.trim()}>
            Prüfen
          </button>
        </form>
      ) : (
        <>
          <div className="mt-8 space-y-3">
            <ResultBanner result={check.result} hints={check.hints} />
            {check.result !== "correct" && <DiffView check={check} />}
          </div>
          <div className="mt-8 border-t border-line pt-6">
            <div className="flex items-start gap-3">
              <SpeakButton text={sentence} />
              <p lang="es" className="text-[1.2rem] leading-snug">
                {sentence}
              </p>
            </div>
            {word.exampleDe && (
              <p lang="de" className="mt-2 text-mute">
                {word.exampleDe}
              </p>
            )}
          </div>
          <Actions>
            <button className="btn-primary w-full" autoFocus onClick={onNext}>
              Weiter
            </button>
          </Actions>
        </>
      )}
    </Screen>
  );
}
