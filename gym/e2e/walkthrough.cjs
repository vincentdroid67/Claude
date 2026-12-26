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
  page.on("dialog", (d) => d.accept());
  const tap = (name, exact = true) => page.getByRole("button", { name, exact }).first().click();
  const shot = async (name) => {
    const wide = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    assert(!wide, `${name}: page scrolls sideways`);
    await page.screenshot({ path: path.join(shots, `${tag}-${name}.png`), fullPage: name === "verlauf", animations: "disabled" });
  };
  // "20 kg 8 Wdh."
  const target = async (n) => (await page.locator(".target").nth(n).innerText()).replace(/\s+/g, " ").trim();
  const box = (name) => page.getByRole("checkbox", { name, exact: true }).first();
  const kg = page.getByRole("textbox", { name: "kg", exact: true });

  await page.goto(URL);
  // The plan is there from the first start.
  await page.getByRole("heading", { name: "Tag 1" }).waitFor();
  assert.equal(await page.locator(".ring").innerText(), "0/20");
  assert.equal(await target(0), "30 kg 8 Wdh.");
  assert.equal(await target(4), "+5 kg 8 Wdh.");
  assert.equal(await target(8), "2 × 10 kg 10 Wdh.");
  assert.equal(await target(14), "Gewicht? 12 Wdh.");
  assert.equal(await target(17), "40 Sek.");
  await shot("start");
  // An unknown weight is asked for, then it goes to all sets.
  await page.locator(".target").nth(14).click();
  await kg.fill("22,5");
  await kg.press("Enter");
  assert.equal(await target(16), "22,5 kg 12 Wdh.");
  const secondSet = () => page.locator(".plate").nth(1).evaluate((e) => Math.round(e.getBoundingClientRect().top + scrollY));
  const before = await secondSet();
  await box("Satz 1 geschafft").check();
  assert.equal(await secondSet(), before, "the first tick must not move the next set");
  // Drag the lens of the tab bar to "Plan" with one finger, without lifting it.
  const bar = await page.locator("nav").boundingBox();
  await page.mouse.move(bar.x + bar.width / 6, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.move(bar.x + bar.width * 0.4, bar.y + bar.height / 2, { steps: 6 });
  await page.waitForTimeout(250);
  await shot("linse");
  // Let go far away from the bar: nothing happens.
  await page.mouse.move(bar.x + bar.width / 2, bar.y + (bar.y > 300 ? -200 : 300), { steps: 3 });
  await page.mouse.up();
  await page.getByRole("heading", { name: "Tag 1" }).waitFor();
  assert.equal(await page.locator("nav [aria-current]").innerText(), "Heute");
  await page.mouse.move(bar.x + bar.width / 6, bar.y + bar.height / 2);
  await page.mouse.down();
  await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2, { steps: 9 });
  await page.mouse.up();
  await page.getByRole("heading", { name: "Dein Plan" }).waitFor();
  await tap("Tag löschen");
  await tap("Tag löschen");
  await tap("Heute");
  await shot("leer");
  await tap("Plan mit 2 Tagen nehmen");
  await page.locator("h1:focus").waitFor(); // the button is gone, VoiceOver goes on at the title
  await page.reload();
  await page.getByRole("heading", { name: "Tag 2" }).waitFor(); // Tag 1 was saved when it was deleted
  assert.equal(await page.locator(".segments button").count(), 2, "the plan is added once");
  // The rest uses a plan of its own, with a range of repetitions.
  await page.evaluate(() => {
    const ex = (id, name) => ({ id, name, sets: 3, repMin: 8, repMax: 12, startWeight: 20, step: 2.5, bodyweight: false });
    localStorage["gym-log"] = JSON.stringify({ version: 1, planned: true, sessions: [], active: null, days: [
      { id: "a", name: "Ganzkörper A", exercises: [ex("1", "Kniebeuge"), ex("2", "Bankdrücken"), ex("3", "Rudern")] },
      { id: "b", name: "Ganzkörper B", exercises: [ex("4", "Beinpresse"), ex("5", "Schulterdrücken"), ex("6", "Latzug")] },
    ] });
  });
  await page.reload();
  assert.equal(await target(0), "20 kg 8 Wdh.");
  await page.locator(".target").first().click();
  await kg.fill("0");
  await kg.press("Enter");
  await page.locator(".target").nth(1).click();
  await kg.fill("20");
  await page.locator(".target").nth(0).click();
  await kg.hover(); // waits until the row has finished opening
  await page.getByRole("button", { name: "kg weniger" }).click({ force: true }); // greyed out at 0 kg, a finger can still tap it
  assert.equal(await target(1), "20 kg 8 Wdh.", "a greyed-out button changes nothing");
  await kg.fill("62,5");
  assert.equal(await target(1), "20 kg 8 Wdh.", "half-typed numbers do not count");
  await tap("Wdh. mehr");
  assert.equal(await target(0), "62,5 kg 9 Wdh.");
  assert.equal(await target(2), "62,5 kg 8 Wdh.");
  await kg.fill("");
  await tap("Wdh. weniger");
  await tap("Wdh. mehr");
  assert.equal(await target(0), "62,5 kg 9 Wdh.", "an empty field keeps the old number");
  await page.getByText("Nicht geändert.").waitFor();
  await shot("satz-aendern");
  await box("Satz 1 geschafft").check();
  await box("Satz 2 geschafft").check();
  await shot("training");
  await page.reload();
  assert.equal(await page.locator(".plate :checked").count(), 2, "ticks survive a reload");
  assert.equal(await page.locator(".ring").innerText(), "2/9");
  await tap("Training beenden");
  await page.getByRole("heading", { name: "Ganzkörper B" }).waitFor();
  await tap("Ganzkörper A");
  assert.equal(await target(0), "62,5 kg 10 Wdh.");
  await box("Satz 1 geschafft").check();
  await tap("Training beenden");

  await tap("Plan");
  await tap("Übung hinzufügen");
  await page.getByPlaceholder("z. B. Bankdrücken").fill("Klimmzug");
  await page.getByRole("combobox", { name: "Gewicht" }).selectOption("none");
  await page.getByRole("checkbox", { name: "Sekunden zählen" }).check();
  assert.equal(await page.getByRole("textbox", { name: "Sek. von" }).inputValue(), "30");
  await page.getByRole("checkbox", { name: "Sekunden zählen" }).uncheck();
  await page.getByRole("textbox", { name: "Wdh. bis" }).tap(); // a tap selects the old number
  await page.keyboard.type("15");
  await page.keyboard.press("Enter");
  assert.equal(await page.getByRole("textbox", { name: "Wdh. bis" }).inputValue(), "15");
  assert.equal(await page.getByRole("textbox", { name: "Wdh. von" }).inputValue(), "8");
  await shot("plan");
  await tap("Fertig");

  await tap("Verlauf");
  await page.locator(".chart").waitFor();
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
    localStorage["gym-log"] = JSON.stringify(s);
  });
  await page.reload();
  await tap("Verlauf");
  await shot("verlauf");
  // the ring counts only what is in the plan: a deleted exercise must not fill it
  await tap("Heute");
  await box("Satz 1 geschafft").check();
  assert.equal(await page.locator(".ring").innerText(), "1/9");
  await tap("Plan");
  await page.locator(".plan-row", { hasText: "Beinpresse" }).click();
  await tap("Übung löschen");
  await tap("Heute");
  assert.equal(await page.locator(".ring").innerText(), "0/6");
  await page.getByRole("button", { name: "Training beenden" }).waitFor();
  assert.deepEqual(errors, []);
  await context.close();
  console.log(tag, "ok");
}

(async () => {
  const server = process.env.APP_URL ? null : spawn("node", ["node_modules/vite/bin/vite.js", "preview", "--port", "4175", "--strictPort"], { cwd: path.join(__dirname, "..") });
  let browser;
  try {
    for (let i = 0; server && i < 50 && !(await fetch(URL).then((r) => r.ok, () => false)); i++) await new Promise((r) => setTimeout(r, 200));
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
