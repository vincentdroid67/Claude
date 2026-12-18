import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, deleteWord, setSuspended } from "../db";
import { navigate } from "../hooks";
import { normalize, spanishWithArticle, stripAccents } from "../lib/checkAnswer";
import { FALSE_FRIEND_TAG, type Card } from "../lib/types";
import { FalseFriendBadge, Icon, PageHeader, SpanishWord, SpeakButton } from "../components/ui";

const search = (s: string) => stripAccents(normalize(s));

function boxLabel(c: Card | undefined): string {
  if (!c) return "–";
  if (c.state === "suspended") return "pausiert";
  if (c.state === "new" || c.state === "learning") return "neu";
  return `Fach ${c.box}`;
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
      <PageHeader title="Wörter">
        <button className="btn-quiet -mr-3" onClick={() => navigate("/add")} aria-label="Wort hinzufügen">
          <Icon name="plus" />
        </button>
      </PageHeader>
      <div className="mb-6 space-y-3">
        <div className="relative">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-mute" />
          <input className="field pl-[2.2rem]" type="search" placeholder="Suchen" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Suchen" autoCorrect="off" autoCapitalize="off" />
        </div>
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
        <p className="text-mute">{list.length} {list.length === 1 ? "Wort" : "Wörter"}</p>
      </div>

      <ul className="divide-y divide-line rounded-[1.25rem] bg-surface">
        {list.map((w) => {
          const cs = byWord.get(w.id) ?? [];
          const esDe = cs.find((c) => c.direction === "es-de");
          const deEs = cs.find((c) => c.direction === "de-es");
          const suspended = cs.length > 0 && cs.every((c) => c.state === "suspended");
          const tagsShown = w.tags.filter((t) => t !== FALSE_FRIEND_TAG);
          return (
            <li key={w.id} className={`px-4 py-4 ${suspended ? "opacity-60" : ""}`}>
              <div className="flex items-start gap-3">
                <SpeakButton text={spanishWithArticle(w)} />
                <div className="min-w-0 flex-1">
                  <SpanishWord word={w} className="text-[1.1rem] font-semibold" />
                  <div>{w.german}</div>
                  <div className="mt-1 flex flex-wrap gap-x-4 text-[0.9rem] text-mute">
                    <span>ES→DE {boxLabel(esDe)}</span>
                    <span>DE→ES {boxLabel(deEs)}</span>
                  </div>
                  {tagsShown.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5 text-[0.9rem]">
                      {tagsShown.map((t) => (
                        <span key={t} className="rounded-full bg-raised px-2.5 py-0.5 text-mute">
                          {t}
                        </span>
                      ))}
                    </div>
                  )}
                  {w.tags.includes(FALSE_FRIEND_TAG) && (
                    <div className="mt-2">
                      <FalseFriendBadge word={w} />
                    </div>
                  )}
                </div>
              </div>
              <div className="mt-2 -mb-1 flex flex-wrap gap-1 pl-[2.6rem]">
                <button className="btn-quiet" onClick={() => navigate(`/edit/${w.id}`)}>
                  <Icon name="edit" /> Bearbeiten
                </button>
                <button className="btn-quiet" onClick={() => setSuspended(w.id, !suspended)}>
                  <Icon name={suspended ? "play" : "pause"} /> {suspended ? "Fortsetzen" : "Pausieren"}
                </button>
                <button
                  className="btn-quiet text-bad"
                  onClick={() => {
                    if (confirm(`„${spanishWithArticle(w)}“ wirklich löschen?`)) void deleteWord(w.id);
                  }}
                >
                  <Icon name="trash" /> Löschen
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
