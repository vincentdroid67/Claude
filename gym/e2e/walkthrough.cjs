// Uses the whole app like a person would, on iPhone and iPad size. Fails on any problem.
// Usage: npm run e2e      Screenshots: e2e/screenshots/
const { chromium, devices } = require("playwright");
const { spawn } = require("child_process");
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const shots = path.join(__dirname, "screenshots");
fs.mkdirSync(shots, { recursive: true });
const URL = process.env.APP_URL || "http://localhost:4175/";

async function walk(browser, tag, device) {
  const { defaultBrowserType, ...options } = devices[device];
  const context = await browser.newContext({ ...options, serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const asked = [];
  page.on("dialog", (d) => { asked.push(d.message()); return d.accept(); });
  const tap = (name, exact = true) => page.getByRole("button", { name, exact }).first().click();
  const shot = async (name) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert(!wide, `${name}: page scrolls sideways`);
    // Safari does not shrink a drawing to its "inset" as Chromium does, so it would sit off centre.
    const loose = await page.evaluate(() => [...document.querySelectorAll("svg")]
      .filter((e) => getComputedStyle(e).position === "absolute" && String(e.computedStyleMap().get("width")) === "auto")
      .map((e) => e.parentElement.className));
    assert.deepEqual(loose, [], `${name}: a drawing without a size of its own`);
    // What iOS needs to leave the Dynamic Island alone (see styles.css, ".top")
    const top = await page.evaluate(() => [1, innerWidth / 2, innerWidth - 2].map((x) => {
      const e = document.elementFromPoint(x, 2), c = getComputedStyle(e);
      return `${e.className} ${c.position} ${c.backgroundColor} ${c.opacity} ${e.offsetWidth >= document.documentElement.clientWidth && e.offsetHeight > 10}`;
    }));
    assert.deepEqual([...new Set(top)], ["top fixed rgb(0, 0, 0) 1 true"], `${name}: something covers the black strip at the top`);
    await page.screenshot({ path: path.join(shots, `${tag}-${name}.png`), fullPage: ["verlauf", "koerper", "koerper-offen", "riegel"].includes(name), animations: "disabled" });
  };
  // "20 kg 8 Mal"
  const target = async (n) => (await page.locator(".target").nth(n).innerText()).replace(/\s+/g, " ").replace(/^Satz \d+ /, "").trim();
  const box = (name) => page.getByRole("checkbox", { name, exact: true }).first();
  const kg = page.getByRole("textbox", { name: "kg", exact: true });
  const exercise = (name) => page.locator(".exercise", { hasText: name });
  const isOpen = async (name) => (await exercise(name).getAttribute("aria-expanded")) === "true";

  await page.goto(URL);
  // The plan is there from the first start. All exercises can be seen, only the first one is open.
  await page.getByRole("heading", { name: "Brust & Bizeps" }).waitFor();
  assert.equal(await page.locator(".ring").innerText(), "0/18");
  assert.deepEqual((await page.locator(".exercise").allInnerTexts()).map((t) => t.replace(/\s+/g, " ")), [
    "Bankdrücken 4 Sätze, je 6 Mal mit 30 kg", "Butterfly 3 Sätze, je 10 Mal", "Schräg-Curls 4 Sätze, je 10 Mal mit 2 × 10 kg",
    "Hammer-Curls 3 Sätze, je 10 Mal mit 2 × 12 kg", "Trizeps-Drücken 4 Sätze, je 10 Mal"]);
  assert.equal(await page.locator(".target").count(), 4);
  assert.equal(await target(0), "30 kg 6 Mal");
  await page.waitForTimeout(700);
  assert.equal(await page.evaluate(() => scrollY), 0, "the start page stays at its top");
  await shot("start");
  // An unknown weight is asked for, then it goes to all sets.
  await exercise("Trizeps-Drücken").click();
  assert.equal(await isOpen("Bankdrücken"), false);
  assert.equal(await target(0), "Gewicht? 10 Mal");
  await page.locator(".target").nth(0).click();
  await kg.fill("22,5");
  await kg.press("Enter");
  assert.equal(await target(3), "22,5 kg 10 Mal");
  const place = (n) => page.locator(".plate").nth(n).evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
  await page.locator(".target").nth(0).click(); // closes the number fields
  await page.waitForTimeout(1200); // the exercise has opened and is in view
  const before = await place(1);
  await box("Satz 1 geschafft").check();
  assert.equal(await place(1), before, "the first tick must not move the next set");
  await box("Satz 2 geschafft").check();
  await box("Satz 3 geschafft").check();
  assert.equal(await isOpen("Trizeps-Drücken"), true);
  // The last set: the green tick stays for a moment, then the next open exercise follows.
  await box("Satz 4 geschafft").check();
  assert.equal(await isOpen("Trizeps-Drücken"), true);
  await page.locator('.exercise[aria-expanded="true"]', { hasText: "Bankdrücken" }).waitFor();
  assert.equal((await exercise("Trizeps-Drücken").innerText()).replace(/\s+/g, " "), "Trizeps-Drücken Geschafft");
  await page.getByText("Noch 14 Sätze").waitFor();
  await page.waitForTimeout(1200);
  await shot("uebersicht");
  // A slip can be taken back.
  await exercise("Trizeps-Drücken").click();
  await box("Satz 4 geschafft").uncheck();
  await page.waitForTimeout(1100);
  assert.equal(await isOpen("Trizeps-Drücken"), true);
  // Correcting a number right after the last tick: the exercise stays open.
  await box("Satz 4 geschafft").check();
  await page.locator(".target").nth(3).click();
  await page.waitForTimeout(1100);
  assert.equal(await isOpen("Trizeps-Drücken"), true);
  await page.locator(".target").nth(3).click();
  await box("Satz 4 geschafft").uncheck();
  // Drag the lens of the tab bar to "Plan" with one finger, without lifting it.
  const bar = await page.locator("nav").boundingBox();
  await page.mouse.move(bar.x + bar.width / 8, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.move(bar.x + bar.width * 0.3, bar.y + bar.height / 2, { steps: 6 });
  await page.waitForTimeout(250);
  await shot("linse");
  // Let go far away from the bar: nothing happens.
  await page.mouse.move(bar.x + bar.width / 2, bar.y + (bar.y > 300 ? -200 : 300), { steps: 3 });
  await page.mouse.up();
  await page.getByRole("heading", { name: "Brust & Bizeps" }).waitFor();
  assert.equal(await page.locator("nav [aria-current]").innerText(), "Heute");
  await page.mouse.move(bar.x + bar.width / 8, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.move(bar.x + (bar.width * 3) / 8, bar.y + bar.height / 2, { steps: 9 });
  await page.mouse.up();
  await page.getByRole("heading", { name: "Dein Plan" }).waitFor();
  await tap("Tag löschen");
  await tap("Tag löschen");
  await tap("Heute");
  await shot("leer");
  await tap("Plan mit 2 Tagen nehmen");
  await page.locator("h1:focus").waitFor(); // the button is gone, VoiceOver goes on at the title
  await page.reload();
  await page.getByRole("heading", { name: "Brust & Trizeps" }).waitFor(); // the first day was saved when it was deleted
  await shot("tag-2");
  assert.equal(await page.locator(".segments button").count(), 2, "the plan is added once");
  // The rest uses a plan of its own, with a range of repetitions.
  await page.evaluate(() => {
    const ex = (id, name) => ({ id, name, sets: 3, repMin: 8, repMax: 12, startWeight: 20, step: 2.5, bodyweight: false });
    localStorage["gym-log"] = JSON.stringify({ version: 1, plan: "brust-arme", sessions: [], active: null, days: [
      { id: "a", name: "Oberkörper", exercises: [ex("1", "Kniebeuge"), ex("2", "Bankdrücken"), ex("3", "Rudern")] },
      { id: "b", name: "Unterkörper", exercises: [ex("4", "Beinpresse"), ex("5", "Schulterdrücken"), ex("6", "Latzug")] },
    ] });
  });
  await page.reload();
  assert.equal(await target(0), "20 kg 8 Mal");
  await page.locator(".target").first().click();
  await kg.fill("0");
  await kg.press("Enter");
  await page.locator(".target").nth(1).click();
  await kg.fill("20");
  await page.locator(".target").nth(0).click();
  await kg.hover(); // waits until the row has finished opening
  await page.getByRole("button", { name: "kg weniger" }).click({ force: true }); // greyed out at 0 kg, a finger can still tap it
  assert.equal(await target(1), "20 kg 8 Mal", "a greyed-out button changes nothing");
  await kg.fill("62,5");
  assert.equal(await target(1), "20 kg 8 Mal", "half-typed numbers do not count");
  await tap("Mal mehr");
  assert.equal(await target(0), "62,5 kg 9 Mal");
  assert.equal(await target(2), "62,5 kg 8 Mal");
  await kg.fill("");
  await tap("Mal weniger");
  await tap("Mal mehr");
  assert.equal(await target(0), "62,5 kg 9 Mal", "an empty field keeps the old number");
  await page.getByText("Nicht geändert.").waitFor();
  await shot("satz-aendern");
  // A tap on the circle right after typing: the tap counts, and so does the new weight.
  await kg.fill("65");
  await box("Satz 1 geschafft").check();
  assert.equal(await target(0), "65 kg 9 Mal");
  assert.equal(await target(2), "65 kg 8 Mal");
  await box("Satz 1 geschafft").uncheck();
  await page.locator(".target").first().click();
  await kg.fill("62,5");
  // iPhones keep the field active while another button is tapped.
  await page.evaluate(() => addEventListener("mousedown", (e) => e.preventDefault(), { capture: true, once: true }));
  await box("Satz 1 geschafft").check();
  assert.equal(await target(0), "62,5 kg 9 Mal");
  await box("Satz 1 geschafft").uncheck();
  await box("Satz 1 geschafft").check();
  await box("Satz 2 geschafft").check();
  await shot("training");
  await page.reload();
  assert.equal(await page.locator(".plate :checked").count(), 2, "ticks survive a reload");
  assert.equal(await page.locator(".ring").innerText(), "2/9");
  await tap("Training beenden");
  await page.getByRole("heading", { name: "Unterkörper" }).waitFor();
  await tap("Oberkörper");
  assert.equal(await target(0), "62,5 kg 10 Mal");
  await box("Satz 1 geschafft").check();
  await tap("Training beenden");

  await tap("Plan");
  await tap("Übung hinzufügen");
  await page.getByPlaceholder("z. B. Bankdrücken").fill("Klimmzug");
  await page.getByRole("combobox", { name: "Gewicht" }).selectOption("none");
  await page.getByRole("checkbox", { name: "Sekunden zählen" }).check();
  assert.equal(await page.getByRole("textbox", { name: "Sekunden, mindestens" }).inputValue(), "30");
  await page.getByRole("checkbox", { name: "Sekunden zählen" }).uncheck();
  await page.getByRole("textbox", { name: "Mal, höchstens" }).tap(); // a tap selects the old number
  await page.keyboard.type("15");
  await page.keyboard.press("Enter");
  assert.equal(await page.getByRole("textbox", { name: "Mal, höchstens" }).inputValue(), "15");
  assert.equal(await page.getByRole("textbox", { name: "Mal, mindestens" }).inputValue(), "8");
  await shot("plan");
  await tap("Fertig");

  await tap("Verlauf");
  await page.locator(".chart").first().waitFor();
  const [file] = await Promise.all([page.waitForEvent("download"), tap("Sicherung speichern")]);
  const backup = await file.path();
  await page.locator("summary").first().click();
  await tap("Training löschen");
  await page.locator("h1:focus").waitFor();
  assert.equal(await page.locator("details").count(), 1);
  await page.locator("input[type=file]").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from("{}") });
  await page.getByText("Das ist keine Gym-Sicherung").waitFor();
  await page.locator("input[type=file]").setInputFiles(backup);
  await page.getByText("Sicherung eingespielt.").waitFor();
  assert.equal(await page.locator("details").count(), 2);
  await tap("Einspielen rückgängig machen");
  assert.equal(await page.locator("details").count(), 1);
  await tap("Einspielen rückgängig machen");
  assert.equal(await page.locator("details").count(), 2);

  // a second window with the same data must follow along
  const second = await context.newPage();
  await second.goto(URL);
  await tap("Heute");
  await box("Satz 1 geschafft").check();
  await second.locator(".plate :checked").waitFor({ timeout: 5000 });
  await box("Satz 1 geschafft").uncheck();
  await second.close();

  // unreadable data: nothing is overwritten until the person decides
  const good = await page.evaluate(() => localStorage["gym-log"]);
  await page.evaluate(() => { localStorage["gym-log"] = "{kaputt"; });
  await page.reload();
  const rescue = page.getByRole("heading", { name: "Daten nicht lesbar" });
  await rescue.waitFor();
  await shot("defekt");
  assert.equal(await page.evaluate(() => localStorage["gym-log"]), "{kaputt");
  await page.locator("input[type=file]").setInputFiles({ name: "b.json", mimeType: "application/json", buffer: Buffer.from(good) });
  await rescue.waitFor({ state: "detached" });
  assert.equal(await page.evaluate(() => localStorage["gym-log:defekt"]), "{kaputt");
  // a longer history, to see a real curve
  await page.evaluate(() => {
    const s = JSON.parse(localStorage["gym-log"]);
    const first = s.sessions[0];
    s.sessions = [40, 42.5, 42.5, 45, 47.5, 47.5, 50, 55].map((w, i) => ({
      ...first, id: "s" + i, date: Date.UTC(2026, 9, 1 + i * 7), entries: [{ ...first.entries[0], sets: [{ w, r: 9 }, { w, r: 8 }] }],
    }));
    delete s.backup;
    localStorage["gym-log"] = JSON.stringify(s);
  });
  await page.reload();
  await tap("Verlauf");
  await page.getByText("8 Trainings sind noch nicht gesichert.").waitFor();
  assert.equal((await page.locator(".chart").first().locator("text").allTextContents()).join(" | ").replace(/\s+/g, " "), "71,5 kg");
  assert.equal((await page.locator(".point").first().innerText()).replace(/\s+/g, " "), "19. November: 55 kg, 9 Mal");
  const inside = async (what) => assert(await page.locator(".chart").first().evaluate((svg) => {
    const box = svg.getBoundingClientRect();
    return [...svg.querySelectorAll("text")].every((t) => { const r = t.getBoundingClientRect(); return r.left >= box.left - 1 && r.right <= box.right + 1; });
  }), `${what}: text sticks out of the chart`);
  await inside("last point");
  await shot("verlauf");
  const chart = await page.locator(".chart").first().boundingBox();
  for (const part of [0.02, 0.2, 0.32, 0.5, 0.68, 0.8]) {
    await page.locator(".chart").first().click({ position: { x: chart.width * part, y: chart.height / 2 } });
    await inside(`point at ${part}`);
  }
  // the ring counts only what is in the plan: a deleted exercise must not fill it
  await tap("Heute");
  await box("Satz 1 geschafft").check();
  assert.equal(await page.locator(".ring").innerText(), "1/9");
  await tap("Plan");
  await page.locator(".plan-row", { hasText: "Beinpresse" }).click();
  await tap("Übung löschen");
  await tap("Heute");
  assert.equal(await page.locator(".ring").innerText(), "0/6");
  // Nine workouts without a backup: the app reminds after the workout, one tap saves.
  await tap("Training beenden");
  await page.getByText("9 Trainings sind noch nicht gesichert.").waitFor();
  await page.waitForTimeout(600);
  await shot("sicherung");
  // Animations take longer on a busy computer: measure only when nothing moves any more.
  const settled = async () => {
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
    return place(0);
  };
  const first = await settled();
  await page.evaluate(() => { document.querySelector(".notice").style.display = "none"; }); // goes away with the first tick, as before
  const moved = first - (await settled());
  await box("Satz 1 geschafft").check();
  assert.equal(await settled(), first - moved, "the reminder stays while the next workout begins");
  await box("Satz 1 geschafft").uncheck();
  await Promise.all([page.waitForEvent("download"), tap("Sicherung speichern")]);
  await page.getByText("Sicherung gespeichert.").waitFor();
  await page.locator("h1:focus").waitFor();
  assert.equal(await page.getByText("noch nicht gesichert").count(), 0);
  await tap("Verlauf");
  await page.getByText("Alles ist gesichert.").waitFor();
  // Stuck at the same weight: today a little less, and the app says why.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage["gym-log"]);
    const day = s.days[0], ex = day.exercises[0];
    s.active = null;
    s.sessions = [0, 1, 2, 3].map((i) => ({ id: "f" + i, date: Date.UTC(2026, 10, 1 + i * 7), dayId: s.days[1].id, dayName: "x",
      entries: [{ exId: ex.id, name: ex.name, sets: [{ w: 40, r: 9 }, { w: 40, r: 8 }, { w: 40, r: 8 }] }] }));
    localStorage["gym-log"] = JSON.stringify(s);
  });
  await page.reload();
  assert.equal(await target(0), "35 kg 9 Mal");
  await page.getByText("3 Trainings ohne Fortschritt.").waitFor();
  await shot("leichter");

  // Statistics with the real plan: three weeks, one of them without training.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage["gym-log"]);
    const day = 86400000, now = Date.now();
    const e = (exId, name, w, n, load) => ({ exId, name, ...(load && { load }), sets: Array.from({ length: n }, () => ({ w, r: 10 })) });
    s.sessions = [21, 7, 0].map((back, i) => ({ id: "w" + i, date: now - back * day, dayId: "x", dayName: "Brust & Bizeps", entries: [
      e("bankdruecken", "Bankdrücken", 30 + 5 * i, 4), e("schraeg-curls", "Schräg-Curls", 10, 3, "pair"), e("trizeps-druecken", "Trizeps-Drücken", 20, 2)] }));
    localStorage["gym-log"] = JSON.stringify(s);
  });
  await page.reload();
  await tap("Verlauf");
  const words = async (where) => (await page.locator(where).allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
  // 3 × (4 sets of 30, 35, 40 kg + 3 sets of 2 × 10 kg + 2 sets of 20 kg), 10 times each
  assert.deepEqual(await words(".tiles p"), ["3 Trainings", "27 Sätze", "7.200 kg bewegt"]);
  assert.deepEqual(await words(".bars li"), ["Brust 12 Sätze", "Bizeps 9 Sätze", "Trizeps 6 Sätze"]);
  const week = page.getByRole("region", { name: "Pro Woche" });
  const shown = async () => `${await week.locator(".value").textContent()} | ${await week.locator(".point").innerText()}`;
  assert.equal(await shown(), "2.600 kg | Diese Woche");
  assert.equal(await week.locator(".column").count(), 3);
  const box8 = await week.locator(".chart").boundingBox();
  const tapWeek = (i) => week.locator(".chart").click({ position: { x: (box8.width * (12 + 39.5 * (i + 0.5))) / 340, y: box8.height / 2 } });
  await tapWeek(6);
  assert.equal(await shown(), "2.400 kg | Letzte Woche");
  await week.getByRole("button", { name: "Sätze" }).click();
  assert.equal(await shown(), "9 Sätze | Letzte Woche");
  await week.getByRole("button", { name: "Tage" }).click();
  assert.equal(await shown(), "1 Tag | Letzte Woche");
  await tapWeek(5);
  assert((await shown()).startsWith("0 Tage | Woche ab "));
  await week.getByRole("button", { name: "Kilo" }).click();
  await tapWeek(7);
  await page.waitForTimeout(600);
  await shot("verlauf");

  // Body weight and protein
  await tap("Körper");
  await page.getByText("Trag dein Gewicht ein.").waitFor();
  await shot("koerper-leer");
  const field = page.getByRole("textbox", { name: "Gewicht heute in kg" });
  // Eating can be entered without a weight. What was typed survives the first weight.
  await page.getByRole("button", { name: "Milch 1 Glas" }).click();
  await page.getByText("8 g eingetragen.").waitFor();
  const grams = page.getByRole("textbox", { name: "Oder Protein in Gramm" });
  await grams.fill("12");
  await field.fill("7");
  await tap("Gewicht speichern");
  await page.getByText("Bitte eine Zahl von 30 bis 300.").waitFor();
  await field.fill("72,5");
  await tap("Gewicht speichern");
  await page.getByText("Gespeichert: 72,5 kg.").waitFor();
  const plain = async (where) => (await page.locator(where).innerText()).replace(/\s+/g, " ").trim();
  const today = page.getByRole("region", { name: "Protein heute" });
  await today.getByText("Dein Ziel: 115 bis 145 g am Tag").waitFor();
  assert.equal(await grams.inputValue(), "12");
  await tap("Rückgängig");
  await page.locator("p:focus", { hasText: "Rückgängig gemacht." }).waitFor();
  await today.getByText("Noch 115 g bis zum Ziel.").waitFor();
  // one tap counts at once and can be taken back
  await page.getByRole("button", { name: "Hähnchen 150 g: +35 g" }).click();
  await today.getByText("35 g eingetragen.").waitFor();
  assert.equal(await plain(".hero"), "35 g");
  await tap("Rückgängig");
  await page.getByText("Rückgängig gemacht.").waitFor();
  assert.equal(await plain(".hero"), "0 g");
  await page.getByRole("button", { name: "Hackfleisch" }).click();
  await page.getByRole("button", { name: "Eier 2 Stück" }).click();
  // the bar: asks once what the packet says, then remembers it
  await page.getByRole("button", { name: "Proteinriegel Wert eintragen" }).click();
  const perBar = page.getByRole("textbox", { name: "Protein pro Riegel in Gramm" });
  assert(await perBar.evaluate((e) => e === document.activeElement));
  await perBar.fill("0");
  await tap("Merken und eintragen");
  await page.getByText("Bitte eine Zahl von 1 bis 100.").waitFor();
  await shot("riegel");
  await perBar.fill("20");
  await tap("Merken und eintragen");
  await perBar.waitFor({ state: "detached" });
  await page.getByRole("button", { name: "Proteinriegel 1 Stück: +20 g" }).click();
  assert.equal(await plain(".hero"), "82 g");
  await grams.fill("301");
  await grams.press("Enter");
  await page.getByText("Bitte eine Zahl von 1 bis 300.").waitFor();
  await grams.fill("33,5");
  await grams.press("Enter");
  await today.getByText("33,5 g eingetragen.").waitFor();
  assert.equal(await plain(".hero"), "115,5 g");
  await today.getByText("Ziel geschafft.").waitFor();
  assert.equal(await page.getByRole("region", { name: "Protein pro Tag" }).count(), 0); // nothing to compare yet
  await page.getByText("Zuletzt 72,5 kg.").waitFor();
  await field.fill("72");
  await field.press("Enter"); // the same day again: it is corrected
  await page.getByText("Gespeichert: 72 kg.").waitFor();
  assert.equal(await page.evaluate(() => JSON.parse(localStorage["gym-log"]).weights.length), 1);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage["gym-log"]), now = s.weights[0].date;
    s.weights = [[60, 70], [45, 70.4], [31, 70.2], [20, 71.1], [9, 71.5], [0, 72]].map(([back, kg]) => ({ date: now - back * 86400000, kg }));
    s.meals = [...[130, 90, 0, 120, 60, 110].map((g, i) => ({ date: now - (6 - i) * 86400000, g })).filter((m) => m.g), ...s.meals];
    localStorage["gym-log"] = JSON.stringify(s);
  });
  await page.reload();
  await tap("Körper");
  await page.getByText(/^Seit .+: 2 kg mehr$/).waitFor();
  await inside("body weight");
  const week7 = page.getByRole("region", { name: "Protein pro Tag" });
  assert.equal(await week7.locator(".column").count(), 6);
  assert.equal(await week7.locator(".goal").count(), 1);
  assert.equal(`${await week7.locator(".value").textContent()} | ${await week7.locator(".point").innerText()}`, "115,5 g | Heute");
  const box7 = await week7.locator(".chart").boundingBox();
  await week7.locator(".chart").click({ position: { x: (box7.width * (12 + (316 / 7) * 5.5)) / 340, y: box7.height / 2 } });
  assert.equal(`${await week7.locator(".value").textContent()} | ${await week7.locator(".point").innerText()}`, "110 g | Gestern");
  await page.waitForTimeout(600);
  await shot("koerper");
  await page.locator("summary", { hasText: "Warum dieses Ziel?" }).click();
  await page.locator("summary", { hasText: "Gewichts-Einträge" }).click();
  await page.locator("summary", { hasText: "Protein-Einträge" }).click();
  await page.waitForTimeout(300);
  await shot("koerper-offen");
  await page.getByRole("button", { name: /^33,5 g Protein, Heute.+löschen$/ }).click();
  await page.locator("summary:focus", { hasText: "Protein-Einträge" }).waitFor(); // stays in the list
  assert.equal(await plain(".hero"), "82 g");
  await page.getByRole("button", { name: /^72 kg vom.+löschen$/ }).click();
  await page.locator("summary:focus", { hasText: "Gewichts-Einträge" }).waitFor();
  await page.getByText(/: 1,5 kg mehr$/).waitFor();
  // Only weights, no plan and no workout: restoring an older file asks first and can be undone.
  await page.evaluate(() => { const s = JSON.parse(localStorage["gym-log"]); localStorage["gym-log"] = JSON.stringify({ ...s, days: [], sessions: [], backup: undefined }); localStorage.removeItem("gym-log:vorher"); });
  await page.reload();
  await tap("Verlauf");
  await page.getByText("5 Gewichte sind noch nicht gesichert.").waitFor();
  const weights = () => page.evaluate(() => JSON.parse(localStorage["gym-log"]).weights?.length ?? 0);
  asked.length = 0;
  await page.locator("input[type=file]").setInputFiles(backup);
  await page.getByText("Sicherung eingespielt.").waitFor();
  assert(asked.length === 1 && asked[0].includes("Jetzt: kein Training, 5 Gewichte, 9-mal Protein"), asked.join());
  assert.equal(await weights(), 0);
  await tap("Einspielen rückgängig machen");
  await page.getByText("Rückgängig gemacht.").waitFor();
  assert.equal(await weights(), 5);
  assert.deepEqual(errors, []);
  await context.close();
  console.log(tag, "ok");
}

(async () => {
  const server = process.env.APP_URL ? null : spawn("node", ["node_modules/vite/bin/vite.js", "preview", "--port", "4175", "--strictPort"], { cwd: path.join(__dirname, "..") });
  let browser;
  try {
    let said = "";
    server?.stderr.on("data", (d) => { said += d; });
    const answers = () => fetch(URL).then((r) => r.ok, () => false);
    for (let i = 0; server && !(await answers()); i++) {
      if (i > 100) throw new Error(`The preview server does not start. ${said}`);
      await new Promise((r) => setTimeout(r, 200));
    }
    browser = await chromium.launch();
    const runs = await Promise.allSettled([
      walk(browser, "iphone", "iPhone 13"),
      walk(browser, "ipad", "iPad Mini"),
      walk(browser, "klein", "iPhone SE"),
    ]);
    for (const r of runs) if (r.status === "rejected") { console.error(r.reason); process.exitCode = 1; }
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server?.kill();
  }
})();
