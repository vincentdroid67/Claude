import { describe, expect, it } from "vitest";
import { addStartPlan, changeSet, currentDay, doneCount, emptyState, finish, isForgotten, newExercise, openSets, parseNumber, progress, removeDay, setKind, setsText, setText, startPlan, suggest, weightMissing, type Day, type State } from "../src/training";
import { KEY, load, parseState, save } from "../src/store";

const ex = newExercise("Bank", { sets: 3, repMin: 8, repMax: 10, startWeight: 60 });
const sets = (w: number, ...reps: number[]) => reps.map((r) => ({ w, r }));
const plain = (x: ReturnType<typeof suggest>) => x.map((s) => [s.w, s.r]);
const oldSample = (): Day[] => [
  { id: "a", name: "Ganzkörper A", exercises: ["Kniebeuge", "Bankdrücken", "Rudern"].map((n) => newExercise(n)) },
  { id: "b", name: "Ganzkörper B", exercises: [newExercise("Beinpresse", { startWeight: 40, step: 5 }), newExercise("Schulterdrücken"), newExercise("Latzug")] },
];
const start = (): State => ({ ...emptyState(), days: oldSample(), planned: true });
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
  it("without weight only repetitions grow", () =>
    expect(plain(suggest({ ...ex, bodyweight: true }, { sets: sets(0, 10, 10, 10) }))[0]).toEqual([0, 11]));
  it("a hold gets 5 seconds longer", () =>
    expect(plain(suggest({ ...ex, bodyweight: true, seconds: true }, { sets: sets(0, 40, 40, 35), seconds: true, bodyweight: true }))).toEqual([[0, 45], [0, 45], [0, 40]]));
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

