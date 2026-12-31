import type { ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { useSettings } from "../hooks";
import { formatDate, learningDayStart } from "../lib/dates";
import { accuracy, boxCounts, dueDates, estimatedRecall, forecast, hardestWords, planDay, streak } from "../lib/stats";
import type { ConjCard, VerbForm, Word } from "../lib/types";
import { PageHeader, ProgressBar, Section, SpanishWord } from "../components/ui";
import { FormRows } from "./Conjugate";

function Bars({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="grid grid-cols-[4.6rem_1fr_2.2rem] items-center gap-3">
          <span className="text-mute">{i.label}</span>
          <div className="h-[0.9rem] overflow-hidden rounded-full bg-raised">
            <div className="h-full rounded-full bg-jacaranda" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
          <span className="text-right font-semibold tabular-nums">{i.value}</span>
        </div>
      ))}
    </div>
  );
}

function Figure({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <div className="text-[2.4rem] leading-none font-[300] tabular-nums">{value}</div>
      <div className="mt-1 text-mute">{label}</div>
    </div>
  );
}

const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)} %`);

/** Verb forms: how many are learned, how well you know them, which are the hardest. */
function VerbStats({ forms, conjCards, words, now, dayStartsAtHour }: { forms: VerbForm[]; conjCards: ConjCard[]; words: Word[]; now: number; dayStartsAtHour: number }) {
  const active = conjCards.filter((c) => c.state !== "suspended");
  const learned = active.filter((c) => c.state === "review").length;
  const formById = new Map(forms.map((f) => [f.id, f]));
  const hardest = active
    .filter((c) => c.lapses > 0 && formById.has(c.id))
    .sort((a, b) => b.lapses - a.lapses)
    .slice(0, 5)
    .map((c) => formById.get(c.id)!);
  return (
    <Section title="Verbformen">
      <ProgressBar label="Gelernt" value={learned} max={active.length} />
      <p className="text-mute">Weißt du jetzt (geschätzt): {pct(estimatedRecall(active, now, dayStartsAtHour))}</p>
      {hardest.length > 0 && (
        <>
          <h3 className="font-semibold">Schwerste Formen</h3>
          <FormRows forms={hardest} words={new Map(words.map((w) => [w.id, w]))} />
        </>
      )}
    </Section>
  );
}

export default function Stats() {
  const settings = useSettings();
  const data = useLiveQuery(async () => {
    const [cards, words, logs, exams, forms, conjCards] = await Promise.all([
      db.cards.toArray(),
      db.words.toArray(),
      db.logs.toArray(),
      db.exams.toArray(),
      db.verbForms.toArray(),
      db.conjCards.toArray(),
    ]);
    return { cards, words, logs, exams, forms, conjCards, now: Date.now() };
  }, []);
  if (!data) return null;
  const { cards, words, logs, exams, forms, conjCards, now } = data;
  const h = settings.dayStartsAtHour;
  const todayLogs = logs.filter((l) => l.timestamp >= learningDayStart(now, h));
  const plan = planDay(cards, todayLogs, words, settings, now, exams);
  const open = plan.reviews.length + plan.newCards.length + plan.learning.length;
  const boxes = boxCounts(cards);
  const hard = hardestWords(cards, words);
  const days = forecast(cards, now, h, 7, dueDates(words, exams, settings, now));
  const recall = estimatedRecall(cards, now, h);

  return (
    <div>
      <PageHeader title="Statistik" />

      <div className="mb-8 grid grid-cols-2 gap-x-4 gap-y-6">
        <Figure value={streak(logs, now, h)} label="Tage in Folge" />
        <Figure value={words.length} label="Wörter" />
        <Figure value={pct(recall)} label="weißt du jetzt (geschätzt)" />
        <Figure value={pct(accuracy(logs, 7, now, h))} label="gewusst, 7 Tage" />
      </div>

      <Section title="Heute">
        <ProgressBar label="Geschafft" value={plan.doneToday} max={plan.doneToday + open} />
        <p className="text-mute">Gewusst in 30 Tagen: {pct(accuracy(logs, 30, now, h))}</p>
      </Section>

      <Section title="Karten pro Fach">
        <Bars items={boxes.map((v, i) => ({ label: `Fach ${i + 1}`, value: v }))} />
        <p className="text-mute">Fach 6: Pause von 32 Tagen oder mehr.</p>
      </Section>

      <Section title="Fällig in den nächsten 7 Tagen">
        <Bars items={days.map((d, i) => ({ label: i === 0 ? "Heute" : formatDate(d.day).split(",")[0], value: d.count }))} />
      </Section>

      {forms.length > 0 && <VerbStats forms={forms} conjCards={conjCards} words={words} now={now} dayStartsAtHour={h} />}

      <Section title="Schwerste Wörter">
        {hard.length === 0 ? (
          <p className="text-mute">Noch keine vergessenen Wörter.</p>
        ) : (
          <ol className="divide-y divide-line">
            {hard.map(({ word, lapses }) => (
              <li key={word.id} className="flex items-baseline justify-between gap-3 py-2 first:pt-0 last:pb-0">
                <span className="min-w-0">
                  <SpanishWord word={word} className="font-semibold" />
                  <span className="block text-mute">{word.german}</span>
                </span>
                <span className="shrink-0 text-mute tabular-nums">{lapses}× vergessen</span>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </div>
  );
}
