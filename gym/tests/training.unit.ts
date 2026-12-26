import { describe, expect, it } from "vitest";
import { changeSet, currentDay, doneCount, emptyState, finish, isForgotten, newExercise, openSets, parseNumber, progress, removeDay, samplePlan, setBodyweight, setsText, setText, suggest, type State } from "../src/training";
import { KEY, load, parseState, save } from "../src/store";

const ex = newExercise("Bank", { sets: 3, repMin: 8, repMax: 10, startWeight: 60 });
const sets = (w: number, ...reps: number[]) => reps.map((r) => ({ w, r }));
const plain = (x: ReturnType<typeof suggest>) => x.map((s) => [s.w, s.r]);
const start = (): State => ({ ...emptyState(), days: samplePlan() });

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
    s = setBodyweight(s, e.id, true);
    expect(now()).toEqual([20, 0, 0]);
    s = setBodyweight(s, e.id, false);
    expect(now()).toEqual([20, 20, 20]);
  });
  it("remembers that an exercise was done without weight", () => {
    let s = setBodyweight(start(), "none", true);
    const e = s.days[0].exercises[0];
    s = setBodyweight(s, e.id, true);
    s = finish(changeSet(s, s.days[0], s.days[0].exercises[0], 0, { done: true }));
    expect(s.sessions[0].entries[0]).toMatchObject({ bodyweight: true, sets: [{ w: 0, r: 8 }] });
    s = setBodyweight(s, e.id, false);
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
    expect(progress({ ...emptyState(), sessions: [session(1, 60, 8), session(2, 65, 8)] }, "x")).toEqual({ unit: "kg", points: [{ date: 1, value: 60 }, { date: 2, value: 65 }] });
    expect(progress({ ...emptyState(), sessions: [session(1, 0, 8)] }, "x")).toEqual({ unit: "Wdh.", points: [{ date: 1, value: 8 }] });
  });
});

describe("text", () => {
  it("reads and writes German numbers", () => {
    expect(["62,5", "62.5", "60", "", "-3", "abc"].map(parseNumber)).toEqual([62.5, 62.5, 60, null, null, null]);
    expect(setText({ w: 62.5, r: 9 })).toBe("62,5 kg × 9");
    expect(setText({ w: 0, r: 9 })).toBe("9 Wdh.");
  });
});

describe("setsText", () => {
  it("names the weight once and groups by weight", () => {
    const text = (...s: [number, number][]) => setsText(s.map(([w, r]) => ({ w, r }))).replace(/\u00a0/g, " ");
    expect(text([62.5, 9], [62.5, 8], [62.5, 8])).toBe("62,5 kg × 9, 8, 8");
    expect(text([80, 8], [75, 8], [75, 7])).toBe("80 kg × 8; 75 kg × 8, 7");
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
  it("hands over unreadable data and leaves it in place", () => {
    const box = fake();
    box.setItem(KEY, "{oops");
    expect(load(box)).toEqual({ state: emptyState(), broken: "{oops" });
    expect(box.getItem(KEY)).toBe("{oops");
  });
  it("reports when saving fails", () => expect(save(fake(true), start())).toBe(false));
  it("refuses files that are not a gym log", () => {
    for (const bad of ["{}", "[]", "null", '{"version":1,"days":[{}],"sessions":[],"active":null}', '{"version":1,"days":[],"sessions":[]}'])
      expect(() => parseState(bad)).toThrow();
  });
});
