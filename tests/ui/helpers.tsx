// Shared setup for the screen tests (they run in jsdom, a simulated browser).
// Every test gets a fresh database; browser parts jsdom lacks are replaced by small stand-ins.
import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";
import App from "../../src/App";
import { VocabDB, useDatabase } from "../../src/db";

let count = 0;

beforeEach(() => {
  useDatabase(new VocabDB(`ui-test-${count++}`));
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
  window.matchMedia = vi.fn().mockReturnValue({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() });
  // The app ignores taps right after its buttons changed (double-tap guard): let time run on.
  let t = 0;
  vi.spyOn(performance, "now").mockImplementation(() => (t += 1000));
  // No internet in tests: Wikimedia finds no recording, so the device voice speaks (and nothing goes out).
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ query: { pages: [] } }), { status: 200 })));
  HTMLMediaElement.prototype.play = vi.fn(async () => undefined);
  HTMLMediaElement.prototype.pause = vi.fn();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.location.hash = "";
});

/** The whole app on this page, e.g. renderApp("#/settings"). */
export function renderApp(hash = "#/") {
  window.location.hash = hash;
  return render(<App />);
}

/**
 * Answer a quiz screen after screen until `endText` shows up.
 * `answers` maps the question (the big heading) to the typed answer, or works it out from the screen.
 */
export async function answerUntil(endText: string, answers: Record<string, string> | ((heading: string) => string) = {}, max = 80): Promise<number> {
  for (let n = 0; n < max; n++) {
    if (screen.queryByText(endText)) return n;
    const button = (name: string | RegExp) => screen.queryByRole("button", { name });
    const input = screen.queryByLabelText(/Deine Antwort|Fehlendes Wort/);
    const choice = document.querySelector<HTMLButtonElement>('button[lang="de"]:not(:disabled)');
    if (input) {
      const heading = screen.getByRole("heading", { level: 1 }).textContent ?? "";
      const answer = typeof answers === "function" ? answers(heading) : answers[heading];
      fireEvent.change(input, { target: { value: answer ?? "x" } });
      fireEvent.click(button("Prüfen")!);
    } else if (choice) fireEvent.click(choice);
    else if (button("Umdrehen")) fireEvent.click(button("Umdrehen")!);
    else if (button("Gewusst")) fireEvent.click(button("Gewusst")!);
    else if (button("Weiter")) fireEvent.click(button("Weiter")!);
    await new Promise((r) => setTimeout(r, 30)); // let React and the database settle
  }
  throw new Error(`"${endText}" did not show up`);
}
