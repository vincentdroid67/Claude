import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { clearAll, db, exportAll, fillVerbFormsLater, importCsv, getLastBackupAt, importAll, parseBackup, setLastBackupAt, type Backup } from "../db";
import { CSV_HEADER, parseCsv, type CsvRow } from "../lib/csv";
import { formatDate } from "../lib/dates";
import { mergeBackups } from "../lib/merge";
import { CHATBOT_PROMPT } from "../lib/chatbotPrompt";
import { Icon, PageHeader, Section } from "../components/ui";

async function readFile(): Promise<string | null> {
  return new Promise((resolve, reject) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,.txt,.json,text/csv,application/json,text/plain";
    input.onchange = async () => {
      const f = input.files?.[0];
      if (!f) return resolve(null);
      try {
        resolve(await f.text());
      } catch (e) {
        reject(e);
      }
    };
    input.click();
  });
}

/**
 * Save a file. On iPhone/iPad the share sheet works best ("In Dateien sichern").
 * "saved": shared or downloaded. "check": the share sheet failed, a download was tried instead
 * (on iPhone/iPad that may not work, so do not claim success). "cancelled": closed by the user.
 */
async function saveFile(name: string, text: string): Promise<"saved" | "check" | "cancelled"> {
  const file = new File([text], name, { type: "application/json" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const isTouch = navigator.maxTouchPoints > 0;
  let shareFailed = false;
  if (isTouch && nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return "saved";
    } catch (e) {
      if ((e as Error).name === "AbortError") return "cancelled";
      shareFailed = true;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return shareFailed ? "check" : "saved";
}

const counts = (b: Backup) => `${b.words.length} Wörter, ${b.verbForms.length} Verbformen, ${b.exams.length} Prüfungstermine`;

/** Copy to the clipboard. Older iOS Safari needs the hidden-textarea way. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.readOnly = true;
    ta.style.cssText = "position:fixed;top:0;opacity:0;font-size:16px";
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

const STATUS = {
  new: { text: "✓ neu", cls: "text-good" },
  fill: { text: "+ Ergänzung", cls: "text-jacaranda" },
  duplicate: { text: "= doppelt", cls: "text-almost" },
  error: { text: "✗ Fehler", cls: "text-bad" },
};

export default function DataPage() {
  const [msg, setMsg] = useState<string | null>(null);
  const [csvText, setCsvText] = useState("");
  const [rows, setRows] = useState<CsvRow[] | null>(null);
  const [pending, setPending] = useState<Backup | null>(null); // chosen backup file, waiting for "merge" or "replace"
  const [copied, setCopied] = useState<boolean | null>(null);
  const lastBackup = useLiveQuery(() => getLastBackupAt(), []);

  /** Run an action and show what went wrong. All writes are transactions: on an error nothing changed. */
  const run = (action: () => Promise<void>) => async () => {
    try {
      await action();
    } catch (e) {
      setMsg(`✗ Das hat nicht geklappt: ${(e as Error).message}. Deine Daten sind unverändert.`);
    }
  };

  const onExport = run(async () => {
    const backup = await exportAll();
    const date = new Date().toISOString().slice(0, 10);
    const result = await saveFile(`vokabeln-backup-${date}.json`, JSON.stringify(backup, null, 1));
    if (result === "saved") {
      await setLastBackupAt(Date.now());
      setMsg(`✓ Backup gespeichert (${backup.words.length} Wörter).`);
    } else if (result === "check") {
      setMsg("Teilen ging nicht. Die Datei wurde als Download angeboten. Prüfe in der App Dateien unter Downloads, ob sie da ist.");
    }
  });

  const onImportBackup = run(async () => {
    const text = await readFile();
    if (text === null) return;
    if (!text.trim()) return setMsg("✗ Die Datei ist leer.");
    try {
      setPending(parseBackup(text));
      setMsg(null);
    } catch (e) {
      setMsg(`✗ ${(e as Error).message}`);
    }
  });

  const onMerge = run(async () => {
    if (!pending) return;
    setRows(null); // a list preview no longer fits the words after this
    const local = await exportAll();
    const merged = mergeBackups(local, pending);
    await importAll(merged);
    fillVerbFormsLater();
    setPending(null);
    setMsg(`✓ Zusammengeführt. Jetzt ${merged.words.length} Wörter (${merged.words.length - local.words.length} neu).`);
  });

  const onReplace = run(async () => {
    if (!pending) return;
    setRows(null);
    const local = await exportAll();
    if (!confirm(`Alle Daten auf diesem Gerät werden ersetzt.\n\nHier: ${counts(local)}.\nBackup: ${counts(pending)}.\n\nBackup einspielen?`)) return;
    await importAll(pending);
    fillVerbFormsLater();
    await setLastBackupAt(Date.now());
    setPending(null);
    setMsg(`✓ Backup eingespielt (${pending.words.length} Wörter).`);
  });

  async function onCopyPrompt() {
    setCopied(await copyText(CHATBOT_PROMPT));
  }

  async function preview(text: string) {
    // Whole words: a word you already have can get its missing example sentence from the list.
    setRows(parseCsv(text, await db.words.toArray()));
  }

  const onCsvFile = run(async () => {
    const text = await readFile();
    if (text === null) return;
    if (!text.trim()) return setMsg("✗ Die Datei ist leer.");
    setCsvText(text);
    await preview(text);
  });

  const onCsvImport = run(async () => {
    if (!rows) return;
    const fresh = rows.filter((r) => r.status === "new" && r.word).map((r) => r.word!);
    const fills = rows.filter((r) => r.status === "fill" && r.fill).map((r) => ({ id: r.fill!.id, pair: r.fill!.pair }));
    const { added, filled } = await importCsv(fresh, fills);
    fillVerbFormsLater();
    setMsg(filled === 0 ? `✓ ${added} ${added === 1 ? "Wort" : "Wörter"} importiert.` : `✓ ${added} neu, ${filled} mit neuem Satz.`);
    setRows(null);
    setCsvText("");
  });

  const onClear = run(async () => {
    if (!confirm("Wirklich ALLE Wörter und Lernstände löschen?")) return;
    if (!confirm("Sicher? Das geht nicht rückgängig. Hast du ein Backup?")) return;
    setRows(null);
    await clearAll();
    setMsg("✓ Alles gelöscht.");
  });

  const count = (s: CsvRow["status"]) => rows?.filter((r) => r.status === s).length ?? 0;

  return (
    <div>
      <PageHeader title="Backup und Import" back="/settings" />
      {msg && (
        <div className="panel mb-6 font-semibold" role="status">
          {msg}
        </div>
      )}

      <Section title="Backup">
        <p className="muted">Letztes Backup: {lastBackup ? formatDate(lastBackup) : "noch nie"}</p>
        <button className="btn-primary w-full" onClick={onExport}>Backup speichern</button>
        <button className="btn w-full" onClick={onImportBackup}>Backup einspielen</button>
        {pending && (
          <div className="space-y-3 rounded-[1rem] border-2 border-jacaranda/50 p-4">
            <p className="font-semibold">
              Backup {pending.exportedAt ? `vom ${formatDate(pending.exportedAt)} ` : ""}mit {pending.words.length} Wörtern
            </p>
            <button className="btn-primary w-full" onClick={onMerge}>Zusammenführen</button>
            <p className="muted">Behält alles von beiden Geräten. Für iPhone und iPad.</p>
            <button className="btn w-full" onClick={onReplace}>Alles ersetzen</button>
            <p className="muted">Löscht die Daten hier. Danach gilt nur das Backup.</p>
            <button className="btn-quiet w-full" onClick={() => setPending(null)}>Abbrechen</button>
          </div>
        )}
      </Section>

      <Section title="iPhone und iPad abgleichen">
        <ol className="list-decimal space-y-1 pl-6">
          <li>iPhone: „Backup speichern“, dann AirDrop an das iPad.</li>
          <li>iPad: „Backup einspielen“, dann „Zusammenführen“.</li>
          <li>Hast du auch auf dem iPad gelernt? Dann dasselbe umgekehrt.</li>
        </ol>
        <p className="muted">Ohne Konto und ohne Server. Gelöschte Wörter können dabei zurückkommen.</p>
      </Section>

      <Section title="Liste importieren (CSV)">
        <p className="muted">Fotos von Vokabelseiten macht ein Chatbot zur Liste. Kopiere die Anleitung und schick sie mit den Fotos mit.</p>
        <button className="btn w-full" onClick={onCopyPrompt}>
          <Icon name="copy" />
          {copied ? "Kopiert" : "Anleitung für Chatbot kopieren"}
        </button>
        {copied === false && (
          <>
            <p className="text-bad">Kopieren ging nicht. Markiere den Text und kopiere ihn selbst.</p>
            <textarea className="field min-h-[8rem] text-[0.9rem]" readOnly value={CHATBOT_PROMPT} onFocus={(e) => e.target.select()} />
          </>
        )}
        <p className="muted">Eine Zeile pro Wort, getrennt mit ;. Mehrere Bedeutungen in "Anführungszeichen".</p>
        <pre className="overflow-x-auto rounded-[0.8rem] bg-night p-3 text-[0.85rem] text-mute">
{`${CSV_HEADER}
mesa;"Tisch; Schreibtisch";la;noun;La mesa es grande.;Der Tisch ist groß.;Unidad 3`}
        </pre>
        <button className="btn w-full" onClick={onCsvFile}>Datei wählen</button>
        <label className="label" htmlFor="csv">oder hier einfügen (auch die ganze Chatbot-Antwort):</label>
        <textarea id="csv" className="field min-h-[6rem] font-mono text-[0.9rem]" value={csvText} onChange={(e) => {
            setCsvText(e.target.value);
            setRows(null); // the preview belongs to the old text
          }} autoCorrect="off" autoCapitalize="off" spellCheck={false} />
        <button className="btn w-full" disabled={!csvText.trim()} onClick={run(() => preview(csvText))}>Vorschau</button>

        {rows && rows.length === 0 && (
          <p className="text-bad" role="status">
            Keine Vokabel gefunden. Jede Vokabel braucht eine eigene Zeile, die Teile getrennt mit ;.
          </p>
        )}
        {rows && rows.length > 0 && (
          <div className="space-y-3">
            <p className="font-semibold">
              {count("new")} neu, {count("fill") > 0 && `${count("fill")} mit neuem Satz, `}
              {count("duplicate")} doppelt, {count("error")} fehlerhaft
            </p>
            <ul className="max-h-96 space-y-1 overflow-y-auto">
              {rows.map((r) => (
                <li key={r.line} className={r.status === "error" ? "rounded-[0.6rem] bg-bad/12 p-1" : "p-1"}>
                  <span className={`font-semibold ${STATUS[r.status].cls}`}>{STATUS[r.status].text}</span>{" "}
                  <span className="muted">Z. {r.line}:</span>{" "}
                  {r.word ? (
                    <>
                      <span lang="es">{`${r.word.article ? r.word.article + " " : ""}${r.word.spanish}`}</span> = {r.word.german}
                    </>
                  ) : (
                    r.raw
                  )}
                  {r.error && <span className="block text-bad">{r.error}</span>}
                  {r.fill && <span className="block text-mute">{r.fill.fields.exampleEs ? "Beispielsatz kommt dazu" : "Übersetzung kommt dazu"}</span>}
                </li>
              ))}
            </ul>
            <button className="btn-primary w-full" disabled={count("new") + count("fill") === 0} onClick={onCsvImport}>
              {count("new") + count("fill") === 1 ? "1 Wort übernehmen" : `${count("new") + count("fill")} Wörter übernehmen`}
            </button>
          </div>
        )}
      </Section>

      <Section title="Gefahr">
        <button className="btn-danger w-full" onClick={onClear}>Alle Daten löschen</button>
      </Section>
    </div>
  );
}
