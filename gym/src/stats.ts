// Numbers about the past: weeks, muscles, body weight and protein. Without any screen.
import type { Entry, Meal, State } from "./training";

export const dayMonth = (t: number) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long" });
export const fullDate = (t: number) => new Date(t).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });

/** Kilograms moved: weight × repetitions. Two dumbbells count twice. The own body is not included, holding for seconds is not moving. */
export const moved = (e: Entry) =>
  e.bodyweight || e.seconds ? 0 : e.sets.reduce((sum, s) => sum + s.w * s.r, 0) * (e.load === "pair" ? 2 : 1);

export interface Sum { kg: number; sets: number; days: number }
/** days = days with a workout, so two on one day count once */
export function total(sessions: State["sessions"]): Sum {
  const entries = sessions.flatMap((s) => s.entries);
  return {
    kg: Math.round(entries.reduce((sum, e) => sum + moved(e), 0)),
    sets: entries.reduce((sum, e) => sum + e.sets.length, 0),
    days: new Set(sessions.map((s) => new Date(s.date).toDateString())).size,
  };
}

/** The last weeks, oldest first, each from Monday on. Counted in calendar days, because a week with a clock change is not 168 hours long. */
export function weeks(state: State, now: number, count = 8): (Sum & { start: number })[] {
  const d = new Date(now);
  const monday = (back: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7) - 7 * back).getTime();
  return Array.from({ length: count }, (_, i) => {
    const start = monday(count - 1 - i), end = monday(count - 2 - i);
    return { start, ...total(state.sessions.filter((s) => s.date >= start && s.date < end)) };
  });
}

/** The muscle an exercise of the start plan is for. */
const MUSCLE: Record<string, string> = {
  bankdruecken: "Brust", butterfly: "Brust", "bankdruecken-schraeg": "Brust", dips: "Brust",
  "schraeg-curls": "Bizeps", "hammer-curls": "Bizeps", "scott-curls": "Bizeps",
  "trizeps-druecken": "Trizeps", "trizeps-ueber-kopf": "Trizeps", "unterarm-curls": "Unterarme",
};
export const muscleOf = (exId: string): string => MUSCLE[exId] ?? "Andere";

/** Sets per muscle in the last 4 weeks, most first, "Andere" last. Empty when no muscle is known. */
export function muscles(state: State, now: number): { name: string; sets: number }[] {
  const found = new Map<string, number>();
  for (const s of state.sessions) {
    if (s.date <= now - 28 * 86_400_000) continue;
    for (const e of s.entries) found.set(muscleOf(e.exId), (found.get(muscleOf(e.exId)) ?? 0) + e.sets.length);
  }
  const list = [...found].map(([name, sets]) => ({ name, sets }));
  if (!list.some((m) => m.name !== "Andere")) return [];
  return list.sort((a, b) => Number(a.name === "Andere") - Number(b.name === "Andere") || b.sets - a.sets);
}

export const WEIGHT_MIN = 30, WEIGHT_MAX = 300;
/** One weight per day: a second one on the same day replaces the first. */
export function addWeight(state: State, kg: number, now: number): State {
  const day = new Date(now).toDateString();
  const others = (state.weights ?? []).filter((w) => new Date(w.date).toDateString() !== day);
  return { ...state, weights: [...others, { date: now, kg }].sort((a, b) => a.date - b.date) };
}
export const removeWeight = (state: State, date: number): State => ({ ...state, weights: (state.weights ?? []).filter((w) => w.date !== date) });

export const addMeal = (state: State, meal: Meal): State => ({ ...state, meals: [...(state.meals ?? []), meal].sort((a, b) => a.date - b.date) });
export const removeMeal = (state: State, date: number): State => ({ ...state, meals: (state.meals ?? []).filter((m) => m.date !== date) });
/** Midnight, some calendar days before now. */
const midnight = (now: number, back: number) => { const d = new Date(now); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back).getTime(); };
/** Protein of the last days, oldest first. The last one is today. */
export const proteinDays = (state: State, now: number, count = 7): { start: number; g: number }[] =>
  Array.from({ length: count }, (_, i) => {
    const start = midnight(now, count - 1 - i), end = midnight(now, count - 2 - i);
    return { start, g: Math.round((state.meals ?? []).reduce((sum, m) => (m.date >= start && m.date < end ? sum + m.g : sum), 0) * 100) / 100 };
  });
/** "Heute", "Gestern" or the weekday. */
export const dayName = (t: number, now: number) =>
  t >= midnight(now, 0) ? "Heute" : t >= midnight(now, 1) ? "Gestern" : new Date(t).toLocaleDateString("de-DE", { weekday: "long" });

const MEALS = 4;
const to5 = (g: number) => Math.round(g / 5) * 5;
/** Protein per day for building muscle: 1.6 to 2 g per kg of body weight (sources: README). Rounded to 5 g, it is only a guide. */
export function protein(kg: number) {
  const from = to5(kg * 1.6), to = to5(kg * 2);
  return { from, to, meals: MEALS, mealFrom: to5(from / MEALS), mealTo: to5(to / MEALS) };
}
