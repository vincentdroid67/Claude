import { describe, expect, it } from "vitest";
import { addMeal, addWeight, dayName, moved, muscleOf, muscles, protein, proteinDays, removeMeal, removeWeight, total, weeks } from "../src/stats";
import { emptyState, missingInBackup, startPlan, type Entry, type State } from "../src/training";
import { parseState } from "../src/store";

process.env.TZ = "Europe/Berlin";
const at = (day: number, month: number, hour = 18, year = 2026) => new Date(year, month - 1, day, hour).getTime();
const entry = (exId: string, w: number, reps: number[], more: Partial<Entry> = {}): Entry => ({ exId, name: exId, sets: reps.map((r) => ({ w, r })), ...more });
const state = (...list: [number, ...Entry[]][]): State => ({ ...emptyState(), sessions: list.map(([date, ...entries], i) => ({ id: `${i}`, date, dayId: "d", dayName: "D", entries })) });

describe("moved weight", () => {
  it("counts weight times repetitions, two dumbbells twice", () => {
    expect(moved(entry("x", 30, [8, 8]))).toBe(480);
    expect(moved(entry("x", 10, [10], { load: "pair" }))).toBe(200);
    expect(moved(entry("x", 5, [6], { load: "extra" }))).toBe(30);
  });
  it("leaves out the own body and holding for seconds", () => {
    expect(moved(entry("x", 0, [12], { bodyweight: true }))).toBe(0);
    expect(moved(entry("x", 20, [40], { seconds: true }))).toBe(0);
  });
  it("sums up, two workouts on one day are one day", () => {
    const s = state([at(1, 12, 9), entry("x", 20, [10, 10])], [at(1, 12, 19), entry("x", 22.5, [5])], [at(3, 12), entry("x", 20, [1])]);
    expect(total(s.sessions)).toEqual({ kg: 533, sets: 4, days: 2 });
  });
});

describe("weeks", () => {
  it("go from Monday to Sunday, empty ones stay", () => {
    // 2026-12-07 is a Monday
    const s = state([at(6, 12, 23), entry("x", 10, [1])], [at(7, 12, 0), entry("x", 10, [2])], [at(13, 12, 23), entry("x", 10, [3])], [at(14, 12, 0), entry("x", 10, [4])]);
    const list = weeks(s, at(16, 12), 4);
    expect(list.map((w) => w.kg)).toEqual([0, 10, 50, 40]);
    expect(list.map((w) => w.days)).toEqual([0, 1, 2, 1]);
    expect(new Date(list[2].start).toDateString()).toBe("Mon Dec 07 2026");
  });
  it("stay right over the clock change and the new year", () => {
    const starts = (now: number) => weeks(emptyState(), now).map((w) => { const d = new Date(w.start); return [d.getDay(), d.getHours()]; });
    for (const now of [at(1, 11, 12), at(4, 4, 12, 2027), at(1, 1, 12, 2027)]) expect(starts(now)).toEqual(Array(8).fill([1, 0]));
    const sunday = at(25, 10, 23); // clocks went back that day
    expect(weeks(state([sunday, entry("x", 10, [1])]), at(27, 10)).map((w) => w.kg).slice(-2)).toEqual([10, 0]);
  });
});

describe("muscles", () => {
  it("knows every exercise of the start plan", () => {
    const sum: Record<string, number> = {};
    for (const e of startPlan().flatMap((d) => d.exercises)) sum[muscleOf(e.id)] = (sum[muscleOf(e.id)] ?? 0) + e.sets;
    expect(sum).toEqual({ Brust: 14, Bizeps: 11, Trizeps: 8, Unterarme: 3 }); // as in the README
  });
  it("counts the last four weeks, most first, unknown ones last", () => {
    const now = at(30, 12);
    const s = state([at(1, 11), entry("dips", 0, [6])], [at(20, 12), entry("dips", 0, [6]), entry("scott-curls", 20, [9, 9]), entry("eigene", 20, [9, 9, 9])]);
    expect(muscles(s, now)).toEqual([{ name: "Bizeps", sets: 2 }, { name: "Brust", sets: 1 }, { name: "Andere", sets: 3 }]);
    expect(muscles(state([at(20, 12), entry("eigene", 20, [9])]), now)).toEqual([]);
  });
});

