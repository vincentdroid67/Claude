// Prüft Proben, Üben, Nachschlagen, Einstellungen, Plan, Speichern und Claude im Browser. Braucht Playwright.
// Start: node test/seite.js <Breite> <hell|dunkel> <Schrift 0-2> [Ordner für Bilder]
const { chromium } = require('playwright'), path = require('path');
const srv = require('./srv.js'); const [, , breite = 390, farbe = 'hell', gr = 0, bilder] = process.argv;
const pr = []; let n = 0; const ck = (name, ok, info) => { n++; if (!ok) pr.push(name + (info !== undefined ? ': ' + JSON.stringify(info).slice(0, 300) : '')); };

(async () => {
  const S = await srv(path.resolve(__dirname, '..')), b = await chromium.launch();
  const neu = async (vor) => {
    const c = await b.newContext({ viewport: { width: +breite, height: 780 }, colorScheme: farbe === 'dunkel' ? 'dark' : 'light', locale: 'de-DE', timezoneId: 'Europe/Berlin' }), p = await c.newPage();
    p.on('pageerror', e => pr.push('JS-Fehler ' + e.message)); p.on('console', m => { if (m.type() === 'error') pr.push('Konsole ' + m.text()); });
    if (vor) await c.addInitScript(vor);
    await p.goto(S.url); await p.waitForFunction(() => globalThis.__t); await p.evaluate(g => { __t.S.set.gr = g; document.documentElement.dataset.gr = g; }, +gr); return p;
  };
  const breit = async (p, wo) => { const x = await p.evaluate(() => { const w = innerWidth, l = []; if (document.documentElement.scrollWidth > w) l.push('Seite ' + document.documentElement.scrollWidth); document.querySelectorAll('.scroll').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) l.push('Tabelle ' + e.textContent.slice(0, 40) + e.scrollWidth + '>' + e.clientWidth); }); document.querySelectorAll('button,p,li,td,th,h1,h2,label').forEach(e => { const r = e.getBoundingClientRect(); if (r.width && r.right > w + 1 && !e.closest('.scroll')) l.push('raus ' + e.textContent.slice(0, 30)); }); return l; }); ck('Breite ' + wo, !x.length, x); };
  const bild = async (p, name) => bilder && p.screenshot({ path: path.join(bilder, `seite-${breite}${farbe[0]}${gr}-${name}.png`), fullPage: true });

  /* Proben: alles richtig und alles leer */
  const probe = async (p, id, richtig) => {
    await p.evaluate(() => __t.geh('ueben')); await p.click(`[data-p="${id}"]`); await breit(p, id + ' Start'); await p.click('#st');
    for (let ai = 0; ai < 3; ai++) {
      await breit(p, `${id} Aufgabe ${ai + 1}`); if (richtig) await bild(p, `${id}-a${ai + 1}`);
      if (richtig) await p.evaluate(({ id, ai }) => { const a = __t.aufg(id)[ai]; a.teile.forEach((t, ti) => t.fs.forEach(f => { const e = document.querySelectorAll(`[data-id="${ai}.${ti}.${f.id}"]`); if (f.k === 'w') [...e].find(x => x.dataset.v === f.r).click(); else { e[0].value = f.k === 't' ? f.m : E.z(f.w, f.d); e[0].oninput(); e[0].onchange(); } })); }, { id, ai });
      if (ai < 2) await p.click('#wt'); else { await p.click('#ab'); await p.click('#abj'); }
    }
    const erst = await p.textContent('.gross'); if (richtig) await p.evaluate(() => document.querySelectorAll('[data-hh]').forEach(c => c.click()));
    const dann = await p.textContent('.gross'); await breit(p, id + ' Auswertung'); if (richtig) await bild(p, id + '-ende'); return [erst, dann];
  };
  const p = await neu();
  for (const id of ['p1', 'p2', 'p3']) { const r = await probe(p, id, true); ck(id + ' alles richtig = 32 Punkte', r[1] === '32 von 32', r); console.log(id, 'richtig:', r.join(' → ')); }
  const leer = await neu(); for (const id of ['p1', 'p2', 'p3']) { const r = await probe(leer, id, false); ck(id + ' leer = 0 Punkte', r[0] === '0 von 32', r); const v = await leer.evaluate(() => [...document.querySelectorAll('.vor [data-g]')].map(x => x.textContent)); ck(id + ' Übungsvorschläge', v.length === 3, v); }
  ck('Probe gilt als geschafft', await p.evaluate(() => !!(__t.S.eh[8].d && __t.S.eh[10].d)));

  /* Probe 3: gleiche Zahlen beim Weitermachen, neue Zahlen bei der nächsten */
  const q = await neu(), text = () => q.innerText('main'); await q.evaluate(() => __t.geh('ueben')); await q.click('[data-p="p3"]'); await q.click('#st'); const t1 = await text(); await q.click('#zu'); await q.reload(); await q.waitForFunction(() => globalThis.__t);
  await q.evaluate(() => { __t.S.saat = 99; __t.geh('ueben'); }); await q.click('[data-p="p3"]'); ck('Probe 3 behält ihre Zahlen', await text() === t1); for (let i = 0; i < 2; i++) await q.click('#wt'); await q.click('#ab'); await q.click('#abj'); ck('Probe 3 zählt nicht als Einheit', await q.evaluate(() => !Object.values(__t.S.eh).some(e => e.d)));
  ck('Knopf für neue Zahlen', /anderen Zahlen/.test(await q.innerText('#nochmal'))); await q.click('#nochmal'); await q.click('#st'); ck('Probe 3 hat danach neue Zahlen', await text() !== t1); await q.context().close();

  /* Startseite zeigt gelernte Karten. Lösung ansehen zählt nicht als Fehler. */
  const kl = await neu(); await kl.click('#los'); const neutral = await kl.evaluate(() => { const kn = t => [...document.querySelectorAll('#un button')].find(b => b.textContent === t); let texte = []; for (let n = 0; n < 60 && __t.P.i < 12; n++) { if (kn('Lösung')) { kn('Lösung').click(); texte.push(document.querySelector('#fb').textContent); } else if (kn('Weiter')) kn('Weiter').click(); else document.querySelector('.opt button').click(); } return { fe: __t.S.fe.length, sk: Object.keys(__t.S.sk).length, texte }; });
  ck('Angeschaut ist kein Fehler', !neutral.fe && !neutral.sk && neutral.texte.length && neutral.texte.every(x => x.startsWith('Angeschaut')), neutral); await kl.evaluate(() => __t.geh('heute')); const kst = await kl.innerText('#kst'); ck('Karten und Speichern sichtbar', /^12 von \d+ Karten gelernt. Das ist gespeichert.$/.test(kst), kst);
  const lage = await kl.evaluate(() => [...document.querySelectorAll('.pos')].map(x => [x.dataset.th, parseInt(x.querySelector('.gel').style.getPropertyValue('--f')), x.getAttribute('aria-label')])); ck('Gelernte Karten schraffiert', lage[0][1] > 10 && lage[0][1] < 50 && lage.slice(1).every(x => x[1] === 0) && /Prozent gelernt, 0 Prozent kannst du allein/.test(lage[0][2]), lage); ck('Startseite legt keine Einheit an', await kl.evaluate(() => Object.keys(__t.S.eh).join() === '1')); await breit(kl, 'Start angefangen'); await bild(kl, 'start-karten'); await kl.context().close();

  /* Üben: jeder Baustein, 4 Runden richtig */
  const g = await p.evaluate(() => Object.keys(I.SK).map(s => I.SK[s].g).filter((x, i, l) => l.indexOf(x) === i));
  for (const x of g) for (let r = 0; r < 3; r++) {
    await p.evaluate(() => __t.geh('ueben')); await p.click(`.sk [data-g="${x}"]`);
    const e = await p.evaluate(() => { const $$ = s => [...document.querySelectorAll(s)], kn = t => $$('#un button').find(b => b.textContent === t); let w = 0;
      while (__t.P.k[__t.P.i].k !== 'uende' && w++ < 30) { const k = __t.P.k[__t.P.i], z = () => __t.P.z[__t.P.i];
        if (k.k === 'satz') { kn('Vergleichen').click(); kn('Konnte ich').click(); continue; }
        const i0 = __t.P.i; __t.felder(k).forEach(f => { if (f.k === 'z') { const e = document.querySelector('#f-' + f.id); e.value = E.z(f.w, f.d); e.oninput(); } if (f.k === 'w') $$(`[data-w="${f.id}"] [data-o]`)[z().p[f.id].indexOf(f.r)].click(); }); if (kn('Prüfen')) kn('Prüfen').click(); if (!z().gut) return 'nicht richtig: ' + k.a.t; kn('Weiter').click(); if (__t.P.i === i0) return 'hängt'; }
      return document.querySelector('h1').textContent; });
    ck('Üben ' + x, e === 'Alles richtig' || e === 'Runde geschafft', e);
  }
  await p.evaluate(() => __t.geh('ueben')); await breit(p, 'Üben'); await bild(p, 'ueben');
  ck('Alle Bausteine sitzen', await p.evaluate(() => [...document.querySelectorAll('.sk small')].filter(x => x.textContent === 'sitzt').length) >= 18);
  await p.click('#schnell'); const fr = await p.evaluate(() => { let w = 0; while (__t.P.k[__t.P.i].k === 'quiz' && w++ < 20) { const k = __t.P.k[__t.P.i], z = __t.P.z[__t.P.i]; document.querySelectorAll('.opt button')[z.o.indexOf(k.f.r)].click(); document.querySelector('#un .haupt').click(); } return document.querySelector('h1').textContent; }); ck('Schnelle Fragen', /^(\d+) von \1 richtig$/.test(fr), fr);

  /* Nachschlagen: jedes Fachwort findbar */
  await p.evaluate(() => __t.geh('nachschlagen')); await p.evaluate(() => document.querySelectorAll('.zettel').forEach(d => d.open = true)); await breit(p, 'Nachschlagen'); await bild(p, 'zettel');
  for (const w of ['Agio', 'Betriebsstoff', 'Liquidität', 'Rückstellung', 'Entnahme', 'Jahresüberschuss rückwärts', 'Höchstwertprinzip', 'Stichtagskurs', 'Verwendung', 'teilweise', 'IFRS', '§ 256a', 'Starker Euro', 'Bonus', 'Mehrung']) { await p.fill('#su', w); ck('Suche ' + w, await p.evaluate(() => document.querySelector('#nix').hidden)); }
  await p.fill('#su', 'Quatschwort'); ck('Suche ohne Treffer', await p.isVisible('#nix') && !/Claude/.test(await p.innerText('#nix')));

  /* Startseite, Einstellungen, Plan */
  const h = await neu(() => { localStorage.setItem('ibv-trainer-1', JSON.stringify({ v: 1, gen: 0, ex: '2027-01-12', plan: {}, eh: { 1: { i: 0, d: 1 } }, sk: {}, fe: [], wd: {}, pr: {}, chat: [], set: { gr: 0 }, saat: 5, ts: 1 })); });
  await breit(h, 'Start'); await bild(h, 'start'); const spaet = await h.$('#neuplan');
  if (spaet) { await h.click('#neuplan'); const d = await h.evaluate(() => Object.values(__t.S.plan)); ck('Plan verteilt bis vor die Schulaufgabe', d.length === 10 && d.every((x, i) => x < '2027-01-12' && (!i || x >= d[i - 1])), d); console.log('Plan neu:', d.join(' ')); await h.evaluate(() => __t.geh('ueben')); const t = await h.textContent('main'); const w8 = d[6].split('-'); ck('Probe-Hinweis folgt dem Plan', t.includes(`${w8[2]}.${w8[1]}. auf.`), d[6]); await h.evaluate(() => __t.geh('heute')); }
  await h.click('#einst'); await breit(h, 'Einstellungen'); await h.click('button[data-gr="2"]'); ck('Schrift sehr groß', await h.evaluate(() => document.documentElement.dataset.gr === '2')); await h.fill('#ex', '2027-01-20'); await h.evaluate(() => document.querySelector('#ex').onchange({ target: document.querySelector('#ex') })); ck('Neuer Tag', await h.evaluate(() => __t.S.ex === '2027-01-20'));
  await h.click('#weg'); await h.click('#ja'); ck('Lernstand gelöscht', await h.evaluate(() => !Object.values(__t.S.eh).some(e => e.d) && __t.S.gen === 1)); ck('Ohne Claude kein Knopf', await h.evaluate(() => { __t.geh('claude'); return /nicht erreichbar/.test(document.body.textContent); }));

  /* Mitten in der Aufgabe neu laden */
  const m = await neu(); await m.click('.plan button[data-n="2"]'); await m.evaluate(() => { const i = __t.P.k.findIndex(k => k.k === 'teil'); __t.zeig(i); }); const f1 = await m.evaluate(() => { const f = __t.felder(__t.P.k[__t.P.i]).find(f => f.k === 'z'), e = document.querySelector('#f-' + f.id); e.value = '4711'; e.oninput(); e.onchange(); return [__t.P.i, f.id]; });
  await m.reload(); await m.waitForFunction(() => globalThis.__t); ck('Nach dem Neuladen gleiche Karte und Eingabe', JSON.stringify(await m.evaluate(id => [__t.P && __t.P.i, (document.querySelector('#f-' + id) || {}).value], f1[1])) === JSON.stringify([f1[0], '4711']));

  /* Karte mit Angaben sofort verlassen: kein Fehler. Zugeklappt bleibt zugeklappt. */
  const a = await neu(); for (let r = 0; r < 5; r++) { await a.click('.plan button[data-n="2"]'); await a.evaluate(() => { __t.zeig(__t.P.k.findIndex(k => k.k === 'teil')); __t.geh('heute'); }); await a.waitForTimeout(60); }
  await a.click('.plan button[data-n="2"]'); ck('Angaben bleiben zu', await a.evaluate(async () => { const i = __t.P.k.findIndex(k => k.k === 'teil'), w = () => new Promise(f => setTimeout(f, 60)); __t.zeig(i); await w(); document.querySelector('#ang').open = false; await w(); __t.zeig(i); return !document.querySelector('#ang').open; }));

  /* Mit Claude: Speichern in der Datenbank, zweites Gerät, Chat, Begründung prüfen, Vorlesen */
  const mock = () => { const L = () => JSON.parse(sessionStorage.getItem('db') || '{}'); const hoer = []; const snap = k => { const v = L()[k]; return { exists: !!v, data: () => v, metadata: { hasPendingWrites: false, fromCache: false } }; };
    globalThis.claude = { use: async n => n === 'user' ? { id: async () => 'u1' } : n === 'db' ? { doc: k => ({ set: async v => { const l = L(); l[k] = JSON.parse(JSON.stringify(v)); sessionStorage.setItem('db', JSON.stringify(l)); globalThis.gesetzt = (globalThis.gesetzt || 0) + 1; }, onSnapshot: f => { hoer.push(f); setTimeout(() => f(snap(k)), 20); } }) }
      : n === 'tts' ? { onState: f => { globalThis.ttsF = f; }, speak: async t => { globalThis.gesprochen = t; }, stop: () => { } }
        : n === 'sample' ? Object.assign(async (l, o) => { globalThis.frage = l; o.onText({ text: 'Hallo **Ant' }); return { text: '- Hallo **Antwort** <img src=x onerror=alert(1)>' }; }, { limits: async () => ({ images: { mediaTypes: ['image/png'] } }), json: async () => [{ punkte: [true, false, true], hinweis: 'Gut. <b>Fehlt</b> noch.' }] }) : null }; };
  const k = await neu(mock); await k.waitForTimeout(100); await k.click('.plan button[data-n="1"]'); await k.click('#un .haupt'); await k.waitForTimeout(1100);
  const dbs = await k.evaluate(() => JSON.parse(sessionStorage.getItem('db') || '{}')); const doc = dbs['data/users/u1/stand']; ck('Datenbank: Pfad und Aufbau', doc && typeof doc.ts === 'number' && JSON.parse(doc.j).eh[1].i === 1 && JSON.parse(doc.j).v === 1, Object.keys(dbs));
  await k.evaluate(() => { addEventListener('pagehide', () => localStorage.clear()); }); await k.reload(); await k.waitForFunction(() => globalThis.__t); await k.waitForTimeout(200); ck('Zweites Gerät holt den Stand', await k.evaluate(() => __t.S.eh[1] && __t.S.eh[1].i === 1));
  await k.click('.plan button[data-n="1"]'); ck('Knöpfe für Claude und Vorlesen', await k.isVisible('#frag') && await k.isVisible('#ton')); await k.click('#ton'); ck('Vorlesen', await k.evaluate(() => gesprochen && gesprochen.length > 1));
  await k.click('#frag'); await breit(k, 'Claude-Fenster'); await k.fill('#tx', 'Was ist eine Bilanz?'); await k.click('#se'); await k.waitForTimeout(100); const ch = await k.evaluate(() => [document.querySelector('#hilfe .chat').textContent, !!document.querySelector('#hilfe .chat img'), frage[0].content.includes('Jahresüberschuss rückwärts')]); ck('Claude antwortet als Text, nie als HTML', ch[0].includes('Antwort') && !ch[1] && ch[2], ch); await k.click('#hz');
  await k.evaluate(() => { const i = __t.karten(2).findIndex(x => x.k === 'satz'); __t.geh('heute'); document.querySelector('.plan button[data-n="2"]').click(); __t.zeig(i); }); await k.fill('#ka textarea', 'Mein Text'); await k.click('text=Vergleichen'); await k.click('[data-ki]'); await k.waitForTimeout(80); ck('Claude prüft die Begründung', await k.evaluate(() => [...document.querySelectorAll('[data-h]')].map(c => c.checked).join() === 'true,false,true' && !document.querySelector('[data-kir] b')));

  console.log(`seite ${breite} ${farbe} gr${gr} | geprüft: ${n} | Probleme: ${pr.length}`); [...new Set(pr)].forEach(x => console.log('  -', x)); await b.close(); S.zu();
})().catch(e => { console.log('ABBRUCH', e.message.slice(0, 600), pr); process.exit(1); });
