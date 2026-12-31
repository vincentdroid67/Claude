// Lernt alle Einheiten im Browser durch und prüft jede Karte. Braucht Playwright.
// Start: node test/lernen.js <richtig|falsch|loesung> <Breite> <hell|dunkel> <Schrift 0-2> [Ordner für Bilder]
const { chromium } = require('playwright'), path = require('path');
const srv = require('./srv.js');
const [, , modus = 'richtig', breite = 390, farbe = 'hell', gr = 0, bild] = process.argv;

const schau = () => {
  const P = __t.P; if (!P) return null;
  const k = P.k[P.i], w = innerWidth, zu = [];
  if (document.documentElement.scrollWidth > w + 0.5) zu.push('Seite breiter: ' + document.documentElement.scrollWidth);
  document.querySelectorAll('.scroll').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) zu.push('Tabelle breiter: ' + e.scrollWidth + ' statt ' + e.clientWidth); });
  document.querySelectorAll('button,p,li,td,th,h1,h2,label,summary,legend').forEach(e => {
    const r = e.getBoundingClientRect();
    if (r.width && (r.right > w + 1 || r.left < -1) && !e.closest('.scroll')) zu.push('ragt raus: ' + e.textContent.slice(0, 40));
    if (r.width && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.closest('.scroll')) zu.push('Text zu breit: ' + e.tagName + ' ' + e.textContent.slice(0, 40));
  });
  return { k: k.k, i: P.i, t: k.t || (k.a && k.a.t + ' ' + k.ti) || (k.f && k.f.q) || k.id || '', zu };
};

const mach = modus => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const P = __t.P, k = P.k[P.i], i0 = P.i, haupt = () => $('#un .haupt'), kn = t => $$('#un button').find(b => b.textContent === t);
  if (k.k === 'text') haupt().click();
  else if (k.k === 'quiz') {
    const z = P.z[i0], x = modus === 'richtig' ? z.o.indexOf(k.f.r) : z.o.findIndex(o => o !== k.f.r);
    $$('.opt button')[x].click(); const t = $('#fb').textContent;
    if (modus === 'richtig' ? !t.startsWith('Stimmt') : !t.startsWith('Noch nicht')) return 'Rückmeldung: ' + t;
    haupt().click();
  } else if (k.k === 'satz') {
    const t = $('#ka textarea'); t.value = 'Test'; t.oninput(); kn('Vergleichen').click(); $$('[data-h]').forEach(c => c.click());
    (modus === 'falsch' ? kn('Nochmal üben') : kn('Konnte ich')).click();
  } else if (k.k === 'ordnen') {
    for (let j = 0; j < k.items.length; j++) {
      if (modus === 'falsch' && j === 0) { $$('.chips button').find(b => +b.dataset.i !== 0).click(); if (!$('.rm.falsch')) return 'keine Fehlermeldung beim Ordnen'; }
      $$('.chips button').find(b => +b.dataset.i === j).click();
    }
    haupt().click();
  } else if (k.k === 'teil') {
    const fs = __t.felder(k);
    const setz = (f, w) => { const e = $('#f-' + f.id); if (e.readOnly) return; e.value = w; e.oninput(); };
    const wahl = (f, r) => { const o = P.z[i0].p[f.id], x = o.findIndex(q => r ? q === f.r : q !== f.r), b = $$(`[data-w="${f.id}"] button[data-o]`)[x]; if (!b.disabled) b.click(); };
    if (modus === 'loesung') {
      if (kn('Tipp')) kn('Tipp').click();
      if (!$('.rm.tipp') && fs.some(f => f.k !== 't' && f.tip)) return 'kein Tipp sichtbar';
      if (kn('Lösung')) kn('Lösung').click();
    } else {
      if (modus === 'falsch') {
        fs.forEach(f => { if (f.k === 'z') setz(f, E.z(f.w * 3 + 7, 2)); if (f.k === 'w') wahl(f, 0); });
        if (kn('Prüfen')) kn('Prüfen').click();
        const m = $$('.rm.falsch'); if (!m.length && fs.some(f => f.k !== 't')) return 'keine Fehlermeldung';
        if (m.some(x => !x.textContent.trim())) return 'leere Fehlermeldung';
      }
      fs.forEach(f => { if (f.k === 'z') setz(f, E.z(f.w, f.d)); if (f.k === 'w') wahl(f, 1); if (f.k === 't') { const b = $(`[data-vgl="${f.id}"]`); if (b) b.click(); } });
      if (kn('Prüfen')) kn('Prüfen').click();
    }
    const t = $('#fb').textContent;
    if (!P.z[i0].fertig) return 'nicht fertig: ' + t + ' ' + $$('.rm.falsch').map(x => x.textContent).join(' | ');
    if (modus === 'richtig' && !t.startsWith('Alles richtig')) return 'nicht alles richtig: ' + t;
    if (modus !== 'richtig' && fs.some(f => f.k !== 't') && !t.startsWith(modus === 'loesung' ? 'Angeschaut' : 'Geschafft')) return 'falsches Lob: ' + t;
    kn('Weiter').click();
  } else if (k.k === 'ende') { kn('Zur Übersicht').click(); return null; }
  else return 'unbekannte Karte ' + k.k;
  return __t.P && __t.P.i === i0 ? 'Karte bleibt stehen' : null;
};

