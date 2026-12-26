// Training logic without any screen: what to lift today, saving a workout, progress.

/** How the numbers are meant. Nothing set = kilograms and repetitions. */
export interface Kind {
  /** no weight at all. Saved with a workout, so its 0 kg is not a weight to build on. */
  bodyweight?: boolean;
  /** pair = two dumbbells, w is the weight of one. extra = weight on top of the own body. */
  load?: "pair" | "extra";
  /** r counts seconds */
  seconds?: boolean;
}
export interface Exercise extends Kind {
  id: string;
  name: string;
  sets: number;
  repMin: number;
  repMax: number;
  /** kg for the very first workout, 0 = not known yet */
  startWeight: number;
  /** kg to add once every set reached repMax */
  step: number;
  bodyweight: boolean;
  /** shown until the exercise was done once */
  hint?: string;
}
export interface Day { id: string; name: string; exercises: Exercise[] }
export interface SetEntry { w: number; r: number }
export interface OpenSet extends SetEntry { done: boolean }
export interface Entry extends Kind { exId: string; name: string; sets: SetEntry[] }
export interface Session { id: string; date: number; dayId: string; dayName: string; entries: Entry[] }
/** The running workout. Holds only exercises that were touched. kind stays readable when the exercise is deleted from the plan. */
export interface Active { dayId: string; date: number; touched: Record<string, { name: string; kind?: Kind; sets: OpenSet[] }> }
/** planned: the start plan was added once. Without this mark it would come back after being deleted. */
export interface State { version: 1; days: Day[]; sessions: Session[]; active: Active | null; planned?: boolean }

export const emptyState = (): State => ({ version: 1, days: [], sessions: [], active: null });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const newExercise = (name = "", more: Partial<Exercise> = {}): Exercise => ({
  id: newId(), name, sets: 3, repMin: 8, repMax: 12, startWeight: 20, step: 2.5, bodyweight: false, ...more,
});

/** Two workouts a week. The ids are fixed, so the history still fits when the plan is added again. */
export function startPlan(): Day[] {
  const pair = { load: "pair", step: 2 } as const;
  const plan = (id: string, name: string, sets: number, reps: number, startWeight: number, more: Partial<Exercise> = {}) =>
    newExercise(name, { id, sets, repMin: reps, repMax: reps, startWeight, ...more });
  return [
    { id: "tag-1", name: "Tag 1", exercises: [
      plan("bankdruecken", "Bankdrücken", 4, 8, 30, { hint: "Dein Plan: 30 bis 40 kg." }),
      plan("klimmzuege", "Klimmzüge", 4, 8, 5, { load: "extra", hint: "Dein Plan: +5 bis 10 kg." }),
      plan("schulterdruecken", "Schulterdrücken", 3, 10, 10, pair),
      plan("bizeps-curls", "Bizeps-Curls", 3, 12, 12, pair),
      plan("trizeps-druecken", "Trizeps-Drücken", 3, 12, 0, { hint: "Mittleres Kabel-Gewicht. Trag es beim ersten Satz ein." }),
      plan("plank", "Plank", 3, 40, 0, { bodyweight: true, seconds: true }),
    ] },
    { id: "tag-2", name: "Tag 2", exercises: [
      plan("kniebeuge", "Kniebeuge", 4, 8, 40, { hint: "Dein Plan: 40 bis 50 kg." }),
      plan("kreuzheben", "Kreuzheben", 3, 6, 50, { hint: "Dein Plan: 50 bis 60 kg." }),
      plan("rudern", "Rudern", 4, 10, 30, { hint: "Dein Plan: 30 bis 40 kg." }),
      plan("ausfallschritte", "Ausfallschritte", 3, 10, 10, pair),
      plan("hammer-curls", "Hammer-Curls", 3, 12, 0, pair),
      plan("face-pulls", "Face Pulls", 3, 15, 0),
    ] },
  ];
}

