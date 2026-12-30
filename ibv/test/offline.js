// Prüft die Web-App ohne Internet: node bauen.js dist && node test/offline.js dist
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), srv = require('./srv.js');
const ordner = path.resolve(process.argv[2] || 'dist');
const probleme = []; let geprueft = 0; const ck = (name, gut, mehr) => { geprueft++; if (!gut) probleme.push(name + (mehr === undefined ? '' : ': ' + JSON.stringify(mehr))); };

(async () => {
  let S = await srv(ordner); const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 820, height: 1180 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', reducedMotion: 'reduce' }), url = S.url; c.setDefaultTimeout(6000);
  /* Fremder Speicher auf derselben Adresse darf nicht gelöscht werden: Dort liegen auch die anderen Apps */
  const p = await c.newPage(); const fehler = []; p.on('pageerror', e => fehler.push(e.message));
  await p.goto(url); await p.evaluate(() => caches.open('andere-app').then(x => x.put('./fremd', new Response('da'))));
  const bereit = await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(r => setTimeout(r, 8000, false))])); ck('Offline-Speicher aktiv', bereit);
  if (!bereit) return ende();
  await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 5000 }).catch(() => ck('Offline-Speicher steuert die Seite', false));

  /* Handy-App: Name, Symbole, Startadresse */
  const m = await p.evaluate(async () => { const l = document.querySelector('link[rel=manifest]'); return l ? (await fetch(l.href)).json() : null; }); ck('Manifest', m && m.display === 'standalone' && m.start_url === './' && m.scope === './', m);
  for (const i of (m && m.icons) || []) ck('Symbol ' + i.src, fs.existsSync(path.join(ordner, i.src)));
  ck('Symbol fürs iPad', await p.evaluate(async () => { const l = document.querySelector('link[rel=apple-touch-icon]'); return !!l && (await fetch(l.href)).ok; }));
  ck('Suchmaschinen bleiben draußen', await p.evaluate(() => /noindex/.test((document.querySelector('meta[name=robots]') || {}).content || '')));

  /* Server aus: Alles muss vom Gerät kommen */
  S.zu(); await c.setOffline(true);
  await p.reload(); await p.waitForFunction(() => globalThis.__t, null, { timeout: 5000 }).catch(() => ck('Startet ohne Internet', false));
  ck('Startseite ohne Internet', await p.isVisible('.plan button[data-n="1"]')); await p.evaluate(() => document.fonts.ready);
  ck('Schriften ohne Internet', await p.evaluate(async () => (await Promise.all(['16px Trainer', '40px Titel'].map(f => document.fonts.load(f)))).every(x => x.length)));
  ck('Kein Claude-Chat in der Leiste', await p.evaluate(() => [...document.querySelectorAll('.nav button')].map(x => x.textContent).join() === 'Heute,Üben,Nachschlagen'));
  await p.goto(url + '#claude'); await p.reload(); await p.waitForFunction(() => globalThis.__t); ck('Alter Claude-Link führt zur Startseite', await p.isVisible('.plan'));
  ck('Nirgends steht, dass Claude hilft', await p.evaluate(() => { __t.geh('ueben'); document.querySelector('[data-p="p1"]').click(); const vorher = document.body.innerText; document.querySelector('#st').click(); const l = document.querySelectorAll('textarea'); const alles = vorher + document.body.innerText + [...l].map(x => x.placeholder).join(); __t.geh('heute'); return l.length > 0 && !/Claude/.test(alles); }));

  /* Lernstand übersteht einen Neustart ohne Internet */
  await p.goto(url); await p.click('.plan button[data-n="1"]'); await p.click('#un .haupt'); const karte = await p.evaluate(() => __t.S.eh[1].i); ck('Eine Karte weiter', karte > 0, karte);
  const p2 = await c.newPage(); p2.on('pageerror', e => fehler.push(e.message)); await p2.goto(url); await p2.waitForFunction(() => globalThis.__t); ck('Lernstand bleibt', await p2.evaluate(() => __t.S.eh[1].i) === karte); await p2.close();

  /* Vorlesen mit der Stimme des Geräts */
  const v = await c.newPage(); v.on('pageerror', e => fehler.push(e.message));
  await v.addInitScript(() => { const log = globalThis.__log = []; const s = { speak: u => { log.push([u.text, u.lang]); s.l.push(u); }, cancel: () => { const l = s.l; s.l = []; setTimeout(() => l.forEach(u => u.onerror && u.onerror({ error: 'canceled' })), 20); }, l: [] }; Object.defineProperty(globalThis, 'speechSynthesis', { value: s }); globalThis.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
  await v.goto(url); await v.waitForFunction(() => globalThis.__t); await v.evaluate(() => { __t.geh('heute'); document.querySelector('.plan button[data-n="1"]').click(); }); ck('Knopf zum Vorlesen', await v.isVisible('#ton'));
  if (await v.isVisible('#ton')) {
    const an = () => v.getAttribute('#ton', 'aria-pressed');
    await v.click('#ton'); ck('Liest auf Deutsch vor', await v.evaluate(() => __log.length > 1 && __log.every(x => x[1] === 'de-DE')), await v.evaluate(() => __log.length)); ck('Knopf ist an', await an() === 'true');
    await v.click('#ton'); ck('Zweiter Tipp stoppt', await an() === 'false');
    await v.click('#ton'); await v.waitForTimeout(80); ck('Altes Stoppen schaltet neues Vorlesen nicht aus', await an() === 'true');
    await v.evaluate(() => speechSynthesis.l.at(-1).onend()); ck('Knopf geht am Ende aus', await an() === 'false');
  }
  await v.close();

  /* Kann das Gerät nicht speichern, muss es da stehen. Es ist der einzige Speicher */
  const w = await c.newPage(); await w.goto(url); await w.waitForFunction(() => globalThis.__t); const warnt = () => w.evaluate(() => { __t.geh('heute'); return /nicht gespeichert/.test(document.querySelector('main').innerText); });
  ck('Keine Warnung, solange alles klappt', !await warnt()); await w.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('voll'); }; document.querySelector('#einst').click(); document.querySelector('button[data-gr="1"]').click(); }); ck('Warnung, wenn Speichern scheitert', await warnt()); await w.close();

  /* Neue Fassung: kommt beim nächsten Start, alter eigener Speicher ist weg, fremder bleibt */
  await c.setOffline(false); const neu = fs.mkdtempSync(path.join(require('os').tmpdir(), 'ibv-')); fs.cpSync(ordner, neu, { recursive: true });
  fs.writeFileSync(path.join(neu, 'stil.css'), fs.readFileSync(path.join(neu, 'stil.css'), 'utf8') + '\n:root{--neu:1}'); fs.writeFileSync(path.join(neu, 'sw.js'), fs.readFileSync(path.join(neu, 'sw.js'), 'utf8').replace(/ibv-[0-9a-f]+/, 'ibv-ffffffff'));
  S = await srv(neu, +new URL(url).port); await p.goto(url); const speicher = () => p.evaluate(async () => (await caches.keys()).sort().join());
  for (let i = 0; i < 40 && await speicher() !== 'andere-app,ibv-ffffffff'; i++) await p.waitForTimeout(250); ck('Speicher nach dem Update', await speicher() === 'andere-app,ibv-ffffffff', await speicher());
  await p.reload(); ck('Neue Fassung nach dem Neustart', await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--neu')) === '1'); ck('Lernstand nach dem Update', await p.evaluate(() => __t.S.eh[1].i) === karte);
  fs.rmSync(neu, { recursive: true });
  ck('Keine Skriptfehler', !fehler.length, fehler); ende();
  function ende() { console.log(`offline | geprüft: ${geprueft} | Probleme: ${probleme.length}`); probleme.forEach(x => console.log('  - ' + x)); S.zu(); b.close().then(() => process.exit(probleme.length ? 1 : 0)); }
})().catch(e => { console.log('FEHLER', e.message); process.exit(1); });
