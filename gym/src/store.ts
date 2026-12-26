import { emptyState, type State } from "./training";

export const KEY = "gym-log";
export const BROKEN_KEY = "gym-log:defekt";
/** What was there before the last restore, for "Rückgängig". */
export const PREVIOUS_KEY = "gym-log:vorher";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const num = (v: unknown) => typeof v === "number" && Number.isFinite(v);
const str = (v: unknown) => typeof v === "string";
const list = (v: unknown, ok: (x: Record<string, unknown>) => boolean) => Array.isArray(v) && v.every((x) => isObj(x) && ok(x));
const isSet = (s: Record<string, unknown>) => num(s.w) && num(s.r);

function isActive(a: unknown): boolean {
  if (a === null) return true;
  return isObj(a) && str(a.dayId) && num(a.date) && isObj(a.touched) &&
    Object.values(a.touched).every((t) => isObj(t) && str(t.name) && list(t.sets, isSet));
}

/** Reads saved text. Throws when it is not a complete gym log. */
export function parseState(text: string): State {
  const v: unknown = JSON.parse(text);
  const valid = isObj(v) && v.version === 1 && isActive(v.active) &&
    list(v.days, (d) => str(d.id) && str(d.name) && list(d.exercises, (e) =>
      str(e.id) && str(e.name) && [e.sets, e.repMin, e.repMax, e.startWeight, e.step].every(num) && typeof e.bodyweight === "boolean")) &&
    list(v.sessions, (s) => str(s.id) && num(s.date) && str(s.dayId) && str(s.dayName) &&
      list(s.entries, (e) => str(e.exId) && str(e.name) && list(e.sets, isSet) && (e.sets as unknown[]).length > 0));
  if (!valid) throw new Error("not a gym log");
  return v as unknown as State;
}

/** broken = the saved text when it cannot be read. The caller must not save over it. */
export function load(storage: Storage): { state: State; broken: string | null } {
  const text = storage.getItem(KEY);
  if (text === null) return { state: emptyState(), broken: null };
  try {
    return { state: parseState(text), broken: null };
  } catch {
    return { state: emptyState(), broken: text };
  }
}

/** false = the browser refused to save */
export function keep(storage: Storage, key: string, text: string): boolean {
  try {
    storage.setItem(key, text);
    return true;
  } catch {
    return false;
  }
}

export const save = (storage: Storage, state: State) => keep(storage, KEY, JSON.stringify(state));
