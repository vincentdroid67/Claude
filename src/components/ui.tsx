import { forwardRef, useImperativeHandle, useRef, type InputHTMLAttributes, type ReactNode } from "react";
import { navigate, useSettings } from "../hooks";
import { speak } from "../speech";
import { applyAccentShortcut, insertAt, SPANISH_KEYS } from "../lib/accents";
import type { CheckResult } from "../lib/checkAnswer";
import { spanishWithArticle } from "../lib/checkAnswer";
import { FALSE_FRIEND_TAG, type Result, type Word } from "../lib/types";

// ---------- icons (simple line icons, 24 × 24) ----------

const ICONS = {
  home: "M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z",
  words: "M5 5h14M5 10h14M5 15h9M5 20h6",
  plus: "M12 5v14M5 12h14",
  chart: "M5 20V11M12 20V5M19 20v-6",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5",
  speaker: "M4 9.5h3.5L12 6v12l-4.5-3.5H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
  close: "M6 6l12 12M18 6 6 18",
  back: "M14.5 5.5 8 12l6.5 6.5",
  edit: "M5 19h4L19 9l-4-4L5 15zM13.5 6.5l4 4",
  pause: "M9 6v12M15 6v12",
  play: "M8 5.5v13l10.5-6.5z",
  trash: "M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12",
  flip: "M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4",
  save: "M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14",
  search: "M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20",
  bulb: "M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.9V16h5v-.2c0-.8.4-1.5 1-1.9A6 6 0 0 0 12 3z",
  warn: "M12 4 3 20h18zM12 10v4.5M12 17.2v.3",
  practice: "M7 4h10v16H7zM10 9l1.5 1.5L14.5 7.5M10 15h4",
  ear: "M8 10a4 4 0 1 1 8 0c0 2.5-2 3.2-2.6 5-.5 1.6-1.2 3-3.4 3a2.5 2.5 0 0 1-2.5-2.5M10.5 10a1.5 1.5 0 0 1 3 0",
  mistake: "M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM9.5 9.5l5 5M14.5 9.5l-5 5",
  verb: "M4 7h7M4 12h5M4 17h7M15 6l5 6-5 6",
  sync: "M5 9a7 7 0 0 1 12-2.5L19 8M19 4v4h-4M19 15a7 7 0 0 1-12 2.5L5 16M5 20v-4h4",
  copy: "M8 8h11v12H8zM5 16V4h11",
  calendar: "M5 6h14v14H5zM5 10.5h14M9 3.5V8M15 3.5V8",
} as const;

export type IconName = keyof typeof ICONS;

