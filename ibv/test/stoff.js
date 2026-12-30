// Prüft, ob man den Stoff nur mit dieser Seite lernen kann:
// 1. Jedes Fachwort steht zuerst auf einer Erklärkarte und erst danach in einer Frage oder Aufgabe.
// 2. Wiederholungsfragen kommen erst, wenn ihre Wörter dran waren.
// 3. Jedes Fachwort steht auch unter „Nachschlagen“.
// 4. Kein Satz hat mehr als 15 Wörter.
// 5. Kein Betriebsstoff wird als Hilfsstoff bezeichnet.
// Start: node test/stoff.js
const E = require('../engine.js'); global.E = E;
const I = require('../inhalt.js');
const probleme = [];
const WORTE = ['Aktiva', 'Passiva', 'Eigenkapital', 'Fremdkapital', 'Umlaufvermögen', 'Anlagevermögen', 'Bilanzansatz', 'Bilanzstichtag', 'Vorsichtsprinzip',
  'Umsatzsteuer', 'Bezugskosten', 'Fracht', 'Marktpreis', 'Börsenpreis', 'Listenpreis', 'Einstandspreis', 'Rabatt', 'Rücksendung', 'nicht gekürzt', 'nteilig', 'bonus', 'Skonto',
  'Rohstoff', 'Hilfsstoff', 'Betriebsstoff', 'Inventur', 'Schlussbestand', 'Anfangsbestand', 'Bestandsveränderung', 'Verbrauch', 'Mehrung', 'Minderung',
  'RW', 'bW', 'Wertherabsetzung', 'Werterhöhung', 'Niederstwertprinzip', 'Anschaffungswertprinzip', 'Höchstwertprinzip', 'Anschaffungskosten', 'realisiert', 'HGB', 'IFRS', 'AktG',
  'Nennwert', 'Ausgabekurs', 'Agio', 'Gez. Kapital', 'Kapitalrücklage', 'ewinnrücklage', 'Rückstellung', 'erhältnis', 'Tsd.', 'Mio.', 'Beteiligungsfinanzierung', 'Außenfinanzierung', 'Innenfinanzierung', 'Eigenfinanzierung', 'Fremdfinanzierung', 'Selbstfinanzierung', 'Gläubiger', 'Liquidität',
  'ordentliche Kapitalerhöhung', 'dividendenberechtigt', 'Jahresüberschuss', 'Bilanzgewinn', 'Dividende', 'Gewinnvortrag', 'Verlustvortrag', 'Einstellung', 'Entnahme', 'esetzliche Rücklage', 'Andere Gewinnrücklagen', 'Grundkapital', 'vor Verwendung', 'teilweise', 'vollständig',
  'Forderung', 'Verbindlichkeit', 'Restlaufzeit', 'Entstehungsbetrag', 'Stichtagswert', 'Stichtagskurs', 'Wechselkurs', 'Kursgewinn', 'Kursverlust', '§ 256a', 'Aufwand', 'Ertrag', 'Gewinnausweis'];