(async () => {
  const S = await srv(path.resolve(__dirname, '..')), b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: +breite, height: +breite > 700 ? 1100 : 760 }, colorScheme: farbe === 'dunkel' ? 'dark' : 'light', locale: 'de-DE', timezoneId: 'Europe/Berlin' });
  const p = await c.newPage(), pr = [];
  p.on('pageerror', e => pr.push('JS-Fehler ' + e.message)); p.on('console', m => { if (m.type() === 'error') pr.push('Konsole ' + m.text()); });
  await p.goto(S.url); await p.waitForFunction(() => globalThis.__t);
  await p.evaluate(g => { __t.S.set.gr = g; document.documentElement.dataset.gr = g; }, +gr);
  let karten = 0, shots = 0; const t0 = Date.now(), je = {};
  for (const n of [1, 2, 3, 4, 5, 6, 7, 9, 11]) {
    await p.evaluate(() => __t.geh('heute')); await p.click(`.plan button[data-n="${n}"]`);
    for (let wache = 0; wache < 200; wache++) {
      const k = await p.evaluate(schau); if (!k) break;
      karten++; je[n] = (je[n] || 0) + 1; k.zu.forEach(z => pr.push(`E${n} #${k.i} ${k.k} "${k.t.slice(0, 50)}": ${z}`));
      if (bild) { shots++; await p.screenshot({ path: path.join(bild, `${breite}${farbe[0]}${gr}-${String(n).padStart(2, '0')}-${String(k.i).padStart(2, '0')}.png`), fullPage: true }); }
      const e = await p.evaluate(mach, modus);
      if (e) { pr.push(`E${n} #${k.i} "${k.t}": ${e}`); if (/bleibt|nicht fertig|unbekannt/.test(e)) break; }
      if (k.k === 'ende') break;
    }
    if (!await p.evaluate(n => !!(__t.S.eh[n] && __t.S.eh[n].d), n)) pr.push('Einheit ' + n + ' nicht als fertig gespeichert');
  }
  const st = await p.evaluate(() => ({ sk: Object.keys(I.SK).map(s => s + ':' + (__t.S.sk[s] || []).slice(-4).join('')).join(' '), fe: __t.S.fe.length }));
  console.log(modus, breite, farbe, 'gr' + gr, '| Karten', karten, JSON.stringify(je), '| Bilder', shots, '|', ((Date.now() - t0) / 1000).toFixed(0) + ' s | Probleme', pr.length, '\n  ', st.sk, '| Fehlerliste', st.fe);
  [...new Set(pr)].slice(0, 40).forEach(x => console.log('  -', x));
  await b.close(); S.zu();
})();
