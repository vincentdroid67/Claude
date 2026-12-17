import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { useSettings } from "../hooks";
import { formatDate, learningDayStart } from "../lib/dates";
import { accuracy, boxCounts, forecast, hardestWords, planDay, streak } from "../lib/stats";
import { PageHeader, ProgressBar, Section, SpanishWord } from "../components/ui";

function Bars({ items }: { items: { label: string; value: number }[] }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="space-y-2">
      {items.map((i) => (
        <div key={i.label} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-2">
          <span>{i.label}</span>
          <div className="h-6 rounded-md bg-stone-100 dark:bg-stone-700">
            <div className="h-full rounded-md bg-orange-700 dark:bg-orange-500" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
          <span className="text-right font-bold">{i.value}</span>
        </div>
      ))}
    </div>
  );
}

const pct = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)} %`);

export default function Stats() {
  const settings = useSettings();
  const data = useLiveQuery(async () => {
    const [cards, words, logs] = await Promise.all([db.cards.toArray(), db.words.toArray(), db.logs.toArray()]);
    return { cards, words, logs, now: Date.now() };
  }, []);
  if (!data) return null;
  const { cards, words, logs, now } = data;
  const h = settings.dayStartsAtHour;
  const todayLogs = logs.filter((l) => l.timestamp >= learningDayStart(now, h));
  const plan = planDay(cards, todayLogs, words, settings, now);
  const open = plan.reviews.length + plan.newCards.length + plan.learning.length;
  const boxes = boxCounts(cards);
  const hard = hardestWords(cards, words);
  const days = forecast(cards, now, h);

  return (
    <div>
      <PageHeader title="Statistik" />

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div className="panel text-center">
          <div className="text-[2.2rem] font-bold">🔥 {streak(logs, now, h)}</div>
          <div className="muted">Tage in Folge</div>
        </div>
        <div className="panel text-center">
          <div className="text-[2.2rem] font-bold">{words.length}</div>
          <div className="muted">Wörter</div>
        </div>
      </div>

      <Section title="Tagesziel">
        <ProgressBar label="Heute geübt" value={plan.doneToday} max={plan.doneToday + open} />
      </Section>

      <Section title="Trefferquote">
        <div className="grid grid-cols-2 gap-3 text-center">
          <div>
            <div className="text-[1.8rem] font-bold">{pct(accuracy(logs, 7, now, h))}</div>
            <div className="muted">7 Tage</div>
          </div>
          <div>
            <div className="text-[1.8rem] font-bold">{pct(accuracy(logs, 30, now, h))}</div>
            <div className="muted">30 Tage</div>
          </div>
        </div>
      </Section>

      <Section title="Karten pro Fach">
        <Bars items={boxes.map((v, i) => ({ label: `Fach ${i + 1}`, value: v }))} />
        <p className="muted">Fach 6 = sicher gelernt.</p>
      </Section>

      <Section title="Fällig in den nächsten 7 Tagen">
        <Bars items={days.map((d, i) => ({ label: i === 0 ? "Heute" : formatDate(d.day).split(",")[0], value: d.count }))} />
      </Section>

      <Section title="Schwerste Wörter">
        {hard.length === 0 ? (
          <p className="muted">Noch keine Fehler. 👍</p>
        ) : (
          <ol className="space-y-1">
            {hard.map(({ word, lapses }) => (
              <li key={word.id} className="flex justify-between gap-3">
                <span>
                  <SpanishWord word={word} className="font-bold" /> = {word.german}
                </span>
                <span className="muted shrink-0">{lapses}× vergessen</span>
              </li>
            ))}
          </ol>
        )}
      </Section>
    </div>
  );
}
