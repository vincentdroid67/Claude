import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { addWords, clearAll, db, exportAll, getLastBackupAt, importAll, parseBackup, setLastBackupAt } from "../db";
import { parseCsv, type CsvRow } from "../lib/csv";
import { formatDate } from "../lib/dates";
import { PageHeader, Section } from "../components/ui";

async function readFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".csv,.txt,.json,text/csv,application/json,text/plain";
    input.onchange = async () => {
      const f = input.files?.[0];
      resolve(f ? await f.text() : null);
    };
    input.click();
  });
}

/** Save a file. On iPhone/iPad the share sheet works best ("In Dateien sichern"). */
async function saveFile(name: string, text: string) {
  const file = new File([text], name, { type: "application/json" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  const isTouch = navigator.maxTouchPoints > 0;
  if (isTouch && nav.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return true;
    } catch (e) {
      if ((e as Error).name === "AbortError") return false;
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
  return true;
}

const STATUS = {
  new: { text: "✓ neu", cls: "text-green-800 dark:text-green-300" },
  duplicate: { text: "= doppelt", cls: "text-amber-800 dark:text-amber-300" },
  error: { text: "✗ Fehler", cls: "text-red-700 dark:text-red-300" },
};

export default function DataPage() {
  const [msg, setMsg] = useState<string | null>(null);
  const [csvText, setCsvText] = useState("");
  const [rows, setRows] = useState<CsvRow[] | null>(null);
  const lastBackup = useLiveQuery(() => getLastBackupAt(), []);

  async function onExport() {
    const backup = await exportAll();
    const date = new Date().toISOString().slice(0, 10);
    const ok = await saveFile(`vokabeln-backup-${date}.json`, JSON.stringify(backup, null, 1));
    if (ok) {
      await setLastBackupAt(Date.now());
      setMsg(`✓ Backup gespeichert (${backup.words.length} Wörter).`);
    }
  }

  async function onImportBackup() {
    const text = await readFile();
    if (!text) return;
    try {
      const backup = parseBackup(text);
      if (!confirm(`Achtung: Alle aktuellen Daten werden ersetzt.\nBackup mit ${backup.words.length} Wörtern einspielen?`)) return;
      await importAll(backup);
      await setLastBackupAt(Date.now());
      setMsg(`✓ Backup eingespielt (${backup.words.length} Wörter).`);
    } catch (e) {
      setMsg(`✗ ${(e as Error).message}`);
    }
  }

  async function preview(text: string) {
    const existing = (await db.words.toArray()).map((w) => w.spanish);
    setRows(parseCsv(text, existing));
  }

  async function onCsvFile() {
    const text = await readFile();
    if (!text) return;
    setCsvText(text);
    await preview(text);
  }

  async function onCsvImport() {
    if (!rows) return;
    const fresh = rows.filter((r) => r.status === "new" && r.word).map((r) => r.word!);
    const n = await addWords(fresh);
    setMsg(`✓ ${n} Wörter importiert.`);
    setRows(null);
    setCsvText("");
  }

  async function onClear() {
    if (!confirm("Wirklich ALLE Wörter und Lernstände löschen?")) return;
    if (!confirm("Sicher? Das geht nicht rückgängig. Hast du ein Backup?")) return;
    await clearAll();
    setMsg("✓ Alles gelöscht.");
  }

  const count = (s: CsvRow["status"]) => rows?.filter((r) => r.status === s).length ?? 0;

  return (
    <div>
      <PageHeader title="Backup & Import" />
      {msg && (
        <div className="panel mb-4 font-bold" role="status">
          {msg}
        </div>
      )}

      <Section title="💾 Backup">
        <p className="muted">Letztes Backup: {lastBackup ? formatDate(lastBackup) : "noch nie"}</p>
        <button className="btn-primary w-full" onClick={onExport}>Backup speichern</button>
        <button className="btn w-full" onClick={onImportBackup}>Backup einspielen</button>
      </Section>

      <Section title="📄 CSV importieren">
        <p className="muted">Eine Zeile pro Wort, getrennt mit ;</p>
        <p className="muted">Mehrere Bedeutungen in "Anführungszeichen".</p>
        <pre className="overflow-x-auto rounded-lg bg-stone-100 p-2 text-[0.9rem] dark:bg-stone-900">
{`spanish;german;article;type;exampleEs;exampleDe;tags
mesa;"Tisch; Schreibtisch";la;noun;La mesa es grande.;Der Tisch ist groß.;Lektion 3`}
        </pre>
        <button className="btn w-full" onClick={onCsvFile}>Datei wählen</button>
        <label className="label" htmlFor="csv">oder hier einfügen:</label>
        <textarea id="csv" className="field min-h-32 font-mono" value={csvText} onChange={(e) => setCsvText(e.target.value)} autoCorrect="off" autoCapitalize="off" spellCheck={false} />
        <button className="btn w-full" disabled={!csvText.trim()} onClick={() => preview(csvText)}>Vorschau</button>

        {rows && (
          <div className="space-y-3">
            <p className="font-bold">
              {count("new")} neu · {count("duplicate")} doppelt · {count("error")} fehlerhaft
            </p>
            <ul className="max-h-96 space-y-1 overflow-y-auto">
              {rows.map((r) => (
                <li key={r.line} className={r.status === "error" ? "rounded-md bg-red-50 p-1 dark:bg-red-950" : "p-1"}>
                  <span className={`font-bold ${STATUS[r.status].cls}`}>{STATUS[r.status].text}</span>{" "}
                  <span className="muted">Z. {r.line}:</span>{" "}
                  {r.word ? `${r.word.article ? r.word.article + " " : ""}${r.word.spanish} = ${r.word.german}` : r.raw}
                  {r.error && <span className="block text-red-700 dark:text-red-300">{r.error}</span>}
                </li>
              ))}
            </ul>
            <button className="btn-primary w-full" disabled={count("new") === 0} onClick={onCsvImport}>
              {count("new")} Wörter importieren
            </button>
          </div>
        )}
      </Section>

      <Section title="⚠️ Gefahr">
        <button className="btn-danger w-full" onClick={onClear}>Alle Daten löschen</button>
      </Section>
    </div>
  );
}
