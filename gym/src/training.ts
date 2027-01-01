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
  /** one short line: what it is for, or how it is done */
  hint?: string;
}
export interface Day { id: string; name: string; exercises: Exercise[] }
export interface SetEntry { w: number; r: number }
export interface OpenSet extends SetEntry { done: boolean }
export interface Entry extends Kind { exId: string; name: string; sets: SetEntry[] }
export interface Session { id: string; date: number; dayId: string; dayName: string; entries: Entry[] }
export interface Weighing { date: number; kg: number }
export interface Meal { date: number; g: number; name?: string }
/** The running workout. Holds only exercises that were touched. kind stays readable when the exercise is deleted from the plan. */
export interface Active { dayId: string; date: number; touched: Record<string, { name: string; kind?: Kind; sets: OpenSet[] }> }
/**
 * plan: the start plan that was entered last. Without this mark it would come back after being deleted.
 * backup: when the last backup file was saved.
 * weights: the weight of the body, oldest first, one per day.
 * meals: protein that was eaten, oldest first. bar: grams of protein in one protein bar.
 */
export interface State { version: 1; days: Day[]; sessions: Session[]; active: Active | null; plan?: string; backup?: number; weights?: Weighing[]; meals?: Meal[]; bar?: number }

export const emptyState = (): State => ({ version: 1, days: [], sessions: [], active: null });
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export const newExercise = (name = "", more: Partial<Exercise> = {}): Exercise => ({
  id: newId(), name, sets: 3, repMin: 8, repMax: 12, startWeight: 20, step: 2.5, bodyweight: false, ...more,
});

const PLAN = "brust-arme";

/**
 * Two days that take turns, only chest and arms: the person wants nothing else. Reasons: README.
 * The ids are fixed, so the history still fits when the plan is entered again.
 */
export function startPlan(): Day[] {
  const pair = { load: "pair", step: 2 } as const;
  const ex = (id: string, name: string, sets: number, repMin: number, repMax: number, startWeight: number, hint: string, more: Partial<Exercise> = {}) =>
    newExercise(name, { id, sets, repMin, repMax, startWeight, hint, ...more });
  return [
    { id: "brust-bizeps", name: "Brust & Bizeps", exercises: [
      ex("bankdruecken", "Bankdrücken", 4, 6, 8, 30, "Für die ganze Brust. Start: 30\u00a0bis\u00a040\u00a0kg."),
      ex("butterfly", "Butterfly", 3, 10, 12, 0, "Am Gerät oder Kabel. Arme weit öffnen, dann vor der Brust schließen."),
      ex("schraeg-curls", "Schräg-Curls", 4, 10, 12, 10, "Bank schräg stellen. Anlehnen. Arme hängen lassen.", pair),
      ex("hammer-curls", "Hammer-Curls", 3, 10, 12, 12, "Daumen nach oben. Für Bizeps und Unterarme.", pair),
      ex("trizeps-druecken", "Trizeps-Drücken", 4, 10, 12, 0, "Am Kabel nach unten drücken. Mittleres Gewicht."),
    ] },
    { id: "brust-trizeps", name: "Brust & Trizeps", exercises: [
      ex("bankdruecken-schraeg", "Bankdrücken schräg", 4, 8, 10, 0, "Bank leicht schräg stellen. Für die obere Brust.", pair),
      ex("dips", "Dips", 3, 6, 10, 0, "Nach vorn lehnen. Für untere Brust und Trizeps.", { load: "extra" }),
      ex("trizeps-ueber-kopf", "Trizeps über Kopf", 4, 10, 12, 0, "Am Kabel. Hände hinter den Kopf, dann Arme ganz strecken."),
      ex("scott-curls", "Scott-Curls", 4, 10, 12, 0, "Oberarme auf das Polster legen. Langsam ablassen."),
      ex("unterarm-curls", "Unterarm-Curls", 3, 12, 15, 0, "Unterarme auflegen. Nur die Hände bewegen.", pair),
    ] },
  ];
}

/**
 * Earlier workouts go on under the same exercise of the new plan, so its curve is not cut in two.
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

/**
 * Enters the start plan, once. The person wants to do nothing else, so all earlier days go.
 * The history stays, and sets that are already ticked are saved as a workout first.
 */
