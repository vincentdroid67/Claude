import { useRef, useState } from "react";
import { fmt, parseNumber } from "./training";

interface Props { label: string; value: number; step: number; min?: number; max?: number; whole?: boolean; onChange: (n: number) => void }

/**
 * A number to type in, with comma or point, and Apple's stepper (− +) beside it.
 * Typing counts only when the field is left, so a half-typed "1" of "100" is never saved.
 */
export function NumberField({ label, value, step, min = 0, max = 1000, whole, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const [heard, setHeard] = useState("");
  const timer = useRef(0);

  const read = (text: string | null) => {
    const n = text === null ? null : parseNumber(text);
    return n !== null && n >= min && n <= max && (!whole || Number.isInteger(n)) ? n : null;
  };
  const commit = () => {
    if (draft === null) return;
    const n = read(draft);
    // The message moves the buttons below. Wait, or the tap that left this field would miss its button.
    if (n === null) timer.current = window.setTimeout(() => setWrong(true), 400);
    else if (n !== value) onChange(n);
    setDraft(null);
  };
  const hide = () => { clearTimeout(timer.current); setWrong(false); };
  const press = (by: number) => {
    const n = Math.min(max, Math.max(min, Math.round(((read(draft) ?? value) + by) * 100) / 100));
    setDraft(null);
    hide();
    setHeard(`${fmt(n)} ${label}`);
    // At the limit nothing changes. A typed number was already passed on, so then the new one must follow.
    if (draft !== null || n !== value) onChange(n);
  };

  return (
    <div role="group" aria-label={label}>
      <div className="number">
        <span className="number-label" aria-hidden="true">{label}</span>
        <input aria-label={label} inputMode={whole ? "numeric" : "decimal"} value={draft ?? fmt(value).replace(/\./g, "")}
          onFocus={(e) => { hide(); e.target.select(); }}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }}
          onBlur={commit} />
        <span className="stepper">
          <button aria-label={`${label} weniger`} aria-disabled={value <= min} onClick={() => press(-step)}>−</button>
          <button aria-label={`${label} mehr`} aria-disabled={value >= max} onClick={() => press(step)}>+</button>
        </span>
        <span className="unseen" role="status">{heard}</span>
      </div>
      {wrong && <p className="wrong" role="alert">Nicht geändert. Bitte eine Zahl von {fmt(min)} bis {fmt(max)}.</p>}
    </div>
  );
}
