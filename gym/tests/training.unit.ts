import { describe, expect, it } from "vitest";
import { addStartPlan, backupTime, changeSet, currentDay, doneCount, easier, emptyState, finish, isForgotten, newExercise, notBackedUp, oneRep, openSets, parseNumber, progress, removeDay, setKind, planText, setsText, setText, startPlan, suggest, weightMissing, type Day, type Exercise, type Kind, type State } from "../src/training";
import { KEY, load, parseState, save } from "../src/store";

const ex = newExercise("Bank", { sets: 3, repMin: 8, repMax: 10, startWeight: 60 });
const sets = (w: number, ...reps: number[]) => reps.map((r) => ({ w, r }));
const plain = (x: ReturnType<typeof suggest>) => x.map((s) => [s.w, s.r]);
const oldSample = (): Day[] => [
  { id: "a", name: "Ganzkörper A", exercises: ["Kniebeuge", "Bankdrücken", "Rudern"].map((n) => newExercise(n)) },
  { id: "b", name: "Ganzkörper B", exercises: [newExercise("Beinpresse", { startWeight: 40, step: 5 }), newExercise("Schulterdrücken"), newExercise("Latzug")] },
];
const start = (): State => ({ ...emptyState(), days: oldSample().map((d, i) => ({ ...d, name: `Eigener Tag ${i + 1}` })), plan: "brust-arme" });
/** one day with every kind of weight */
const kinds = (): State => ({ ...start(), days: [{ id: "d", name: "Alle Arten", exercises: [
  newExercise("Kreuzheben", { id: "stange", startWeight: 50 }),
  newExercise("Klimmzüge", { id: "extra", startWeight: 5, load: "extra" }),
  newExercise("Hammer-Curls", { id: "hanteln", startWeight: 12, load: "pair" }),
  newExercise("Kabel", { id: "kabel", startWeight: 0 }),
  newExercise("Plank", { id: "plank", repMin: 20, repMax: 40, bodyweight: true, seconds: true }),
] }] });
const before = (): State => ({ ...emptyState(), days: oldSample() });
const clean = (t: string) => t.replace(/\u00a0/g, " ");

describe("suggest", () => {
  it("starts with the start weight", () => expect(plain(suggest(ex, null))).toEqual([[60, 8], [60, 8], [60, 8]]));
  it("adds one repetition, never above the maximum", () =>
    expect(plain(suggest(ex, { sets: sets(60, 10, 9, 8) }))).toEqual([[60, 10], [60, 10], [60, 9]]));
  it("adds weight once all sets reached the maximum", () =>
    expect(plain(suggest(ex, { sets: sets(60, 10, 10, 11) }))).toEqual([[62.5, 8], [62.5, 8], [62.5, 8]]));
  it("does not add weight when a set was skipped", () =>
    expect(plain(suggest(ex, { sets: sets(60, 10, 10) }))[0]).toEqual([60, 10]));
  it("begins with the start weight after training without weight", () =>
    expect(plain(suggest(ex, { sets: sets(0, 10, 10, 10), bodyweight: true }))[0]).toEqual([60, 8]));
  it("respects 0 kg that was chosen on purpose", () =>
    expect(plain(suggest(ex, { sets: sets(0, 8, 8, 8) }))[0]).toEqual([0, 9]));
  it("copes with a maximum below the minimum", () =>
    expect(plain(suggest({ ...ex, repMax: 1 }, { sets: sets(60, 7, 7, 7) }))[0]).toEqual([60, 8]));
  it("without weight only repetitions grow, up to the maximum", () =>
    expect(plain(suggest({ ...ex, bodyweight: true }, { sets: sets(0, 9, 10, 14) }))).toEqual([[0, 10], [0, 10], [0, 14]]));
  it("a hold gets 5 seconds longer", () =>
    expect(plain(suggest({ ...ex, bodyweight: true, seconds: true, repMax: 60 }, { sets: sets(0, 40, 40, 35), seconds: true, bodyweight: true }))).toEqual([[0, 45], [0, 45], [0, 40]]));
  it("starts again when the numbers mean something else now", () => {
    expect(plain(suggest({ ...ex, load: "pair", startWeight: 10 }, { sets: sets(60, 8, 8, 8) }))[0]).toEqual([10, 8]);
    expect(plain(suggest({ ...ex, bodyweight: true, seconds: true, repMin: 40 }, { sets: sets(0, 12), bodyweight: true }))[0]).toEqual([0, 40]);
  });
  it("asks for an unknown weight until one is entered", () => {
    const cable = { ...ex, startWeight: 0 };
    expect(weightMissing(cable, suggest(cable, null)[0])).toBe(true);
    expect(weightMissing(cable, suggest(cable, { sets: sets(0, 10, 10, 10) })[0])).toBe(true);
    expect(plain(suggest(cable, { sets: sets(25, 10, 10, 10) }))[0]).toEqual([27.5, 8]);
    expect(weightMissing({ ...cable, load: "extra" }, { w: 0, r: 8 })).toBe(false);
  });
});

