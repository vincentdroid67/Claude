import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { useSettings } from "../hooks";
import { speak, useSpanishVoice } from "../speech";
import { spanishWithArticle } from "../lib/checkAnswer";
import { activeWords, listenChoices, score, sortTags, wordsWithTags } from "../lib/practice";
import { shuffle } from "../lib/session";
import type { Result, Word } from "../lib/types";
import { Icon, PageHeader, RESULT_STYLE, SpanishWord, SpeakButton, TagPicker } from "../components/ui";
import { Actions, Example, Prompt, Screen, Summary, TopBar, WordRows } from "../components/quiz";

/** Short rounds: easier to keep going with LRS. */
const ROUND_SIZE = 20;

/**
 * Listening mode: the app says the Spanish word, you tap the German meaning (4 choices).
 * No reading or writing needed. It does not change the learning plan:
 * picking from a list is easier than remembering, so it would make the plan too optimistic.
 */
export default function Listen() {
  const data = useLiveQuery(async () => {
    const [words, cards] = await Promise.all([db.words.toArray(), db.cards.toArray()]);
    return { words, cards };
  }, []);
  const [tags, setTags] = useState<string[]>([]);
  const [round, setRound] = useState<Word[] | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<{ wordId: string; result: Result }[]>([]);

  if (!data) return null;
  const allTags = sortTags(data.words.flatMap((w) => w.tags));
  const chosen = tags.length ? wordsWithTags(data.words, data.cards, tags) : activeWords(data.words, data.cards);

  function start(words: Word[]) {
    setRound(shuffle(words, Math.random).slice(0, ROUND_SIZE));
    setIndex(0);
    setAnswers([]);
  }

  if (!round) {
    return (
      <div>
        <PageHeader title="Hören" back="/practice" />
        <p className="mb-6 text-mute">Du hörst ein spanisches Wort. Tippe auf die richtige Bedeutung.</p>
        {allTags.length > 0 && (
          <>
            <h2 className="mb-3 font-semibold">Unidades (leer = alle)</h2>
            <TagPicker tags={allTags} selected={tags} onChange={setTags} />
          </>
        )}
        <p className="mt-3 text-mute">
          {chosen.length} Wörter, je Runde höchstens {ROUND_SIZE}
        </p>
        <button className="btn-primary mt-8 w-full" disabled={chosen.length < 2} onClick={() => start(chosen)}>
          Hören starten
        </button>
        {chosen.length < 2 && data.words.length > 0 && <p className="mt-3 text-mute">Dafür brauchst du mindestens 2 Wörter.</p>}
      </div>
    );
  }

  if (index >= round.length) {
    const s = score(answers);
    const wrong = s.wrongWordIds.map((id) => round.find((w) => w.id === id)).filter((w): w is Word => !!w);
    return (
      <Summary title="Runde fertig." answers={s.answers} good={s.good} mistakes={wrong.length > 0 && <WordRows words={wrong} />}>
        <div className="grid gap-3">
          <button className="btn-primary w-full" onClick={() => start(chosen)}>
            Neue Runde
          </button>
          <button className="btn w-full" onClick={() => setRound(null)}>
            Fertig
          </button>
        </div>
      </Summary>
    );
  }

  const word = round[index];
  return (
    <ListenQuestion
      key={index}
      word={word}
      pool={data.words}
      top={<TopBar done={index} total={round.length} closeTo="/practice" />}
      onAnswer={(result) => setAnswers((a) => [...a, { wordId: word.id, result }])}
      onNext={() => setIndex((i) => i + 1)}
    />
  );
}

function ListenQuestion({ word, pool, top, onAnswer, onNext }: { word: Word; pool: Word[]; top: React.ReactNode; onAnswer: (r: Result) => void; onNext: () => void }) {
  const settings = useSettings();
  const voice = useSpanishVoice();
  const [choices] = useState(() => listenChoices(word, pool));
  const [picked, setPicked] = useState<string | null>(null);
  const spanish = spanishWithArticle(word);
  const say = () => speak(spanish, settings.speechRate);

  useEffect(() => {
    say();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function pick(choice: string) {
    if (picked) return;
    setPicked(choice);
    onAnswer(choice === word.german ? "correct" : "wrong");
  }

  // Keys 1–4 pick, Enter goes on.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "BUTTON") return;
      const n = Number(e.key);
      if (!picked && n >= 1 && n <= choices.length) pick(choices[n - 1]);
      else if (picked && e.key === "Enter") onNext();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return (
    <Screen top={top}>
      <Prompt label="Was bedeutet das?">
        <button className="btn h-[4.4rem] w-[4.4rem] rounded-full p-0 text-jacaranda" onClick={say} aria-label="Nochmal anhören">
          <Icon name="speaker" className="h-[2rem] w-[2rem]" />
        </button>
        {(picked || voice === false) && (
          <p className="mt-5 text-[1.8rem] leading-tight font-[650]">
            <SpanishWord word={word} />
          </p>
        )}
        {voice === false && !picked && <p className="mt-2 text-mute">Keine spanische Stimme gefunden. Darum steht das Wort hier.</p>}
      </Prompt>

      <div className="mt-8 grid gap-3">
        {choices.map((c) => {
          const right = c === word.german;
          const state = !picked ? null : right ? "correct" : c === picked ? "wrong" : null;
          if (picked && !state) return null; // after the answer: only your pick and the right one
          const style = state ? RESULT_STYLE[state] : null;
          return (
            <button
              key={c}
              className={`flex min-h-[2.8rem] items-center gap-3 rounded-[1rem] border-2 px-4 py-2 text-left text-[1.1rem] font-semibold ${style ? style.tint : "border-transparent bg-raised"}`}
              onClick={() => pick(c)}
              disabled={!!picked}
              lang="de"
            >
              {style && (
                <span aria-hidden className={`text-[1.3rem] ${style.color}`}>
                  {style.symbol}
                </span>
              )}
              <span className="flex-1">{c}</span>
              {state && <span className={`text-[0.9rem] ${style!.color}`}>{state === "correct" ? "Richtig" : "Falsch"}</span>}
            </button>
          );
        })}
      </div>

      {picked && word.exampleEs && <Example text={word.exampleEs} lang="es" translation={word.exampleDe} />}

      {picked && (
        <Actions>
          <div className="flex items-center gap-3">
            <SpeakButton text={spanish} />
            <button className="btn-primary flex-1" autoFocus onClick={onNext}>
              Weiter
            </button>
          </div>
        </Actions>
      )}
    </Screen>
  );
}
