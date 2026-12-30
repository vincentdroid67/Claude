// Prüft: Ein Lernstand aus Fassung 1 öffnet nach neuen Karten noch genau dieselbe Karte.
// Braucht Playwright und eine Kopie der alten Seite. Start: node test/lernstand.js <Ordner mit alter Fassung>
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const NEU = path.join(__dirname, '..'), ALT = process.argv[2];
const typ = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.woff2': 'font/woff2' };
const wurzel = { d: ALT };
const server = http.createServer((q, r) => { const p = path.join(wurzel.d, q.url.split('?')[0].slice(1) || 'index.html'); fs.readFile(p, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': typ[path.extname(p)] || 'text/plain', 'cache-control': 'no-store' }); r.end(e ? '' : b); }); });
const UMBENANNT = { 'text Verbrauch und Veränderung': 'text Ist mehr oder weniger da?', 'text Drei Stände vom Eigenkapital': 'text Eigenkapital mit allen Positionen' };
const karte = k => k.k === 'teil' ? `teil ${k.a.id} ${k.ti}` : k.k === 'quiz' ? 'quiz ' + (k.f.id || k.f.q) : k.k === 'satz' ? 'satz ' + k.id : k.k + ' ' + (k.t || '');
(async () => {
  await new Promise(f => server.listen(0, '127.0.0.1', f)); const url = `http://127.0.0.1:${server.address().port}/`, b = await chromium.launch(), s = await b.newPage(); const probleme = []; let n = 0;
  s.on('pageerror', e => probleme.push('Fehler: ' + e.message));
  await s.goto(url); await s.waitForFunction(() => globalThis.__t);
  const stand = await s.evaluate(`(() => { const karte = ${karte}, S = __t.S, aus = {}; S.saat = 12345; for (const u of I.EH) aus[u.n] = __t.karten(u.n).map(karte); return { S: JSON.parse(JSON.stringify(S)), aus }; })()`);
  wurzel.d = NEU;
  const laufe = async (i, dreh) => { // Alle Einheiten stehen auf Karte i, die Eingaben von damals liegen dabei
    const S = JSON.parse(JSON.stringify(stand.S)); for (const e in S.eh) { S.eh[e].i = Math.min(i, stand.aus[e].length - 1); S.eh[e].z = { i: S.eh[e].i, z: { v: { x: '1' }, s: {} }, s: S.saat }; } S.ts = 1;
    await s.evaluate(j => addEventListener('pagehide', () => localStorage.setItem('ibv-trainer-1', j)), JSON.stringify(S)); // nach dem Speichern der Seite selbst
    for (let k = 0; k < dreh; k++) { await s.goto(url + '?' + i + k); await s.waitForFunction(() => globalThis.__t); }
    return s.evaluate(`(() => { const karte = ${karte}, S = __t.S, aus = {}; for (const u of I.EH) { const k = __t.karten(u.n), i = (S.eh[u.n] || {}).i || 0; aus[u.n] = karte(k[Math.min(i, k.length - 1)]); } return aus; })()`);
  };
  const max = Math.max(...Object.values(stand.aus).map(l => l.length));
  for (let i = 0; i < max; i++) { const nun = await laufe(i, i % 7 ? 1 : 3); for (const e in stand.aus) { if (i >= stand.aus[e].length) continue; n++; const soll = UMBENANNT[stand.aus[e][i]] || stand.aus[e][i]; if (nun[e] !== soll) probleme.push(`Einheit ${e}, Karte ${i}: vorher „${stand.aus[e][i]}“, jetzt „${nun[e]}“`); } }
  console.log(`Kartenplätze geprüft: ${n}. Probleme: ${probleme.length}`); if (probleme.length) console.log(probleme.slice(0, 8).join('\n'));
  await b.close(); server.close(); process.exit(probleme.length ? 1 : 0);
})();
