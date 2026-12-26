import { useState } from "react";
import { fmt, parseNumber } from "./training";

interface Props { label: string; value: number; step: number; min?: number; whole?: boolean; onChange: (n: number) => void }

/** − number + ; the number can also be typed, with comma or point. */
export function NumberField({ label, value, step, min = 0, whole, onChange }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const plain = fmt(value).replace(/\./g, "");
  const set = (n: number) => onChange(Math.max(min, whole ? Math.round(n) : n));
  const type = (text: string) => {
    setDraft(text);
    const n = parseNumber(text);
    if (n !== null && n >= min) set(n);
  };
  const press = (n: number) => { setDraft(null); set(n); };
  return (
    <div className="number" role="group" aria-label={label}>
      <span className="number-label" aria-hidden="true">{label}</span>
      <button aria-label={`${label} weniger`} disabled={value <= min} onClick={() => press(value - step)}>−</button>
      <input aria-label={label} inputMode={whole ? "numeric" : "decimal"} value={draft ?? plain}
        onFocus={(e) => e.target.select()} onChange={(e) => type(e.target.value)} onBlur={() => setDraft(null)} />
      <button aria-label={`${label} mehr`} onClick={() => press(value + step)}>+</button>
    </div>
  );
}