export function addStartPlan(state: State): State {
  if (state.plan === PLAN) return state;
  const days = startPlan();
  const exercises = (list: Day[]) => list.flatMap((d) => d.exercises);
  return { ...moveHistory(finish(state), exercises(state.days), exercises(days)), days, active: null, plan: PLAN };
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
 * reached repMax, add weight and start again at repMin. Without weight it stays at repMax.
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
    if (ex.bodyweight) return { w: 0, r: Math.max(prev.r, Math.min(prev.r + more, repMax)), done: false };
    const allReached = last.length >= ex.sets && last.every((s) => s.r >= repMax);
    if (!allReached) return { w: prev.w, r: Math.min(prev.r + more, repMax), done: false };
    // The weight was never entered: ask again instead of building on 0 kg.
    return { w: weightMissing(ex, prev) ? 0 : prev.w + ex.step, r: ex.repMin, done: false };
  });
}

const STUCK_AFTER = 3;
/**
 * Stuck: the same top weight for a while, and none of the last 3 workouts was better than the one before them.
 * Better = more weight moved in total, or more repetitions in the best set. A workout that was cut short says nothing.
 * Then about 10 % less, at least one step, and up again from there. null = not stuck, or nothing to take off.
 */
export function easier(state: State, ex: Exercise): OpenSet[] | null {
  if (ex.bodyweight || !(ex.step > 0)) return null;
  const recent = state.sessions.flatMap((s) => s.entries.filter((e) => e.exId === ex.id)).slice(-STUCK_AFTER - 1);
  if (recent.length <= STUCK_AFTER || recent.some((e) => e.sets.length < ex.sets || e.bodyweight || e.load !== ex.load || !e.seconds !== !ex.seconds)) return null;
  const top = (e: Entry) => Math.max(...e.sets.map((s) => s.w));
  const moved = (e: Entry) => e.sets.reduce((sum, s) => sum + Math.round(s.w * 100) * s.r, 0);
  const reps = (e: Entry) => e.sets.reduce((sum, s) => sum + s.r, 0);
  const most = (e: Entry) => Math.max(...e.sets.filter((s) => s.w === top(e)).map((s) => s.r));
  // the last part: sets without extra weight move 0 kg, there only the repetitions tell
  const better = (a: Entry, b: Entry) => moved(a) > moved(b) || most(a) > most(b) || (moved(a) === moved(b) && reps(a) > reps(b));
  const [first, ...later] = recent;
  const last = later[later.length - 1].sets;
  const full = last.every((s) => s.r >= topReps(ex));
  if (full || later.some((e) => top(e) !== top(first) || better(e, first))) return null;
  const lighter = (w: number) => {
    const less = Math.round((w - ex.step * Math.max(1, Math.round((w * 0.1) / ex.step))) * 100) / 100;
    return less > 0 ? less : ex.load === "extra" ? 0 : w;
  };
  const sets = Array.from({ length: ex.sets }, (_, i) => {
    const prev = last[Math.min(i, last.length - 1)];
    return { w: lighter(prev.w), r: Math.min(Math.max(prev.r, ex.repMin), topReps(ex)), done: false };
  });
  return sets.some((s, i) => s.w < last[Math.min(i, last.length - 1)].w) ? sets : null;
}

const today = (state: State, ex: Exercise) => easier(state, ex) ?? suggest(ex, lastEntry(state, ex.id));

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
  if (!sets) return today(state, ex);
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
  const fresh = today(state, ex);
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

/** A backup is due after this many workouts without one. */
export const BACKUP_AFTER = 5;
/** Workouts carry the time of their first set. One that is still running is not complete in the file, so it does not count yet. */
export const backupTime = ({ active }: State, now = Date.now()) => (active && doneCount(active) ? Math.min(active.date - 1, now) : now);
export const notBackedUp = (state: State) => state.sessions.filter((s) => s.date > (state.backup ?? 0)).length;
/** What the backup file does not have yet, in words. */
export function missingInBackup(state: State): string {
  const open = notBackedUp(state);
  const fresh = (list: { date: number }[] = []) => list.filter((x) => x.date > (state.backup ?? 0)).length;
  const weights = fresh(state.weights), meals = fresh(state.meals);
  if (open) return notBackedUpText(open);
  if (weights) return weights === 1 ? "1 Gewicht ist noch nicht gesichert." : `${weights} Gewichte sind noch nicht gesichert.`;
  if (meals) return meals === 1 ? "1 Protein-Eintrag ist noch nicht gesichert." : `${meals} Protein-Einträge sind noch nicht gesichert.`;
  return "Alles ist gesichert.";
}
export const notBackedUpText = (n: number) => (n === 1 ? "1 Training ist noch nicht gesichert." : `${n} Trainings sind noch nicht gesichert.`);

