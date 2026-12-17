import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, getLastBackupAt } from "../db";
import { navigate, useSettings } from "../hooks";
import { formatDate, learningDayStart } from "../lib/dates";
import { planDay } from "../lib/stats";
import { ProgressBar } from "../components/ui";

const BACKUP_REMINDER_DAYS = 14;

function isIosBrowser(): boolean {
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
  return ios && !standalone;
}

export default function Home() {
  const settings = useSettings();
  const [hideInstall, setHideInstall] = useState(() => localStorage.getItem("hideInstallHint") === "1");

  const data = useLiveQuery(async () => {
    const now = Date.now();
    const since = learningDayStart(now, settings.dayStartsAtHour);
    const [cards, words, logs, lastBackup] = await Promise.all([
      db.cards.toArray(),
      db.words.toArray(),
      db.logs.where("timestamp").aboveOrEqual(since).toArray(),
      getLastBackupAt(),
    ]);
    return { plan: planDay(cards, logs, words, settings, now), wordCount: words.length, lastBackup, now };
  }, [settings]);

  if (!data) return null;
  const { plan, wordCount, lastBackup, now } = data;
  const due = plan.reviews.length;
  const fresh = plan.newCards.length + plan.learning.length;
  const nothing = due + fresh === 0;
  const needsBackup =
    wordCount > 0 && (lastBackup === null || now - lastBackup > BACKUP_REMINDER_DAYS * 24 * 3600 * 1000);

  return (
    <div>
      <h1 className="mb-4 text-[1.6rem] font-bold">¡Hola! 👋</h1>

      {isIosBrowser() && !hideInstall && (
        <div className="panel mb-4 border-orange-600">
          <p className="font-bold">Als App installieren</p>
          <p>
            Tippe auf <span aria-label="Teilen">Teilen ⬆️</span> → „Zum Home-Bildschirm“.
          </p>
          <p className="muted">Dann bleiben deine Daten sicher gespeichert.</p>
          <button
            className="btn mt-2"
            onClick={() => {
              localStorage.setItem("hideInstallHint", "1");
              setHideInstall(true);
            }}
          >
            OK
          </button>
        </div>
      )}

      {needsBackup && (
        <button className="panel mb-4 block w-full border-amber-600 text-left" onClick={() => navigate("/data")}>
          <span className="font-bold">💾 Backup machen</span>
          <span className="muted block">
            {lastBackup ? `Letztes Backup: ${formatDate(lastBackup)}` : "Noch kein Backup."}
          </span>
        </button>
      )}

      {wordCount === 0 ? (
        <div className="panel mb-4">
          <p className="text-[1.3rem] font-bold">Noch keine Wörter</p>
          <div className="mt-3 flex flex-col gap-3">
            <button className="btn-primary" onClick={() => navigate("/add")}>
              + Wort hinzufügen
            </button>
            <button className="btn" onClick={() => navigate("/data")}>
              📄 CSV importieren
            </button>
          </div>
        </div>
      ) : (
        <div className="panel mb-4">
          {nothing ? (
            <div>
              <p className="text-[1.5rem] font-bold">✓ Alles erledigt für heute</p>
              {plan.nextDue && <p className="muted mt-1">Nächste Karte: {formatDate(plan.nextDue)}</p>}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-[3rem] font-bold leading-tight">{due}</div>
                <div className="font-bold">Heute fällig</div>
              </div>
              <div>
                <div className="text-[3rem] font-bold leading-tight">{fresh}</div>
                <div className="font-bold">Neu</div>
              </div>
            </div>
          )}
          <div className="mt-4">
            <ProgressBar label="Tagesziel" value={plan.doneToday} max={plan.doneToday + due + fresh} />
          </div>
        </div>
      )}

      {wordCount > 0 && (
        <button className="btn-primary mb-6 w-full text-[1.4rem]" disabled={nothing} onClick={() => navigate("/learn")}>
          Lernen
        </button>
      )}

      <nav className="grid grid-cols-2 gap-3">
        <button className="btn flex-col gap-0 py-3" onClick={() => navigate("/words")}>
          <span aria-hidden className="text-[1.4rem]">📚</span>
          <span>Wörter</span>
        </button>
        <button className="btn flex-col gap-0 py-3" onClick={() => navigate("/add")}>
          <span aria-hidden className="text-[1.4rem]">➕</span>
          <span>Hinzufügen</span>
        </button>
        <button className="btn flex-col gap-0 py-3" onClick={() => navigate("/stats")}>
          <span aria-hidden className="text-[1.4rem]">📊</span>
          <span>Statistik</span>
        </button>
        <button className="btn flex-col gap-0 py-3" onClick={() => navigate("/settings")}>
          <span aria-hidden className="text-[1.4rem]">⚙️</span>
          <span>Einstellungen</span>
        </button>
      </nav>
    </div>
  );
}
