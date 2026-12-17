import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { db, recordAnswer } from "../db";
import { navigate, useSettings } from "../hooks";
import { speak } from "../speech";
import { checkAnswer, spanishWithArticle, type CheckResult } from "../lib/checkAnswer";
import { learningDayStart } from "../lib/dates";
import { GERMAN_KEYS, SPANISH_KEYS } from "../lib/accents";
import { afterAnswer, afterPreview, createSession, isRetry, nextItem, type SessionItem, type SessionState } from "../lib/session";
import { planDay } from "../lib/stats";
import type { Card, Result, Word } from "../lib/types";
import { WORD_TYPE_LABELS } from "../lib/types";
import { AccentInput, DiffView, FalseFriendBadge, ResultBanner, SpanishWord, SpeakButton } from "../components/ui";

type Phase = "loading" | "empty" | "preview" | "question" | "answer" | "done";

interface Summary {
  answers: number;
  good: number;
  mistakes: string[]; // word ids
}

export default function Learn() {
  const settings = useSettings();
  const [phase, setPhase] = useState<Phase>("loading");
  const [session, setSession] = useState<SessionState | null>(null);
  const [item, setItem] = useState<SessionItem | null>(null);
  const [cards, setCards] = useState<Map<string, Card>>(new Map());
  const [words, setWords] = useState<Map<string, Word>>(new Map());
  const [input, setInput] = useState("");
  const [check, setCheck] = useState<CheckResult | null>(null);
  const [flipResult, setFlipResult] = useState<Result | null>(null);
  const [summary, setSummary] = useState<Summary>({ answers: 0, good: 0, mistakes: [] });
  const shownAt = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  const card = item ? cards.get(item.cardId) : undefined;
  const word = item ? words.get(item.wordId) : undefined;

  const show = useCallback(
    (state: SessionState, wordMap: Map<string, Word>, cardMap: Map<string, Card>) => {
      const r = nextItem(state);
      setSession(r.state);
      setItem(r.item);
      setInput("");
      setCheck(null);
      setFlipResult(null);
      shownAt.current = Date.now();
      if (!r.item) {
        setPhase("done");
        return;
      }
      setPhase(r.item.kind === "preview" ? "preview" : "question");
      const w = wordMap.get(r.item.wordId);
      const c = cardMap.get(r.item.cardId);
      if (w && settings.autoPlayAudio && (r.item.kind === "preview" || c?.direction === "es-de")) {
        speak(spanishWithArticle(w), settings.speechRate);
      }
    },
    [settings.autoPlayAudio, settings.speechRate],
  );

  // Build the session once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const now = Date.now();
      const since = learningDayStart(now, settings.dayStartsAtHour);
      const [allCards, allWords, todayLogs] = await Promise.all([
        db.cards.toArray(),
        db.words.toArray(),
        db.logs.where("timestamp").aboveOrEqual(since).toArray(),
      ]);
      if (cancelled) return;
      const plan = planDay(allCards, todayLogs, allWords, settings, now);
      const wordMap = new Map(allWords.map((w) => [w.id, w]));
      const cardMap = new Map(allCards.map((c) => [c.id, c]));
      setWords(wordMap);
      setCards(cardMap);
      const s = createSession(plan.reviews, [...plan.learning, ...plan.newCards]);
      if (s.queue.length === 0) {
        setPhase("empty");
        return;
      }
      show(s, wordMap, cardMap);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase === "question") inputRef.current?.focus();
  }, [phase, item]);

  /** Update the session right away, then save to the database. */
  function answer(result: Result, userAnswer: string) {
    if (!session || !item || !card || !word) return;
    const retry = isRetry(session, card.id);
    setSession(afterAnswer(session, item, result));
    setSummary((s) => ({
      answers: s.answers + 1,
      good: s.good + (result === "wrong" ? 0 : 1),
      mistakes: result === "wrong" && !s.mistakes.includes(word.id) ? [...s.mistakes, word.id] : s.mistakes,
    }));
    recordAnswer(card, result, retry, userAnswer, Date.now() - shownAt.current, settings)
      .then((updated) => setCards((m) => new Map(m).set(updated.id, updated)))
      .catch(() => alert("Speichern hat nicht geklappt. Bitte App neu laden."));
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (phase === "question" && card && word) {
      if (!input.trim()) return;
      const r = checkAnswer(input, card, word, settings);
      setCheck(r);
      setPhase("answer");
      answer(r.result, input);
      if (card.direction === "de-es" && settings.autoPlayAudio) speak(spanishWithArticle(word), settings.speechRate);
    } else if (phase === "answer" && session) {
      show(session, words, cards);
    }
  }

  function onFlipRate(result: Result) {
    if (flipResult) return;
    setFlipResult(result);
    answer(result, "");
  }

  // Enter = continue, also when the focus is not in the input field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" || e.defaultPrevented) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "BUTTON") return;
      if (phase === "preview" && session && item) {
        e.preventDefault();
        show(afterPreview(session, item), words, cards);
      } else if (phase === "answer" && (settings.studyMode !== "flip" || flipResult) && session) {
        e.preventDefault();
        show(session, words, cards);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, session, item, words, cards, flipResult, show, settings.studyMode]);

  const remaining = session ? session.queue.length + (item ? 1 : 0) : 0;

  const topBar = (
    <div className="mb-4 flex items-center justify-between gap-3">
      <button className="btn" onClick={() => navigate("/")} aria-label="Sitzung beenden">
        ✕ <span>Ende</span>
      </button>
      {phase !== "done" && phase !== "empty" && phase !== "loading" && (
        <span className="muted font-bold">Noch {remaining}</span>
      )}
    </div>
  );

  if (phase === "loading") return <div>{topBar}</div>;

  if (phase === "empty") {
    return (
      <div>
        {topBar}
        <div className="panel text-center">
          <p className="text-[1.3rem] font-bold">Nichts zu lernen ✓</p>
          <p className="muted mt-2">Füge neue Wörter hinzu oder komm morgen wieder.</p>
          <button className="btn-primary mt-4" onClick={() => navigate("/add")}>
            + Wort hinzufügen
          </button>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    const pct = summary.answers ? Math.round((summary.good / summary.answers) * 100) : 0;
    return (
      <div>
        <h1 className="mb-4 text-[1.6rem] font-bold">Fertig! 🎉</h1>
        <div className="panel mb-4 grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-[2rem] font-bold">{summary.answers}</div>
            <div className="muted">Abfragen</div>
          </div>
          <div>
            <div className="text-[2rem] font-bold">{pct} %</div>
            <div className="muted">Treffer</div>
          </div>
        </div>
        {summary.mistakes.length > 0 && (
          <div className="panel mb-4">
            <h2 className="mb-2 font-bold">Nochmal anschauen</h2>
            <ul className="space-y-2">
              {summary.mistakes.map((id) => {
                const w = words.get(id);
                if (!w) return null;
                return (
                  <li key={id} className="flex items-center gap-3">
                    <SpeakButton text={spanishWithArticle(w)} />
                    <span>
                      <SpanishWord word={w} className="font-bold" /> = {w.german}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
        <button className="btn-primary w-full" onClick={() => navigate("/")} autoFocus>
          Zur Startseite
        </button>
      </div>
    );
  }

  if (!card || !word || !item || !session) return <div>{topBar}</div>;

  // ---------- preview of a new word ----------
  if (phase === "preview") {
    return (
      <div>
        {topBar}
        <div className="panel mb-4">
          <p className="muted mb-2 font-bold">Neues Wort</p>
          <div className="flex items-center gap-3">
            <SpanishWord word={word} className="text-[2rem] font-bold" />
            <SpeakButton text={spanishWithArticle(word)} />
          </div>
          <p className="mt-2 text-[1.4rem]">{word.german}</p>
          <div className="mt-2">
            <FalseFriendBadge word={word} />
          </div>
          <Extras word={word} />
        </div>
        <button className="btn-primary w-full" autoFocus onClick={() => show(afterPreview(session, item), words, cards)}>
          Weiter →
        </button>
      </div>
    );
  }

  // ---------- question / answer ----------
  const esDe = card.direction === "es-de";
  const flip = settings.studyMode === "flip";
  const answered = phase === "answer";
  const needsArticle = !esDe && word.wordType === "noun" && word.article && settings.requireArticle;

  return (
    <div>
      {topBar}
      <div className="panel mb-4">
        <p className="muted mb-1 font-bold">{esDe ? "Spanisch → Deutsch" : "Deutsch → Spanisch"}</p>
        <div className="flex flex-wrap items-center gap-3">
          {esDe ? (
            <>
              <SpanishWord word={word} className="text-[2rem] font-bold" />
              <SpeakButton text={spanishWithArticle(word)} />
            </>
          ) : (
            <span className="text-[2rem] font-bold">{word.german}</span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2">
          {!esDe && (
            <span className="muted">
              {WORD_TYPE_LABELS[word.wordType]}
              {needsArticle ? " · mit Artikel" : ""}
            </span>
          )}
          <FalseFriendBadge word={word} />
        </div>
      </div>

      {flip ? (
        <FlipPart
          answered={answered}
          rated={flipResult}
          onShow={() => setPhase("answer")}
          onRate={onFlipRate}
          onNext={() => show(session, words, cards)}
        />
      ) : (
        <form onSubmit={onSubmit} className="space-y-4">
          <AccentInput
            ref={inputRef}
            value={input}
            onChange={setInput}
            readOnly={answered}
            keys={esDe ? GERMAN_KEYS : SPANISH_KEYS}
            lang={esDe ? "de" : "es"}
            enterKeyHint={answered ? "next" : "done"}
            aria-label="Deine Antwort"
            placeholder={answered ? "" : "Antwort"}
            className="text-[1.3rem]"
          />
          {answered && check && (
            <>
              <ResultBanner result={check.result} hints={check.hints} />
              {check.result !== "correct" && <DiffView check={check} />}
            </>
          )}
          <button type="submit" className="btn-primary w-full" disabled={!answered && !input.trim()}>
            {answered ? "Weiter →" : "Prüfen"}
          </button>
        </form>
      )}

      {answered && <Solution word={word} />}
    </div>
  );
}

function FlipPart(props: {
  answered: boolean;
  rated: Result | null;
  onShow: () => void;
  onRate: (r: Result) => void;
  onNext: () => void;
}) {
  if (!props.answered) {
    return (
      <button className="btn-primary w-full" autoFocus onClick={props.onShow}>
        Zeigen
      </button>
    );
  }
  if (!props.rated) {
    return (
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-primary bg-red-700 border-red-700" onClick={() => props.onRate("wrong")}>
          ✗ Nicht gewusst
        </button>
        <button className="btn-primary bg-green-700 border-green-700" onClick={() => props.onRate("correct")}>
          ✓ Gewusst
        </button>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <ResultBanner result={props.rated} />
      <button className="btn-primary w-full" autoFocus onClick={props.onNext}>
        Weiter →
      </button>
    </div>
  );
}

function Solution({ word }: { word: Word }) {
  return (
    <div className="panel mt-4">
      <div className="flex flex-wrap items-center gap-3">
        <SpanishWord word={word} className="text-[1.5rem] font-bold" />
        <SpeakButton text={spanishWithArticle(word)} />
      </div>
      <p className="text-[1.2rem]">{word.german}</p>
      <Extras word={word} />
    </div>
  );
}

function Extras({ word }: { word: Word }) {
  return (
    <>
      {word.exampleEs && (
        <div className="mt-3 flex items-start gap-3">
          <SpeakButton text={word.exampleEs} label="Beispiel anhören" />
          <div>
            <p>{word.exampleEs}</p>
            {word.exampleDe && <p className="muted">{word.exampleDe}</p>}
          </div>
        </div>
      )}
      {word.mnemonic && (
        <p className="mt-3">
          <span aria-hidden>💡 </span>
          {word.mnemonic}
        </p>
      )}
    </>
  );
}