const OLD_SAMPLE = [
  "Ganzkörper A: Kniebeuge 3×8-12 20+2.5, Bankdrücken 3×8-12 20+2.5, Rudern 3×8-12 20+2.5",
  "Ganzkörper B: Beinpresse 3×8-12 40+5, Schulterdrücken 3×8-12 20+2.5, Latzug 3×8-12 20+2.5",
];
const isOldSample = (d: Day) =>
  !d.exercises.some((e) => e.bodyweight) && OLD_SAMPLE.includes(`${d.name}: ${d.exercises.map((e) => `${e.name} ${e.sets}×${e.repMin}-${e.repMax} ${e.startWeight}+${e.step}`).join(", ")}`);

/**
 * Workouts of the sample plan go on under the same exercise of the new plan, so its curve is not cut in two.
 * Not when they were lighter than the new plan: then the plan says where to start.
 */
function moveHistory(state: State, from: Exercise[], to: Exercise[]): State {
  const ids = new Map<string, string>();
  for (const old of from) {
    const ex = to.find((e) => e.name === old.name && !e.load && !e.bodyweight);
    const last = lastEntry(state, old.id);
    if (ex && last && Math.max(...last.sets.map((s) => s.w)) >= ex.startWeight) ids.set(old.id, ex.id);
  }
  return { ...state, sessions: state.sessions.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e, exId: ids.get(e.exId) ?? e.exId })) })) };
}

/** Puts the start plan in front, once. Own days stay. Unchanged days of the earlier sample plan go, unless one is running. */
export function addStartPlan(state: State): State {
  if (state.planned) return state;
  const sample = state.days.filter((d) => isOldSample(d) && !(doneCount(state.active) && state.active!.dayId === d.id));
  const plan = startPlan().filter((d) => !state.days.some((x) => x.id === d.id));
  const exercises = (days: Day[]) => days.flatMap((d) => d.exercises);
  const s = sample.reduce((st, d) => removeDay(st, d.id), moveHistory(state, exercises(sample), exercises(plan)));
  return { ...s, days: [...plan, ...s.days], planned: true };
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

export const kindOf = ({ bodyweight, load, seconds }: Kind): Kind =>
  ({ ...(bodyweight && { bodyweight }), ...(load && { load }), ...(seconds && { seconds }) });

/**
 * Double progression: one repetition (or 5 seconds) more than last time. Once every planned set
 * reached repMax, add weight and start again at repMin.
 */
export function suggest(ex: Exercise, entry: Pick<Entry, "sets" | keyof Kind> | null): OpenSet[] {
  const last = entry?.sets;
  const repMax = topReps(ex);
  const more = ex.seconds ? 5 : 1;
  // Numbers of another kind say nothing about today, e.g. a barbell before and two dumbbells now.
  const sameUnit = !entry?.seconds === !ex.seconds;
  const sameLoad = !entry?.bodyweight && entry?.load === ex.load;
  return Array.from({ length: ex.sets }, (_, i) => {
    if (!last?.length || !sameUnit || (!ex.bodyweight && !sameLoad)) return { w: ex.bodyweight ? 0 : ex.startWeight, r: ex.repMin, done: false };
    const prev = last[Math.min(i, last.length - 1)];
    if (ex.bodyweight) return { w: 0, r: prev.r + more, done: false };
    const allReached = last.length >= ex.sets && last.every((s) => s.r >= repMax);
    if (!allReached) return { w: prev.w, r: Math.min(prev.r + more, repMax), done: false };
    // The weight was never entered: ask again instead of building on 0 kg.
    return { w: weightMissing(ex, prev) ? 0 : prev.w + ex.step, r: ex.repMin, done: false };
  });
}

/** The plan does not know the weight and nobody has entered one yet. */
export const weightMissing = (ex: Exercise, s: SetEntry) => !ex.bodyweight && ex.load !== "extra" && ex.startWeight === 0 && s.w === 0;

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

/** Change how the numbers of an exercise are meant. Open sets of today start fresh, ticked ones stay. */
export function setKind(state: State, exId: string, kind: Partial<Exercise>): State {
  const days = state.days.map((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === exId ? { ...e, ...kind } : e)) }));
  const ex = days.flatMap((d) => d.exercises).find((e) => e.id === exId);
  const touched = state.active?.touched[exId];
  if (!ex || !state.active || !touched) return { ...state, days };
  const fresh = suggest(ex, lastEntry(state, exId));
  const sets = touched.sets.map((s, i) => (s.done ? s : fresh[Math.min(i, fresh.length - 1)]));
  return { ...state, days, active: { ...state.active, touched: { ...state.active.touched, [exId]: { ...touched, kind: kindOf(ex), sets } } } };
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
  return { ...state, active: { ...active, date, touched: { ...active.touched, [ex.id]: { name: ex.name, kind: kindOf(ex), sets } } } };
}

