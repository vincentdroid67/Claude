import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, fillVerbForms, recordConjAnswer, saveVerbForms } from "../db";
import { navigate, useSettings } from "../hooks";
import { speak } from "../speech";
import { checkConjugation, type CheckResult } from "../lib/checkAnswer";
import { PERSON_LABELS, PERSONS, TENSE_LABELS, TENSES, planConj } from "../lib/conjugation";
import { conjugate, explainForm } from "../lib/conjugator";
import { afterAnswer, afterPreview, createSession, nextItem, type SessionCard, type SessionItem, type SessionState } from "../lib/session";
import type { ConjCard, Person, Result, Tense, VerbForm, Word } from "../lib/types";
import { AccentInput, DiffView, Icon, PageHeader, ResultBanner, SpeakButton } from "../components/ui";
import { Actions, BigWord, Prompt, Screen, Summary, TopBar } from "../components/quiz";

// ---------- overview: /conj ----------

/** Start practice, and pick a verb to enter its forms. */
export default function Conjugate() {
  const data = useLiveQuery(async () => {
    const [verbs, forms, cards] = await Promise.all([
      db.words.filter((w) => w.wordType === "verb").toArray(),
      db.verbForms.toArray(),
      db.conjCards.toArray(),
    ]);
    return { verbs: verbs.sort((a, b) => a.spanish.localeCompare(b.spanish, "es")), forms, cards };
  }, []);
  if (!data) return null;

  const plan = planConj(data.cards, data.forms, Date.now());
  const toDo = plan.reviews.length + plan.fresh.length;
  const formCount = (w: Word) => data.forms.filter((f) => f.wordId === w.id).length;

  return (
    <div>
      <PageHeader title="Konjugieren" back="/practice" />
      {data.verbs.length === 0 ? (
        <p className="panel">Noch keine Verben. Lege ein Wort mit der Wortart „Verb“ an.</p>
      ) : (
        <>
          {data.forms.length === 0 ? (
            <FillNow />
          ) : (
            <>
              <button className="btn-primary w-full" disabled={toDo === 0} onClick={() => navigate("/conj/learn")}>
                Formen üben
              </button>
              <p className="mt-3 mb-8 text-mute">{toDo === 0 ? "Gerade ist nichts fällig." : `${toDo} Formen jetzt dran.`}</p>
            </>
          )}
          <h2 className="font-semibold">Verben</h2>
          <p className="mb-3 text-mute">Tippe auf ein Verb, um eine Form zu prüfen oder zu ändern.</p>
          <ul className="divide-y divide-line overflow-hidden rounded-[1.25rem] bg-surface">
            {data.verbs.map((w) => (
              <li key={w.id}>
                <button className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-raised" onClick={() => navigate(`/conj/edit/${w.id}`)}>
                  <span className="min-w-0 flex-1">
                    <span lang="es" className="block font-semibold">
                      {w.spanish}
                    </span>
                    <span className="block text-mute">{w.german}</span>
                  </span>
                  {formCount(w) > 0 && <span className="text-mute tabular-nums">{formCount(w)} Formen</span>}
                  <Icon name="edit" className="h-[1rem] w-[1rem] text-mute" />
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/**
 * After a wrong answer: why the form looks like that (stem change, spelling rule, irregular …).
 * Only when the saved form is the app's own: a form you changed by hand may follow no rule.
 */
function WhyBox({ form, verb }: { form: VerbForm; verb: Word }) {
  const appForm = conjugate(verb.spanish, form.tense)?.[form.person];
  const why = appForm?.toLowerCase() === form.form.toLowerCase() ? explainForm(verb.spanish, form.tense, form.person) : null;
  if (!why) return null;
  return (
    <div className="mt-5 flex items-start gap-3 rounded-[1rem] bg-almost/10 px-4 py-3">
      <Icon name="bulb" className="mt-1 h-[1.1rem] w-[1.1rem] shrink-0 text-almost" />
      <div>
        <p className="font-semibold text-almost">Darum</p>
        {/* one sentence per line; Spanish parts ({…}) are read in Spanish */}
        {why.split(/(?<=\.)\s+/).map((sentence, i) => (
          <p key={i}>
            {sentence.split(/\{([^}]*)\}/).map((part, j) =>
              j % 2 ? (
                <span key={j} lang="es" className="font-semibold">
                  {part}
                </span>
              ) : (
                part
              ),
            )}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Verb forms to look at again: the form, then verb, person and tense. */
export function FormRows({ forms, words }: { forms: VerbForm[]; words: Map<string, Word> }) {
  return (
    <ul className="divide-y divide-line rounded-[1.25rem] bg-surface">
      {forms.map((f) => (
        <li key={f.id} className="flex items-center gap-3 px-4 py-3">
          <SpeakButton text={f.form} />
          <div className="min-w-0 flex-1">
            <div lang="es" className="font-semibold">
              {f.form}
            </div>
            <div className="text-mute">
              <span lang="es">{words.get(f.wordId)?.spanish}</span>, <span lang="es">{PERSON_LABELS[f.person]}</span>, {TENSE_LABELS[f.tense]}
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** No forms yet: the app fills them in at the start; this button does it now and shows what went wrong. */
function FillNow() {
  const [msg, setMsg] = useState<string | null>(null);
  async function fill() {
    try {
      const n = await fillVerbForms();
      setMsg(n > 0 ? null : "Keine Formen gefunden. Steht das Verb in der Grundform da, z. B. „hablar“?");
    } catch (e) {
      setMsg(`✗ Das hat nicht geklappt: ${(e as Error).message}`);
    }
  }
  return (
    <div className="mb-8">
      <p className="mb-3 text-mute">Die App trägt die Formen selbst ein.</p>
      <button className="btn w-full" onClick={fill}>
        Formen jetzt eintragen
      </button>
      {msg && (
        <p className="mt-3 font-semibold" role="status">
          {msg}
        </p>
      )}
    </div>
  );
}

// ---------- form editor: /conj/edit/<wordId> ----------

const EMPTY: Record<Person, string> = { yo: "", tu: "", el: "", nosotros: "", vosotros: "", ellos: "" };

/**
 * Enter the forms of one verb, one tense at a time.
 * Presente: the app can fill in the regular forms. You check them and save (spec).
 */
export function VerbFormsEditor({ wordId }: { wordId: string }) {
  const [word, setWord] = useState<Word | null | undefined>(undefined);
  const [forms, setForms] = useState<VerbForm[]>([]);
  const [tense, setTense] = useState<Tense>("presente");
  const [values, setValues] = useState(EMPTY);
  const [saved, setSaved] = useState(false);

  async function load(t: Tense) {
    const [w, f] = await Promise.all([db.words.get(wordId), db.verbForms.where("wordId").equals(wordId).toArray()]);
    setWord(w ?? null);
    setForms(f);
    setValues({ ...EMPTY, ...Object.fromEntries(f.filter((x) => x.tense === t).map((x) => [x.person, x.form])) });
  }

  useEffect(() => {
    void load(tense);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordId, tense]);

  if (word === undefined) return null;
  if (word === null) {
    return (
      <div>
        <PageHeader title="Verb" back="/conj" />
        <p className="panel">Dieses Wort gibt es nicht mehr.</p>
      </div>
    );
  }

  const auto = conjugate(word.spanish, tense);
  const filledTenses = new Set(forms.map((f) => f.tense));

  async function save(e: FormEvent) {
    e.preventDefault();
    await saveVerbForms(word!, tense, values);
    await load(tense);
    setSaved(true);
  }

  return (
    <div>
      <PageHeader title={word.spanish} back="/conj" />
      <p className="-mt-2 mb-6 text-mute">{word.german}</p>

      <label className="label" htmlFor="tense">
        Zeit
      </label>
      <select
        id="tense"
        className="field"
        value={tense}
        onChange={(e) => {
          setTense(e.target.value as Tense);
          setSaved(false);
        }}
      >
        {TENSES.map((t) => (
          <option key={t} value={t}>
            {TENSE_LABELS[t]}
            {filledTenses.has(t) ? " ✓" : ""}
          </option>
        ))}
      </select>

      {auto && (
        <div className="mt-5 rounded-[1rem] bg-raised p-4">
          <button
            type="button"
            className="btn w-full"
            onClick={() => {
              setValues(auto);
              setSaved(false);
            }}
          >
            Automatisch ausfüllen
          </button>
          <p className="mt-2 text-mute">Die App kennt die meisten unregelmäßigen Verben. Stimmt eine Form nicht, ändere sie und tippe „Speichern“.</p>
        </div>
      )}

      <form onSubmit={save} className="mt-6 space-y-4">
        {PERSONS.map((p) => (
          <div key={p}>
            <label className="label" htmlFor={`form-${p}`}>
              {PERSON_LABELS[p]}
            </label>
            <AccentInput
              id={`form-${p}`}
              lang="es"
              value={values[p]}
              onChange={(v) => {
                setValues((old) => ({ ...old, [p]: v }));
                setSaved(false);
              }}
            />
          </div>
        ))}
        <p className="text-mute">Leere Felder werden nicht abgefragt.</p>
        <button type="submit" className="btn-primary w-full">
          <Icon name="save" />
          Speichern
        </button>
        {saved && (
          <p className="text-center font-semibold text-good" role="status">
            ✓ Gespeichert
          </p>
        )}
      </form>
    </div>
  );
}

// ---------- practice: /conj/learn ----------

/**
 * Practise verb forms with the same session rules and scheduler as words: due forms and a few new ones.
 * `onlyFormIds`: these forms only (the mistakes list), due or not; answers count normally. `back`: where "Fertig" leads.
 */
export function ConjLearn({ onlyFormIds, back = "/conj" }: { onlyFormIds?: string[]; back?: string }) {
  const settings = useSettings();
  const [cards, setCards] = useState<Map<string, ConjCard> | null>(null);
  const [forms, setForms] = useState<Map<string, VerbForm>>(new Map());
  const [words, setWords] = useState<Map<string, Word>>(new Map());
  const [session, setSession] = useState<SessionState | null>(null);
  const [item, setItem] = useState<SessionItem | null>(null);
  const [tally, setTally] = useState({ answers: 0, good: 0, wrong: [] as string[] });
  const [shownAt, setShownAt] = useState(Date.now());
  const current = useRef<SessionState | null>(null); // newest session (answer + next in one click)

  function show(state: SessionState) {
    const r = nextItem(state);
    current.current = r.state;
    setSession(r.state);
    setItem(r.item);
    setShownAt(Date.now());
  }

  useEffect(() => {
    (async () => {
      const [c, f, w] = await Promise.all([db.conjCards.toArray(), db.verbForms.toArray(), db.words.toArray()]);
      setForms(new Map(f.map((x) => [x.id, x])));
      setWords(new Map(w.map((x) => [x.id, x])));
      setCards(new Map(c.map((x) => [x.id, x])));
      // Each form is its own item, so the gap rule between a word's two directions does not apply.
      const toSession = (x: ConjCard): SessionCard => ({ id: x.id, wordId: x.id, state: x.state });
      if (onlyFormIds) {
        const chosen = c.filter((x) => onlyFormIds.includes(x.id) && x.state !== "suspended");
        show(createSession(chosen.map((x) => ({ ...toSession(x), state: "review" })), []));
        return;
      }
      const plan = planConj(c, f, Date.now());
      show(createSession(plan.reviews.map(toSession), plan.fresh.map(toSession)));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function onAnswer(result: Result, input: string) {
    if (!current.current || !item || !cards) return;
    const card = cards.get(item.cardId)!;
    current.current = afterAnswer(current.current, item, result);
    setSession(current.current);
    setTally((t) => ({
      answers: t.answers + 1,
      good: t.good + (result === "wrong" ? 0 : 1),
      wrong: result === "wrong" && !t.wrong.includes(card.id) ? [...t.wrong, card.id] : t.wrong,
    }));
    recordConjAnswer(card, result, input, Date.now() - shownAt, settings)
      .then((u) => setCards((m) => new Map(m).set(u.id, u)))
      .catch(() => alert("Speichern hat nicht geklappt. Bitte App neu laden."));
  }

  if (!cards) return <Screen top={<TopBar closeTo={back} />} />;

  if (!item || !session) {
    const wrong = tally.wrong.map((id) => forms.get(id)).filter((f): f is VerbForm => !!f);
    return (
      <Summary
        title={tally.answers ? "Geschafft." : "Nichts zu üben."}
        answers={tally.answers}
        good={tally.good}
        mistakes={
          wrong.length > 0 && <FormRows forms={wrong} words={words} />
        }
      >
        <button className="btn-primary w-full" autoFocus onClick={() => navigate(back)}>
          Fertig
        </button>
      </Summary>
    );
  }

  const form = forms.get(item.cardId);
  const verb = form && words.get(form.wordId);
  if (!form || !verb) return <Screen top={<TopBar closeTo={back} />} />;

  const done = session.step - 1;
  const top = <TopBar done={done} total={done + session.queue.length + 1} closeTo={back} />;
  if (item.kind === "preview") {
    return <ConjPreview key={session.step} form={form} verb={verb} top={top} onNext={() => show(afterPreview(session, item))} />;
  }
  return <ConjQuestion key={session.step} form={form} verb={verb} top={top} onAnswer={onAnswer} onNext={() => show(current.current!)} />;
}

/** "tener" + "yo · Presente": what you are asked about. */
function FormPrompt({ label, form, verb }: { label: string; form: VerbForm; verb: Word }) {
  return (
    <Prompt label={label}>
      <BigWord>
        <span lang="es">{verb.spanish}</span>
      </BigWord>
      <p className="mt-1 text-mute">{verb.german}</p>
      <p className="mt-5 flex flex-wrap items-baseline gap-x-3">
        <span lang="es" className="text-[1.7rem] font-semibold text-jacaranda">
          {PERSON_LABELS[form.person]}
        </span>
        <span className="text-[1.1rem] text-mute">{TENSE_LABELS[form.tense]}</span>
      </p>
    </Prompt>
  );
}

function FormSolution({ form }: { form: VerbForm }) {
  return (
    <div className="mt-8 flex items-center gap-3 border-t border-line pt-6">
      <span lang="es" className="text-[1.6rem] font-semibold">
        {form.form}
      </span>
      <SpeakButton text={form.form} />
      {form.irregular && <span className="rounded-full bg-almost/15 px-2.5 py-0.5 text-almost">unregelmäßig</span>}
    </div>
  );
}

function ConjPreview({ form, verb, top, onNext }: { form: VerbForm; verb: Word; top: ReactNode; onNext: () => void }) {
  const settings = useSettings();
  useEffect(() => {
    if (settings.autoPlayAudio) speak(form.form, settings.speechRate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Screen top={top}>
      <FormPrompt label="Neue Form" form={form} verb={verb} />
      <FormSolution form={form} />
      <Actions>
        <button className="btn-primary w-full" autoFocus onClick={onNext}>
          Weiter
        </button>
      </Actions>
    </Screen>
  );
}

/** Type the form. Accents count here: habló is not hablo. */
export function ConjQuestion({
  form,
  verb,
  top,
  onAnswer,
  onNext,
}: {
  form: VerbForm;
  verb: Word;
  top: ReactNode;
  onAnswer: (r: Result, input: string) => void;
  onNext: () => void;
}) {
  const settings = useSettings();
  const [input, setInput] = useState("");
  const [check, setCheck] = useState<CheckResult | null>(null);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (check || !input.trim()) return;
    const r = checkConjugation(input, form.form);
    setCheck(r);
    onAnswer(r.result, input);
    if (settings.autoPlayAudio) speak(form.form, settings.speechRate);
  }

  if (!check) {
    return (
      <Screen top={top}>
        <FormPrompt label="Wie heißt die Form?" form={form} verb={verb} />
        <form onSubmit={submit} className="mt-8 space-y-4">
          <AccentInput
            value={input}
            onChange={setInput}
            lang="es"
            enterKeyHint="done"
            aria-label="Deine Antwort"
            placeholder="Form tippen"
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
      <FormPrompt label="Wie heißt die Form?" form={form} verb={verb} />
      <div className="mt-8 space-y-3">
        <ResultBanner result={check.result} hints={check.hints} />
        {check.result !== "correct" && <DiffView check={check} />}
      </div>
      <FormSolution form={form} />
      {check.result !== "correct" && <WhyBox form={form} verb={verb} />}
      <Actions>
        <button className="btn-primary w-full" autoFocus onClick={onNext}>
          Weiter
        </button>
      </Actions>
    </Screen>
  );
}