/** one workout per list of sets, oldest first */
const trained = (e: Exercise, list: ReturnType<typeof sets>[], kind: Kind = { load: e.load }): State => ({ ...emptyState(), days: [{ id: "d", name: "D", exercises: [e] }],
  sessions: list.map((s, i) => ({ id: `${i}`, date: i + 1, dayId: "d", dayName: "D", entries: [{ exId: e.id, name: e.name, ...kind, sets: s }] })) });

describe("stuck", () => {
  const same = (w: number, n = 4) => Array.from({ length: n }, () => sets(w, 9, 9, 8));
  const next = (e: Exercise, list: ReturnType<typeof sets>[], kind?: Kind) => plain(openSets(trained(e, list, kind), e));
  it("takes off about a tenth after three workouts without progress, same repetitions", () => {
    expect(next(ex, same(60))).toEqual([[55, 9], [55, 9], [55, 8]]);
    expect(next(ex, [sets(60, 9, 9, 8), sets(60, 9, 8, 8), sets(60, 9, 9, 8), sets(60, 8, 7, 7)])).toEqual([[55, 8], [55, 8], [55, 8]]);
    expect(next(ex, [...same(50, 2), ...same(60)])[0]).toEqual([55, 9]);
  });
  it("not earlier, and not when anything got better", () => {
    expect(next(ex, same(60, 3))[0]).toEqual([60, 10]);
    expect(next(ex, [...same(60, 3), sets(60, 9, 9, 9)])[0]).toEqual([60, 10]);
    expect(next(ex, [sets(57.5, 10, 10, 10), ...same(60, 3)])[0]).toEqual([60, 10]);
    expect(easier(trained(ex, Array.from({ length: 4 }, () => sets(60, 10, 10, 10))), ex)).toBeNull();
  });
  it("not after workouts that were cut short", () =>
    expect(next(ex, [sets(60, 9, 9, 8), sets(60, 9), sets(60, 9), sets(60, 9)])[0]).toEqual([60, 10]));
  it("never while the curve goes up", () => {
    const list = [sets(60, 8, 8, 8), ...Array.from({ length: 3 }, () => sets(60, 10, 7, 7))];
    expect(progress(trained(ex, list), ex.id).points.map((p) => p.value)).toEqual([76, 80, 80, 80]);
    expect(next(ex, list)).toEqual([[60, 10], [60, 8], [60, 8]]);
  });
  it("sees more repetitions in sets without extra weight", () => {
    const dips = { ...ex, load: "extra" as const };
    const mixed = (r: number) => [...sets(5, 8), ...sets(0, r, r)];
    expect(next(dips, [mixed(6), mixed(6), mixed(6), mixed(7)])[0]).toEqual([5, 9]);
    expect(next(dips, [mixed(6), mixed(6), mixed(6), mixed(6)])).toEqual([[2.5, 8], [0, 8], [0, 8]]);
  });
  it("happens once, then it goes up again", () => {
    expect(next(ex, [...same(60), sets(55, 9, 9, 8)])).toEqual([[55, 10], [55, 10], [55, 9]]);
    expect(next(ex, [...same(60), sets(55, 9, 9, 8), sets(55, 10, 10, 10)])[0]).toEqual([57.5, 8]);
  });
  it("takes off at least one step, but never everything", () => {
    const curls = { ...ex, load: "pair" as const, step: 2 };
    expect(next(curls, same(10))[0]).toEqual([8, 9]);
    expect(next(curls, same(2))[0]).toEqual([2, 10]);
    const dips = { ...ex, load: "extra" as const };
    expect(next(dips, same(2.5))[0]).toEqual([0, 9]);
    expect(next(dips, same(0))[0]).toEqual([0, 10]);
  });
  it("leaves training without weight and other kinds of weight alone", () => {
    expect(easier(trained({ ...ex, bodyweight: true }, same(0), { bodyweight: true }), { ...ex, bodyweight: true })).toBeNull();
    expect(easier(trained(ex, same(60), { load: "pair" }), ex)).toBeNull();
    expect(easier(trained({ ...ex, step: 0 }, same(60)), { ...ex, step: 0 })).toBeNull();
  });
});