/** Save the ticked sets as a finished workout. Without ticked sets nothing happens. */
export function finish(state: State): State {
  const { active } = state;
  if (!active || !doneCount(active)) return state;
  const kinds = new Map(state.days.flatMap((d) => d.exercises).map((e) => [e.id, kindOf(e)]));
  const entries = Object.entries(active.touched)
    .map(([exId, t]): Entry => ({ exId, name: t.name, ...(t.kind ?? kinds.get(exId)), sets: t.sets.filter((s) => s.done).map(({ w, r }) => ({ w, r })) }))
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
/** Best set per workout: heaviest weight, or most repetitions (seconds) when no weight was used. */
export function progress(state: State, exId: string): { unit: "kg" | "Wdh." | "Sek."; kind: Kind; points: Point[] } {
  const found = state.sessions.flatMap((s) => {
    const entry = s.entries.find((e) => e.exId === exId);
    return entry ? [{ date: s.date, entry }] : [];
  });
  const kind = kindOf(found.at(-1)?.entry ?? {});
  const weighted = found.some((f) => f.entry.sets.some((s) => s.w > 0));
  return {
    unit: weighted ? "kg" : kind.seconds ? "Sek." : "Wdh.",
    kind,
    points: found.map((f) => ({ date: f.date, value: Math.max(...f.entry.sets.map((s) => (weighted ? s.w : s.r))) })),
  };
}

export const fmt = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 2 });
// Fixed spaces keep a number and its unit on one line.
export const repsText = (r: number | string, kind: Kind = {}) => `${r}\u00a0${kind.seconds ? "Sek." : "Wdh."}`;
/** "60 kg", "2 × 10 kg" or "+5 kg" */
export const weightText = (w: number, kind: Kind = {}) =>
  `${kind.load === "pair" ? "2\u00a0×\u00a0" : kind.load === "extra" ? "+" : ""}${fmt(w)}\u00a0kg`;
export const setText = (s: SetEntry, kind: Kind = {}) =>
  kind.bodyweight || s.w === 0 ? repsText(s.r, kind) : `${weightText(s.w, kind)}, ${repsText(s.r, kind)}`;
/** A whole exercise: "60 kg mit 9, 8, 8 Wdh." */
export function setsText(sets: SetEntry[], kind: Kind = {}): string {
  const groups: { w: number; reps: number[] }[] = [];
  for (const { w, r } of sets) {
    const group = groups.at(-1);
    if (group?.w === w) group.reps.push(r);
    else groups.push({ w, reps: [r] });
  }
  return groups
    .map(({ w, reps }) => `${w === 0 ? "" : `${weightText(w, kind)} mit `}${repsText(reps.join(", "), kind)}`)
    .join("; ");
}
/** "62,5" or "62.5" → 62.5; anything else → null */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  return /^\d{1,4}(\.\d{0,2})?$/.test(t) ? Number(t) : null;
}
