// Building blocks for every quiz screen: normal learning, exam, mistakes, listening.

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, saveMnemonic } from "../db";
import { navigate, useSettings } from "../hooks";
import { speak } from "../speech";
import { checkAnswer, spanishWithArticle, type CheckResult } from "../lib/checkAnswer";
import type { AnswerMode } from "../lib/session";
import type { Card, Result, Word } from "../lib/types";
import { WORD_TYPE_LABELS } from "../lib/types";
import { AccentInput, DiffView, FalseFriendBadge, Icon, ProgressBar, RESULT_STYLE, ResultBanner, SpanishWord, SpeakButton } from "./ui";

// ---------- layout ----------

/** Full-height screen: top bar, content, actions at the bottom (thumb zone). Hides the tab bar (see index.css). */
export function Screen({ top, children }: { top: ReactNode; children?: ReactNode }) {
  return (
    <div data-screen className="flex min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-0.75rem)] flex-col">
      {top}
      {children}
    </div>
  );
}

export function Actions({ children }: { children: ReactNode }) {
  return <div className="sticky bottom-0 mt-auto bg-night pt-6 pb-4">{children}</div>;
}

export function TopBar({ done, total, closeTo = "/" }: { done?: number; total?: number; closeTo?: string }) {
  const remaining = total !== undefined && done !== undefined ? total - done : undefined;
  return (
    <div className="flex items-center gap-3 pt-1">
      <button className="btn-quiet -ml-3 px-2" onClick={() => navigate(closeTo)} aria-label="Beenden">
        <Icon name="close" />
      </button>
      {remaining !== undefined && (
        <>
          <div className="flex-1">
            <ProgressBar value={done!} max={total!} />
          </div>
          <span className="min-w-[3.5rem] text-right text-mute tabular-nums">noch {remaining}</span>
        </>
      )}
    </div>
  );
}

export function Prompt({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="mt-[min(10vh,3.5rem)]">
      <p className="mb-2 text-mute">{label}</p>
      {children}
    </section>
  );
}

/** The one big thing on the screen: the word you are asked about. */
export function BigWord({ children }: { children: ReactNode }) {
  return <h1 className="text-[clamp(2.3rem,11vw,3.4rem)] leading-[1.1] font-[650] tracking-wide break-words">{children}</h1>;
}

export function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div className="panel">
      <div className="text-[2.2rem] leading-tight font-[300] tabular-nums">{value}</div>
      <div className="text-mute">{label}</div>
    </div>
  );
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

// ---------- word details ----------