describe("curve", () => {
  it("sees more repetitions as progress", () => {
    const s = trained(ex, [sets(30, 6), sets(30, 7), sets(30, 8), sets(32.5, 6)]);
    expect(progress(s, ex.id).points.map((p) => p.value)).toEqual([36, 37, 38, 39]);
    expect([oneRep({ w: 60, r: 1 }), oneRep({ w: 60, r: 0 }), oneRep({ w: 10, r: 11 })]).toEqual([60, 0, 13.7]);
  });
  it("takes the best set, not the heaviest", () =>
    expect(progress(trained(ex, [[...sets(60, 1), ...sets(50, 10)]]), ex.id).points[0]).toEqual({ date: 1, value: 66.7, set: { w: 50, r: 10 } }));
  it("does not calculate with extra weight, but shows the most repetitions", () => {
    const dips = { ...ex, load: "extra" as const };
    expect(progress(trained(dips, [sets(5, 6, 8, 7)]), ex.id)).toMatchObject({ estimated: false, points: [{ value: 5, set: { w: 5, r: 8 } }] });
  });
});

describe("backup", () => {
  it("counts the workouts since the last one", () => {
    const s = trained(ex, [1, 2, 3, 4, 5].map(() => sets(60, 8)));
    expect(notBackedUp(s)).toBe(5);
    expect(notBackedUp({ ...s, backup: 3 })).toBe(2);
    expect(parseState(JSON.stringify({ ...s, backup: 3 })).backup).toBe(3);
    expect(() => parseState(JSON.stringify({ ...s, backup: "gestern" }))).toThrow();
  });
  it("in the middle of a workout: this workout still has to be saved later", () => {
    let s = trained(ex, [sets(60, 8)]);
    s = changeSet(s, s.days[0], ex, 0, { done: true }, 1000);
    s = { ...s, backup: backupTime(s, 2000) };
    s = finish(changeSet(s, s.days[0], ex, 1, { done: true }, 3000));
    expect(notBackedUp(s)).toBe(1);
    expect(notBackedUp({ ...s, backup: backupTime(s, 4000) })).toBe(0);
  });
});

