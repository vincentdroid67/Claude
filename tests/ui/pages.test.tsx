// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { answerUntil, renderApp } from "./helpers";
import { addWord, autoFillVerbForms, db, getLastBackupAt, getSettings, recordAnswer, recordConjAnswer, setLastBackupAt } from "../../src/db";
import { conjugate } from "../../src/lib/conjugator";
import { PERSON_LABELS } from "../../src/lib/conjugation";
import { DEFAULT_SETTINGS, type Person, type Word } from "../../src/lib/types";

type NewWord = Omit<Word, "id" | "createdAt">;
const mesa: NewWord = {
  spanish: "mesa",
  german: "Tisch",
  article: "la",
  wordType: "noun",
  tags: ["Unidad 1"],
  exampleEs: "La mesa es grande.",
  exampleDe: "Der Tisch ist groß.",
};
const tener: NewWord = { spanish: "tener", german: "haben", article: null, wordType: "verb", tags: ["Unidad 1"] };
const button = (name: string | RegExp) => screen.findByRole("button", { name });

describe("start page", () => {
  it("without words: a friendly start", async () => {
    renderApp("#/");
    expect(await screen.findByText("¡Hola!")).toBeTruthy();
    expect(await button("Wort hinzufügen")).toBeTruthy();
  });

  it("with a new word: Lernen; with a verb: Verbformen üben", async () => {
    await addWord(mesa);
    await addWord(tener);
    renderApp("#/");
    expect(await button("Lernen")).toBeTruthy();
    // the app fills in the 6 presente forms of tener by itself
    expect(await button(/Verbformen üben \(6\)/)).toBeTruthy();
  });
});

describe("learning", () => {
  it("a whole round with a new word ends with Geschafft and saves the answers", async () => {
    await addWord(mesa);
    renderApp("#/learn");
    await screen.findByText("Neues Wort");
    await answerUntil("Geschafft.", { Tisch: "la mesa" });
    expect(await db.logs.count()).toBeGreaterThan(0);
    expect((await db.cards.toArray()).every((c) => c.state !== "new")).toBe(true);
  });
});

describe("adding a word", () => {
  it("saves the word, also when Speichern is tapped twice", async () => {
    renderApp("#/add");
    fireEvent.change(await screen.findByLabelText("Spanisch *"), { target: { value: "la mesa" } });
    fireEvent.change(screen.getByLabelText("Deutsch *"), { target: { value: "Tisch" } });
    const save = screen.getByRole("button", { name: "Speichern" });
    fireEvent.click(save);
    fireEvent.click(save);
    expect(await screen.findByText(/Gespeichert: la mesa/)).toBeTruthy();
    const words = await db.words.toArray();
    expect(words.map((w) => [w.spanish, w.article])).toEqual([["mesa", "la"]]);
  });
});