describe("start plan", () => {
  const text = (d: Day) => d.exercises.map((e) => `${e.name} ${e.sets}x${e.repMin}`);
  it("is the plan for two days a week", () => {
    const [one, two] = startPlan();
    expect(text(one)).toEqual(["Bankdrücken 4x8", "Klimmzüge 4x8", "Schulterdrücken 3x10", "Bizeps-Curls 3x12", "Trizeps-Drücken 3x12", "Plank 3x40"]);
    expect(text(two)).toEqual(["Kniebeuge 4x8", "Kreuzheben 3x6", "Rudern 4x10", "Ausfallschritte 3x10", "Hammer-Curls 3x12", "Face Pulls 3x15"]);
    const first = (d: Day) => d.exercises.map((e) => clean(setText(suggest(e, null)[0], e)));
    expect(first(one)).toEqual(["30 kg, 8 Wdh.", "+5 kg, 8 Wdh.", "2 × 10 kg, 10 Wdh.", "2 × 12 kg, 12 Wdh.", "12 Wdh.", "40 Sek."]);
    expect(first(two)).toEqual(["40 kg, 8 Wdh.", "50 kg, 6 Wdh.", "30 kg, 10 Wdh.", "2 × 10 kg, 10 Wdh.", "12 Wdh.", "15 Wdh."]);
  });
  it("is there at the first start, and stays away once deleted", () => {
    const s = addStartPlan(emptyState());
    expect(currentDay(s)?.name).toBe("Tag 1");
    expect(addStartPlan({ ...s, days: [] }).days).toEqual([]);
  });
  it("replaces only the unchanged old sample days and keeps the history", () => {
    const old = finish(changeSet({ ...start(), planned: undefined }, oldSample()[0], start().days[0].exercises[0], 0, { done: true }));
    const own = { id: "x", name: "Beine", exercises: [] };
    const changed = { ...old.days[1], exercises: old.days[1].exercises.map((e, i) => (i ? e : { ...e, sets: 5 })) };
    const s = addStartPlan({ ...old, days: [old.days[0], changed, own] });
    expect(s.days.map((d) => d.name)).toEqual(["Tag 1", "Tag 2", "Ganzkörper B", "Beine"]);
    expect(s.sessions).toEqual(old.sessions);
    expect(old.sessions).toHaveLength(1);
  });
  it("goes on with the weights of the sample plan, unless they were lighter than the new plan", () => {
    const lifted = (w: number) => {
      const s: State = { ...start(), planned: undefined };
      return addStartPlan(finish(changeSet(s, s.days[0], s.days[0].exercises[1], 0, { w, done: true })));
    };
    const bench = startPlan()[0].exercises[0];
    expect(plain(openSets(lifted(60), bench))[0]).toEqual([60, 8]);
    expect(lifted(60).sessions[0].entries[0]).toMatchObject({ exId: "bankdruecken", name: "Bankdrücken", sets: sets(60, 8) });
    expect(plain(openSets(lifted(20), bench))[0]).toEqual([30, 8]);
    expect(lifted(20).sessions).toHaveLength(1);
  });
  it("leaves days alone that were changed to training without weight", () => {
    const [a, b] = oldSample();
    const changed = { ...a, exercises: a.exercises.map((e) => ({ ...e, bodyweight: true })) };
    expect(addStartPlan({ ...emptyState(), days: [changed, b] }).days.map((d) => d.name)).toEqual(["Tag 1", "Tag 2", "Ganzkörper A"]);
  });
  it("does not end a running workout", () => {
    let s: State = { ...start(), planned: undefined };
    s = addStartPlan(changeSet(s, s.days[0], s.days[0].exercises[0], 0, { done: true }));
    expect(doneCount(s.active)).toBe(1);
    expect(currentDay(s)?.name).toBe("Ganzkörper A");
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
    expect(progress({ ...emptyState(), sessions: [session(1, 60, 8), session(2, 65, 8)] }, "x")).toEqual({ unit: "kg", kind: {}, points: [{ date: 1, value: 60 }, { date: 2, value: 65 }] });
    expect(progress({ ...emptyState(), sessions: [session(1, 0, 8)] }, "x")).toEqual({ unit: "Wdh.", kind: {}, points: [{ date: 1, value: 8 }] });
  });
  it("remembers the kind when the exercise is deleted during the workout, and a correction counts for all sets", () => {
    let s = addStartPlan(emptyState());
    const [day] = s.days;
    for (const i of [2, 3, 5]) s = changeSet(s, day, day.exercises[i], 0, { done: true });
    s = setKind(s, "schulterdruecken", { load: undefined });
    s = finish({ ...s, days: [{ ...day, exercises: [] }] });
    expect(s.sessions[0].entries.map((e) => clean(setsText(e.sets, e)))).toEqual(["10 kg mit 10 Wdh.", "2 × 12 kg mit 12 Wdh.", "40 Sek."]);
  });
  it("remembers dumbbells, extra weight and seconds in the history", () => {
    let s = addStartPlan(emptyState());
    const [day] = s.days;
    for (const e of day.exercises) s = changeSet(s, day, e, 0, { done: true });
    s = finish(s);
    expect(s.sessions[0].entries.map((e) => clean(setsText(e.sets, e)))).toEqual(
      ["30 kg mit 8 Wdh.", "+5 kg mit 8 Wdh.", "2 × 10 kg mit 10 Wdh.", "2 × 12 kg mit 12 Wdh.", "12 Wdh.", "40 Sek."]);
    expect(progress(s, "plank")).toMatchObject({ unit: "Sek.", points: [{ value: 40 }] });
    expect(progress(s, "schulterdruecken").kind).toEqual({ load: "pair" });
    expect(parseState(JSON.stringify(s))).toEqual(s);
  });
});

describe("text", () => {
  it("reads and writes German numbers", () => {
    expect(["62,5", "62.5", "60", "", "-3", "abc"].map(parseNumber)).toEqual([62.5, 62.5, 60, null, null, null]);
    expect(clean(setText({ w: 62.5, r: 9 }))).toBe("62,5 kg, 9 Wdh.");
    expect(clean(setText({ w: 0, r: 9 }))).toBe("9 Wdh.");
  });
});

describe("setsText", () => {
  it("names the weight once and groups by weight", () => {
    const text = (...s: [number, number][]) => clean(setsText(s.map(([w, r]) => ({ w, r }))));
    expect(text([62.5, 9], [62.5, 8], [62.5, 8])).toBe("62,5 kg mit 9, 8, 8 Wdh.");
    expect(text([80, 8], [75, 8], [75, 7])).toBe("80 kg mit 8 Wdh.; 75 kg mit 8, 7 Wdh.");
    expect(text([0, 9], [0, 8])).toBe("9, 8 Wdh.");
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
