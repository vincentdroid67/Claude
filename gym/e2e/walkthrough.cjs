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
  const target = (n) => page.locator(".target strong").nth(n).innerText();

  await page.goto(URL);
  await shot("leer");
  await tap("Beispielplan nehmen");
  await page.locator("h1:focus").waitFor(); // the button is gone, VoiceOver goes on at the title
  assert.equal(await target(0), "20 kg × 8");
  await page.locator(".target").first().click();
  await page.getByRole("textbox", { name: "kg" }).fill("0");
  await page.getByRole("textbox", { name: "kg" }).press("Enter");
  await page.locator(".target").nth(1).click();
  await page.getByRole("textbox", { name: "kg" }).fill("20");
  await page.locator(".target").nth(0).click();
  await page.getByRole("button", { name: "kg weniger" }).click({ force: true }); // greyed out at 0 kg, a finger can still tap it
  assert.equal(await target(1), "20 kg × 8", "a greyed-out button changes nothing");
  await page.getByRole("textbox", { name: "kg" }).fill("62,5");
  assert.equal(await target(1), "20 kg × 8", "half-typed numbers do not count");
  await tap("Wdh. mehr");
  assert.equal(await target(0), "62,5 kg × 9");
  assert.equal(await target(2), "62,5 kg × 8");
  await page.getByRole("textbox", { name: "kg" }).fill("");
  await tap("Wdh. weniger");
  await tap("Wdh. mehr");
  assert.equal(await target(0), "62,5 kg × 9", "an empty field keeps the old number");
  await page.getByText("Nicht geändert.").waitFor();
  await shot("satz-aendern");
  await tap("Satz 1 geschafft");
  await tap("Satz 2 geschafft");
  await shot("training");
  await page.reload();
  assert.equal(await page.locator(".plate[aria-pressed=true]").count(), 2, "ticks survive a reload");
  assert.equal(await page.locator(".ring").innerText(), "2/9");
  await tap("Training beenden");
  await page.getByRole("heading", { name: "Ganzkörper B" }).waitFor();
  await tap("Ganzkörper A");
  assert.equal(await target(0), "62,5 kg × 10");
  await tap("Satz 1 geschafft");
  await tap("Training beenden");

  await tap("Plan");
  await tap("Übung hinzufügen");
  await page.getByPlaceholder("z. B. Bankdrücken").fill("Klimmzug");
  await page.getByRole("checkbox").check();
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
  await tap("Satz 1 geschafft");
  await second.locator(".plate[aria-pressed=true]").waitFor({ timeout: 5000 });
  await tap("Satz 1 geschafft");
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
  await tap("Satz 1 geschafft");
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
