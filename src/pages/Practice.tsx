import type { ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db";
import { navigate, useSettings, useWakeTick } from "../hooks";
import { mistakeForms, mistakeList } from "../lib/practice";
import { planConj } from "../lib/conjugation";
import { upcomingExams } from "../lib/examPlan";
import { LinkRow, PageHeader } from "../components/ui";

/** Overview of the extra practice modes. The daily plan stays on the start page. */
export default function Practice() {
  const settings = useSettings();
  const wake = useWakeTick();
  const counts = useLiveQuery(async () => {
    const [words, cards, logs, conjCards, forms, exams] = await Promise.all([
      db.words.toArray(),
      db.cards.toArray(),
      db.logs.toArray(),
      db.conjCards.toArray(),
      db.verbForms.toArray(),
      db.exams.toArray(),
    ]);
    const conj = planConj(conjCards, forms, Date.now());
    return { mistakes: mistakeList(words, cards, logs).length + mistakeForms(forms, conjCards, logs).length, conj: conj.reviews.length + conj.fresh.length, exams: upcomingExams(exams, Date.now(), settings.dayStartsAtHour).length };
  }, [settings.dayStartsAtHour, wake]);

  return (
    <div>
      <PageHeader title="Üben" />
      <div className="divide-y divide-line overflow-hidden rounded-[1.25rem] bg-surface">
        <LinkRow
          icon="calendar"
          title="Prüfungstermin"
          text="Datum eintragen. Der Lernplan bereitet dich vor."
          onClick={() => navigate("/exam-date")}
          badge={counts && counts.exams > 0 ? <Badge className="bg-jacaranda/15 text-jacaranda">{counts.exams}</Badge> : undefined}
        />
        <LinkRow icon="practice" title="Prüfung üben" text="Nur Wörter einer Unidad. Zählt nicht für den Lernplan." onClick={() => navigate("/exam")} />
        <LinkRow icon="edit" title="Lückensätze" text="Satz mit Lücke. Du tippst das fehlende Wort." onClick={() => navigate("/cloze")} />
        <LinkRow icon="play" title="Frei üben" text="Zufällige Wörter und Verbformen. Zählt nicht." onClick={() => navigate("/free")} />
        <LinkRow icon="ear" title="Hören" text="Wort hören, Bedeutung antippen. Ohne Schreiben." onClick={() => navigate("/listen")} />
        <LinkRow
          icon="mistake"
          title="Fehler-Liste"
          text="Wörter und Verbformen, die du oft falsch hast."
          onClick={() => navigate("/mistakes")}
          badge={counts && counts.mistakes > 0 ? <Badge className="bg-bad/15 text-bad">{counts.mistakes}</Badge> : undefined}
        />
        <LinkRow
          icon="verb"
          title="Konjugieren"
          text="Verbformen üben, z. B. tener, yo: tengo."
          onClick={() => navigate("/conj")}
          badge={counts && counts.conj > 0 ? <Badge className="bg-jacaranda/15 text-jacaranda">{counts.conj}</Badge> : undefined}
        />
      </div>
    </div>
  );
}

function Badge({ className, children }: { className: string; children: ReactNode }) {
  return <span className={`rounded-full px-2.5 py-0.5 font-semibold tabular-nums ${className}`}>{children}</span>;
}
