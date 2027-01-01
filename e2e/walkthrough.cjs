// Walk through the whole app on iPhone and iPad size (Playwright + Chromium) and fail on any problem.
// Usage: npm run e2e   (builds the app, starts "vite preview" on port 4173, runs this, stops the server)
//        APP_URL=https://vincentdroid67.github.io/Claude/ node e2e/walkthrough.cjs   (check the live site)
// Seeds an old-format (Leitner) backup through the UI, then uses every screen. Screenshots go to e2e/screenshots/.
const { chromium, devices } = require("playwright");
const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

const SP = path.join(__dirname, "screenshots");
fs.mkdirSync(SP, { recursive: true });
const URL = process.env.APP_URL || "http://localhost:4173/";
const failures = [];
/** Log a check; a falsy value counts as a failure. */
function ok(tag, what, value) {
  console.log(tag, `${what}:`, value);
  if (!value) failures.push(`${tag}: ${what}`);
}
const DAY = 86400000;
const TAP = 450; // the app ignores taps for 400 ms after its buttons change
const now = Date.now();

const words = [
  ["mesa", "Tisch; Schreibtisch", "la", "noun", "La mesa es grande.", "Der Tisch ist groß.", "caballo → Kabel"],
  ["perro", "Hund", "el", "noun", "Tengo un perro.", "Ich habe einen Hund."],
  ["embarazada", "schwanger", null, "adjective", "Mi hermana está embarazada.", "Meine Schwester ist schwanger.", null, ["false friend"]],
  ["tener", "haben", null, "verb", "Tengo dos hermanos.", "Ich habe zwei Brüder."],
  ["mañana", "morgen", null, "adverb"],
  ["casa", "Haus", "la", "noun"],
  ["entonces", "dann; also", null, "adverb"],
  ["la ventana", "Fenster", "la", "noun"],
  ["el problema", "Problem", "el", "noun"],
  ["hablar", "sprechen", null, "verb", "Hablo español.", "Ich spreche Spanisch."],
  ["agua", "Wasser", "el", "noun"],
  ["recordar", "(sich) erinnern", null, "verb"],
].map(([spanish, german, article, wordType, exampleEs, exampleDe, mnemonic, tags], i) => ({
  id: "w" + i, spanish: spanish.replace(/^(el|la) /, ""), german, article, wordType, exampleEs, exampleDe, mnemonic: mnemonic || undefined, tags: tags || [i % 2 ? "Unidad 2" : "Unidad 1"], createdAt: now - 10 * DAY + i,
}));
const cards = [];
const logs = [];
words.forEach((w, i) => {
  for (const direction of ["es-de", "de-es"]) {
    const id = `${w.id}-${direction}`;
    if (i < 7) {
      // learned with Leitner, due now
      const last = now - 3 * DAY;
      cards.push({ id, wordId: w.id, direction, state: "review", box: 2, due: now - 1000, lastReviewed: last, lapses: i === 2 ? 2 : 0, reps: 2 });
      logs.push({ id: id + "l1", cardId: id, timestamp: now - 5 * DAY, result: "correct", userAnswer: "", responseTimeMs: 1000 });
      logs.push({ id: id + "l2", cardId: id, timestamp: last, result: i === 2 ? "wrong" : "correct", userAnswer: "", responseTimeMs: 1000 });
      if (i === 2) logs.push({ id: id + "l3", cardId: id, timestamp: last + 1000, result: "wrong", userAnswer: "", responseTimeMs: 1000 });
    } else {
      cards.push({ id, wordId: w.id, direction, state: "new", box: 0, due: now, lapses: 0, reps: 0 });
    }
  }
});
// German prompt -> correct Spanish answer (with article)
const answers = Object.fromEntries(words.map((w) => [w.german, (w.article ? w.article + " " : "") + w.spanish]));
const backup = { app: "vokabeltrainer", version: 1, exportedAt: now, words, cards, logs, settings: { darkMode: false, newCardsPerDay: 3 } };
const backupFile = path.join(SP, "seed-backup.json");
fs.writeFileSync(backupFile, JSON.stringify(backup));


