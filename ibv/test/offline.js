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

  /* Lernstand mitnehmen: Gerät A kopiert, Gerät B fügt ein. Beide ohne Internet */
  await c.setOffline(false); S = await srv(ordner, +new URL(url).port); const geraet = async (stand, rechte) => { const x = await b.newContext({ viewport: { width: 390, height: 844 }, locale: 'de-DE', timezoneId: 'Europe/Berlin', permissions: rechte ? ['clipboard-read', 'clipboard-write'] : [] }); x.setDefaultTimeout(6000); const q = await x.newPage(); q.on('pageerror', e => fehler.push(e.message)); if (stand) await q.addInitScript(s => { if (!localStorage.getItem('ibv-trainer-1')) localStorage.setItem('ibv-trainer-1', s); }, JSON.stringify(stand)); await q.goto(url); await q.waitForFunction(() => globalThis.__t); await q.evaluate(() => navigator.serviceWorker.ready.then(() => 1)); await x.setOffline(true); await q.evaluate(() => __t.geh('heute')); await q.click('#einst'); return q; };
  const basis = { v: 1, gen: 0, ex: '2027-01-12', plan: { 1: '2026-12-30' }, eh: { 1: { i: 0, d: 5, fa: 2 }, 2: { i: 9, fa: 2 } }, sk: { oe: [1, 1, 1, 1], v5: [1, 0] }, fe: [{ s: 'v5', a: 'Test', l: 'RW', t: 3 }], wd: {}, pr: {}, chat: [], set: { gr: 1 }, saat: 5, ts: 1e12 };
  const A = await geraet(basis, true); await A.click('#mk'); const text = await A.evaluate(() => navigator.clipboard.readText()); ck('Code ist in der Zwischenablage', /^IBV1\./.test(text), text.slice(0, 12)); ck('Bestätigung beim Kopieren', /Kopiert/.test(await A.innerText('#mks')));
  const nimm = async (q, x) => { await q.fill('#mc', x); await q.click('#mn'); return q.innerText('#ms'); }, was = q => q.evaluate(() => { const { eh, sk, fe, ex, plan, set, gen } = __t.S; return { eh, sk, fe, ex, plan, set, gen }; });
  const B = await geraet(null, false); ck('Leeres Feld', /zuerst/.test(await nimm(B, ''))); ck('Falscher Code', /kein Lernstand-Code/.test(await nimm(B, 'Hallo'))); ck('Halber Code', /nicht vollständig/.test(await nimm(B, text.slice(0, 90)))); ck('Falsche Codes ändern nichts', await B.evaluate(() => !Object.keys(__t.S.sk).length));
  await B.click('button[data-gr="2"]'); ck('Übernommen', /Übernommen.*1 von 11 Einheiten/s.test(await nimm(B, text)), await B.innerText('#ms')); const nach = await was(B); ck('Neues Gerät hat den ganzen Stand', nach.eh[1].d === 5 && nach.eh[2].i === 9 && JSON.stringify([nach.sk, nach.fe, nach.plan, nach.set]) === JSON.stringify([basis.sk, basis.fe, basis.plan, basis.set]), nach);
  await B.reload(); await B.waitForFunction(() => globalThis.__t); ck('Bleibt nach dem Neustart', JSON.stringify((await was(B)).sk) === JSON.stringify(basis.sk)); await B.evaluate(() => __t.geh('heute')); ck('Weiter mit Einheit 2', /Vorräte/.test(await B.innerText('h1')) && await B.innerText('#los') === 'Weiterlernen');
  const D = await geraet({ ...basis, gen: 2, eh: { 1: { i: 3, fa: 2 }, 3: { i: 0, d: 7, fa: 2 } }, sk: { oe: [0], kv: [1, 1] }, fe: [], ts: 1.5e12 }, false); await nimm(D, text); const z = await was(D); ck('Zusammenführen löscht nichts', z.eh[1].d === 5 && z.eh[2].i === 9 && z.eh[3].d === 7 && z.sk.kv.length === 2 && z.sk.v5.length === 2 && z.gen === 2, z);
  await D.evaluate(() => { document.querySelector('#weg').click(); document.querySelector('#ja').click(); }); await D.click('#einst'); await nimm(D, text); ck('Sicherung holt Gelöschtes zurück', (await was(D)).eh[1].d === 5);
  /* Beide Geräte kannten oe und v5. Das eine hat danach oe geübt, das andere v5. Nach dem Tausch haben beide beides. */
  const paar = { ...basis, eh: {}, plan: {} }, x1 = { ...paar, sk: { oe: [0, 0], v5: [0, 1, 1] }, sz: { oe: 10, v5: 40 }, fe: [{ s: 'oe', a: 'x', l: 'alt', t: 9 }], set: { gr: 0 }, ts: 1.4e12 }, x2 = { ...paar, sk: { oe: [0, 0, 1, 1], v5: [0] }, sz: { oe: 30, v5: 20 }, fe: [{ s: 'v5', a: 'x', l: 'alt', t: 19 }], set: { gr: 1 }, ts: 1.3e12 };
  for (const [name, ohne] of [['', {}], [' (ohne Zeiten, vor dem Update)', { sz: undefined }]]) {
  const G = await geraet({ ...x1, ...ohne }, true), H = await geraet({ ...x2, ...ohne }, true), hole = async q => { await q.click('#mk'); return q.evaluate(() => navigator.clipboard.readText()); }, g1 = await hole(G), h1 = await hole(H); await nimm(G, h1); await nimm(H, g1); const [zg, zh] = [await was(G), await was(H)], soll = JSON.stringify({ oe: [0, 0, 1, 1], v5: [0, 1, 1] });
  ck('Beide gelernt: Gerät 1 hat beides' + name, JSON.stringify(zg.sk) === soll && !zg.fe.length, zg); ck('Beide gelernt: Gerät 2 hat beides' + name, JSON.stringify(zh.sk) === soll && !zh.fe.length, zh); ck('Jedes Gerät behält seine Schriftgröße', zg.set.gr === 0 && zh.set.gr === 1); await G.context().close(); await H.context().close(); }
  /* Teilen: gibt den Code weiter, Abbrechen meldet nichts */
  const T = await geraet(basis, false); await T.evaluate(() => { navigator.share = async d => { globalThis.geteilt = d.text; if (globalThis.stopp) throw new DOMException('x', 'AbortError'); }; __t.geh('heute'); }); await T.click('#einst'); await T.click('#mg'); ck('Teilen gibt den Code weiter', await T.evaluate(() => !!M.lesen(geteilt).stand && /Geteilt/.test(document.querySelector('#mks').textContent)));
  await T.evaluate(() => { globalThis.stopp = 1; document.querySelector('#mks').textContent = ''; }); await T.click('#mg'); await T.waitForTimeout(80); ck('Teilen abgebrochen: keine Meldung', await T.evaluate(() => !document.querySelector('#mks').textContent && document.querySelector('#mt').hidden)); await T.context().close();
  const F = await geraet(basis, false); await F.evaluate(() => { navigator.clipboard.writeText = () => Promise.reject(new Error('gesperrt')); }); await F.click('#mk'); ck('Ohne Zwischenablage steht der Code da', /^IBV1\./.test(await F.inputValue('#mt').catch(() => ''))); for (const q of [A, B, D, F]) { ck('Nichts ragt raus', await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); await q.context().close(); } S.zu(); await c.setOffline(true);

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
