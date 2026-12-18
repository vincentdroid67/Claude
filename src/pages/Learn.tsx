import { useEffect, useRef, useState } from "react";
import { db, recordAnswer } from "../db";
import { navigate, useSettings } from "../hooks";
import { learningDayStart } from "../lib/dates";
import { afterAnswer, afterPreview, answerMode, createSession, nextItem, type SessionCard, type SessionItem, type SessionState } from "../lib/session";
import { planDay } from "../lib/stats";
import type { Card, Result, Word } from "../lib/types";
import { Actions, Preview, Question, Screen, Summary, TopBar, WordRows } from "../components/quiz";

interface Tally {
  answers: number;
  good: number;
  mistakes: string[]; // word ids
}

/**
 * A learning session. Normal mode: today's plan (due reviews + new words).
 * `onlyWordIds`: extra practice of these words (e.g. the mistakes list); answers count normally.
 */
export default function Learn({ onlyWordIds }: { onlyWordIds?: string[] }) {
  const settings = useSettings();
  const [loaded, setLoaded] = useState(false);
  const [session, setSession] = useState<SessionState | null>(null);
  const [item, setItem] = useState<SessionItem | null>(null);
  const [cards, setCards] = useState<Map<string, Card>>(new Map());
  const [words, setWords] = useState<Map<string, Word>>(new Map());
  const [tally, setTally] = useState<Tally>({ answers: 0, good: 0, mistakes: [] });
  const [shownAt, setShownAt] = useState(Date.now());
  // Answer and "next" can happen in the same click, so the newest session lives in a ref.
  const current = useRef<SessionState | null>(null);

  function update(state: SessionState) {
    current.current = state;
    setSession(state);
  }

  function show(state: SessionState) {
    const r = nextItem(state);
    update(r.state);
    setItem(r.item);
    setShownAt(Date.now());
  }

  // Build the session once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const now = Date.now();
      const since = learningDayStart(now, settings.dayStartsAtHour);
      const [allCards, allWords, todayLogs, exams] = await Promise.all([
        db.cards.toArray(),
        db.words.toArray(),
        db.logs.where("timestamp").aboveOrEqual(since).toArray(),
        db.exams.toArray(),
      ]);
      if (cancelled) return;
      setWords(new Map(allWords.map((w) => [w.id, w])));
      setCards(new Map(allCards.map((c) => [c.id, c])));
      let reviews: SessionCard[];
      let fresh: SessionCard[];
      if (onlyWordIds) {
        const chosen = allCards.filter((c) => onlyWordIds.includes(c.wordId) && c.state !== "suspended");
        reviews = chosen.filter((c) => c.state === "review");
        fresh = chosen.filter((c) => c.state !== "review");
      } else {
        const plan = planDay(allCards, todayLogs, allWords, settings, now, exams);
        reviews = plan.reviews;
        fresh = [...plan.learning, ...plan.newCards];
      }
      setLoaded(true);
      show(createSession(reviews, fresh));
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Update the session right away, then save to the database. */
  function onAnswer(result: Result, userAnswer: string) {
    if (!current.current || !item) return;
    const card = cards.get(item.cardId)!;
    update(afterAnswer(current.current, item, result));
    setTally((t) => ({
      answers: t.answers + 1,
      good: t.good + (result === "wrong" ? 0 : 1),
      mistakes: result === "wrong" && !t.mistakes.includes(item.wordId) ? [...t.mistakes, item.wordId] : t.mistakes,
    }));
    recordAnswer(card, result, userAnswer, Date.now() - shownAt, settings)
      .then((updated) => setCards((m) => new Map(m).set(updated.id, updated)))
      .catch(() => alert("Speichern hat nicht geklappt. Bitte App neu laden."));
  }

  if (!loaded) return <Screen top={<TopBar />} />;

  if (!item || !session) {
    const wrongWords = tally.mistakes.map((id) => words.get(id)).filter((w): w is Word => !!w);
    if (tally.answers === 0) {
      return (
        <Screen top={<TopBar />}>
          <h1 className="mt-10 text-[2rem] leading-tight font-bold">Nichts zu lernen.</h1>
          <p className="mt-2 text-mute">Füge neue Wörter hinzu oder komm morgen wieder.</p>
          <Actions>
            <button className="btn-primary w-full" onClick={() => navigate("/add")}>
              Wort hinzufügen
            </button>
          </Actions>
        </Screen>
      );
    }
    return (
      <Summary title="Geschafft." answers={tally.answers} good={tally.good} mistakes={wrongWords.length > 0 && <WordRows words={wrongWords} />}>
        <button className="btn-primary w-full" onClick={() => navigate("/")} autoFocus>
          Zur Startseite
        </button>
      </Summary>
    );
  }

  const card = cards.get(item.cardId);
  const word = words.get(item.wordId);
  if (!card || !word) return <Screen top={<TopBar />} />;

  const done = session.step - 1;
  const top = <TopBar done={done} total={done + session.queue.length + 1} />;

  if (item.kind === "preview") {
    return <Preview key={session.step} word={word} top={top} onNext={() => show(afterPreview(session, item))} />;
  }
  return (
    <Question
      key={session.step}
      card={card}
      word={word}
      mode={answerMode(card.direction, settings)}
      top={top}
      onAnswer={onAnswer}
      onNext={() => show(current.current!)}
    />
  );
}