const CONJ = {
  hablar: { "yo": "hablo", "tú": "hablas", "él / ella": "habla", "nosotros": "hablamos", "vosotros": "habláis", "ellos / ellas": "hablan" },
  tener: { "yo": "tengo", "tú": "tienes", "él / ella": "tiene", "nosotros": "tenemos", "vosotros": "tenéis", "ellos / ellas": "tienen" },
  recordar: { "yo": "recuerdo", "tú": "recuerdas", "él / ella": "recuerda", "nosotros": "recordamos", "vosotros": "recordáis", "ellos / ellas": "recuerdan" },
};

async function run(deviceName, tag) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices[deviceName], deviceScaleFactor: 1, serviceWorkers: "block" });
  // Real recordings (Wikimedia): a stand-in that finds none, so the walkthrough needs no internet
  // and the device voice speaks. The lookups themselves are tested in tests/recordings.test.ts.
  await ctx.route(/wikimedia\.org/, (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ query: { pages: [] } }) }));
  const page = await ctx.newPage();
  const errors = [];
  const overflows = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("dialog", (d) => d.accept());
  const shot = async (name) => {
    if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) overflows.push(name);
    await page.screenshot({ path: path.join(SP, `${tag}-${name}.png`), fullPage: false });
  };
  const seen = new Set();
  let doubleTapChecked = false;
  let doubleTap = "not checked";
  let accentRows = 0;
  const once = async (name) => { if (!seen.has(name)) { seen.add(name); await shot(name); } };

  /** Answer any quiz screen until `endText` shows up. */
  async function play(prefix, endText, max = 150) {
    for (let n = 0; n < max; n++) {
      await page.waitForTimeout(60);
      if (await page.getByText(endText).count()) return true;
      if (await page.getByText(/^Neue (s Wort|Form)$/).count() || await page.getByText("Neues Wort").count() || await page.getByText("Neue Form").count()) {
        await once(`${prefix}-preview`);
        await page.waitForTimeout(TAP);
        await page.getByRole("button", { name: "Weiter" }).click();
        continue;
      }
      if (await page.getByRole("button", { name: "Umdrehen" }).count()) {
        await once(`${prefix}-flip-q`);
        await page.waitForTimeout(TAP);
        if (!doubleTapChecked) {
          // a double tap on "Umdrehen" must only flip, not answer
          doubleTapChecked = true;
          await page.getByRole("button", { name: "Umdrehen" }).dblclick();
          await page.waitForTimeout(100);
          doubleTap = (await page.getByRole("button", { name: "Gewusst", exact: true }).count()) === 1 ? "ok: only flipped" : "BUG: answered";
        } else {
          await page.getByRole("button", { name: "Umdrehen" }).click();
        }
        await once(`${prefix}-flip-a`);
        await page.waitForTimeout(TAP);
        await page.getByRole("button", { name: n % 4 === 0 ? "Nicht gewusst" : "Gewusst", exact: true }).click();
        if (await page.getByRole("button", { name: "Weiter" }).count()) {
          await once(`${prefix}-flip-missed`);
          await page.waitForTimeout(TAP);
          await page.getByRole("button", { name: "Weiter" }).click();
        }
        continue;
      }
      const input = page.getByLabel("Deine Antwort");
      if (await input.count()) {
        await once(`${prefix}-type-q`);
        accentRows = Math.max(accentRows, await page.locator('[aria-label="Sonderzeichen"]').count());
        const h1 = (await page.locator("h1").innerText()).trim();
        let right = answers[h1];
        if (CONJ[h1]) {
          const text = await page.locator("section").first().innerText();
          const person = Object.keys(CONJ[h1]).sort((a, b) => b.length - a.length).find((p) => text.includes(p));
          right = CONJ[h1][person];
        }
        const first = !seen.has(`${prefix}-type-a`);
        await input.fill(first ? "x" + (right ?? "") : right ?? "x");
        await page.getByRole("button", { name: "Prüfen" }).click();
        await once(`${prefix}-type-a`);
        await page.waitForTimeout(TAP);
        await page.getByRole("button", { name: "Weiter" }).click();
        continue;
      }
      const choice = page.locator('button[lang="de"]');
      if (await choice.count()) {
        await once(`${prefix}-q`);
        await choice.nth(n % 2).click();
        await once(`${prefix}-a`);
        await page.getByRole("button", { name: "Weiter" }).click();
        continue;
      }
    }
    return false;
  }

  // ---- seed (old Leitner backup) via "Alles ersetzen" ----
  await page.goto(URL + "#/data");
  let [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Backup einspielen" }).click()]);
  await chooser.setFiles(backupFile);
  await page.getByRole("button", { name: "Zusammenführen" }).waitFor();
  await shot("data-choice");
  await page.getByRole("button", { name: "Alles ersetzen" }).click();
  await page.getByText("Backup eingespielt").waitFor();

  // merge the same file again: nothing new
  [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.getByRole("button", { name: "Backup einspielen" }).click()]);
  await chooser.setFiles(backupFile);
  await page.getByRole("button", { name: "Zusammenführen" }).click();
  await page.getByText("Zusammengeführt").waitFor();
  console.log(tag, "merge:", await page.getByText("Zusammengeführt").innerText());
  await page.getByRole("button", { name: "Anleitung für Chatbot kopieren" }).click();
  await page.waitForTimeout(200);
  console.log(tag, "copy button:", await page.getByRole("button", { name: /Kopiert|Anleitung/ }).innerText(), "| fallback shown:", await page.getByText("Kopieren ging nicht").count());
  await shot("data");
  await page.getByText("Liste importieren (CSV)").scrollIntoViewIfNeeded();
  await shot("data-csv");

  // ---- normal learning ----
  await page.goto(URL + "#/");
  await page.getByRole("button", { name: "Lernen" }).waitFor();
  await page.waitForTimeout(300);
  await shot("home");
  await page.getByRole("button", { name: "Lernen" }).click();
  ok(tag, "learn finished", await play("learn", "Geschafft."));
  await shot("learn-done");

  // ---- practice hub ----
  await page.goto(URL + "#/practice");
  await page.waitForTimeout(400);
  await shot("practice");

  // exam
  await page.goto(URL + "#/exam");
  await page.getByRole("button", { name: "Unidad 1" }).click();
  await shot("exam-setup");
  await page.getByRole("button", { name: "Prüfung starten" }).click();
  ok(tag, "exam finished", await play("exam", "fertig."));
  await shot("exam-result");

  // listen
  await page.goto(URL + "#/listen");
  await page.waitForTimeout(300);
  await shot("listen-setup");
  await page.getByRole("button", { name: "Hören starten" }).click();
  ok(tag, "listen finished", await play("listen", "fertig."));
  await shot("listen-result");

  // mistakes
  await page.goto(URL + "#/mistakes");
  await page.waitForTimeout(400);
  await shot("mistakes");
  const practiseMistakes = page.getByRole("button", { name: /^Alle \d+ üben$/ });
  if (await practiseMistakes.count()) {
    await practiseMistakes.click();
    ok(tag, "mistakes finished", await play("mistakes-learn", "Geschafft."));
    await shot("mistakes-done");
  }

  // conjugation: the app fills in the forms by itself
  await page.goto(URL + "#/");
  await page.waitForTimeout(500);
  const conjButton = page.getByRole("button", { name: /^Verbformen üben \(\d+\)$/ });
  ok(tag, "home verb button", (await conjButton.count()) && (await conjButton.innerText()));
  await page.goto(URL + "#/conj");
  await page.waitForTimeout(300);
  await shot("conj");
  await page.getByRole("button", { name: /^tener/ }).click();
  await page.waitForTimeout(300);
  ok(tag, "editor shows tengo, tienes", (await page.getByLabel("yo", { exact: true }).inputValue()) === "tengo" && (await page.getByLabel("tú", { exact: true }).inputValue()) === "tienes");
  await shot("conj-edit");
  await page.goto(URL + "#/");
  await page.waitForTimeout(400);
  await conjButton.click();
  ok(tag, "conj finished", await play("conj", "Geschafft."));
  await shot("conj-done");

  // gap sentences
  await page.goto(URL + "#/cloze");
  await page.waitForTimeout(300);
  await shot("cloze-setup");
  console.log(tag, "cloze setup:", (await page.locator("p.text-mute").nth(1).innerText()));
  await page.getByRole("button", { name: "Lückensätze starten" }).click();
  const GAP = { "Tisch; Schreibtisch": "mesa", "Hund": "perro", "schwanger": "embarazada", "haben": "Tengo", "sprechen": "Hablo" };
  let gaps = 0;
  for (let n = 0; n < 10; n++) {
    await page.waitForTimeout(80);
    if (await page.getByText("Runde fertig.").count()) break;
    const sought = (await page.locator("span.text-ink").first().innerText()).trim();
    await shot(gaps === 0 ? "cloze-q" : "cloze-q2");
    await page.getByLabel("Fehlendes Wort").fill(gaps === 0 ? "x" : GAP[sought] ?? "x");
    await page.getByRole("button", { name: "Prüfen" }).click();
    await once("cloze-a");
    await page.waitForTimeout(450);
    await page.getByRole("button", { name: "Weiter" }).click();
    gaps++;
  }
  ok(tag, `cloze finished after ${gaps} answers`, await page.getByText("Runde fertig.").count());
  await shot("cloze-done");

  // free practice: random words and verb forms, nothing is saved
  const logsBefore = await page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open("vokabeltrainer");
    r.onsuccess = () => { const q = r.result.transaction("logs").objectStore("logs").count(); q.onsuccess = () => { res(q.result); r.result.close(); }; };
  }));
  await page.goto(URL + "#/free");
  await page.waitForTimeout(300);
  await shot("free-setup");
  await page.getByRole("button", { name: "Frei üben starten" }).click();
  ok(tag, "free finished", await play("free", "Runde fertig."));
  const logsAfter = await page.evaluate(() => new Promise((res) => {
    const r = indexedDB.open("vokabeltrainer");
    r.onsuccess = () => { const q = r.result.transaction("logs").objectStore("logs").count(); q.onsuccess = () => { res(q.result); r.result.close(); }; };
  }));
  ok(tag, `free practice saved nothing (${logsBefore} → ${logsAfter} logs)`, logsBefore === logsAfter);
  await shot("free-done");

  // test date
  await page.goto(URL + "#/exam-date");
  await page.waitForTimeout(300);
  await shot("examdate-empty");
  const d = new Date(Date.now() + 9 * 86400000);
  const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  await page.getByLabel("Datum").fill(iso);
  await page.getByRole("button", { name: "Unidad 1" }).click();
  await page.getByRole("button", { name: "Termin speichern" }).click();
  await page.getByText("Wörtern gelernt").waitFor();
  await shot("examdate");
  await page.goto(URL + "#/");
  await page.waitForTimeout(400);
  await shot("home-exam");
  ok(tag, "home exam line", await page.getByText(/^Test in \d+ Tagen$/).count());
  await page.goto(URL + "#/practice");
  await page.waitForTimeout(400);
  await shot("practice2");

  for (const [route, name] of [["#/words", "words"], ["#/stats", "stats"], ["#/settings", "settings"], ["#/add", "add"]]) {
    await page.goto(URL + route);
    await page.waitForTimeout(400);
    await shot(name);
  }
  ok(tag, `double tap (${doubleTap})`, doubleTap.startsWith("ok"));
  ok(tag, "no accent button row", accentRows === 0);
  ok(tag, `no console errors ${JSON.stringify(errors)}`, errors.length === 0);
  ok(tag, `nothing wider than the screen ${JSON.stringify(overflows)}`, overflows.length === 0);
  await browser.close();
}

/** Start "vite preview" unless APP_URL points somewhere else. */
async function startServer() {
  if (process.env.APP_URL) return null;
  // own process group: stopping it also stops vite under npx (else the server keeps running)
  const server = spawn("npx", ["vite", "preview", "--port", "4173", "--strictPort"], { cwd: path.join(__dirname, ".."), stdio: "ignore", detached: true });
  const stop = () => {
    try {
      process.kill(-server.pid);
    } catch {
      // already stopped
    }
  };
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(URL)).ok) return { stop };
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  stop();
  throw new Error("vite preview did not start (run npm run build first)");
}

(async () => {
  const server = await startServer();
  try {
    await run("iPhone 13", "iphone");
    await run("iPad (gen 7)", "ipad");
  } finally {
    server?.stop();
  }
  if (failures.length) {
    console.error(`\n✗ ${failures.length} problem(s):\n- ${failures.join("\n- ")}`);
    process.exit(1);
  }
  console.log("\n✓ iPhone and iPad: every check passed");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