/** The weight someone could probably lift once (Epley: weight × (1 + repetitions / 30)). So more repetitions count as progress too. */
export const oneRep = ({ w, r }: SetEntry) => Math.round((r > 1 ? w * (1 + r / 30) : w * r) * 10) / 10;

/** set: the best set of that workout, value comes from it */
export interface Point { date: number; value: number; set: SetEntry }
export interface Curve { unit: "kg" | "Mal" | "Sekunden"; kind: Kind; estimated: boolean; points: Point[] }
/**
 * Best set per workout: estimated strength, or most repetitions (seconds) when no weight was used.
 * Extra weight on top of the own body stays as it is: the app does not know the weight of the body.
 */
export function progress(state: State, exId: string): Curve {
  const found = state.sessions.flatMap((s) => {
    const entry = s.entries.find((e) => e.exId === exId);
    return entry ? [{ date: s.date, entry }] : [];
  });
  const kind = kindOf(found.at(-1)?.entry ?? {});
  const weighted = found.some((f) => f.entry.sets.some((s) => s.w > 0));
  const estimated = weighted && kind.load !== "extra" && !kind.seconds;
  const value = (s: SetEntry) => (estimated ? oneRep(s) : weighted ? s.w : s.r);
  const best = (sets: SetEntry[]) => sets.reduce((a, b) => (value(b) > value(a) || (value(b) === value(a) && b.r > a.r) ? b : a));
  return {
    unit: weighted ? "kg" : kind.seconds ? "Sekunden" : "Mal",
    kind,
    estimated,
    points: found.map((f) => { const set = best(f.entry.sets); return { date: f.date, value: value(set), set }; }),
  };
}

export const fmt = (n: number) => n.toLocaleString("de-DE", { maximumFractionDigits: 2 });
// Fixed spaces keep a number and its unit on one line.
export const repsText = (r: number | string, kind: Kind = {}) => `${r}\u00a0${kind.seconds ? "Sekunden" : "Mal"}`;
/** "60 kg", "2 × 10 kg" or "5 kg extra" */
export const weightText = (w: number | string, kind: Kind = {}) =>
  `${kind.load === "pair" ? "2\u00a0×\u00a0" : ""}${typeof w === "number" ? fmt(w) : w}\u00a0kg${kind.load === "extra" ? "\u00a0extra" : ""}`;
export const setText = (s: SetEntry, kind: Kind = {}) =>
  kind.bodyweight || s.w === 0 ? repsText(s.r, kind) : `${weightText(s.w, kind)}, ${repsText(s.r, kind)}`;
/** Sets that were done: "9, 8, 8 Mal mit 60 kg" */
export function setsText(sets: SetEntry[], kind: Kind = {}): string {
  const groups: { w: number; reps: number[] }[] = [];
  for (const { w, r } of sets) {
    const group = groups.at(-1);
    if (group?.w === w) group.reps.push(r);
    else groups.push({ w, reps: [r] });
  }
  return groups
    .map(({ w, reps }) => `${repsText(reps.join(", "), kind)}${w === 0 ? "" : ` mit ${weightText(w, kind)}`}`)
    .join("; ");
}
/** Sets to do: "4 Sätze, je 8 Mal mit 30 kg" */
export function planText(sets: SetEntry[], kind: Kind = {}): string {
  const range = (values: number[]) => {
    const low = Math.min(...values), high = Math.max(...values);
    return low === high ? fmt(low) : `${fmt(low)} bis ${fmt(high)}`;
  };
  const weights = kind.bodyweight ? [] : sets.map((s) => s.w).filter((w) => w > 0);
  return `${sets.length} ${sets.length === 1 ? "Satz, " : "Sätze, je "}${repsText(range(sets.map((s) => s.r)), kind)}${weights.length ? ` mit ${weightText(range(weights), kind)}` : ""}`;
}
/** "62,5" or "62.5" → 62.5; anything else → null */
export function parseNumber(text: string): number | null {
  const t = text.trim().replace(",", ".");
  return /^\d{1,4}(\.\d{0,2})?$/.test(t) ? Number(t) : null;
}