describe("start plan", () => {
  it("has two days that take turns", () => {
    const [one, two] = startPlan();
    const text = (d: Day) => d.exercises.map((e) => `${e.name}: ${clean(planText(suggest(e, null), e))}`);
    expect(text(one)).toEqual(["Bankdrücken: 4 Sätze, je 6 Mal mit 30 kg", "Butterfly: 3 Sätze, je 10 Mal", "Schräg-Curls: 4 Sätze, je 10 Mal mit 2 × 10 kg",
      "Hammer-Curls: 3 Sätze, je 10 Mal mit 2 × 12 kg", "Trizeps-Drücken: 4 Sätze, je 10 Mal"]);
    expect(text(two)).toEqual(["Bankdrücken schräg: 4 Sätze, je 8 Mal", "Dips: 3 Sätze, je 6 Mal", "Trizeps über Kopf: 4 Sätze, je 10 Mal",
      "Scott-Curls: 4 Sätze, je 10 Mal", "Unterarm-Curls: 3 Sätze, je 12 Mal"]);
    let s = addStartPlan(emptyState());
    const names = [1, 2, 3].map(() => {
      const day = currentDay(s)!;
      s = finish(changeSet(s, day, day.exercises[0], 0, { done: true }));
      return day.name;
    });
    expect(names).toEqual(["Brust & Bizeps", "Brust & Trizeps", "Brust & Bizeps"]);
  });
  it("is there at the first start, and stays away once deleted", () => {
    const s = addStartPlan(emptyState());
    expect(s.days).toHaveLength(2);
    expect(addStartPlan({ ...s, days: [] }).days).toEqual([]);
  });
  it("replaces all earlier days once, keeps the history and saves ticked sets", () => {
    const old = before();
    const trained = finish(changeSet(old, old.days[0], old.days[0].exercises[0], 0, { done: true }));
    const running = changeSet(trained, trained.days[1], trained.days[1].exercises[0], 0, { done: true });
    const s = addStartPlan(running);
    expect(s.days.map((d) => d.name)).toEqual(["Brust & Bizeps", "Brust & Trizeps"]);
    expect(currentDay(s)?.name).toBe("Brust & Bizeps");
    expect(s.active).toBeNull();
    expect(s.sessions.map((x) => x.entries[0].sets)).toEqual([sets(20, 8), sets(40, 8)]);
    expect(s.sessions[0]).toEqual(trained.sessions[0]);
    expect(addStartPlan(s)).toBe(s);
  });
  it("goes on with earlier weights, unless they were lighter than the new plan", () => {
    const lifted = (w: number) => {
      const s = before();
      return addStartPlan(finish(changeSet(s, s.days[0], s.days[0].exercises[1], 0, { w, done: true })));
    };
    const bench = startPlan()[0].exercises[0];
    expect(plain(openSets(lifted(60), bench))[0]).toEqual([60, 8]);
    expect(lifted(60).sessions[0].entries[0]).toMatchObject({ exId: "bankdruecken", name: "Bankdrücken", sets: sets(60, 8) });
    expect(plain(openSets(lifted(20), bench))[0]).toEqual([30, 6]);
    expect(lifted(20).sessions).toHaveLength(1);
  });
  it("replaces the plan before this one and goes on with its weights", () => {
    const old = { ...emptyState(), plan: "k1-nogi", days: [{ id: "nogi", name: "NoGi & Arme", exercises: [newExercise("Hammer-Curls", { id: "hammer-curls", load: "pair" })] }],
      sessions: [{ id: "s", date: 1, dayId: "nogi", dayName: "NoGi & Arme", entries: [{ exId: "hammer-curls", name: "Hammer-Curls", load: "pair" as const, sets: sets(14, 12, 12, 12, 12) }] }] };
    const s = addStartPlan(old);
    expect(s.days.map((d) => d.name)).toEqual(["Brust & Bizeps", "Brust & Trizeps"]);
    expect(currentDay(s)?.name).toBe("Brust & Bizeps");
    expect(plain(openSets(s, s.days[0].exercises[3]))).toEqual([[16, 10], [16, 10], [16, 10]]);
    expect(s.sessions).toEqual(old.sessions);
  });
  it("dips start without extra weight, and get some once all sets are full", () => {
    const dips = startPlan()[1].exercises[1];
    expect(weightMissing(dips, { w: 0, r: 6 })).toBe(false);
    expect(plain(suggest(dips, { load: "extra", sets: sets(0, 10, 10, 10) }))[0]).toEqual([2.5, 6]);
  });
});