describe("backup and import", () => {
  it("a pasted list is previewed and imported", async () => {
    renderApp("#/data");
    fireEvent.change(await screen.findByLabelText(/oder hier einfügen/), { target: { value: "Hier ist deine Liste:\nmesa;Tisch;la;noun;;;Unidad 1" } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau" }));
    expect(await screen.findByText("1 neu, 0 doppelt, 0 fehlerhaft")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "1 Wort übernehmen" }));
    expect(await screen.findByText("✓ 1 Wort importiert.")).toBeTruthy();
    expect(await db.words.count()).toBe(1);
  });

  it("a list without ; explains what is missing", async () => {
    renderApp("#/data");
    fireEvent.change(await screen.findByLabelText(/oder hier einfügen/), { target: { value: "mesa Tisch" } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau" }));
    expect(await screen.findByText(/Keine Vokabel gefunden/)).toBeTruthy();
  });

  it("Backup speichern: saved, and the date is remembered", async () => {
    await addWord(mesa);
    URL.createObjectURL = vi.fn(() => "blob:backup");
    URL.revokeObjectURL = vi.fn();
    renderApp("#/data");
    fireEvent.click(await button("Backup speichern"));
    expect(await screen.findByText("✓ Backup gespeichert (1 Wörter).")).toBeTruthy();
    expect(await getLastBackupAt()).not.toBeNull();
  });

  it("an error is shown, and the data stays as it was", async () => {
    await addWord(mesa);
    URL.createObjectURL = vi.fn(() => {
      throw new Error("kein Speicher");
    });
    renderApp("#/data");
    fireEvent.click(await button("Backup speichern"));
    expect(await screen.findByText(/Das hat nicht geklappt: kein Speicher\. Deine Daten sind unverändert\./)).toBeTruthy();
    expect(await getLastBackupAt()).toBeNull();
  });
});

describe("settings", () => {
  it("choose tenses for the verb forms and switch the coloured syllables", async () => {
    renderApp("#/settings");
    fireEvent.click(await button("Indefinido"));
    await waitFor(async () => expect((await getSettings()).conjTenses).toEqual(["presente", "indefinido"]));
    fireEvent.click(screen.getByRole("switch", { name: "Silben farbig (ven·ta·na)" }));
    await waitFor(async () => expect((await getSettings()).syllableColors).toBe(false));
  });
});

describe("conjugation", () => {
  it("the editor shows the forms the app filled in; a changed form is saved", async () => {
    const verb = await addWord(tener);
    await autoFillVerbForms(["presente"]);
    renderApp(`#/conj/edit/${verb.id}`);
    const yo = (await screen.findByLabelText("yo", { exact: true })) as HTMLInputElement;
    await waitFor(() => expect(yo.value).toBe("tengo"));
    fireEvent.change(screen.getByLabelText("tú", { exact: true }), { target: { value: "tienes!" } });
    fireEvent.click(screen.getByRole("button", { name: "Speichern" }));
    expect(await screen.findByText(/Gespeichert/)).toBeTruthy();
    const tu = (await db.verbForms.toArray()).find((f) => f.person === "tu")!;
    expect([tu.form, tu.auto]).toEqual(["tienes!", false]);
  });

  it("no forms yet: Formen jetzt eintragen fills them in, or says why not", async () => {
    await addWord({ ...tener, spanish: "hay" }); // no infinitive
    renderApp("#/conj");
    fireEvent.click(await button("Formen jetzt eintragen"));
    expect(await screen.findByText(/Keine Formen gefunden/)).toBeTruthy();
  });

  it("the overview lists the verbs and starts the practice", async () => {
    await addWord(tener);
    await autoFillVerbForms(["presente"]);
    renderApp("#/conj");
    expect(await button(/^tener/)).toBeTruthy();
    expect(await button("Formen üben")).toBeTruthy();
  });
});

describe("gap sentences", () => {
  it("a round: type the missing word", async () => {
    await addWord(mesa);
    renderApp("#/cloze");
    expect(await screen.findByText("1 Sätze in dieser Runde")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Lückensätze starten" }));
    fireEvent.change(await screen.findByLabelText("Fehlendes Wort"), { target: { value: "mesa" } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(await screen.findByText("Richtig")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Weiter" }));
    expect(await screen.findByText("Runde fertig.")).toBeTruthy();
  });

  it("without example sentences: a hint", async () => {
    await addWord({ ...mesa, exampleEs: undefined });
    renderApp("#/cloze");
    expect(await screen.findByText(/Keine passenden Sätze/)).toBeTruthy();
  });
});

describe("test date", () => {
  it("a new test date is saved and shown", async () => {
    await addWord(mesa);
    renderApp("#/exam-date");
    const d = new Date(Date.now() + 9 * 86400000);
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    fireEvent.change(await screen.findByLabelText("Datum"), { target: { value: iso } });
    fireEvent.click(screen.getByRole("button", { name: "Unidad 1" }));
    fireEvent.click(screen.getByRole("button", { name: "Termin speichern" }));
    expect(await screen.findByText(/Wörtern gelernt/)).toBeTruthy();
    expect(await db.exams.count()).toBe(1);
  });
});

describe("more practice rounds", () => {
  it("verb forms: a whole round with the forms the app filled in", async () => {
    await addWord(tener);
    await autoFillVerbForms(["presente"]);
    renderApp("#/conj/learn");
    const forms = conjugate("tener", "presente")!;
    await answerUntil("Geschafft.", () => {
      const label = document.querySelector("p.mt-5 span.text-jacaranda")?.textContent;
      const person = (Object.keys(PERSON_LABELS) as Person[]).find((p) => PERSON_LABELS[p] === label);
      return person ? forms[person] : "x";
    });
    expect(await db.logs.count()).toBeGreaterThanOrEqual(6);
  });

  it("listening: tap a meaning until the round is over", async () => {
    await addWord(mesa);
    await addWord({ ...mesa, spanish: "perro", german: "Hund", article: "el" });
    renderApp("#/listen");
    fireEvent.click(await button("Hören starten"));
    await answerUntil("Runde fertig.");
  });

  it("exam: every word of the Unidad once", async () => {
    await addWord(mesa);
    renderApp("#/exam");
    fireEvent.click(await button("Unidad 1"));
    fireEvent.click(screen.getByRole("button", { name: "Prüfung starten" }));
    await answerUntil("Prüfung fertig.", { Tisch: "la mesa" });
    expect(await db.logs.count()).toBe(0); // the exam does not change the plan
  });

  it("mistakes: a word answered wrong twice can be practised", async () => {
    await addWord(mesa);
    let card = (await db.cards.toArray())[0];
    card = await recordAnswer(card, "wrong", "", 1000, DEFAULT_SETTINGS);
    await recordAnswer(card, "wrong", "", 1000, DEFAULT_SETTINGS);
    renderApp("#/mistakes");
    fireEvent.click(await button("Das Wort üben"));
    await answerUntil("Geschafft.", { Tisch: "la mesa" });
  });

  it("settings: numbers and the answer mode", async () => {
    renderApp("#/settings");
    fireEvent.click(await button("Neue Wörter pro Tag: mehr"));
    await waitFor(async () => expect((await getSettings()).newCardsPerDay).toBe(11));
    fireEvent.click(screen.getByRole("button", { name: "Umdrehen" }));
    await waitFor(async () => expect((await getSettings()).studyMode).toBe("flip"));
  });

  it("the practice page leads to the gap sentences", async () => {
    renderApp("#/practice");
    fireEvent.click(await button(/Lückensätze/));
    expect(await screen.findByRole("heading", { level: 1, name: "Lückensätze" })).toBeTruthy();
  });
});

describe("storage warning", () => {
  /** What the browser says about protecting our data. */
  const storage = (persisted: boolean) =>
    Object.defineProperty(navigator, "storage", { value: { persisted: async () => persisted }, configurable: true });
  afterEach(() => {
    Reflect.deleteProperty(navigator, "storage");
  });

  it("not protected and no backup: a red warning on the start page and in the settings", async () => {
    storage(false);
    await addWord(mesa);
    renderApp("#/");
    expect(await screen.findByText("Daten nicht geschützt")).toBeTruthy();
    cleanup();
    renderApp("#/settings");
    expect(await screen.findByText("✗ nicht geschützt")).toBeTruthy();
  });

  it("protected: no warning; after a recent backup nothing at all", async () => {
    storage(true);
    await addWord(mesa);
    await setLastBackupAt(Date.now() - 86400000);
    renderApp("#/");
    expect(await button("Lernen")).toBeTruthy();
    expect(screen.queryByText("Daten nicht geschützt")).toBeNull();
    expect(screen.queryByText("Backup machen")).toBeNull();
  });
});

describe("verb explanations", () => {
  it("a wrong verb form shows why it looks like that", async () => {
    await addWord(tener);
    await autoFillVerbForms(["presente"]);
    renderApp("#/free"); // verb forms only: the question comes right away (no preview)
    fireEvent.click(await button("Nur Verbformen"));
    fireEvent.click(screen.getByRole("button", { name: "Frei üben starten" }));
    fireEvent.change(await screen.findByLabelText("Deine Antwort"), { target: { value: "xx" } });
    fireEvent.click(screen.getByRole("button", { name: "Prüfen" }));
    expect(await screen.findByText("Darum")).toBeTruthy();
    expect(screen.getByText("tengo, tienes, tiene, tenemos, tenéis, tienen").getAttribute("lang")).toBe("es"); // read in Spanish
  });
});

describe("free practice (Frei üben)", () => {
  it("a round of words and verb forms; nothing is saved", async () => {
    await addWord(mesa);
    await addWord(tener);
    await autoFillVerbForms(["presente"]);
    const before = JSON.stringify([await db.cards.toArray(), await db.conjCards.toArray()]);
    renderApp("#/free");
    expect(await screen.findByText("Was üben?")).toBeTruthy();
    expect(await screen.findByText("10 Fragen in dieser Runde")).toBeTruthy(); // 4 word cards + 6 forms
    fireEvent.click(screen.getByRole("button", { name: "Frei üben starten" }));
    await answerUntil("Runde fertig.");
    expect(await db.logs.count()).toBe(0);
    expect(JSON.stringify([await db.cards.toArray(), await db.conjCards.toArray()])).toBe(before);
    expect(screen.getByRole("button", { name: "Noch eine Runde" })).toBeTruthy();
  });

  it("when everything is done, the start page offers Frei üben", async () => {
    const w = await addWord(mesa);
    const tomorrow = Date.now() + 86400000;
    await db.cards.where("wordId").equals(w.id).modify({ state: "review", box: 2, due: tomorrow, reps: 3, lastReviewed: Date.now() - 1000 });
    renderApp("#/");
    expect(await screen.findByText("Alles erledigt.")).toBeTruthy();
    fireEvent.click(await button("Frei üben"));
    expect(await screen.findByRole("heading", { level: 1, name: "Frei üben" })).toBeTruthy();
  });
});

describe("every page opens", () => {
  it.each([
    ["#/practice", "Üben"],
    ["#/stats", "Statistik"],
    ["#/words", "Wörter"],
    ["#/listen", "Hören"],
    ["#/mistakes", "Fehler-Liste"],
    ["#/exam", "Prüfung"],
    ["#/conj", "Konjugieren"],
    ["#/settings", "Einstellungen"],
    ["#/data", "Backup und Import"],
  ])("%s", async (hash, title) => {
    await addWord(mesa);
    renderApp(hash);
    expect(await screen.findByRole("heading", { level: 1, name: title })).toBeTruthy();
  });
});

describe("verb forms in the mistakes list and the statistics", () => {
  /** tener, yo, presente answered wrong twice */
  async function tengoWrongTwice() {
    await addWord(tener);
    await autoFillVerbForms(["presente"]);
    const yo = (await db.verbForms.toArray()).find((f) => f.person === "yo")!;
    let card = (await db.conjCards.get(yo.id))!;
    card = await recordConjAnswer(card, "wrong", "teno", 1000, DEFAULT_SETTINGS);
    await recordConjAnswer(card, "wrong", "teno", 1000, DEFAULT_SETTINGS);
    return yo;
  }

  it("a form answered wrong twice is on the mistakes list and can be practised", async () => {
    await tengoWrongTwice();
    renderApp("#/mistakes");
    expect(await screen.findByText("Verbformen")).toBeTruthy();
    expect(screen.getByText("tengo")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Die Verbform üben" }));
    await answerUntil("Geschafft.", () => "tengo");
    fireEvent.click(await button("Fertig"));
    expect(await screen.findByRole("heading", { level: 1, name: "Fehler-Liste" })).toBeTruthy();
  });

  it("the statistics show the verb forms and the hardest ones", async () => {
    await tengoWrongTwice();
    await db.conjCards.toCollection().modify((c) => {
      if (c.reps > 0) c.lapses = 2;
    });
    renderApp("#/stats");
    expect(await screen.findByText("Verbformen")).toBeTruthy();
    expect(screen.getByText("Schwerste Formen")).toBeTruthy();
    expect(screen.getByText("tengo")).toBeTruthy();
  });
});

describe("import: the preview belongs to the text", () => {
  it("changing the text removes the old preview", async () => {
    renderApp("#/data");
    const box = await screen.findByLabelText(/oder hier einfügen/);
    fireEvent.change(box, { target: { value: "mesa;Tisch;la" } });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau" }));
    expect(await screen.findByText("1 neu, 0 doppelt, 0 fehlerhaft")).toBeTruthy();
    fireEvent.change(box, { target: { value: "mesa;Tisch;la;noun;La mesa es grande.;;" } });
    expect(screen.queryByText("1 neu, 0 doppelt, 0 fehlerhaft")).toBeNull();
  });
});

describe("import: example sentences for words you already have", () => {
  it("the preview says ergänzt, and the sentence is saved", async () => {
    const w = await addWord({ ...mesa, exampleEs: undefined, exampleDe: undefined });
    renderApp("#/data");
    fireEvent.change(await screen.findByLabelText(/oder hier einfügen/), {
      target: { value: "mesa;Tisch;la;noun;La mesa es grande.;Der Tisch ist groß.;Unidad 1\nperro;Hund;el;noun;;;" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Vorschau" }));
    expect(await screen.findByText("Beispielsatz kommt dazu")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "2 Wörter übernehmen" }));
    expect(await screen.findByText("✓ 1 neu, 1 mit neuem Satz.")).toBeTruthy();
    expect((await db.words.get(w.id))?.exampleEs).toBe("La mesa es grande.");
  });
});

describe("voices", () => {
  /** A device with these voices; returns what was spoken and with which voice. */
  function device(voices: { voiceURI: string; name: string; lang: string }[]) {
    const spoken: { text: string; voice?: string }[] = [];
    vi.stubGlobal("speechSynthesis", {
      getVoices: () => voices,
      speak: (u: { text: string; voice?: { voiceURI: string } }) => spoken.push({ text: u.text, voice: u.voice?.voiceURI }),
      cancel: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
    });
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        voice?: unknown;
        lang = "";
        rate = 1;
        constructor(public text: string) {}
      },
    );
    return spoken;
  }
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("only a simple voice: the settings explain how to get a better one", async () => {
    device([{ voiceURI: "com.apple.voice.compact.es-ES.Monica", name: "Mónica", lang: "es-ES" }]);
    renderApp("#/settings");
    expect(await screen.findByText("Klingt die Stimme wie ein Roboter?")).toBeTruthy();
    expect(screen.getByText("Jetzt: Mónica (Spanien, einfach)")).toBeTruthy();
  });

  it("no Spanish voice: the steps to get one, without asking about a robot voice", async () => {
    device([{ voiceURI: "com.apple.voice.premium.de-DE.Anna", name: "Anna", lang: "de-DE" }]);
    renderApp("#/settings");
    expect(await screen.findByText("So lädst du eine Stimme:")).toBeTruthy();
    expect(screen.queryByText("Klingt die Stimme wie ein Roboter?")).toBeNull();
  });

  it("the best voice is used; a chosen voice is saved and used for Testen", async () => {
    const spoken = device([
      { voiceURI: "com.apple.voice.compact.es-ES.Monica", name: "Mónica", lang: "es-ES" },
      { voiceURI: "com.apple.voice.premium.es-ES.Marisol", name: "Marisol", lang: "es-ES" },
      { voiceURI: "com.apple.voice.premium.es-MX.Paulina", name: "Paulina", lang: "es-MX" },
    ]);
    renderApp("#/settings");
    expect(await screen.findByText("Jetzt: Marisol (Spanien, Premium)")).toBeTruthy();
    expect(screen.queryByText("Klingt die Stimme wie ein Roboter?")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Testen/ }));
    expect(spoken.at(-1)?.voice).toBe("com.apple.voice.premium.es-ES.Marisol");
    fireEvent.change(screen.getByLabelText("Stimme"), { target: { value: "com.apple.voice.premium.es-MX.Paulina" } });
    await waitFor(async () => expect((await getSettings()).voiceURI).toBe("com.apple.voice.premium.es-MX.Paulina"));
    await waitFor(() => {
      fireEvent.click(screen.getByRole("button", { name: /Testen/ }));
      expect(spoken.at(-1)?.voice).toBe("com.apple.voice.premium.es-MX.Paulina");
    });
  });
});

describe("real voices", () => {
  it("Für alle Wörter laden: finds the recordings, says how many, and who speaks", async () => {
    await addWord(mesa);
    await addWord({ ...mesa, spanish: "ventana", german: "Fenster" });
    vi.stubGlobal(
      "fetch",
      vi.fn(async (u: string) => {
        if (!u.includes("commons.wikimedia.org")) return new Response("RIFF", { status: 200 });
        const titles = new URL(u).searchParams.get("titles")?.split("|") ?? [];
        const hit = titles.find((t) => t.endsWith("-Eavqwiki-mesa.wav"));
        const pages = hit ? [{ title: hit, imageinfo: [{ url: "https://upload.wikimedia.org/mesa.wav", extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" } } }] }] : [];
        return Response.json({ query: { pages } });
      }),
    );
    renderApp("#/settings");
    const load = await button("Für alle Wörter laden");
    await waitFor(() => expect((load as HTMLButtonElement).disabled).toBe(false)); // the word list is loaded
    fireEvent.click(load);
    expect(await screen.findByText("Fertig. 1 von 2 Wörtern haben eine echte Stimme.", {}, { timeout: 8000 })).toBeTruthy();
    expect(screen.getByText("Wer spricht? (1)")).toBeTruthy();
    expect(screen.getByText(/Eavqwiki, CC BY-SA 4.0/)).toBeTruthy();
  }, 12000);

  it("switched off: no button, no requests", async () => {
    await addWord(mesa);
    renderApp("#/settings");
    fireEvent.click(await screen.findByRole("switch", { name: "Echte Stimmen (Internet)" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Für alle Wörter laden" })).toBeNull());
    expect((await getSettings()).realRecordings).toBe(false);
  });
});
