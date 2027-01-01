import { useId, useState, type FormEvent, type ReactNode } from "react";
import { parseNumber } from "./training";

interface Props {
  label: string; placeholder: string; min: number; max: number;
  button: string; className: string;
  onSave: (value: number) => void;
  /** typing again: an old message is no longer right */
  onType?: () => void;
  children?: ReactNode;
}
/** One number with a button to save it. */
export function NumberForm({ label, placeholder, min, max, button, className, onSave, onType, children }: Props) {
  const [draft, setDraft] = useState("");
  const [wrong, setWrong] = useState(false);
  const id = useId();
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = parseNumber(draft);
    const bad = value === null || value < min || value > max;
    setWrong(bad);
    if (bad) return onType?.();
    onSave(value);
    setDraft("");
  };
  return (
    // data-busy: an update must not reload the page now (src/main.tsx)
    <form onSubmit={submit} noValidate data-busy={draft ? "" : undefined}>
      <label className="field">{label}
        <input inputMode="decimal" autoComplete="off" value={draft} placeholder={placeholder}
          aria-invalid={wrong} aria-describedby={wrong ? id : undefined}
          onChange={(e) => { setDraft(e.target.value); setWrong(false); onType?.(); }} />
      </label>
      {wrong && <p className="wrong" role="alert" id={id}>Bitte eine Zahl von {min} bis {max}.</p>}
      <button className={className}>{button}</button>
      {children}
    </form>
  );
}
