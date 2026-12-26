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
/** bodyweight: done without weight on purpose, so 0 kg is not a weight to build on */
export interface Entry { exId: string; name: string; sets: SetEntry[]; bodyweight?: boolean }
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

export function lastEntry(state: State, exId: string): Entry | null {
  for (let i = state.sessions.length - 1; i >= 0; i--) {
    const entry = state.sessions[i].entries.find((e) => e.exId === exId);
    if (entry) return entry;
  }
  return null;
}

/** The upper limit, also while the plan says something like "8 to 1" because someone is typing. */
export const topReps = (ex: Exercise) => Math.max(ex.repMin, ex.repMax);

/**
 * Double progression: one repetition more than last time. Once every planned set
 * reached repMax, add weight and start again at repMin.
 */
export function suggest(ex: Exercise, entry: Pick<Entry, "sets" | "bodyweight"> | null): OpenSet[] {
  const last = entry?.sets;
  const repMax = topReps(ex);
  return Array.from({ length: ex.sets }, (_, i) => {
    if (!last?.length) return { w: ex.bodyweight ? 0 : ex.startWeight, r: ex.repMin, done: false };
    const prev = last[Math.min(i, last.length - 1)];
    if (ex.bodyweight) return { w: 0, r: prev.r + 1, done: false };
    // Weight is new for this exercise: begin with the start weight.
    if (entry?.bodyweight) return { w: ex.startWeight, r: ex.repMin, done: false };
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
  const sets = state.active?.touched[ex.id]?.sets;
  if (!sets) return suggest(ex, lastEntry(state, ex.id));
  // The plan may have changed during the workout. Ticked sets always stay.
  const length = Math.max(ex.sets, sets.map((s) => s.done).lastIndexOf(true) + 1);
  return Array.from({ length }, (_, i) => sets[i] ?? { ...sets[sets.length - 1], done: false });
}

export const doneCount = (active: Active | null) =>
  Object.values(active?.touched ?? {}).reduce((n, t) => n + t.sets.filter((s) => s.done).length, 0);

/** Switch an exercise between "with weight" and "without weight". Open sets of today start fresh, ticked ones stay. */
export function setBodyweight(state: State, exId: string, bodyweight: boolean): State {
  const days = state.days.map((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === exId ? { ...e, bodyweight } : e)) }));
  const ex = days.flatMap((d) => d.exercises).find((e) => e.id === exId);
  const touched = state.active?.touched[exId];
  if (!ex || !state.active || !touched) return { ...state, days };
  const fresh = suggest(ex, lastEntry(state, exId));
  const sets = touched.sets.map((s, i) => (s.done ? s : fresh[Math.min(i, fresh.length - 1)]));
  return { ...state, days, active: { ...state.active, touched: { ...state.active.touched, [exId]: { ...touched, sets } } } };
}

export const dayLabel = (day: Day) => day.name || "Tag ohne Namen";

/** A workout that was started long ago and never ended. */
export const isForgotten = (active: Active | null, now: number) =>
  active !== null && doneCount(active) > 0 && now - active.date > 12 * 3_600_000;

/** Change one set. The workout begins with the first ticked set. A new weight also goes to the later sets that are still open. */
export function changeSet(state: State, day: Day, ex: Exercise, index: number, change: Partial<OpenSet>, now = Date.now()): State {
  const sets = openSets(state, ex).map((s, i) => {
    if (i === index) return { ...s, ...change };
    return i > index && !s.done && change.w !== undefined ? { ...s, w: change.w } : s;
  });
  const active = state.active?.dayId === day.id ? state.active : { dayId: day.id, date: now, touched: {} };
  const date = doneCount(active) ? active.date : now;
  return { ...state, active: { ...active, date, touched: { ...active.touched, [ex.id]: { name: ex.name, sets } } } };
}

/** Save the ticked sets as a finished workout. Without ticked sets nothing happens. */
export function finish(state: State): State {
  const { active } = state;
  if (!active || !doneCount(active)) return state;
  const bodyweight = new Set(state.days.flatMap((d) => d.exercises).filter((e) => e.bodyweight).map((e) => e.id));
  const entries = Object.entries(active.touched)
    .map(([exId, t]): Entry => ({ exId, name: t.name, ...(bodyweight.has(exId) && { bodyweight: true }), sets: t.sets.filter((s) => s.done).map(({ w, r }) => ({ w, r })) }))
    .filter((e) => e.sets.length);
  const dayName = state.days.find((d) => d.id === active.dayId)?.name || "Training";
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
/** Short form for a whole exercise: "60 kg × 9, 8, 8". Fixed spaces keep weight and repetitions on one line. */
export function setsText(sets: SetEntry[]): string {
  const groups: { w: number; reps: number[] }[] = [];
  for (const { w, r } of sets) {
    const group = groups.at(-1);
    if (group?.w === w) group.reps.push(r);
    else groups.push({ w, reps: [r] });
  }
  return groups
    .map(({ w, reps }) => (w === 0 ? `${reps.join(", ")}\u00a0Wdh.` : `${fmt(w)}\u00a0kg\u00a0×\u00a0${reps.join(", ")}`))
    .join("; ");
}
/** "62,5" or "62.5" → 62.5; anything else → null */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  return /^\d{1,4}(\.\d{0,2})?$/.test(t) ? Number(t) : null;
}
