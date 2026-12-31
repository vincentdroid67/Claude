// Prüft die Probe mit neuen Zahlen: 1.500 Proben, aus dem Aufgabentext unabhängig nachgerechnet.
// Start: node test/probe.js
const E = require('../engine.js'); global.E = E;
const I = require('../inhalt.js'); global.I = I; require('../probe.js');
const probleme = [], faelle = {}; let geprueft = 0;
const rund = (x, d = 2) => Math.round((x + 1e-9) * 10 ** d) / 10 ** d, ab = (x, d) => Math.floor(x * 10 ** d + 1e-7) / 10 ** d;
const zahl = s => Number(s.replace(/\./g, '').replace(',', '.')), Z = '([\\d.]+(?:,\\d+)?)';
const hol = (text, muster) => { const m = new RegExp(muster.replace(/#/g, Z)).exec(text); if (!m) throw new Error('nicht im Text: ' + muster); return m.slice(1).map(x => x === undefined ? x : /^[\d.,]+$/.test(x) ? zahl(x) : x); };
const zaehle = n => { faelle[n] = (faelle[n] || 0) + 1; };

/* Je Aufgabe: Text lesen, selbst rechnen, { Feld: Wert } liefern */
const vorrat = t => {
  const [m0, w0] = hol(t, 'Schlussbilanz 31.12.2025: # kg [^,]+, angesetzt mit # €'), [m1, p1, fr] = hol(t, '12.03.2026: Lieferung über # kg zu # €/kg netto. Die Frachtkosten betragen # € \\(brutto\\)'), [rab] = hol(t, 'Preisnachlass von # %');
  const [m2, p2, bz] = hol(t, '09.07.2026: Lieferung über # kg zu # €/kg netto. Die Bezugskosten betragen # € \\(brutto\\)'), [ret] = hol(t, '14.07.2026: # % der Ware'), [m3, p3, w3] = hol(t, '\\(Rohstoff\\) \\| # \\| # \\| # €'), [mp] = hol(t, 'Marktpreis am 31.12.2026 beträgt # €/kg');
  const inv = /Inventur am 31.12.2026 ergibt ([\d.]+) kg/.exec(t), diff = /um ([\d.]+) kg (höher|niedriger)/.exec(t), sb = inv ? zahl(inv[1]) : m0 + zahl(diff[1]) * (diff[2] === 'höher' ? 1 : -1);
  if (Math.abs(m3 * p3 - w3) > 0.001) probleme.push(['Rechnung im Text', m3, p3, w3]);
  const sm = m0 + m1 + m2 - m2 * ret / 100 + m3, sw = rund(w0 + m1 * p1 * (1 - rab / 100) + fr / 1.19 + bz / 1.19 + m2 * p2 * (1 - ret / 100) + w3), oe = rund(sw / sm), rw = rund(oe * sb), bw = rund(mp * sb), ba = Math.min(rw, bw);
  zaehle(rw > bw ? 'Vorrat sinkt' : 'Vorrat steigt'); zaehle(ba > w0 ? 'Mehrung' : 'Minderung');
  return { sm, sw, oe, rw, bw, ba, bv: Math.abs(rund(ba - w0)), ar: ba > w0 ? 'Mehrung' : 'Minderung', sz: rw > bw ? /Niederstwert/ : /Anschaffungswert/ };
};
const waehrung = (t, q2) => {
  const F = /verkauft/.test(t), [b, , ka] = hol(t, 'lautet auf # ([A-Z]{3})\\. .*?1,00 EUR = # '), [kb] = hol(t, 'beträgt dann 1,00 EUR = #'), jahr = s => { const [d, m, j] = /am (\d\d)\.(\d\d)\.(\d{4}) fällig/.exec(s).slice(1).map(Number); return new Date(j, m - 1, d) > new Date(2027, 11, 31); };
  const eb = rund(b / ka), sw = rund(b / kb), gewinn = F ? sw > eb : sw < eb, ba = lang => gewinn && lang ? eb : sw, l1 = jahr(t), l2 = jahr(q2), er = Math.abs(rund(ba(l2) - eb));
  if (l1 === l2) probleme.push(['Restlaufzeit wechselt nicht', t]); zaehle(`${F ? 'Forderung' : 'Verbindlichkeit'} ${gewinn ? 'Gewinn' : 'Verlust'} ${l1 ? 'lang' : 'kurz'}`);
  const grund = lang => !gewinn ? (F ? /strenge Niederstwert.*Verlust muss/ : /Höchstwert.*Verlust muss/) : lang ? (F ? /Anschaffungswert.*darf nicht/ : /Höchstwert.*darf nicht/) : /§ 256a.*muss/;
  return { eb, sw, bh: ba(l1), bi: sw, sz2: grund(l1), b2: ba(l2), sz3: grund(l2), wi: !er ? 'Der Gewinn bleibt gleich.' : gewinn ? 'Der Gewinn steigt.' : 'Der Gewinn sinkt.', er };
};
const verwendung = (t, q3) => {
  const [g0, g1] = hol(t, 'Gezeichnetes Kapital \\| # \\| #'), [k0, k1] = hol(t, 'Kapitalrücklage \\| # \\| #'), [r0, r1] = hol(t, 'Gesetzliche Rücklage \\| # \\| #'), [a0, a1] = hol(t, 'Andere Gewinnrücklagen \\| # \\| #'), [v0, v1] = hol(t, 'Gewinnvortrag \\| # \\| #'), [j0, j1] = hol(t, 'Jahresüberschuss \\| # \\| #'), [nw] = hol(t, 'Nennwert von # €');
  const einst = (g, k, r, j) => Math.max(0, Math.min(j * 0.05, g * 0.1 - k - r)), halb = /halbe Dividende/.test(t), ct = /vollen 10 Cent/.test(t) ? 1 : 2;
  /* Die beiden Jahre müssen zusammenpassen: 2025 verwendet ergibt den Stand 2026 */
  const e0 = einst(g0, k0, r0, j0), rest = j0 + v0 - e0 - (a1 - a0), div0 = (rest - v1) / (g0 / nw); if (Math.abs(r0 + e0 - r1) > 1e-6 || Math.abs(div0 * 100 - Math.round(div0 * 100)) > 1e-6 || v1 / (g0 / nw) >= 0.01 || a1 - a0 > (j0 - e0) / 2) probleme.push(['2025 passt nicht zu 2026', t.slice(0, 400)]);
  const ei = einst(g1, k1, r1, j1), ag = (j1 - ei) / 2, bg = j1 + v1 - ei - ag, jung = (g1 - g0) * 1000 / nw, alt = g0 * 1000 / nw, ak = alt + jung * (halb ? 0.5 : 1), st = ab(bg * 1000 / ak, ct), di = ak * st / 1000;
  zaehle(!ei ? '§ 150 erreicht' : ei === j1 * 0.05 ? '§ 150 fünf Prozent' : '§ 150 Lücke'); zaehle(halb ? 'junge Aktien halb' : 'junge Aktien voll'); zaehle(ct === 1 ? '10 Cent' : 'Cent');
  const aus = { gz: g1 * 0.1, vh: k1 + r1, ei, ag, bg, ak, st, di, gn: bg - di, e2: r1 + ei, e3: a1 + ag, e5: g1 + k1 + r1 + ei + a1 + ag + bg - di };
  const neu = /im Verhältnis (\d+):1 .*?Ausgabekurs je junger Aktie beträgt ([\d.,]+) €/.exec(q3);
  if (neu) { zaehle('neue Kapitalerhöhung'); const j = g1 * 1000 / nw / +neu[1]; return { ...aus, kj: j, kg: g1 + j * nw / 1000, kk: k1 + j * (zahl(neu[2]) - nw) / 1000 }; }
  zaehle('Kapitalerhöhung rückwärts'); return { ...aus, ve: `${g0 / (g1 - g0)}:1`, ku: (g1 - g0 + k1 - k0) * 1000 / jung, bf: g1 - g0 + k1 - k0, bn: 'Beteiligungsfinanzierung' };
};

const strom = a => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mache = n => { E.rnd = strom(n); const a = I.PROBEN.p3.auf(); E.rnd = Math.random; return a; };
for (let n = 0; n < 1500; n++) try {
  const A = mache(n * 7919 + 1), soll = [vorrat(A[0].md), waehrung(A[1].md, A[1].teile[1].q), verwendung(A[2].md, A[2].teile[2].q)];
  if (JSON.stringify(A.map(a => a.be)) !== '[10,8,14]') probleme.push([n, 'Punkte je Aufgabe']);
  A.forEach((a, i) => {
    if (/NaN|undefined|Infinity/.test(JSON.stringify(a))) probleme.push([n, i, 'Text kaputt']);
    const fs = a.teile.flatMap(t => t.fs); if (Object.keys(soll[i]).sort().join() !== fs.map(f => f.id).sort().join()) probleme.push([n, i, 'Felder', Object.keys(soll[i]).sort().join(), fs.map(f => f.id).sort().join()]);
    if (a.teile.reduce((x, t) => x + t.be, 0) !== a.be) probleme.push([n, i, 'Punkte der Teile']); a.teile.forEach(t => { if (Math.abs(t.fs.reduce((x, f) => x + f.be, 0) - t.be) > 1e-9) probleme.push([n, t.nr, 'Punkte der Felder']); });
    fs.forEach(f => { geprueft++; const w = soll[i][f.id]; if (f.k === 't' ? !w.test(f.m) : f.k === 'w' ? w !== f.r || !f.o.includes(f.r) || new Set(f.o).size !== f.o.length : Math.abs(w - f.w) > 0.006 || !E.pruef(f, E.z(f.w, f.d)).ok || !f.rw) probleme.push([n, a.t, f.id, 'App: ' + (f.w ?? f.r ?? f.m), 'nachgerechnet: ' + w]); if (!I.SK[f.s]) probleme.push([n, f.id, 'Baustein fehlt']); });
  });
} catch (e) { probleme.push([n, e.message]); }
if (JSON.stringify(mache(5)) !== JSON.stringify(mache(5)) || JSON.stringify(mache(5)) === JSON.stringify(mache(6))) probleme.push('Gleicher Start muss gleiche Zahlen geben, anderer Start andere');
if (Object.keys(faelle).length !== 21 || Object.values(faelle).some(x => x < 75)) probleme.push(['Zu wenig Abwechslung', faelle]);
console.log(`Probe mit neuen Zahlen: ${geprueft} Felder nachgerechnet. Probleme: ${probleme.length}`);
if (probleme.length) { console.log(probleme.slice(0, 8)); process.exit(1); }