describe("body weight", () => {
  it("keeps one weight per day, in order", () => {
    let s = addWeight(emptyState(), 72, at(3, 12, 8));
    s = addWeight(s, 73, at(5, 12));
    s = addWeight(s, 72.5, at(5, 12, 20));
    s = addWeight(s, 71, at(1, 12));
    expect(s.weights).toEqual([{ date: at(1, 12), kg: 71 }, { date: at(3, 12, 8), kg: 72 }, { date: at(5, 12, 20), kg: 72.5 }]);
    expect(parseState(JSON.stringify(s))).toEqual(s);
    expect(removeWeight(s, at(3, 12, 8)).weights).toHaveLength(2);
    expect(removeWeight(emptyState(), 1).weights).toEqual([]);
  });
  it("refuses a file with nonsense in it", () => {
    for (const weights of [[{ date: 1 }], [{ date: 1, kg: "viel" }], {}]) expect(() => parseState(JSON.stringify({ ...emptyState(), weights }))).toThrow();
  });
  it("has to be backed up too", () => {
    const s = addWeight(addWeight(emptyState(), 72, at(3, 12)), 73, at(5, 12));
    expect(missingInBackup(s)).toBe("2 Gewichte sind noch nicht gesichert.");
    expect(missingInBackup({ ...s, backup: at(4, 12) })).toBe("1 Gewicht ist noch nicht gesichert.");
    expect(missingInBackup({ ...s, backup: at(6, 12) })).toBe("Alles ist gesichert.");
    expect(missingInBackup({ ...state([at(5, 12), entry("dips", 0, [6])]), weights: s.weights })).toBe("1 Training ist noch nicht gesichert.");
  });
  it("gives a rough amount of protein", () => {
    expect(protein(70)).toEqual({ from: 110, to: 140, meals: 4, mealFrom: 30, mealTo: 35 });
    expect(protein(72.5)).toMatchObject({ from: 115, to: 145 });
  });
});

describe("eaten protein", () => {
  const eat = (...list: [number, number][]) => list.reduce((s, [date, g]) => addMeal(s, { date, g }), emptyState());
  it("adds up per day, from midnight to midnight", () => {
    const s = eat([at(5, 12, 0), 30], [at(5, 12, 23), 12.5], [at(4, 12, 23), 20], [at(28, 11), 99]);
    expect(proteinDays(s, at(5, 12)).map((d) => d.g)).toEqual([0, 0, 0, 0, 0, 20, 42.5]);
    expect(proteinDays(emptyState(), at(5, 12)).map((d) => d.g)).toEqual(Array(7).fill(0));
  });
  it("stays right over the clock change", () => {
    // 25 October 2026 has 25 hours
    const s = eat([at(24, 10, 23), 1], [at(25, 10, 0), 2], [at(25, 10, 23), 4], [at(26, 10, 0), 8]);
    expect(proteinDays(s, at(26, 10), 3).map((d) => d.g)).toEqual([1, 6, 8]);
  });
  it("names the days", () => {
    const now = at(9, 12); // a Wednesday
    expect([at(9, 12, 0), at(8, 12, 23), at(8, 12, 0), at(7, 12, 23)].map((t) => dayName(t, now))).toEqual(["Heute", "Gestern", "Gestern", "Montag"]);
  });
  it("keeps the order, takes one entry back and survives saving", () => {
    const s = { ...addMeal(eat([at(5, 12), 30], [at(3, 12), 10]), { date: at(4, 12), g: 20, name: "1 Proteinriegel" }), bar: 20 };
    expect(s.meals?.map((m) => m.g)).toEqual([10, 20, 30]);
    expect(parseState(JSON.stringify(s))).toEqual(s);
    expect(removeMeal(s, at(4, 12)).meals?.map((m) => m.g)).toEqual([10, 30]);
    expect(removeMeal(emptyState(), 1).meals).toEqual([]);
  });
  it("refuses a file with nonsense in it", () => {
    for (const bad of [{ meals: [{ date: 1 }] }, { meals: [{ date: 1, g: 2, name: 3 }] }, { meals: {} }, { bar: "viel" }]) expect(() => parseState(JSON.stringify({ ...emptyState(), ...bad }))).toThrow();
  });
  it("has to be backed up too", () => {
    const s = eat([at(3, 12), 30], [at(5, 12), 10]);
    expect(missingInBackup(s)).toBe("2 Protein-Einträge sind noch nicht gesichert.");
    expect(missingInBackup({ ...s, backup: at(4, 12) })).toBe("1 Protein-Eintrag ist noch nicht gesichert.");
    expect(missingInBackup({ ...s, backup: at(6, 12) })).toBe("Alles ist gesichert.");
  });
});
