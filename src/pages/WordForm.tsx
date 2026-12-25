import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { addWord, db, fillVerbFormsLater, findDuplicate, updateWord, type WordInput } from "../db";
import { navigate } from "../hooks";
import { parseTags } from "../lib/csv";
import { spanishWithArticle } from "../lib/checkAnswer";
import { WORD_TYPE_LABELS, type Article, type Word, type WordType } from "../lib/types";
import { AccentInput, PageHeader } from "../components/ui";

interface FormState {
  spanish: string;
  german: string;
  wordType: WordType;
  article: string;
  exampleEs: string;
  exampleDe: string;
  mnemonic: string;
  tags: string;
}

const EMPTY: FormState = { spanish: "", german: "", wordType: "noun", article: "", exampleEs: "", exampleDe: "", mnemonic: "", tags: "" };

function fromWord(w: Word): FormState {
  return {
    spanish: w.spanish,
    german: w.german,
    wordType: w.wordType,
    article: w.article ?? "",
    exampleEs: w.exampleEs ?? "",
    exampleDe: w.exampleDe ?? "",
    mnemonic: w.mnemonic ?? "",
    tags: w.tags.join(", "),
  };
}

export default function WordForm({ editId }: { editId?: string }) {
  const [form, setForm] = useState<FormState>(EMPTY);
  const [duplicate, setDuplicate] = useState<Word | null>(null);
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastTags, setLastTags] = useState("");
  const spanishRef = useRef<HTMLInputElement>(null);
  const saving = useRef(false);
  const allTags = useLiveQuery(async () => [...new Set((await db.words.toArray()).flatMap((w) => w.tags))].sort(), []);

  useEffect(() => {
    if (!editId) return;
    db.words.get(editId).then((w) => w && setForm(fromWord(w)));
  }, [editId]);

  // Duplicate warning while typing
  useEffect(() => {
    let active = true;
    const raw = form.spanish.trim().replace(/^(el|la|los|las)\s+/i, "");
    findDuplicate(raw, editId).then((d) => active && setDuplicate(d ?? null));
    setConfirmDuplicate(false);
    return () => {
      active = false;
    };
  }, [form.spanish, editId]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(null);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    let spanish = form.spanish.trim();
    let article = form.article;
    // "la mesa" typed into the Spanish field -> article "la", word "mesa"
    const m = spanish.match(/^(el|la|los|las)\s+(.+)$/i);
    if (m && form.wordType === "noun") {
      article = article || m[1].toLowerCase();
      spanish = m[2].trim();
    }
    if (!spanish || !form.german.trim()) {
      setError("Spanisch und Deutsch sind Pflicht.");
      return;
    }
    if (duplicate && !confirmDuplicate && !editId) {
      setConfirmDuplicate(true);
      return;
    }
    if (saving.current) return; // a double tap must not save the word twice
    saving.current = true;
    try {
      const input: WordInput = {
        spanish,
        german: form.german.trim(),
        wordType: form.wordType,
        article: form.wordType === "noun" && article ? (article as Article) : null,
        exampleEs: form.exampleEs.trim() || undefined,
        exampleDe: form.exampleDe.trim() || undefined,
        mnemonic: form.mnemonic.trim() || undefined,
        tags: parseTags(form.tags),
      };
      if (editId) {
        await updateWord(editId, input);
        fillVerbFormsLater();
        navigate("/words");
        return;
      }
      const word = await addWord(input);
      fillVerbFormsLater(); // a new verb gets its forms right away
      setSaved(spanishWithArticle(word));
      setLastTags(form.tags);
      // Form stays open and empty for the next word (tags are kept: same lesson).
      setForm({ ...EMPTY, wordType: form.wordType, tags: form.tags });
      spanishRef.current?.focus();
    } finally {
      saving.current = false;
    }
  }

  return (
    <div>
      <PageHeader title={editId ? "Wort bearbeiten" : "Neues Wort"} back={editId ? "/words" : undefined} />

      {saved && (
        <div className="mb-6 rounded-[1rem] border-2 border-good/60 bg-good/12 px-4 py-3 font-semibold text-good" role="status">
          ✓ Gespeichert: {saved}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="spanish">Spanisch *</label>
          <AccentInput id="spanish" ref={spanishRef} value={form.spanish} onChange={(v) => set("spanish", v)} lang="es" autoFocus={!editId} />
          {duplicate && (
            <p className="mt-2 font-semibold text-almost">
              Gibt es schon: {spanishWithArticle(duplicate)} = {duplicate.german}
            </p>
          )}
        </div>

        <div>
          <label className="label" htmlFor="german">Deutsch *</label>
          <AccentInput id="german" value={form.german} onChange={(v) => set("german", v)} lang="de" />
          <p className="muted mt-1">Mehrere Bedeutungen mit ; trennen.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="type">Wortart</label>
            <select id="type" className="field" value={form.wordType} onChange={(e) => set("wordType", e.target.value as WordType)}>
              {Object.entries(WORD_TYPE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>{v}</option>
              ))}
            </select>
          </div>
          {form.wordType === "noun" && (
            <div>
              <label className="label" htmlFor="article">Artikel</label>
              <select id="article" className="field" value={form.article} onChange={(e) => set("article", e.target.value)}>
                <option value="">–</option>
                <option value="el">el (m)</option>
                <option value="la">la (f)</option>
                <option value="los">los (m, Pl.)</option>
                <option value="las">las (f, Pl.)</option>
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="label" htmlFor="exEs">Beispielsatz Spanisch</label>
          <AccentInput id="exEs" value={form.exampleEs} onChange={(v) => set("exampleEs", v)} lang="es" />
        </div>
        <div>
          <label className="label" htmlFor="exDe">Beispielsatz Deutsch</label>
          <input id="exDe" className="field" value={form.exampleDe} onChange={(e) => set("exampleDe", e.target.value)} lang="de" />
        </div>
        <div>
          <label className="label" htmlFor="mnemonic">Eselsbrücke</label>
          <input id="mnemonic" className="field" value={form.mnemonic} onChange={(e) => set("mnemonic", e.target.value)} placeholder="z. B. caballo → Kabel" />
        </div>
        <div>
          <label className="label" htmlFor="tags">Tags</label>
          <input id="tags" className="field" value={form.tags} onChange={(e) => set("tags", e.target.value)} list="tag-list" placeholder="Lektion 3, false friend" />
          <datalist id="tag-list">
            {(allTags ?? []).map((t) => (
              <option key={t} value={t} />
            ))}
            <option value="false friend" />
          </datalist>
          <p className="muted mt-1">Mit Komma trennen.{lastTags && !editId ? " Tags bleiben fürs nächste Wort." : ""}</p>
        </div>

        {error && <p className="font-semibold text-bad">✗ {error}</p>}

        <button type="submit" className="btn-primary w-full">
          {editId ? "Speichern" : confirmDuplicate ? "Trotzdem speichern" : "Speichern"}
        </button>
        {!editId && (
          <button type="button" className="btn-quiet w-full" onClick={() => navigate("/data")}>
            Viele Wörter? Liste importieren (CSV)
          </button>
        )}
      </form>
    </div>
  );
}