export function Icon({ name, className = "h-[1.1rem] w-[1.1rem]" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

// ---------- page header ----------

/** Title of a page. `back` adds a back button (for pages that are not in the tab bar). */
export function PageHeader({ title, back, children }: { title: string; back?: string; children?: ReactNode }) {
  return (
    <header className="mb-6 flex min-h-[2.1rem] items-center gap-2 pt-2">
      {back && (
        <button className="btn-quiet -ml-3 px-2" onClick={() => navigate(back)} aria-label="Zurück">
          <Icon name="back" />
        </button>
      )}
      <h1 className="flex-1 text-[1.6rem] leading-tight font-bold">{title}</h1>
      {children}
    </header>
  );
}

// ---------- bottom tab bar ----------

const TABS: { path: string; label: string; icon: IconName; also?: string[] }[] = [
  { path: "/", label: "Start", icon: "home" },
  { path: "/practice", label: "Üben", icon: "practice", also: ["/mistakes", "/conj", "/exam", "/listen"] },
  { path: "/words", label: "Wörter", icon: "words", also: ["/add", "/edit/"] },
  { path: "/stats", label: "Statistik", icon: "chart" },
];

export function TabBar({ route }: { route: string }) {
  return (
    <nav
      className="tabbar fixed inset-x-0 bottom-0 z-10 border-t border-line bg-night/95 backdrop-blur"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      aria-label="Hauptmenü"
    >
      <div className="mx-auto grid max-w-[34rem] grid-cols-4">
        {TABS.map((t) => {
          const active = route === t.path || (t.also ?? []).some((p) => route.startsWith(p));
          return (
            <button
              key={t.path}
              onClick={() => navigate(t.path)}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-[2.9rem] flex-col items-center justify-center gap-0.5 border-t-[3px] text-[0.82rem] ${active ? "border-jacaranda font-bold text-jacaranda" : "border-transparent font-semibold text-mute"}`}
            >
              <Icon name={t.icon} />
              {t.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

// ---------- audio ----------

export function SpeakButton({ text, label = "Anhören", large = false }: { text: string; label?: string; large?: boolean }) {
  const settings = useSettings();
  return (
    <button
      type="button"
      className={`btn shrink-0 rounded-full p-0 text-jacaranda ${large ? "h-[2.6rem] w-[2.6rem]" : "h-[2.1rem] w-[2.1rem]"}`}
      onClick={() => speak(text, settings.speechRate)}
      aria-label={`${label}: ${text}`}
      title={label}
    >
      <Icon name="speaker" className={large ? "h-[1.3rem] w-[1.3rem]" : undefined} />
    </button>
  );
}

// ---------- Spanish word with article and gender ----------

export function genderOf(word: Word): "m" | "f" | null {
  if (word.article === "el" || word.article === "los") return "m";
  if (word.article === "la" || word.article === "las") return "f";
  return null;
}

/** "la mesa" with gender colour (el = blue, la = red) and a small m / f. Never colour alone. */
export function SpanishWord({ word, className = "" }: { word: Word; className?: string }) {
  const settings = useSettings();
  const g = genderOf(word);
  const color = settings.genderColors && g ? (g === "m" ? "text-masc" : "text-fem") : "";
  return (
    <span className={className} lang="es">
      <span className={color}>{spanishWithArticle(word)}</span>
      {g && (
        <span className="ml-[0.3em] align-super text-[max(0.8rem,0.35em)] font-semibold text-mute" title={g === "m" ? "maskulin" : "feminin"}>
          {g}
        </span>
      )}
    </span>
  );
}

export function FalseFriendBadge({ word }: { word: Word }) {
  if (!word.tags.includes(FALSE_FRIEND_TAG)) return null;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-almost/15 px-3 py-0.5 text-[0.9rem] font-semibold text-almost">
      <Icon name="warn" className="h-[0.95rem] w-[0.95rem]" />
      Falscher Freund
    </span>
  );
}

// ---------- input with accent keys ----------

interface AccentInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: string;
  onChange: (value: string) => void;
  keys?: string[];
  showKeys?: boolean;
}

export const AccentInput = forwardRef<HTMLInputElement, AccentInputProps>(function AccentInput(
  { value, onChange, keys = SPANISH_KEYS, showKeys = true, className = "", ...rest },
  ref,
) {
  const settings = useSettings();
  const inputRef = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => inputRef.current!);

  const setCaret = (pos: number) => {
    requestAnimationFrame(() => {
      const el = inputRef.current;
      if (el) {
        el.focus();
        el.setSelectionRange(pos, pos);
      }
    });
  };

  const insertKey = (ch: string) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const r = insertAt(value, start, end, ch);
    onChange(r.value);
    setCaret(r.cursor);
  };

  return (
    <div>
      <input
        ref={inputRef}
        className={`field ${className}`}
        value={value}
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        onChange={(e) => {
          const next = e.target.value;
          const cursor = e.target.selectionStart ?? next.length;
          if (settings.accentShortcuts && next.length === value.length + 1) {
            const r = applyAccentShortcut(next, cursor);
            if (r) {
              onChange(r.value);
              setCaret(r.cursor);
              return;
            }
          }
          onChange(next);
        }}
        {...rest}
      />
      {showKeys && !rest.readOnly && (
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Sonderzeichen">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              tabIndex={-1}
              className="btn min-w-[2.1rem] rounded-[0.7rem] px-2 text-[1.1rem] font-semibold"
              onPointerDown={(e) => e.preventDefault()} // keep focus in the field
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertKey(k)}
            >
              {k}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});

// ---------- feedback ----------

export const RESULT_STYLE: Record<Result, { symbol: string; text: string; color: string; tint: string }> = {
  correct: { symbol: "✓", text: "Richtig", color: "text-good", tint: "bg-good/12 border-good/60" },
  almost: { symbol: "≈", text: "Fast richtig", color: "text-almost", tint: "bg-almost/12 border-almost/60" },
  wrong: { symbol: "✗", text: "Falsch", color: "text-bad", tint: "bg-bad/12 border-bad/60" },
};

/** Symbol + colour + word, never colour alone. */
export function ResultBanner({ result, hints = [] }: { result: Result; hints?: string[] }) {
  const s = RESULT_STYLE[result];
  return (
    <div className={`rounded-[1rem] border-2 px-4 py-3 ${s.tint}`} role="status">
      <div className={`text-[1.3rem] font-bold ${s.color}`}>
        <span aria-hidden className="mr-2">{s.symbol}</span>
        {s.text}
      </div>
      {hints.length > 0 && (
        <ul className="mt-1">
          {hints.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Input and solution letter by letter. Mistakes: red + underlined. */
export function DiffView({ check }: { check: CheckResult }) {
  const bad = "text-bad underline decoration-2 underline-offset-4";
  const ok = "text-good";
  const cell = (ch: string, cls: string) => (
    <span className={`inline-block min-w-[0.65em] text-center ${cls}`}>{ch === " " ? "\u00a0" : ch || "_"}</span>
  );
  return (
    <div className="overflow-x-auto rounded-[1rem] bg-surface px-4 py-3" aria-label="Vergleich">
      <div className="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1 text-[1.25rem] tracking-wide">
        <span className="text-[0.9rem] text-mute">Du</span>
        <div className="whitespace-nowrap">
          {check.diff.map((d, i) => (
            <span key={i}>{cell(d.input, d.op === "same" ? ok : bad)}</span>
          ))}
        </div>
        <span className="text-[0.9rem] text-mute">Lösung</span>
        <div className="whitespace-nowrap">
          {check.diff.map((d, i) => (
            <span key={i}>{cell(d.expected, d.op === "same" ? ok : bad)}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- misc ----------

export function ProgressBar({ value, max, label }: { value: number; max: number; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 100;
  return (
    <div>
      {label && (
        <div className="mb-2 flex justify-between gap-3">
          <span className="text-mute">{label}</span>
          <span className="font-semibold tabular-nums">
            {value} von {max}
          </span>
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-raised" role="progressbar" aria-valuenow={value} aria-valuemax={max} aria-label={label}>
        <div className="h-full rounded-full bg-jacaranda" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-[2.1rem] cursor-pointer items-center justify-between gap-4">
      <span>{label}</span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className={`relative inline-block h-[1.45rem] w-[2.5rem] shrink-0 rounded-full peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-jacaranda ${checked ? "bg-jacaranda" : "bg-raised"}`}
      >
        <span className={`absolute top-[0.2rem] h-[1.05rem] w-[1.05rem] rounded-full ${checked ? "left-[1.25rem] bg-jacaranda-ink" : "left-[0.2rem] bg-mute"}`} />
      </span>
    </label>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-[1.1rem] font-bold text-mute">{title}</h2>
      <div className="panel space-y-4">{children}</div>
    </section>
  );
}

/** Pick one or more tags (e.g. "Unidad 3"). */
export function TagPicker({ tags, selected, onChange }: { tags: string[]; selected: string[]; onChange: (tags: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((t) => {
        const on = selected.includes(t);
        return (
          <button
            key={t}
            className={on ? "btn bg-jacaranda text-jacaranda-ink" : "btn"}
            aria-pressed={on}
            onClick={() => onChange(on ? selected.filter((x) => x !== t) : [...selected, t])}
          >
            {on && <span aria-hidden>✓</span>}
            {t}
          </button>
        );
      })}
    </div>
  );
}

/** One choice out of a few, shown as buttons. */
export function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button className={active ? "btn bg-jacaranda text-jacaranda-ink" : "btn"} onClick={onClick} aria-pressed={active}>
      {children}
    </button>
  );
}

/** A row that leads to another page: icon, title, one short line. */
export function LinkRow({ icon, title, text, onClick, badge }: { icon: IconName; title: string; text: string; onClick: () => void; badge?: ReactNode }) {
  return (
    <button className="flex w-full items-center gap-4 px-4 py-4 text-left active:bg-raised" onClick={onClick}>
      <span className="flex h-[2.1rem] w-[2.1rem] shrink-0 items-center justify-center rounded-full bg-raised text-jacaranda">
        <Icon name={icon} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block text-mute">{text}</span>
      </span>
      {badge}
    </button>
  );
}
