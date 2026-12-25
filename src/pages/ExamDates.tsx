import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, deleteExam, saveExam, saveSettings } from "../db";
import { navigate, useSettings, useWakeTick } from "../hooks";
import { addDays, formatDate, learningDayKey, learningDayStart } from "../lib/dates";
import { EXAM_SPACINGS, daysLeftText, examDayStart, examStatus, upcomingExams } from "../lib/examPlan";
import { sortTags } from "../lib/practice";
import { Choice, Icon, PageHeader, Section, TagPicker } from "../components/ui";

const SPACING_LABELS: Record<number, string> = { 0.1: "Öfter", 0.2: "Normal", 0.3: "Seltener" };

/**
 * Test dates. Until a test, its words come more often; on the day before, each one comes once more.
 * The learning data stays as it is: delete the date and the normal plan is back.
 */
export default function ExamDates() {
  const settings = useSettings();
  const h = settings.dayStartsAtHour;
  const wake = useWakeTick();
  const data = useLiveQuery(async () => {
    const [exams, words, cards] = await Promise.all([db.exams.toArray(), db.words.toArray(), db.cards.toArray()]);
    return { exams, words, cards, now: Date.now() };
  }, [wake]);
  const [date, setDate] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const saving = useRef(false);

  // Tests that are over are no longer needed.
  useEffect(() => {
    const today = learningDayStart(Date.now(), h);
    void db.exams.filter((e) => examDayStart(e.date, h) < today).delete();
  }, [h]);

  if (!data) return null;
  const { exams, words, cards, now } = data;
  const upcoming = upcomingExams(exams, now, h);
  const allTags = sortTags(words.flatMap((w) => w.tags));
  const tomorrow = learningDayKey(addDays(learningDayStart(now, h), 1), h);

  async function add() {
    if (saving.current) return; // a double tap must not save the date twice
    saving.current = true;
    try {
      await saveExam(date, tags);
      setDate("");
      setTags([]);
      window.scrollTo(0, 0); // the new date is at the top
    } finally {
      saving.current = false;
    }
  }

  return (
    <div>
      <PageHeader title="Prüfungstermin" back="/practice" />
      <p className="mb-6 text-mute">Bis zum Test kommen seine Wörter öfter dran. Am Tag davor kommt jedes Wort noch einmal.</p>

      {upcoming.map((exam) => {
        const s = examStatus(exam, words, cards, settings, now);
        return (
          <section key={exam.id} className="panel mb-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[1.4rem] leading-tight font-bold">{formatDate(examDayStart(exam.date, h))}</p>
                <p className="text-jacaranda">{daysLeftText(s.daysLeft)}</p>
              </div>
              <button
                className="btn-quiet -mr-2 text-bad"
                onClick={() => {
                  if (confirm("Termin löschen? Deine Lerndaten bleiben.")) void deleteExam(exam.id);
                }}
              >
                <Icon name="trash" /> Löschen
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {exam.tags.map((t) => (
                <span key={t} className="rounded-full bg-raised px-2.5 py-0.5 text-mute">
                  {t}
                </span>
              ))}
            </div>
            <p className="mt-3">
              {s.learned} von {s.words} Wörtern gelernt
            </p>
            {!s.fits && (
              <p className="mt-2 text-almost">
                Zu viele neue Wörter für die Zeit bis dahin. Stell mehr „Neue Wörter pro Tag“ ein.
              </p>
            )}
            {!s.fits && (
              <button className="btn mt-3" onClick={() => navigate("/settings")}>
                Einstellungen
              </button>
            )}
          </section>
        );
      })}

      <Section title="Neuer Termin">
        {allTags.length === 0 ? (
          <p className="muted">Gib deinen Wörtern zuerst Tags, z. B. „Unidad 1“.</p>
        ) : (
          <>
            <label className="label" htmlFor="exam-date">
              Datum
            </label>
            <input id="exam-date" type="date" className="field" min={tomorrow} value={date} onChange={(e) => setDate(e.target.value)} />
            <p className="label">Was kommt dran?</p>
            <TagPicker tags={allTags} selected={tags} onChange={setTags} />
            <button className="btn-primary w-full" disabled={!date || date < tomorrow || tags.length === 0} onClick={add}>
              Termin speichern
            </button>
          </>
        )}
      </Section>

      <Section title="Wie oft vorher üben?">
        <div className="grid grid-cols-3 gap-2">
          {EXAM_SPACINGS.map((v) => (
            <Choice key={v} active={settings.examSpacing === v} onClick={() => saveSettings({ examSpacing: v })}>
              {SPACING_LABELS[v]}
            </Choice>
          ))}
        </div>
        <p className="muted">
          Abstand zwischen zwei Wiederholungen: {Math.round(settings.examSpacing * 100)} % der Zeit bis zum Test.
        </p>
      </Section>
    </div>
  );
}
