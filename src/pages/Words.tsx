import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, deleteWord, setSuspended } from "../db";
import { navigate } from "../hooks";
import { normalize, spanishWithArticle, stripAccents } from "../lib/checkAnswer";
import type { Card } from "../lib/types";
import { FalseFriendBadge, PageHeader, SpanishWord, SpeakButton } from "../components/ui";

const search = (s: string) => stripAccents(normalize(s));

function boxLabel(c: Card | undefined): string {
  if (!c) return "–";
  if (c.state === "suspended") return "⏸";
  if (c.state === "new" || c.state === "learning") return "neu";
  return String(c.box);
}

export default function Words() {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState("");
  const [box, setBox] = useState("");
  const data = useLiveQuery(async () => {
    const [words, cards] = await Promise.all([db.words.orderBy("createdAt").reverse().toArray(), db.cards.toArray()]);
    return { words, cards };
  }, []);

  const byWord = useMemo(() => {
    const m = new Map<string, Card[]>();
    for (const c of data?.cards ?? []) m.set(c.wordId, [...(m.get(c.wordId) ?? []), c]);
    return m;
  }, [data]);

  const tags = useMemo(() => [...new Set((data?.words ?? []).flatMap((w) => w.tags))].sort(), [data]);

  if (!data) return null;

  const q = search(query);
  const list = data.words.filter((w) => {
    if (q && !search(w.spanish).includes(q) && !search(w.german).includes(q)) return false;
    if (tag && !w.tags.includes(tag)) return false;
    const cs = byWord.get(w.id) ?? [];
    if (box === "new" && !cs.some((c) => c.state === "new" || c.state === "learning")) return false;
    if (box === "suspended" && !cs.some((c) => c.state === "suspended")) return false;
    if (/^\d$/.test(box) && !cs.some((c) => c.state === "review" && String(c.box) === box)) return false;
    return true;
  });

  return (
    <div>
      <PageHeader title="Wörter" />
      <div className="mb-4 space-y-3">
        <input className="field" type="search" placeholder="🔍 Suchen" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Suchen" autoCorrect="off" autoCapitalize="off" />
        <div className="grid grid-cols-2 gap-3">
          <select className="field" value={tag} onChange={(e) => setTag(e.target.value)} aria-label="Tag">
            <option value="">Alle Tags</option>
            {tags.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select className="field" value={box} onChange={(e) => setBox(e.target.value)} aria-label="Fach">
            <option value="">Alle Fächer</option>
            <option value="new">Neu</option>
            {[1, 2, 3, 4, 5, 6].map((b) => (
              <option key={b} value={String(b)}>Fach {b}</option>
            ))}
            <option value="suspended">Pausiert</option>
          </select>
        </div>
        <p className="muted">{list.length} Wörter</p>
      </div>

      <ul className="space-y-3">
        {list.map((w) => {
          const cs = byWord.get(w.id) ?? [];
          const esDe = cs.find((c) => c.direction === "es-de");
          const deEs = cs.find((c) => c.direction === "de-es");
          const suspended = cs.length > 0 && cs.every((c) => c.state === "suspended");
          return (
            <li key={w.id} className={`panel ${suspended ? "opacity-60" : ""}`}>
              <div className="flex items-start gap-3">
                <SpeakButton text={spanishWithArticle(w)} />
                <div className="min-w-0 flex-1">
                  <SpanishWord word={w} className="font-bold" />
                  <div>{w.german}</div>
                  <div className="muted mt-1 flex flex-wrap gap-x-3">
                    <span>Fach ES→DE: {boxLabel(esDe)}</span>
                    <span>DE→ES: {boxLabel(deEs)}</span>
                  </div>
                  {w.tags.length > 0 && <div className="muted">🏷 {w.tags.join(", ")}</div>}
                  <FalseFriendBadge word={w} />
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn" onClick={() => navigate(`/edit/${w.id}`)}>✏️ Bearbeiten</button>
                <button className="btn" onClick={() => setSuspended(w.id, !suspended)}>
                  {suspended ? "▶ Fortsetzen" : "⏸ Pausieren"}
                </button>
                <button
                  className="btn-danger"
                  onClick={() => {
                    if (confirm(`„${spanishWithArticle(w)}“ wirklich löschen?`)) void deleteWord(w.id);
                  }}
                >
                  🗑 Löschen
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
