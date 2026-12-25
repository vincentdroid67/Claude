// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import "./helpers";
import { Question, TAP_GUARD_MS } from "../../src/components/quiz";
import { SettingsContext } from "../../src/hooks";
import { DEFAULT_SETTINGS, type Card, type Direction, type Word } from "../../src/lib/types";
import type { AnswerMode } from "../../src/lib/session";

const mesa: Word = {
  id: "w",
  spanish: "mesa",
  german: "Tisch",
  article: "la",
  wordType: "noun",
  tags: [],
  createdAt: 0,
  exampleEs: "La mesa es grande.",
  exampleDe: "Der Tisch ist groß.",
};
const card = (direction: Direction): Card => ({ id: "c", wordId: "w", direction, state: "review", box: 1, due: 0, lapses: 0, reps: 1 });

/** One question with a clock we move by hand (for the double-tap guard). */
function ask(direction: Direction, mode: AnswerMode) {
  let now = 50_000;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  const onAnswer = vi.fn();
  const onNext = vi.fn();
  render(
    <SettingsContext.Provider value={{ ...DEFAULT_SETTINGS, autoPlayAudio: false }}>
      <Question card={card(direction)} word={mesa} mode={mode} top={null} onAnswer={onAnswer} onNext={onNext} />
    </SettingsContext.Provider>,
  );
  const later = () => {
    now += TAP_GUARD_MS;
  };
  const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
  return { onAnswer, onNext, later, tap };
}

describe("Question, flip mode", () => {
  it("Umdrehen shows the answer; Gewusst saves and moves on", () => {
    const q = ask("es-de", "flip");
    q.later();
    q.tap("Umdrehen");
    expect(screen.getByText("Tisch")).toBeTruthy();
    q.later();
    q.tap("Gewusst");
    expect(q.onAnswer).toHaveBeenCalledWith("correct", "");
    expect(q.onNext).toHaveBeenCalledTimes(1);
  });

  it("a double tap only flips: the second tap on the rating buttons is ignored", () => {
    const q = ask("es-de", "flip");
    q.later();
    q.tap("Umdrehen");
    q.tap("Gewusst"); // same moment: part of a double tap
    q.tap("Nicht gewusst");
    expect(q.onAnswer).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Gewusst" })).toBeTruthy();
  });

  it("taps right after the card appears are ignored", () => {
    const q = ask("es-de", "flip");
    q.tap("Umdrehen");
    expect(screen.getByRole("button", { name: "Umdrehen" })).toBeTruthy();
  });

  it("Nicht gewusst shows the solution and the mnemonic box first; Weiter is guarded too", () => {
    const q = ask("es-de", "flip");
    q.later();
    q.tap("Umdrehen");
    q.later();
    q.tap("Nicht gewusst");
    expect(q.onAnswer).toHaveBeenCalledWith("wrong", "");
    expect(screen.getByText(/Eselsbrücke anlegen/)).toBeTruthy();
    q.tap("Weiter");
    expect(q.onNext).not.toHaveBeenCalled();
    q.later();
    q.tap("Weiter");
    expect(q.onNext).toHaveBeenCalledTimes(1);
  });
});

describe("Question, type mode", () => {
  it("right answer: Richtig", () => {
    const q = ask("de-es", "type");
    fireEvent.change(screen.getByLabelText("Deine Antwort"), { target: { value: "la mesa" } });
    q.tap("Prüfen");
    expect(q.onAnswer).toHaveBeenCalledWith("correct", "la mesa");
    expect(screen.getByText("Richtig")).toBeTruthy();
  });

  it("wrong answer: Falsch, with the comparison", () => {
    const q = ask("de-es", "type");
    fireEvent.change(screen.getByLabelText("Deine Antwort"), { target: { value: "la silla" } });
    q.tap("Prüfen");
    expect(q.onAnswer).toHaveBeenCalledWith("wrong", "la silla");
    expect(screen.getByText("Falsch")).toBeTruthy();
    expect(screen.getByText("Lösung")).toBeTruthy();
  });

  it("Prüfen stays off while the field is empty", () => {
    ask("de-es", "type");
    expect((screen.getByRole("button", { name: "Prüfen" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
