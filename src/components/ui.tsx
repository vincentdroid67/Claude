import { forwardRef, useImperativeHandle, useRef, type InputHTMLAttributes, type ReactNode } from "react";
import { navigate, useSettings } from "../hooks";
import { speak } from "../speech";
import { applyAccentShortcut, insertAt, SPANISH_KEYS } from "../lib/accents";
import type { CheckResult } from "../lib/checkAnswer";
import { spanishWithArticle } from "../lib/checkAnswer";
import { FALSE_FRIEND_TAG, type Result, type Word } from "../lib/types";

// ---------- page header ----------

export function PageHeader({ title, back = "/" }: { title: string; back?: string }) {
  return (
    <header className="mb-4 flex items-center gap-3">
      <button className="btn" onClick={() => navigate(back)} aria-label="Zurück">
        ← <span>Zurück</span>
      </button>
      <h1 className="text-[1.4rem] font-bold">{title}</h1>
    </header>
  );
}

// ---------- audio ----------

export function SpeakButton({ text, label = "Anhören" }: { text: string; label?: string }) {
  const settings = useSettings();
  return (
    <button
      type="button"
      className="btn shrink-0 px-3"
      onClick={() => speak(text, settings.speechRate)}
      aria-label={`${label}: ${text}`}
      title={label}
    >
      <span aria-hidden>🔊</span>
    </button>
  );
}

// ---------- Spanish word with article and gender ----------

export function SpanishWord({ word, className = "" }: { word: Word; className?: string }) {
  const settings = useSettings();
  const g = word.article === "el" || word.article === "los" ? "m" : word.article ? "f" : null;
  const color =
    settings.genderColors && g === "m"
      ? "text-blue-700 dark:text-blue-300"
      : settings.genderColors && g === "f"
        ? "text-red-700 dark:text-red-300"
        : "";
  return (
    <span className={className}>
      <span className={color}>{spanishWithArticle(word)}</span>
      {g && (
        <span className="ml-2 align-middle text-[1rem] font-bold text-stone-600 dark:text-stone-300" title={g === "m" ? "maskulin" : "feminin"}>
          {g}
        </span>
      )}
    </span>
  );
}

export function FalseFriendBadge({ word }: { word: Word }) {
  if (!word.tags.includes(FALSE_FRIEND_TAG)) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-lg border-2 border-amber-600 px-2 text-[1rem] font-bold text-amber-800 dark:text-amber-300">
      ⚠️ Falscher Freund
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
      {showKeys && !rest.readOnly && (
        <div className="mb-2 flex flex-wrap gap-2" aria-label="Sonderzeichen">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              tabIndex={-1}
              className="btn min-w-12 px-2 text-[1.15rem]"
              onPointerDown={(e) => e.preventDefault()} // keep focus in the field
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => insertKey(k)}
            >
              {k}
            </button>
          ))}
        </div>
      )}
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
    </div>
  );
});

// ---------- feedback ----------

const RESULT_STYLE: Record<Result, { symbol: string; text: string; cls: string }> = {
  correct: {
    symbol: "✓",
    text: "Richtig",
    cls: "border-green-700 bg-green-50 text-green-900 dark:border-green-400 dark:bg-green-950 dark:text-green-200",
  },
  almost: {
    symbol: "≈",
    text: "Fast richtig",
    cls: "border-amber-600 bg-amber-50 text-amber-900 dark:border-amber-400 dark:bg-amber-950 dark:text-amber-200",
  },
  wrong: {
    symbol: "✗",
    text: "Falsch",
    cls: "border-red-700 bg-red-50 text-red-900 dark:border-red-400 dark:bg-red-950 dark:text-red-200",
  },
};

export function ResultBanner({ result, hints = [] }: { result: Result; hints?: string[] }) {
  const s = RESULT_STYLE[result];
  return (
    <div className={`rounded-2xl border-2 p-3 ${s.cls}`} role="status">
      <div className="text-[1.4rem] font-bold">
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
  const bad = "text-red-700 underline decoration-2 underline-offset-4 dark:text-red-300";
  const ok = "text-green-800 dark:text-green-300";
  const cell = (ch: string, cls: string) => (
    <span className={`inline-block min-w-[0.7em] text-center ${cls}`}>{ch === " " ? "\u00a0" : ch || "_"}</span>
  );
  return (
    <div className="panel overflow-x-auto" aria-label="Vergleich">
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 font-mono text-[1.2rem]">
        <span className="muted font-sans text-[1rem]">Du:</span>
        <div className="whitespace-nowrap">
          {check.diff.map((d, i) => (
            <span key={i}>{cell(d.input, d.op === "same" ? ok : bad)}</span>
          ))}
        </div>
        <span className="muted font-sans text-[1rem]">Lösung:</span>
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

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 100;
  return (
    <div>
      <div className="mb-1 flex justify-between">
        <span>{label}</span>
        <span className="font-bold">
          {value} / {max}
        </span>
      </div>
      <div
        className="h-4 w-full overflow-hidden rounded-full border-2 border-stone-300 dark:border-stone-600"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemax={max}
      >
        <div className="h-full bg-green-700 dark:bg-green-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3">
      <span>{label}</span>
      <input type="checkbox" className="h-7 w-7 accent-orange-700" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="panel mb-4">
      <h2 className="mb-3 text-[1.15rem] font-bold">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}
