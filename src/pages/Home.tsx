import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getLastBackupAt } from "../db";
import { navigate, usePersisted, useSettings, useWakeTick } from "../hooks";
import { backupAdvice } from "../lib/backupAdvice";
import { daysBetween, formatDate, learningDayStart } from "../lib/dates";
import { daysLeftText, examDayStart, upcomingExams } from "../lib/examPlan";
import { planDay } from "../lib/stats";
import { planConj } from "../lib/conjugation";
import { Icon, ProgressBar } from "../components/ui";


function isIosBrowser(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

function today(): string {
  return new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });
}

export default function Home() {
  const settings = useSettings();
  const [hideInstall, setHideInstall] = useState(() => localStorage.getItem("hideInstallHint") === "1");
  const wake = useWakeTick();
  const persisted = usePersisted();

  const data = useLiveQuery(async () => {
    const now = Date.now();
    const since = learningDayStart(now, settings.dayStartsAtHour);
    const [cards, words, logs, lastBackup, conjCards, verbForms, exams] = await Promise.all([
      db.cards.toArray(),
      db.words.toArray(),
      db.logs.where("timestamp").aboveOrEqual(since).toArray(),
      getLastBackupAt(),
      db.conjCards.toArray(),
      db.verbForms.toArray(),
      db.exams.toArray(),
    ]);
    // Verb forms have their own round (button under "Lernen"): due forms + a few new ones.
    const conj = planConj(conjCards, verbForms, now);
    const formsToDo = conj.reviews.length + conj.fresh.length;
    const nextExam = upcomingExams(exams, now, settings.dayStartsAtHour)[0];
    return { plan: planDay(cards, logs, words, settings, now, exams), wordCount: words.length, lastBackup, now, formsToDo, nextExam };
  }, [settings, wake]);

  if (!data) return null;
  const { plan, wordCount, lastBackup, now, formsToDo, nextExam } = data;
  const due = plan.reviews.length;
  const fresh = plan.newCards.length + plan.learning.length;
  const nothing = due + fresh === 0;
  const advice = backupAdvice(wordCount, persisted, lastBackup, now);

  return (
    <div>
      <header className="flex min-h-[2.1rem] items-center justify-between pt-2">
        <p className="text-mute">{today()}</p>
        <button className="btn-quiet -mr-3" onClick={() => navigate("/settings")} aria-label="Einstellungen">
          <Icon name="settings" />
        </button>
      </header>

      {wordCount === 0 ? (
        <section className="mt-10">
          <h1 className="text-[2.4rem] leading-tight font-bold">¡Hola!</h1>
          <p className="mt-2 text-mute">Noch keine Wörter. Fang mit einem an.</p>
          <div className="mt-8 flex flex-col gap-3">
            <button className="btn-primary" onClick={() => navigate("/add")}>
              Wort hinzufügen
            </button>
            <button className="btn" onClick={() => navigate("/data")}>
              Liste importieren (CSV)
            </button>
          </div>
        </section>
      ) : nothing ? (
        <section className="mt-10">
          <h1 className="text-[2.4rem] leading-tight font-bold">Alles erledigt.</h1>
          {plan.nextDue && <p className="mt-2 text-mute">Nächste Wiederholung: {formatDate(plan.nextDue)}</p>}
          {/* Due verb forms come first: free practice does not count. */}
          {formsToDo > 0 && (
            <button className="btn-primary mt-8 w-full" onClick={() => navigate("/conj/learn")}>
              <Icon name="verb" />
              Verbformen üben ({formsToDo})
            </button>
          )}
          <button className={formsToDo > 0 ? "btn mt-3 w-full" : "btn-primary mt-8 w-full"} onClick={() => navigate("/free")}>
            Frei üben
          </button>
          <button className="btn mt-3 w-full" onClick={() => navigate("/add")}>
            Neues Wort hinzufügen
          </button>
        </section>
      ) : (
        <section className="mt-8">
          <p className="text-[clamp(5rem,30vw,7.5rem)] leading-[0.95] font-[250] tracking-tight tabular-nums">{due}</p>
          <p className="mt-2 text-[1.25rem] font-semibold">{due === 1 ? "Karte fällig" : "Karten fällig"}</p>
          {fresh > 0 && <p className="text-mute">und {fresh} {fresh === 1 ? "neues Wort" : "neue Wörter"}</p>}
          <button className="btn-primary mt-8 w-full text-[1.3rem]" onClick={() => navigate("/learn")}>
            Lernen
          </button>
        </section>
      )}

      {formsToDo > 0 && !nothing && (
        <button className="btn mt-3 w-full" onClick={() => navigate("/conj/learn")}>
          <Icon name="verb" />
          Verbformen üben ({formsToDo})
        </button>
      )}

      {wordCount > 0 && (
        <div className="mt-10">
          <ProgressBar label="Heute geschafft" value={plan.doneToday} max={plan.doneToday + due + fresh} />
        </div>
      )}

      <div className="mt-10 space-y-3">
        {nextExam && (
          <button className="panel flex w-full items-center gap-3 text-left" onClick={() => navigate("/exam-date")}>
            <Icon name="calendar" className="h-[1.3rem] w-[1.3rem] shrink-0 text-jacaranda" />
            <span>
              <span className="block font-semibold">Test {daysLeftText(daysBetween(now, examDayStart(nextExam.date, settings.dayStartsAtHour), settings.dayStartsAtHour))}</span>
              <span className="block text-mute">{nextExam.tags.join(", ")}</span>
            </span>
          </button>
        )}
        {advice === "unprotected" && (
          <button className="panel flex w-full items-center gap-3 border-2 border-bad/60 text-left" onClick={() => navigate("/data")}>
            <Icon name="warn" className="h-[1.3rem] w-[1.3rem] shrink-0 text-bad" />
            <span>
              <span className="block font-semibold text-bad">Daten nicht geschützt</span>
              <span className="block text-mute">Ist der Speicher voll, kann iOS deine Daten löschen. Mach jetzt ein Backup.</span>
            </span>
          </button>
        )}
        {advice === "reminder" && (
          <button className="panel flex w-full items-center gap-3 text-left" onClick={() => navigate("/data")}>
            <Icon name="save" className="h-[1.3rem] w-[1.3rem] shrink-0 text-almost" />
            <span>
              <span className="block font-semibold">Backup machen</span>
              <span className="block text-mute">{lastBackup ? `Letztes: ${formatDate(lastBackup)}` : "Noch kein Backup."}</span>
            </span>
          </button>
        )}

        {isIosBrowser() && !hideInstall && (
          <div className="panel">
            <p className="font-semibold">Als App installieren</p>
            <p className="text-mute">Teilen antippen, dann „Zum Home-Bildschirm“. So bleiben deine Daten sicher.</p>
            <button
              className="btn mt-3"
              onClick={() => {
                localStorage.setItem("hideInstallHint", "1");
                setHideInstall(true);
              }}
            >
              OK
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
