import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { db, recordAnswer } from "../db";
import { navigate, useSettings } from "../hooks";
import { speak } from "../speech";
import { checkAnswer, spanishWithArticle, type CheckResult } from "../lib/checkAnswer";
import { learningDayStart } from "../lib/dates";
import { GERMAN_KEYS, SPANISH_KEYS } from "../lib/accents";
import { afterAnswer, afterPreview, answerMode, createSession, nextItem, type SessionItem, type SessionState } from "../lib/session";
import { planDay } from "../lib/stats";
import type { Card, Result, Word } from "../lib/types";
import { WORD_TYPE_LABELS } from "../lib/types";
import { AccentInput, DiffView, FalseFriendBadge, Icon, ProgressBar, RESULT_STYLE, ResultBanner, SpanishWord, SpeakButton } from "../components/ui";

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
  const [summary, setSummary] = useState<Summary>({ answers: 0, good: 0, mistakes: [] });
  const shownAt = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  const card = item ? cards.get(item.cardId) : undefined;
  const word = item ? words.get(item.wordId) : undefined;
  const mode = card ? answerMode(card.direction, settings) : "flip";

  const show = useCallback(
    (state: SessionState, wordMap: Map<string, Word>, cardMap: Map<string, Card>) => {
      const r = nextItem(state);
      setSession(r.state);
      setItem(r.item);
      setInput("");
      setCheck(null);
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
    if (phase === "question" && mode === "type") inputRef.current?.focus();
  }, [phase, item, mode]);

  /** Update the session right away, then save to the database. */
  function answer(result: Result, userAnswer: string): SessionState | null {
    if (!session || !item || !card || !word) return null;
    const next = afterAnswer(session, item, result);
    setSession(next);
    setSummary((s) => ({
      answers: s.answers + 1,
      good: s.good + (result === "wrong" ? 0 : 1),
      mistakes: result === "wrong" && !s.mistakes.includes(word.id) ? [...s.mistakes, word.id] : s.mistakes,
    }));
    recordAnswer(card, result, userAnswer, Date.now() - shownAt.current, settings)
      .then((updated) => setCards((m) => new Map(m).set(updated.id, updated)))
      .catch(() => alert("Speichern hat nicht geklappt. Bitte App neu laden."));
    return next;
  }

  function reveal() {
    if (phase !== "question" || !card || !word) return;
    setPhase("answer");
    if (card.direction === "de-es" && settings.autoPlayAudio) speak(spanishWithArticle(word), settings.speechRate);
  }

  /** Flip mode: the rating is the last step, the next card follows right away. */
  function rate(result: Result) {
    if (phase !== "answer") return;
    const next = answer(result, "");
    if (next) show(next, words, cards);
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
    }
  }

  // Keyboard: Enter / Space = continue or flip; 1 = not known, 2 = known.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "BUTTON") return;
      const go = e.key === "Enter" || e.key === " ";
      if (phase === "preview" && go && session && item) {
        e.preventDefault();
        show(afterPreview(session, item), words, cards);
      } else if (mode === "flip" && phase === "question" && go) {
        e.preventDefault();
        reveal();
      } else if (mode === "flip" && phase === "answer" && (e.key === "1" || e.key === "2")) {
        e.preventDefault();
        rate(e.key === "1" ? "wrong" : "correct");
      } else if (mode === "type" && phase === "answer" && e.key === "Enter" && session) {
        e.preventDefault();
        show(session, words, cards);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const done = session ? Math.max(0, session.step - 1) : 0;
  const remaining = session ? session.queue.length + (item ? 1 : 0) : 0;

  const topBar = (
    <div className="flex items-center gap-3 pt-1">
      <button className="btn-quiet -ml-3 px-2" onClick={() => navigate("/")} aria-label="Sitzung beenden">
        <Icon name="close" />
      </button>
      {phase !== "done" && phase !== "empty" && phase !== "loading" && (
        <>
          <div className="flex-1">
            <ProgressBar value={done} max={done + remaining} />
          </div>
          <span className="min-w-[3.5rem] text-right text-mute tabular-nums">noch {remaining}</span>
        </>
      )}
    </div>
  );

  if (phase === "loading") return <Screen top={topBar} />;

  if (phase === "empty") {
    return (
      <Screen top={topBar}>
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

  if (phase === "done") {
    const pct = summary.answers ? Math.round((summary.good / summary.answers) * 100) : 0;
    return (
      <Screen top={topBar}>
        <h1 className="mt-8 text-[2.4rem] leading-tight font-bold">Geschafft.</h1>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <Stat value={summary.answers} label="Abfragen" />
          <Stat value={`${pct} %`} label="gewusst" />
        </div>
        {summary.mistakes.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 text-[1.1rem] font-bold text-mute">Nochmal anschauen</h2>
            <ul className="divide-y divide-line rounded-[1.25rem] bg-surface">
              {summary.mistakes.map((id) => {
                const w = words.get(id);
                if (!w) return null;
                return (
                  <li key={id} className="flex items-center gap-3 px-4 py-3">
                    <SpeakButton text={spanishWithArticle(w)} />
                    <div className="min-w-0">
                      <SpanishWord word={w} className="font-semibold" />
                      <div className="text-mute">{w.german}</div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <Actions>
          <button className="btn-primary w-full" onClick={() => navigate("/")} autoFocus>
            Zur Startseite
          </button>
        </Actions>
      </Screen>
    );
  }

  if (!card || !word || !item || !session) return <Screen top={topBar} />;

  // ---------- preview of a new word ----------
  if (phase === "preview") {
    return (
      <Screen top={topBar}>
        <Prompt label="Neues Wort">
          <BigWord>
            <SpanishWord word={word} />
          </BigWord>
          <div className="mt-4 flex items-center gap-3">
            <SpeakButton text={spanishWithArticle(word)} large />
            <FalseFriendBadge word={word} />
          </div>
        </Prompt>
        <Meaning word={word} />
        <Actions>
          <button className="btn-primary w-full" autoFocus onClick={() => show(afterPreview(session, item), words, cards)}>
            Weiter
          </button>
        </Actions>
      </Screen>
    );
  }

  // ---------- question / answer ----------
  const esDe = card.direction === "es-de";
  const answered = phase === "answer";
  const needsArticle = !esDe && word.wordType === "noun" && word.article && settings.requireArticle;

  const prompt = (
    <Prompt label={esDe ? "Spanisch → Deutsch" : "Deutsch → Spanisch"}>
      <BigWord>{esDe ? <SpanishWord word={word} /> : <span lang="de">{word.german}</span>}</BigWord>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {esDe && <SpeakButton text={spanishWithArticle(word)} large />}
        {!esDe && (
          <span className="text-mute">
            {WORD_TYPE_LABELS[word.wordType]}
            {needsArticle ? ", mit Artikel" : ""}
          </span>
        )}
        <FalseFriendBadge word={word} />
      </div>
    </Prompt>
  );

  if (mode === "flip") {
    return (
      <Screen top={topBar}>
        {prompt}
        {answered ? (
          <Solution word={word} showSpanish={!esDe} />
        ) : (
          <p className="mt-8 text-mute">Antwort im Kopf suchen. Laut sagen hilft.</p>
        )}
        <Actions>
          {answered ? (
            <div className="grid grid-cols-2 gap-3">
              <RateButton result="wrong" label="Nicht gewusst" onClick={() => rate("wrong")} />
              <RateButton result="correct" label="Gewusst" onClick={() => rate("correct")} />
            </div>
          ) : (
            <button className="btn-primary w-full" autoFocus onClick={reveal}>
              <Icon name="flip" />
              Umdrehen
            </button>
          )}
        </Actions>
      </Screen>
    );
  }

  if (!answered) {
    return (
      <Screen top={topBar}>
        {prompt}
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <AccentInput
            ref={inputRef}
            value={input}
            onChange={setInput}
            keys={esDe ? GERMAN_KEYS : SPANISH_KEYS}
            lang={esDe ? "de" : "es"}
            enterKeyHint="done"
            aria-label="Deine Antwort"
            placeholder="Antwort tippen"
            className="text-[1.3rem]"
          />
          <button type="submit" className="btn-primary w-full" disabled={!input.trim()}>
            Prüfen
          </button>
        </form>
      </Screen>
    );
  }

  return (
    <Screen top={topBar}>
      {prompt}
      {check && (
        <div className="mt-8 space-y-3">
          <ResultBanner result={check.result} hints={check.hints} />
          {check.result !== "correct" && <DiffView check={check} />}
        </div>
      )}
      <Solution word={word} showSpanish />
      <Actions>
        <button className="btn-primary w-full" autoFocus onClick={() => show(session, words, cards)}>
          Weiter
        </button>
      </Actions>
    </Screen>
  );
}

// ---------- layout pieces ----------

/** Full-height screen: top bar, content, actions at the bottom (thumb zone). */
function Screen({ top, children }: { top: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-0.75rem)] flex-col">
      {top}
      {children}
    </div>
  );
}

function Actions({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 mt-auto bg-night pt-6 pb-4">{children}</div>;
}

function Prompt({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="mt-[min(12vh,4rem)]">
      <p className="mb-2 text-mute">{label}</p>
      {children}
    </section>
  );
}

/** The one big thing on the screen: the word you are asked about. */
function BigWord({ children }: { children: ReactNode }) {
  return <h1 className="text-[clamp(2.3rem,11vw,3.4rem)] leading-[1.1] font-[650] tracking-tight break-words">{children}</h1>;
}

function RateButton({ result, label, onClick }: { result: Result; label: string; onClick: () => void }) {
  const s = RESULT_STYLE[result];
  return (
    <button className={`flex min-h-[3.4rem] flex-col items-center justify-center rounded-[1.1rem] border-2 px-2 py-2 leading-tight font-bold ${s.tint}`} onClick={onClick}>
      <span aria-hidden className={`text-[1.5rem] ${s.color}`}>
        {s.symbol}
      </span>
      {label}
    </button>
  );
}

function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="panel">
      <div className="text-[2.2rem] leading-tight font-[300] tabular-nums">{value}</div>
      <div className="text-mute">{label}</div>
    </div>
  );
}

/** German meaning + example + mnemonic (preview of a new word). */
function Meaning({ word }: { word: Word }) {
  return (
    <div className="mt-8 border-t border-line pt-6">
      <p className="text-[1.6rem] leading-snug font-semibold" lang="de">
        {word.german}
      </p>
      <Extras word={word} />
    </div>
  );
}

/** The solution after answering. */
function Solution({ word, showSpanish }: { word: Word; showSpanish: boolean }) {
  return (
    <div className="mt-8 border-t border-line pt-6">
      {showSpanish && (
        <div className="mb-2 flex items-center gap-3">
          <SpanishWord word={word} className="text-[1.6rem] leading-snug font-semibold" />
          <SpeakButton text={spanishWithArticle(word)} />
        </div>
      )}
      <p className={showSpanish ? "text-[1.15rem] text-mute" : "text-[1.6rem] leading-snug font-semibold"} lang="de">
        {word.german}
      </p>
      <Extras word={word} />
    </div>
  );
}

function Extras({ word }: { word: Word }) {
  return (
    <>
      {word.exampleEs && (
        <div className="mt-5 flex items-start gap-3">
          <SpeakButton text={word.exampleEs} label="Beispiel anhören" />
          <div className="pt-1">
            <p lang="es">{word.exampleEs}</p>
            {word.exampleDe && (
              <p className="text-mute" lang="de">
                {word.exampleDe}
              </p>
            )}
          </div>
        </div>
      )}
      {word.mnemonic && (
        <p className="mt-5 flex items-start gap-3">
          <Icon name="bulb" className="mt-1 h-[1.1rem] w-[1.1rem] shrink-0 text-almost" />
          <span>{word.mnemonic}</span>
        </p>
      )}
    </>
  );
}