describe("workout", () => {
  it("saves only ticked sets, then moves on to the next day", () => {
    let s = start();
    const [a, b] = s.days;
    s = changeSet(s, a, a.exercises[0], 0, { done: true }, 1000);
    s = changeSet(s, a, a.exercises[1], 0, { w: 50 });
    expect(doneCount(s.active)).toBe(1);
    expect(currentDay(s)).toBe(a);
    s = finish(s);
    expect(s.active).toBeNull();
    expect(s.sessions[0]).toMatchObject({ date: 1000, dayName: a.name, entries: [{ name: "Kniebeuge", sets: [{ w: 20, r: 8 }] }] });
    expect(currentDay(s)).toBe(b);
    expect(currentDay({ ...s, sessions: [{ ...s.sessions[0], dayId: b.id }] })).toBe(a);
  });
  it("a new weight goes to later open sets only", () => {
    let s = start();
    const [a] = s.days, e = a.exercises[0];
    s = changeSet(s, a, e, 0, { done: true });
    s = changeSet(s, a, e, 1, { w: 30 });
    expect(openSets(s, e).map((x) => x.w)).toEqual([20, 30, 30]);
  });
  it("takes the date of the first ticked set, not of an earlier edit", () => {
    let s = start();
    const [a] = s.days, e = a.exercises[0];
    s = changeSet(s, a, e, 0, { w: 30 }, 1000);
    s = changeSet(s, a, e, 0, { done: true }, 5000);
    s = changeSet(s, a, e, 1, { done: true }, 9000);
    expect(isForgotten(s.active, 5000 + 3_600_000)).toBe(false);
    expect(isForgotten(s.active, 5000 + 24 * 3_600_000)).toBe(true);
    expect(finish(s).sessions[0].date).toBe(5000);
  });
  it("follows a plan change during the workout, ticked sets stay", () => {
    let s = start();
    const [a] = s.days, e = a.exercises[0];
    s = changeSet(s, a, e, 1, { done: true });
    expect(openSets(s, { ...e, sets: 4 }).map((x) => x.done)).toEqual([false, true, false, false]);
    expect(openSets(s, { ...e, sets: 1 }).map((x) => x.done)).toEqual([false, true]);
  });
  it("switches between with and without weight during the workout", () => {
    let s = start();
    const [a] = s.days, e = a.exercises[0];
    const now = () => openSets(s, s.days[0].exercises[0]).map((x) => x.w);
    s = changeSet(s, a, e, 0, { done: true });
    s = setKind(s, e.id, { bodyweight: true });
    expect(now()).toEqual([20, 0, 0]);
    s = setKind(s, e.id, { bodyweight: false });
    expect(now()).toEqual([20, 20, 20]);
  });
  it("remembers that an exercise was done without weight", () => {
    let s = setKind(start(), "none", { bodyweight: true });
    const e = s.days[0].exercises[0];
    s = setKind(s, e.id, { bodyweight: true });
    s = finish(changeSet(s, s.days[0], s.days[0].exercises[0], 0, { done: true }));
    expect(s.sessions[0].entries[0]).toMatchObject({ bodyweight: true, sets: [{ w: 0, r: 8 }] });
    s = setKind(s, e.id, { bodyweight: false });
    expect(openSets(s, s.days[0].exercises[0])[0]).toEqual({ w: 20, r: 8, done: false });
    expect(parseState(JSON.stringify(s))).toEqual(s);
  });
  it("does nothing without a ticked set", () => { const s = start(); expect(finish(s)).toBe(s); });
  it("keeps ticked sets when the exercise is deleted from the plan", () => {
    let s = start();
    const [a] = s.days;
    s = changeSet(s, a, a.exercises[0], 0, { done: true });
    s = finish({ ...s, days: [{ ...a, exercises: [] }] });
    expect(s.sessions[0].entries).toHaveLength(1);
  });
  it("saves ticked sets before their day is deleted", () => {
    let s = start();
    const [a, b] = s.days;
    s = removeDay(changeSet(s, a, a.exercises[0], 0, { done: true }), a.id);
    expect(s.sessions).toHaveLength(1);
    expect(s.active).toBeNull();
    expect(s.days).toEqual([b]);
  });
  it("shows the best set per workout", () => {
    const session = (date: number, w: number, r: number) => ({ id: `${date}`, date, dayId: "d", dayName: "D", entries: [{ exId: "x", name: "X", sets: [{ w, r }, { w: w / 2, r: 1 }] }] });
    expect(progress({ ...emptyState(), sessions: [session(1, 60, 8), session(2, 65, 8)] }, "x")).toEqual({ unit: "kg", kind: {}, estimated: true, points: [{ date: 1, value: 76, set: { w: 60, r: 8 } }, { date: 2, value: 82.3, set: { w: 65, r: 8 } }] });
    expect(progress({ ...emptyState(), sessions: [session(1, 0, 8)] }, "x")).toEqual({ unit: "Mal", kind: {}, estimated: false, points: [{ date: 1, value: 8, set: { w: 0, r: 8 } }] });
  });
  it("remembers the kind when the exercise is deleted during the workout, and a correction counts for all sets", () => {
    let s = kinds();
    const [day] = s.days;
    for (const i of [1, 2, 4]) s = changeSet(s, day, day.exercises[i], 0, { done: true });
    s = setKind(s, "extra", { load: undefined });
    s = finish({ ...s, days: [{ ...day, exercises: [] }] });
    expect(s.sessions[0].entries.map((e) => clean(setsText(e.sets, e)))).toEqual(["8 Mal mit 5 kg", "8 Mal mit 2 × 12 kg", "20 Sekunden"]);
  });
  it("remembers dumbbells, extra weight and seconds in the history", () => {
    let s = kinds();
    for (const e of s.days[0].exercises) s = changeSet(s, s.days[0], e, 0, { done: true });
    s = finish(s);
    expect(s.sessions[0].entries.map((e) => clean(setsText(e.sets, e)))).toEqual(["8 Mal mit 50 kg", "8 Mal mit 5 kg extra", "8 Mal mit 2 × 12 kg", "8 Mal", "20 Sekunden"]);
    expect(progress(s, "plank")).toMatchObject({ unit: "Sekunden", points: [{ value: 20 }] });
    expect(progress(s, "hanteln").kind).toEqual({ load: "pair" });
    expect(parseState(JSON.stringify(s))).toEqual(s);
  });
});

