// Training logic without any screen: what to lift today, saving a workout, progress.

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  repMin: number;
  repMax: number;
  /** kg for the very first workout */
  startWeight: number;
  /** kg to add once every set reached repMax */
  step: number;
  /** no weight, only repetitions */
  bodyweight: boolean;
}
export interface Day { id: string; name: string; exercises: Exercise[] }
export interface SetEntry { w: number; r: number }
export interface OpenSet extends SetEntry { done: boolean }
export interface Entry { exId: string; name: string; sets: SetEntry[] }
export interface Session { id: string; date: number; dayId: string; dayName: string; entries: Entry[] }
/** The running workout. Holds only exercises that were touched. */
export interface Active { dayId: string; date: number; touched: Record<string, { name: string; sets: OpenSet[] }> }
export interface State { version: 1; days: Day[]; sessions: Session[]; active: Active | null }

export const emptyState = (): State => ({ version: 1, days: [], sessions: [], active: null });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const newExercise = (name = "", more: Partial<Exercise> = {}): Exercise => ({
  id: newId(), name, sets: 3, repMin: 8, repMax: 12, startWeight: 20, step: 2.5, bodyweight: false, ...more,
});

export function samplePlan(): Day[] {
  return [
    { id: newId(), name: "Ganzkörper A", exercises: [
      newExercise("Kniebeuge"), newExercise("Bankdrücken"), newExercise("Rudern"),
    ] },
    { id: newId(), name: "Ganzkörper B", exercises: [
      newExercise("Beinpresse", { startWeight: 40, step: 5 }), newExercise("Schulterdrücken"), newExercise("Latzug"),
    ] },
  ];
}

export function lastSets(state: State, exId: string): SetEntry[] | null {
  for (let i = state.sessions.length - 1; i >= 0; i--) {
    const entry = state.sessions[i].entries.find((e) => e.exId === exId);
    if (entry) return entry.sets;
  }
  return null;
}

/** The upper limit, also while the plan says something like "8 to 1" because someone is typing. */
export const topReps = (ex: Exercise) => Math.max(ex.repMin, ex.repMax);

/**
 * Double progression: one repetition more than last time. Once every planned set
 * reached repMax, add weight and start again at repMin.
 */
export function suggest(ex: Exercise, last: SetEntry[] | null): OpenSet[] {
  const repMax = topReps(ex);
  return Array.from({ length: ex.sets }, (_, i) => {
    if (!last?.length) return { w: ex.bodyweight ? 0 : ex.startWeight, r: ex.repMin, done: false };
    const prev = last[Math.min(i, last.length - 1)];
    if (ex.bodyweight) return { w: 0, r: prev.r + 1, done: false };
    const allReached = last.length >= ex.sets && last.every((s) => s.r >= repMax);
    return allReached
      ? { w: prev.w + ex.step, r: ex.repMin, done: false }
      : { w: prev.w, r: Math.min(prev.r + 1, repMax), done: false };
  });
}

/** The day of the running workout, otherwise the one after the last finished day. */
export function currentDay(state: State): Day | undefined {
  const running = state.active && state.days.find((d) => d.id === state.active!.dayId);
  if (running) return running;
  const lastId = state.sessions.at(-1)?.dayId;
  const index = state.days.findIndex((d) => d.id === lastId);
  return state.days[(index + 1) % state.days.length];
}

export function openSets(state: State, ex: Exercise): OpenSet[] {
  return state.active?.touched[ex.id]?.sets ?? suggest(ex, lastSets(state, ex.id));
}

export const doneCount = (active: Active | null) =>
  Object.values(active?.touched ?? {}).reduce((n, t) => n + t.sets.filter((s) => s.done).length, 0);

/** Change one set. A new weight also goes to the later sets that are still open. */
export function changeSet(state: State, day: Day, ex: Exercise, index: number, change: Partial<OpenSet>, now = Date.now()): State {
  const sets = openSets(state, ex).map((s, i) => {
    if (i === index) return { ...s, ...change };
    return i > index && !s.done && change.w !== undefined ? { ...s, w: change.w } : s;
  });
  const active = state.active?.dayId === day.id ? state.active : { dayId: day.id, date: now, touched: {} };
  return { ...state, active: { ...active, touched: { ...active.touched, [ex.id]: { name: ex.name, sets } } } };
}

/** Save the ticked sets as a finished workout. Without ticked sets nothing happens. */
export function finish(state: State): State {
  const { active } = state;
  if (!active || !doneCount(active)) return state;
  const entries = Object.entries(active.touched)
    .map(([exId, t]) => ({ exId, name: t.name, sets: t.sets.filter((s) => s.done).map(({ w, r }) => ({ w, r })) }))
    .filter((e) => e.sets.length);
  const dayName = state.days.find((d) => d.id === active.dayId)?.name ?? "Training";
  const session: Session = { id: newId(), date: active.date, dayId: active.dayId, dayName, entries };
  return { ...state, sessions: [...state.sessions, session], active: null };
}

/** Remove a day from the plan. Sets already ticked on that day are saved first. */
export function removeDay(state: State, dayId: string): State {
  const s = state.active?.dayId === dayId ? { ...finish(state), active: null } : state;
  return { ...s, days: s.days.filter((d) => d.id !== dayId) };
}

export interface Point { date: number; value: number }
/** Best set per workout: heaviest weight, or most repetitions when no weight was used. */
export function progress(state: State, exId: string): { unit: "kg" | "Wdh."; points: Point[] } {
  const found = state.sessions.flatMap((s) => {
    const entry = s.entries.find((e) => e.exId === exId);
    return entry ? [{ date: s.date, sets: entry.sets }] : [];
  });
  const weighted = found.some((f) => f.sets.some((s) => s.w > 0));
  return {
    unit: weighted ? "kg" : "Wdh.",
    points: found.map((f) => ({ date: f.date, value: Math.max(...f.sets.map((s) => (weighted ? s.w : s.r))) })),
  };
}

export const fmt = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 2 });
export const setText = (s: SetEntry, bodyweight = false) =>
  bodyweight || s.w === 0 ? `${s.r} Wdh.` : `${fmt(s.w)} kg × ${s.r}`;
/** "62,5" or "62.5" → 62.5; anything else → null */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  return /^\d{1,4}(\.\d{0,2})?$/.test(t) ? Number(t) : null;
}