/* ---------- Alles in der Reihenfolge, in der man es sieht ---------- */
const folge = [], dazu = (u, art, t, s) => folge.push({ u, art, t, s: s.replace(/\u00ad/g, '') });
const feld = f => [f.l, ...(f.o || []), f.tip, f.rw, f.m, ...(f.p || []), ...(f.f || []).map(x => x[1])];
const aufgabe = (u, a) => a.teile.forEach(t => dazu(u, 'aufgabe', `${a.t}: ${t.t}`, [...(a.ang || []), t.t, t.x, ...(t.tab || []).flatMap(r => [r.l, r.i]), ...E.felder({ teile: [t] }).flatMap(feld)].filter(Boolean).join(' | ')));
for (const u of I.EH) for (const s of u.s) {
  if (s.k === 'text') dazu(u.n, 'text', s.t, s.t + ' ' + s.md);
  else if (s.k === 'quiz') { const f = typeof s.f === 'string' ? I.FRAGEN.find(x => x.id === s.f) : s.f; dazu(u.n, 'frage', f.q, [f.q, ...f.o, f.e].join(' | ')); }
  else if (s.k === 'auf') aufgabe(u.n, I.A[s.a]());
  else if (s.k === 'neu') { E.mitIfrs = u.n > 7; aufgabe(u.n, E.neu[s.n]()); }
  else if (s.k === 'satz') s.ids.forEach(id => dazu(u.n, 'satz', id, I.SAETZE[id].w + ' ' + I.SAETZE[id].s));
  else if (s.k === 'ordnen') dazu(u.n, 'ordnen', s.t, s.items.join(' | '));
  else if (s.k === 'probe') I.PROBEN[s.p].auf().forEach(a => dazu(u.n, 'probe', `${I.PROBEN[s.p].t}, ${a.t}`, [I.PROBEN[s.p].intro, a.md, ...a.teile.flatMap(t => [t.q, ...t.fs.flatMap(feld)])].join(' | ')));
}
const nachschlagen = JSON.stringify([I.ZETTEL, I.SAETZE]).replace(/\u00ad/g, '');
const erklaertIn = {};
for (const w of WORTE) {
  const text = folge.findIndex(x => x.art === 'text' && x.s.includes(w)), frage = folge.findIndex(x => x.art !== 'text' && x.s.includes(w));
  erklaertIn[w] = text < 0 ? 99 : folge[text].u;
  if (text < 0) probleme.push(`„${w}“ wird nie erklärt`);
  else if (frage >= 0 && frage < text) probleme.push(`„${w}“ kommt in Einheit ${folge[frage].u} (${folge[frage].t}), erklärt wird es erst in Einheit ${folge[text].u} (${folge[text].t})`);
  if (!nachschlagen.includes(w)) probleme.push(`„${w}“ fehlt unter Nachschlagen`);
}
for (const [art, l] of [['Frage', I.FRAGEN.map(f => [f.id, f.ab, [f.q, ...f.o, f.e].join(' | ')])], ['Satz', Object.entries(I.SAETZE).map(([k, x]) => [k, x.ab, x.w + ' ' + x.s])]])
  for (const [id, ab, s] of l) for (const w of WORTE) if (s.includes(w) && erklaertIn[w] > ab) probleme.push(`${art} ${id} gilt ab Einheit ${ab} als bekannt, „${w}“ wird erst in Einheit ${erklaertIn[w]} erklärt`);
for (const f of I.FRAGEN) if (!f.ab) probleme.push(`Frage ${f.id} hat keine Einheit`);
for (const k in I.SK) if (I.SK[k].g !== 'satz' && !E.neu[I.SK[k].g]) probleme.push(`Baustein ${k} hat keine Übung`);

/* ---------- Kurze Sätze ---------- */
const saetze = t => String(t).replace(/\*\*/g, '').replace(/(\d\d\.\d\d\.)(?= [A-ZÄÖÜ])/g, '$1. ').replace(/(Gez|Abs|Nr|Tsd|Mio|z|B|S|\d)\. ?/g, '$1 ').split(/\n|[.!?:](?=\s|$)|\|/).map(s => s.trim()).filter(s => /[a-zäöü]{3}/.test(s) && !/^= /.test(s));
const zuLang = (ort, t) => { for (const s of saetze(t || '')) { const n = s.split(/\s+/).filter(w => /[A-Za-zÄÖÜäöüß0-9]/.test(w)).length; if (n > 15) probleme.push(`${ort}: Satz mit ${n} Wörtern: ${s}`); } };
for (const u of I.EH) for (const s of u.s) if (s.k === 'text') zuLang(`Einheit ${u.n}, ${s.t}`, s.md); else if (s.k === 'quiz' && s.f.q) [s.f.q, ...s.f.o, s.f.e].forEach(x => zuLang(`Einheit ${u.n}, Frage`, x));
I.ZETTEL.forEach(z => zuLang(`Nachschlagen, ${z.t}`, z.md));
I.FRAGEN.forEach(f => [f.q, ...f.o, f.e].forEach(x => zuLang(`Frage ${f.id}`, x)));
Object.entries(I.SAETZE).forEach(([k, x]) => [x.w, x.s, ...x.p].forEach(t => zuLang(`Satz ${k}`, t)));
for (const k in I.A) { const a = I.A[k](); [...a.ang.filter(x => !x.startsWith('|')), ...a.teile.map(t => t.x), ...E.felder(a).flatMap(f => [f.l, f.tip, f.m, ...(f.o || []), ...(f.f || []).map(x => x[1])])].forEach(t => zuLang(`Aufgabe ${k}`, t)); }

/* ---------- Stoffarten ---------- */
const falscherStoff = new Set();
for (let i = 0; i < 2000; i++) for (const x of E.neu.vorrat().ang) if (/(Schmier|Öl\b|öl\b|fett\b|Strom|Diesel).*\(Hilfsstoff\)/.test(x)) falscherStoff.add(x.replace(/ für .*/, ''));
falscherStoff.forEach(x => probleme.push('Betriebsstoff falsch benannt: ' + x));

console.log(`Karten geprüft: ${folge.length}. Fachwörter: ${WORTE.length}. Probleme: ${probleme.length}`);
if (probleme.length) { console.log(probleme.map(p => '- ' + p).join('\n')); process.exit(1); }
