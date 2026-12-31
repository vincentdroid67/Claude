// Prüft den Code zum Mitnehmen des Lernstands.
// Start: node test/mitnehmen.js
const E = require('../engine.js'); global.E = E;
const I = require('../inhalt.js'); global.I = I; require('../probe.js');
const M = require('../mitnehmen.js');
const probleme = []; let geprueft = 0;
const gleich = (name, ist, soll) => { geprueft++; const a = JSON.stringify(ist), b = JSON.stringify(soll); if (a !== b) probleme.push(`${name}: ${a} statt ${b}`); };
const code = o => M.siegeln(JSON.stringify(o));

const f = I.FRAGEN[0].id, stand = { v: 1, gen: 3, ex: '2027-01-12', plan: { 1: '2026-12-30' }, eh: { 1: { i: 0, fa: 2, d: 5, vor: { vorrat: 0 } }, 2: { i: 7, fa: 2, z: { i: 7, z: { v: { x: '1' } } } } }, sk: { oe: [1, 0, 1] }, sz: { oe: 900 },
  fe: [{ s: 'oe', a: 'Schoki AG', l: 'Ø-Wert „neu“', t: 9 }], wd: { [f]: { r: 1, f: 0, t: 4 } }, pr: { p1: { start: 1, ts: 2, ai: 1, v: { '0.0.b': 'Größer & <b>kleiner</b> ✓' } }, p3: { start: 1, ts: 2, n: 123456789, v: {} } }, chat: [{ r: 'u', t: 'privat' }], set: { gr: 1 }, saat: 42, ts: 1000, wo: { eh: 2 } };

/* Hin und zurück */
const c = M.packen(stand), r = M.lesen(c);
gleich('Hin und zurück', r.stand, { v: 1, ex: stand.ex, plan: stand.plan, eh: { 1: { i: 0, fa: 2, d: 5 }, 2: { i: 7, fa: 2 } }, sk: stand.sk, sz: stand.sz, fe: stand.fe, wd: stand.wd, pr: stand.pr, set: stand.set, saat: 42, ts: 1000 });
gleich('Nur einfache Zeichen', /^IBV1\.[0-9a-f]{8}\.[\w-]+\.$/.test(c), true);
gleich('Chat bleibt privat', /privat/.test(JSON.stringify(r)), false);
gleich('Leerer Lernstand', M.lesen(M.packen({ v: 1, gen: 0, ex: '2027-01-12', plan: {}, eh: {}, sk: {}, fe: [], wd: {}, pr: {}, chat: [], set: { gr: 0 }, saat: 1, ts: 0 })).stand.eh, {});

/* Beim Verschicken kommen Umbrüche und Text dazu */
gleich('Mit Umbrüchen', M.lesen(c.replace(/(.{60})/g, '$1\n')).stand, r.stand);
gleich('Mit Text drumherum', M.lesen('Mein Code: ' + c + ' Viele Grüße').stand, r.stand);

/* Falsche Codes */
gleich('Leer', M.lesen('  ').fehler, 'leer'); gleich('Kein Code', M.lesen('Hallo').fehler, 'fremd'); gleich('Kein Text', M.lesen(null).fehler, 'leer');
for (const n of [9, 20, 60, c.length - 1]) gleich('Abgeschnitten nach ' + n, M.lesen(c.slice(0, n)).fehler, 'kaputt');
gleich('Ein Zeichen falsch', M.lesen(c.slice(0, 40) + (c[40] === 'A' ? 'B' : 'A') + c.slice(41)).fehler, 'kaputt');
gleich('Kein JSON', M.lesen(M.siegeln('{kaputt')).fehler, 'kaputt'); for (const x of [null, 5, [], { v: 2 }, { v: 1 }]) gleich('Falscher Inhalt ' + JSON.stringify(x), M.lesen(code(x)).fehler, 'kaputt');

/* Ein gebastelter Code darf nichts einschleusen und die App nicht abstürzen lassen */
const boese = '"><img src=x onerror=alert(1)>';
gleich('Tag mit Schadcode', M.lesen(code({ ...stand, ex: boese })).fehler, 'kaputt');
const b = M.lesen(code({ v: 1, ex: '2027-01-12', plan: { 1: boese, 99: '2026-12-30' }, eh: { 1: { i: boese, d: boese, fa: 'x', sw: [boese], wq: [boese] }, 2: 7, 99: { i: 1 }, 3: null }, sk: { oe: 5, v5: [boese, 0], [boese]: [1] }, sz: { oe: boese, [boese]: 1 }, fe: [5, { s: boese }, null], wd: { [f]: boese, [boese]: { r: 1 } }, pr: { p1: boese, p2: { start: boese, ai: 7, v: { [boese]: 'x', '0.0.a': 5 }, h: { a: boese }, be: 7 }, [boese]: {} }, set: { gr: 9 }, saat: boese, ts: boese })).stand;
gleich('Gebastelter Code', b, { v: 1, ex: '2027-01-12', plan: {}, eh: { 1: { i: 0, fa: 1 } }, sk: { v5: [1, 0] }, sz: {}, fe: [], wd: {}, pr: { p2: { v: {}, h: {}, be: {} } }, set: { gr: 0 }, saat: 1, ts: 0 });
gleich('Uhr geht vor, Baustein', M.lesen(code({ ...stand, sz: { oe: 9e15 } })).stand.sz.oe <= Date.now(), true);
gleich('Uhr geht vor', M.lesen(code({ ...stand, ts: 9e15 })).stand.ts <= Date.now(), true);

/* Größter denkbarer Lernstand bleibt kopierbar */
const voll = { ...stand, fe: Array.from({ length: 40 }, () => ({ s: 'oe', a: 'Übungsblatt mit langem Namen', l: 'Einstellung in die gesetzliche Rücklage', t: 1798634945543 })), wd: Object.fromEntries(I.FRAGEN.map(x => [x.id, { r: 3, f: 2, t: 1798634945543 }])), pr: Object.fromEntries(['p1', 'p2'].map(p => [p, { start: 1, ts: 2, v: Object.fromEntries(Array.from({ length: 30 }, (_, i) => [`0.0.f${i}`, i < 5 ? 'Es gilt das strenge Niederstwertprinzip. '.repeat(8) : '1.234,56'])) }])) };
gleich('Höchstens 40.000 Zeichen', M.packen(voll).length < 4e4, true);

console.log(`Mitnehmen geprüft: ${geprueft}. Größter Code: ${M.packen(voll).length} Zeichen. Probleme: ${probleme.length}`);
if (probleme.length) { console.log(probleme.join('\n')); process.exit(1); }