/** Example sentence, well visible. Spanish ones get a speaker button. */
export function Example({ text, lang, translation }: { text: string; lang: "es" | "de"; translation?: string }) {
  return (
    <div className="mt-5 flex items-start gap-3 border-l-[3px] border-jacaranda/60 pl-3">
      {lang === "es" && <SpeakButton text={text} label="Beispiel anhören" />}
      <div className={lang === "es" ? "pt-1" : ""}>
        <p lang={lang} className="text-[1.1rem]">
          {text}
        </p>
        {translation && (
          <p className="text-mute" lang="de">
            {translation}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Mnemonic ("Eselsbrücke"). Shown after a wrong answer.
 * If the word has none yet, you can write one right here.
 */
export function MnemonicBox({ word }: { word: Word }) {
  const [text, setText] = useState(word.mnemonic ?? "");
  // Read it from the database: the word can come back later in the same round, after you saved one.
  const stored = useLiveQuery(() => db.words.get(word.id), [word.id]);
  const [justSaved, setSaved] = useState("");
  const saved = justSaved || (stored ? (stored.mnemonic ?? "") : (word.mnemonic ?? ""));
  const [editing, setEditing] = useState(false);

  if (saved && !editing) {
    return (
      <div className="mt-5 flex items-start gap-3 rounded-[1rem] bg-almost/10 px-4 py-3">
        <Icon name="bulb" className="mt-1 h-[1.1rem] w-[1.1rem] shrink-0 text-almost" />
        <div>
          <p className="font-semibold text-almost">Eselsbrücke</p>
          <p>{saved}</p>
        </div>
      </div>
    );
  }
  if (!editing) {
    return (
      <button className="btn-quiet mt-4 -ml-3 text-almost" onClick={() => setEditing(true)}>
        <Icon name="bulb" /> Eselsbrücke anlegen
      </button>
    );
  }
  return (
    <form
      className="mt-5 space-y-2"
      onSubmit={async (e) => {
        e.preventDefault();
        await saveMnemonic(word.id, text.trim());
        setSaved(text.trim());
        setEditing(false);
      }}
    >
      <label className="label" htmlFor="mnemonic-inline">
        Eselsbrücke
      </label>
      <input id="mnemonic-inline" className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder="z. B. caballo → Kabel" autoFocus />
      <button type="submit" className="btn w-full" disabled={!text.trim()}>
        Speichern
      </button>
    </form>
  );
}

/** Spanish + German + example after answering (or in the preview of a new word). */
export function Solution({ word, showSpanish, wrong = false }: { word: Word; showSpanish: boolean; wrong?: boolean }) {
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
      {word.exampleEs && <Example text={word.exampleEs} lang="es" translation={word.exampleDe} />}
      {!word.exampleEs && word.exampleDe && <Example text={word.exampleDe} lang="de" />}
      {wrong && <MnemonicBox word={word} />}
    </div>
  );
}

/** First look at a new word: everything at once, then "Weiter". */
export function Preview({ word, top, onNext: next }: { word: Word; top: ReactNode; onNext: () => void }) {
  const settings = useSettings();
  const settled = useSettled([]);
  const onNext = () => {
    if (settled()) next();
  };
  useEffect(() => {
    if (settings.autoPlayAudio) speak(spanishWithArticle(word), settings.speechRate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useKey((e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onNext();
    }
  });
  return (
    <Screen top={top}>
      <Prompt label="Neues Wort">
        <BigWord>
          <SpanishWord word={word} />
        </BigWord>
        <div className="mt-4 flex items-center gap-3">
          <SpeakButton text={spanishWithArticle(word)} large />
          <FalseFriendBadge word={word} />
        </div>
      </Prompt>
      <Solution word={word} showSpanish={false} />
      {word.mnemonic && <MnemonicBox word={word} />}
      <Actions>
        <button className="btn-primary w-full" autoFocus onClick={onNext}>
          Weiter
        </button>
      </Actions>
    </Screen>
  );
}

// ---------- one question ----------

/** Window key handler, skipped while typing in a field or when a button has focus. */
function useKey(handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "BUTTON" || tag === "SELECT") return;
      ref.current(e);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

interface QuestionProps {
  card: Card;
  word: Word;
  mode: AnswerMode;
  top: ReactNode;
  /** Called once per question with the result. */
  onAnswer: (result: Result, userAnswer: string) => void;
  /** Go to the next question. */
  onNext: () => void;
}

/** Taps this soon after the buttons changed are ignored (a double tap must not answer for you). */
export const TAP_GUARD_MS = 400;

/** `settled()` is true once TAP_GUARD_MS have passed since mount and since `deps` last changed. */
function useSettled(deps: unknown[]) {
  const changedAt = useRef(0);
  useEffect(() => {
    changedAt.current = performance.now();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return () => performance.now() - changedAt.current >= TAP_GUARD_MS;
}

/**
 * Ask one card.
 * - flip: think, "Umdrehen", rate yourself (✗ / ✓). The rating moves on right away.
 * - type: type, "Prüfen", see result + diff + solution, "Weiter".
 * Give it a new `key` for every question, so its state starts fresh.
 */
export function Question({ card, word, mode, top, onAnswer, onNext: next }: QuestionProps) {
  const settings = useSettings();
  const [answered, setAnswered] = useState(false);
  const [missed, setMissed] = useState(false); // flip mode: "Nicht gewusst" was tapped
  const [input, setInput] = useState("");
  const [check, setCheck] = useState<CheckResult | null>(null);
  const esDe = card.direction === "es-de";
  const spanish = spanishWithArticle(word);

  // The buttons change in place ("Umdrehen" → "Nicht gewusst | Gewusst" → "Weiter" → next card).
  const settled = useSettled([answered, missed]);
  const onNext = () => {
    if (settled()) next();
  };

  // Spanish → German: you hear the word first.
  useEffect(() => {
    if (esDe && settings.autoPlayAudio) speak(spanish, settings.speechRate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function reveal() {
    if (answered || !settled()) return;
    setAnswered(true);
    if (!esDe && settings.autoPlayAudio) speak(spanish, settings.speechRate);
  }

  /** "Gewusst" moves on right away. "Nicht gewusst" first shows the solution and the mnemonic. */
  function rate(result: Result) {
    if (!answered || missed || !settled()) return;
    onAnswer(result, "");
    if (result === "wrong") setMissed(true);
    else next();
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    if (answered || !input.trim()) return;
    const r = checkAnswer(input, card, word, settings);
    setCheck(r);
    setAnswered(true);
    onAnswer(r.result, input);
    if (!esDe && settings.autoPlayAudio) speak(spanish, settings.speechRate);
  }

  useKey((e) => {
    const go = e.key === "Enter" || e.key === " ";
    if (mode === "flip" && !answered && go) {
      e.preventDefault();
      reveal();
    } else if (mode === "flip" && answered && (e.key === "1" || e.key === "2")) {
      e.preventDefault();
      rate(e.key === "1" ? "wrong" : "correct");
    } else if ((mode === "type" || missed) && answered && e.key === "Enter") {
      e.preventDefault();
      onNext();
    }
  });

  const needsArticle = !esDe && word.wordType === "noun" && word.article && settings.requireArticle;
  // The example in the language of the question gives context without giving the answer away.
  const questionExample = esDe ? word.exampleEs : word.exampleDe;

  const prompt = (
    <Prompt label={esDe ? "Spanisch → Deutsch" : "Deutsch → Spanisch"}>
      <BigWord>{esDe ? <SpanishWord word={word} /> : <span lang="de">{word.german}</span>}</BigWord>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {esDe && <SpeakButton text={spanish} large />}
        {!esDe && (
          <span className="text-mute">
            {WORD_TYPE_LABELS[word.wordType]}
            {needsArticle ? ", mit Artikel" : ""}
          </span>
        )}
        <FalseFriendBadge word={word} />
      </div>
      {!answered && questionExample && <Example text={questionExample} lang={esDe ? "es" : "de"} />}
    </Prompt>
  );

  if (mode === "flip") {
    return (
      <Screen top={top}>
        {prompt}
        {missed && (
          <div className="mt-8">
            <ResultBanner result="wrong" />
          </div>
        )}
        {answered ? (
          <Solution word={word} showSpanish={!esDe} wrong={missed} />
        ) : (
          <p className="mt-8 text-mute">Antwort im Kopf suchen. Laut sagen hilft.</p>
        )}
        <Actions>
          {missed ? (
            <button className="btn-primary w-full" autoFocus onClick={onNext}>
              Weiter
            </button>
          ) : answered ? (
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
      <Screen top={top}>
        {prompt}
        <form onSubmit={submit} className="mt-8 space-y-4">
          <AccentInput
            value={input}
            onChange={setInput}
            lang={esDe ? "de" : "es"}
            enterKeyHint="done"
            aria-label="Deine Antwort"
            placeholder="Antwort tippen"
            className="text-[1.3rem]"
            autoFocus
          />
          <button type="submit" className="btn-primary w-full" disabled={!input.trim()}>
            Prüfen
          </button>
        </form>
      </Screen>
    );
  }

  return (
    <Screen top={top}>
      {prompt}
      {check && (
        <div className="mt-8 space-y-3">
          <ResultBanner result={check.result} hints={check.hints} />
          {check.result !== "correct" && <DiffView check={check} />}
        </div>
      )}
      <Solution word={word} showSpanish wrong={check?.result === "wrong"} />
      <Actions>
        <button className="btn-primary w-full" autoFocus onClick={onNext}>
          Weiter
        </button>
      </Actions>
    </Screen>
  );
}

// ---------- end of a session ----------

/** Result: number of answers, share known, and what to look at again (e.g. <WordRows>). */
export function Summary({
  title,
  answers,
  good,
  mistakes,
  children,
}: {
  title: string;
  answers: number;
  good: number;
  mistakes?: ReactNode;
  children?: ReactNode;
}) {
  const pct = answers ? Math.round((good / answers) * 100) : 0;
  // The last answer's button sits where "Fertig" appears: a double tap must not skip the result.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setReady(true), TAP_GUARD_MS);
    return () => clearTimeout(t);
  }, []);
  return (
    <Screen top={<TopBar />}>
      <h1 className="mt-8 text-[2.4rem] leading-tight font-bold">{title}</h1>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Stat value={answers} label="Abfragen" />
        <Stat value={`${pct} %`} label="gewusst" />
      </div>
      {mistakes && (
        <section className="mt-8">
          <h2 className="mb-3 text-[1.1rem] font-bold text-mute">Nochmal anschauen</h2>
          {mistakes}
        </section>
      )}
      <Actions>
        <div className={ready ? undefined : "pointer-events-none"}>{children}</div>
      </Actions>
    </Screen>
  );
}

/** Simple list: speaker, Spanish, German. */
export function WordRows({ words, aside }: { words: Word[]; aside?: (w: Word) => ReactNode }) {
  return (
    <ul className="divide-y divide-line rounded-[1.25rem] bg-surface">
      {words.map((w) => (
        <li key={w.id} className="flex items-center gap-3 px-4 py-3">
          <SpeakButton text={spanishWithArticle(w)} />
          <div className="min-w-0 flex-1">
            <SpanishWord word={w} className="font-semibold" />
            <div className="text-mute">{w.german}</div>
          </div>
          {aside?.(w)}
        </li>
      ))}
    </ul>
  );
}