describe("text", () => {
  it("reads and writes German numbers", () => {
    expect(["62,5", "62.5", "60", "", "-3", "abc"].map(parseNumber)).toEqual([62.5, 62.5, 60, null, null, null]);
    expect(clean(setText({ w: 62.5, r: 9 }))).toBe("62,5 kg, 9 Mal");
    expect(clean(setText({ w: 0, r: 9 }))).toBe("9 Mal");
  });
});

describe("setsText", () => {
  it("names the weight once and groups by weight", () => {
    const text = (...s: [number, number][]) => clean(setsText(s.map(([w, r]) => ({ w, r }))));
    expect(text([62.5, 9], [62.5, 8], [62.5, 8])).toBe("9, 8, 8 Mal mit 62,5 kg");
    expect(text([80, 8], [75, 8], [75, 7])).toBe("8 Mal mit 80 kg; 8, 7 Mal mit 75 kg");
    expect(text([0, 9], [0, 8])).toBe("9, 8 Mal");
  });
});

describe("planText", () => {
  it("says in one short sentence what to do", () => {
    const text = (s: ReturnType<typeof sets>, kind = {}) => clean(planText(s, kind));
    expect(text(sets(30, 8, 8, 8, 8))).toBe("4 Sätze, je 8 Mal mit 30 kg");
    expect(text([...sets(62.5, 9), ...sets(60, 8)])).toBe("2 Sätze, je 8 bis 9 Mal mit 60 bis 62,5 kg");
    expect(text(sets(10, 10), { load: "pair" })).toBe("1 Satz, 10 Mal mit 2 × 10 kg");
    expect(text(sets(5, 8, 8), { load: "extra" })).toBe("2 Sätze, je 8 Mal mit 5 kg extra");
    expect(text(sets(0, 40, 40, 40), { bodyweight: true, seconds: true })).toBe("3 Sätze, je 40 Sekunden");
    expect(text(sets(0, 12, 12))).toBe("2 Sätze, je 12 Mal");
  });
});

describe("store", () => {
  const fake = (full = false) => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { if (full) throw new Error("full"); m.set(k, v); } } as Storage;
  };
  it("loads what it saved, also a running workout", () => {
    const box = fake();
    let s = start();
    s = changeSet(s, s.days[0], s.days[0].exercises[0], 0, { done: true });
    expect(save(box, s)).toBe(true);
    expect(load(box)).toEqual({ state: s, broken: null });
  });
  it("accepts a running workout with and without kinds, but no nonsense", () => {
    const text = (kind: unknown) => JSON.stringify({ ...emptyState(), active: { dayId: "a", date: 1, touched: { x: { name: "X", kind, sets: [{ w: 1, r: 1, done: true }] } } } });
    expect(parseState(text(undefined)).active).not.toBeNull();
    expect(parseState(text({ load: "pair" })).active?.touched.x.kind).toEqual({ load: "pair" });
    expect(() => parseState(text({ load: "drei" }))).toThrow();
    expect(() => parseState(text("pair"))).toThrow();
  });
  it("starts with the plan when nothing is saved", () => expect(load(fake()).state).toEqual(addStartPlan(emptyState())));
  it("hands over unreadable data and leaves it in place", () => {
    const box = fake();
    box.setItem(KEY, "{oops");
    expect(load(box)).toEqual({ state: emptyState(), broken: "{oops" });
    expect(box.getItem(KEY)).toBe("{oops");
  });
  it("reports when saving fails", () => expect(save(fake(true), start())).toBe(false));
  it("refuses files that are not a gym log", () => {
    for (const bad of ["{}", "[]", "null", '{"version":1,"days":[{}],"sessions":[],"active":null}', '{"version":1,"days":[],"sessions":[]}',
      JSON.stringify(start()).replace('"sets":3', '"load":"x","sets":3')])
      expect(() => parseState(bad)).toThrow();
  });
});
