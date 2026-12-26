import { useEffect, useRef, useState } from "react";
import { fmt, parseNumber } from "./training";

interface Props { label: string; value: number; step: number; min?: number; max?: number; whole?: boolean; onChange: (n: number) => void }

let pressed = false;
window.addEventListener("mousedown", () => { pressed = true; }, true);
window.addEventListener("mouseup", () => { pressed = false; }, true);

/**
 * A new number or a message can move the buttons below. If a tap has just left the field, its button must not move
 * away under the finger: wait until the finger is lifted. Not until the click, because React would then undo a tick
 * that the same click has set. Without a finger (keyboard, leaveField) nothing waits.
 * Calling the result does the work at once. It is done only once.
 */
function afterTap(work: () => void): () => void {
  let open = true;
  const now = () => {
    if (!open) return;
    open = false;
    clearTimeout(timer);
    window.removeEventListener("mouseup", now, true);
    work();
  };
  const timer = window.setTimeout(now, 400);
  window.addEventListener("mouseup", now, true);
  if (!pressed) now();
  return now;
}

/**
 * A number to type in, with comma or point, and Apple's stepper (− +) beside it.
 * Typing counts only when the field is left, so a half-typed "1" of "100" is never saved.
 */
export function NumberField({ label, value, step, min = 0, max = 1000, whole, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  const [heard, setHeard] = useState("");
  const late = useRef(() => {});
  useEffect(() => () => late.current(), []); // closed before that: the number still counts

  const read = (text: string | null) => {
    const n = text === null ? null : parseNumber(text);
    return n !== null && n >= min && n <= max && (!whole || Number.isInteger(n)) ? n : null;
  };
  const commit = () => {
    if (draft === null) return;
    const n = read(draft);
    late.current = afterTap(() => {
      setDraft(null);
      if (n === null) setWrong(true);
      else if (n !== value) onChange(n);
    });
  };
  const press = (by: number) => {
    late.current();
    const n = Math.min(max, Math.max(min, Math.round(((read(draft) ?? value) + by) * 100) / 100));
    setDraft(null);
    setWrong(false);
    setHeard(`${label}: ${fmt(n)}`);
    // At the limit nothing changes. A typed number was already passed on, so then the new one must follow.
    if (draft !== null || n !== value) onChange(n);
  };

  return (
    <div role="group" aria-label={label}>
      <div className="number">
        <span className="number-label" aria-hidden="true">{label}</span>
        <input aria-label={label} inputMode={whole ? "numeric" : "decimal"} value={draft ?? fmt(value).replace(/\./g, "")}
          onFocus={(e) => { late.current(); setWrong(false); e.target.select(); }}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.currentTarget.blur(); late.current(); } }}
          onBlur={commit} />
        <span className="stepper">
          <button aria-label={`${label} weniger`} aria-disabled={value <= min} onClick={() => press(-step)}>−</button>
          <button aria-label={`${label} mehr`} aria-disabled={value >= max} onClick={() => press(step)}>+</button>
        </span>
        <span className="unseen" role="status">{heard}</span>
      </div>
      {wrong && <p className="wrong" role="alert">Nicht geändert. Bitte eine {whole && "ganze "}Zahl von {fmt(min)} bis {fmt(max)}.</p>}
    </div>
  );
}
