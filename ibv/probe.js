/* Probe 3: gleicher Aufbau wie Probe 1 und 2, aber jedes Mal neue Zahlen. Der Zufall kommt aus E.rnd. */
(function (g) {
  const { Z, W, T, R, z, ri, pick, eur } = E, kg = n => `${z(n)} kg`, brutto = n => `${z(R(n * 1.19), 2)} €`;

  /* ---------- Aufgabe 1: Vorräte ---------- */
  const vorrat = firma => {
    const [ware, , hilf] = pick(E.WARE), p = ri(40, 180) / 10, preis = () => R(p * (1 + ri(-8, 8) / 100), 1);
    const m0 = ri(200, 900, 50), w0 = R(m0 * preis()), m1 = ri(1000, 3000, 100), p1 = preis(), fracht = ri(100, 600, 10), rab = pick([5, 10, 20]);
    const m2 = ri(500, 2000, 100), p2 = preis(), bezug = ri(20, 200, 5), ret = pick([10, 20, 30]), mr = m2 * ret / 100, m3 = ri(100, 900, 50), p3 = preis(), hm = ri(20, 90, 10), hp = ri(30, 95) / 10;
    const rows = [
      { l: 'Anfangsbestand', i: kg(m0), m: m0, w: w0 }, { l: '12.03. Einkauf', i: `${kg(m1)} × ${z(p1, 2)} €`, m: m1, w: R(m1 * p1) }, { l: 'Fracht', i: `${brutto(fracht)} : 1,19`, w: fracht }, { l: '18.03. Preisnachlass', i: `${rab} % von ${z(R(m1 * p1))} €`, w: -R(m1 * p1 * rab / 100) },
      { l: '09.07. Einkauf', i: `${kg(m2)} × ${z(p2, 2)} €`, m: m2, w: R(m2 * p2) }, { l: 'Bezugskosten', i: `${brutto(bezug)} : 1,19`, w: bezug }, { l: '14.07. Rücksendung', i: `${ret} %: ${kg(mr)} × ${z(p2, 2)} €`, m: -mr, w: -R(mr * p2) }, { l: '04.11. Einkauf', i: `nur ${ware}`, m: m3, w: R(m3 * p3) }];
    const oe = R(rows.reduce((a, r) => a + r.w, 0) / rows.reduce((a, r) => a + (r.m || 0), 0)), mp = R(oe * (1 + pick([-1, 1]) * ri(2, 12) / 100), 1), sb = ri(150, 1200, 50), v = E.vorrat({ id: 'p3v', t: 'Aufgabe 1', st: '31.12.2026', sb, mp, kurz: 1, be: 1, bv: 1, ang: [], rows });
    if (Math.abs(mp - oe) < 0.1 || sb === m0 || Math.abs(v.erg.bv) < 100) return null;
    const bestand = pick([1, 0]) ? `Die Inventur am 31.12.2026 ergibt ${kg(sb)}.` : `Der Bestand am 31.12.2026 ist um ${kg(Math.abs(sb - m0))} ${sb > m0 ? 'höher' : 'niedriger'} als am Jahresanfang.`;
    return { t: 'Aufgabe 1', be: 10, md: `Die ${firma} bewertet den Rohstoff ${ware}. Es liegen folgende Daten vor:

- Schlussbilanz 31.12.2025: ${kg(m0)} ${ware}, angesetzt mit ${z(w0, 2)} €.
- 12.03.2026: Lieferung über ${kg(m1)} zu ${z(p1, 2)} €/kg netto. Die Frachtkosten betragen ${brutto(fracht)} (brutto).
- 18.03.2026: Preisnachlass von ${rab} % auf die Ware vom 12.03.2026 wegen kleiner Fehler.
- 09.07.2026: Lieferung über ${kg(m2)} zu ${z(p2, 2)} €/kg netto. Die Bezugskosten betragen ${brutto(bezug)} (brutto).
- 14.07.2026: ${ret} % der Ware vom 09.07.2026 gehen wegen eines Mangels zurück. Die Bezugskosten werden nicht gekürzt.
- 04.11.2026: letzte Rechnung des Jahres:

| Bezeichnung | kg | €/kg netto | Gesamt netto |
| ${ware} (Rohstoff) | ${z(m3)} | ${z(p3, 2)} | ${z(R(m3 * p3), 2)} € |
| ${hilf} (Hilfsstoff) | ${z(hm)} | ${z(hp, 2)} | ${z(R(hm * hp), 2)} € |

${bestand} Der Marktpreis am 31.12.2026 beträgt ${z(mp, 2)} €/kg.`, teile: [
      { nr: '1.1', q: `Ermitteln und begründen Sie den Bilanzansatz des Rohstoffes ${ware} zum 31.12.2026.`, be: 8, fs: [...v.teile[0].fs, ...v.teile[1].fs], tab: rows },
      { nr: '1.2', q: 'Ermitteln Sie Art und Höhe der wertmäßigen Bestandsveränderung.', be: 2, fs: v.teile[2].fs }] };
  };

  /* ---------- Aufgabe 2: Fremdwährung ---------- */
  const LAND = [['USD', 1.05, 1.25, 'in den USA'], ['CHF', 0.9, 0.99, 'in der Schweiz'], ['GBP', 0.8, 0.92, 'in Großbritannien'], ['PLN', 4.1, 4.7, 'in Polen'], ['SEK', 10.4, 11.8, 'in Schweden']];
  const grund = (F, e, lang) => { const s = I.SAETZE[(F ? 'F' : 'V') + (!e.gewinn ? 1 : lang ? 3 : 2)]; return { s: s.s + (e.gewinn ? ` Die Restlaufzeit ist ${lang ? 'über' : 'bis'} 1 Jahr.` : ''), p: `${s.p[0]}, ${s.p.find(x => x.includes('erfasst'))}` }; };
  const waehrung = firma => {
    const [c, lo, hi, land] = pick(LAND), F = pick([1, 0]), lang = pick([true, false]), ka = R(lo + E.rnd() * (hi - lo)), kb = R(ka * (1 + pick([-1, 1]) * ri(2, 9) / 100)), b = R(ri(20, 240) * 1000 * ka), art = F ? 'F' : 'V', S = F ? 'fo' : 'vk';
    if (ka === kb || kb === 1 || b % 1) return null;
    const e = E.fw({ art, b, ka, kb, lang }), e2 = E.fw({ art, b, ka, kb, lang: !lang }), g1 = grund(F, e, lang), g2 = grund(F, e2, !lang), er = R(Math.abs(e2.baH - e.eb)), tag = l => pick(l ? ['15.02.2028', '10.03.2028', '30.06.2028'] : ['20.01.2027', '15.02.2027', '01.09.2027']);
    const warum = (x, l) => x.gewinn && l ? `Der Entstehungsbetrag bleibt: ${eur(x.eb)}` : `Es gilt der Stichtagswert: ${eur(x.sw)}`, wi = !er ? 'Der Gewinn bleibt gleich.' : e.gewinn ? 'Der Gewinn steigt.' : 'Der Gewinn sinkt.';
    return { t: 'Aufgabe 2', be: 8, md: `Am 10.11.2026 ${F ? `verkauft die ${firma} Ware an einen Kunden` : `kauft die ${firma} Ware bei einem Lieferanten`} ${land}. Die Rechnung lautet auf ${z(b, 2)} ${c}. Der Wechselkurs beträgt an diesem Tag 1,00 EUR = ${z(ka, 2)} ${c}. Die Zahlung ist am ${tag(lang)} fällig. Am 31.12.2026 ist die Rechnung noch offen. Der Wechselkurs beträgt dann 1,00 EUR = ${z(kb, 2)} ${c}.`, teile: [
      { nr: '2.1', q: `Ermitteln und begründen Sie den Bilanzansatz der ${F ? 'Forderung' : 'Verbindlichkeit'} zum 31.12.2026 nach HGB und nach IFRS.`, be: 5, fs: [
        Z('eb', 'Entstehungsbetrag', e.eb, { u: '€', d: 2, be: 1, s: 'kurs', rw: `${z(b)} : ${z(ka, 2)} = ${eur(e.eb)}` }), Z('sw', 'Stichtagswert', e.sw, { u: '€', d: 2, be: 1, s: 'kurs', rw: `${z(b)} : ${z(kb, 2)} = ${eur(e.sw)}` }),
        T('sz2', 'Begründung für HGB und IFRS', `HGB: ${g1.s} IFRS: Es gilt immer der Stichtagskurs.`, [`HGB: ${g1.p}`, 'IFRS: Es gilt immer der Stichtagskurs'], { be: 2, s: 'satz' }),
        Z('bh', 'BA nach HGB', e.baH, { u: '€', d: 2, be: 0.5, s: S, rw: warum(e, lang) }), Z('bi', 'BA nach IFRS', e.sw, { u: '€', d: 2, be: 0.5, s: 'ifrs', rw: `Immer der Stichtagswert: ${eur(e.sw)}` })] },
      { nr: '2.2', q: `Angenommen, die Zahlung ist ${lang ? 'schon' : 'erst'} am ${tag(!lang)} fällig. Ermitteln und begründen Sie den Bilanzansatz nach HGB. Geben Sie auch die Wirkung auf den Gewinn an.`, be: 3, fs: [
        Z('b2', 'BA nach HGB', e2.baH, { u: '€', d: 2, be: 1, s: S, rw: warum(e2, !lang) }), T('sz3', 'Begründung', g2.s, [g2.p], { be: 1, s: 'satz' }),
        W('wi', 'Wirkung auf den Gewinn', ['Der Gewinn steigt.', 'Der Gewinn sinkt.', 'Der Gewinn bleibt gleich.'], wi, { be: 0.5, s: S, rw: wi }), Z('er', 'Höhe der Wirkung (0, wenn der Gewinn gleich bleibt)', er, { u: '€', d: 2, be: 0.5, s: S, rw: er ? `Unterschied zwischen ${eur(e.eb)} und ${eur(e2.baH)}: ${eur(er)}` : 'Es wird nichts erfasst: 0 €' })] }] };
  };

  /* ---------- Aufgabe 3: Ergebnisverwendung und Kapitalerhöhung ---------- */
  /* 2025 wird erst fertig verwendet. So passen die Rücklagen und der Gewinnvortrag 2026 dazu. */
  const bilanzen = () => {
    const nw = pick([5, 10]), a = pick([3, 4, 5]), dg = ri(2, 8) * 500, gk0 = a * dg, gk = gk0 + dg, jung = dg * 1000 / nw, agio = R(nw * pick([0.05, 0.1, 0.15, 0.2, 0.3])), dk = R(jung * agio / 1000);
    const kr0 = ri(10, 200) * 10, gr0 = ri(5, 40) * 10, agr0 = ri(5, 40) * 100, gv0 = ri(1, 9) * 5, jue0 = ri(20, 100) * 40, jue = ri(20, 110) * 40, anteil = pick([1, 0.5]), div = pick(['cent', '10cent']);
    const x = E.erg({ gk: gk0, nw, kr: kr0, gr: gr0, agr: agr0, gv: gv0, jue: jue0, agrE: R(jue0 * pick([0.3, 0.4])), div: 'cent' });
    const o = { gk, nw, kr: R(kr0 + dk), gr: x.gr1, agr: x.agr1, gv: x.gvn, jue, div, be: 1, ek: 1, ...(anteil < 1 ? { jung, anteil } : {}) }, e = E.erg(o);
    const ganz = [dk, x.einst, x.agrE, x.gvn, e.einst, e.agrE, e.divi, gk0 * 10 / nw / 1000 * 100].every(n => Number.isInteger(R(n, 6)));
    if (!ganz || x.agrE > x.max58 || x.gvn <= 0 || x.st < 0.05 || e.st < 0.1 || (anteil < 1 && Math.round(e.st * 100) % 2)) return null;
    const art = e.einst === 0 ? 0 : e.einst === e.fuenf ? 1 : 2;
    return { nw, a, dg, dk, gk0, kr0, gr0, agr0, gv0, jue0, jung, kurs: R(nw + agio), anteil, o, art };
  };
  const verwendung = firma => {
    const soll = pick([0, 1, 2]); let x; do x = bilanzen(); while (!x || x.art !== soll);
    const { o, nw } = x, e = E.ergebnis(o), zeile = (n, a, b) => `| ${n} | ${z(a)} | ${z(b)} |`, bf = R(x.dg + x.dk), v = pick([3, 4, 5].filter(n => o.gk * 1000 / nw % n === 0 && o.gk % n === 0)), rueck = !v || pick([1, 0]), j2 = o.gk * 1000 / nw / v, ag2 = R(nw * pick([0.1, 0.2, 0.3, 0.5]));
    const letzte = rueck ? { q: 'Ermitteln Sie Bezugsverhältnis und Ausgabekurs der Kapitalerhöhung 2026. Geben Sie Höhe und Fachbegriff der Finanzierungsart an.', fs: [
      W('ve', 'Bezugsverhältnis', [`${x.a}:1`, `1:${x.a}`, `${x.a + 1}:1`], `${x.a}:1`, { be: 1, s: 'kr', rw: `${z(x.gk0 * 1000 / nw)} : ${z(x.jung)} = ${x.a}:1` }), Z('ku', 'Ausgabekurs', x.kurs, { u: '€', d: 2, be: 1, s: 'kr', rw: `${z(bf * 1000)} € : ${z(x.jung)} = ${z(x.kurs, 2)} €` }),
      Z('bf', 'Höhe der Finanzierung', bf, { u: 'Tsd. €', be: 0.5, s: 'bf', rw: `${z(x.dg)} + ${z(x.dk)} = ${z(bf)} Tsd. €` }), W('bn', 'Fachbegriff', ['Beteiligungsfinanzierung', 'Selbstfinanzierung', 'Kreditfinanzierung'], 'Beteiligungsfinanzierung', { be: 0.5, s: 'bf', rw: 'Beteiligungsfinanzierung (Außen- und Eigenfinanzierung)' })] }
      : { q: `Im März 2027 führt die ${firma} erneut eine ordentliche Kapitalerhöhung im Verhältnis ${v}:1 durch. Der Ausgabekurs je junger Aktie beträgt ${z(nw + ag2, 2)} €. Geben Sie die Höhe der betroffenen Bilanzpositionen nach der Ausgabe junger Aktien an.`, fs: [
        Z('kj', 'Junge Aktien', j2, { u: 'Stück', be: 1, s: 'kv', rw: `${z(o.gk * 1000 / nw)} : ${v} = ${z(j2)}` }), Z('kg', 'Gez. Kapital (neu)', R(o.gk + j2 * nw / 1000), { u: 'Tsd. €', be: 1, s: 'kv', rw: `${z(j2)} × ${z(nw)} € = ${z(j2 * nw / 1000)} Tsd. €. Neu: ${z(o.gk)} + ${z(j2 * nw / 1000)} = ${z(R(o.gk + j2 * nw / 1000))}` }),
        Z('kk', 'Kapitalrücklage (neu)', R(o.kr + j2 * ag2 / 1000), { u: 'Tsd. €', be: 1, s: 'kv', rw: `${z(j2)} × ${z(ag2, 2)} € = ${z(R(j2 * ag2 / 1000))} Tsd. €. Neu: ${z(o.kr)} + ${z(R(j2 * ag2 / 1000))} = ${z(R(o.kr + j2 * ag2 / 1000))}` })] };
    return { t: 'Aufgabe 3', be: 14, md: `Die Bilanzen der ${firma} zeigen zum 31.12. vor Ergebnisverwendung folgende Werte (in Tsd. €):

| Passivposition | 2025 | 2026 |
${zeile('Gezeichnetes Kapital', x.gk0, o.gk)}
${zeile('Kapitalrücklage', x.kr0, o.kr)}
${zeile('Gesetzliche Rücklage', x.gr0, o.gr)}
${zeile('Andere Gewinnrücklagen', x.agr0, o.agr)}
${zeile('Gewinnvortrag', x.gv0, o.gv)}
${zeile('Jahresüberschuss', x.jue0, o.jue)}

Alle Aktien haben einen Nennwert von ${z(nw, 2)} €. Am 01.07.2026 gab es eine ordentliche Kapitalerhöhung. ${x.anteil < 1 ? 'Die jungen Aktien bekommen für 2026 nur die halbe Dividende.' : 'Die jungen Aktien bekommen für 2026 die volle Dividende.'}

Die Einstellung in die gesetzliche Rücklage erfolgt nach § 150 AktG. In die anderen Gewinnrücklagen kommt der höchstmögliche Betrag nach § 58 AktG. Der Rest wird als höchstmögliche Dividende in vollen ${o.div === '10cent' ? '10 Cent' : 'Cent'} ausgeschüttet.`, teile: [
      { nr: '3.1', q: 'Erstellen Sie für 2026 die vollständige Ergebnisverwendungsrechnung. Prüfen Sie dabei die gesetzliche Rücklage rechnerisch.', be: 8, fs: [...e.teile[0].fs, ...e.teile[1].fs, ...e.teile[2].fs] },
      { nr: '3.2', q: 'Stellen Sie das Eigenkapital nach vollständiger Ergebnisverwendung mit allen Positionen dar.', be: 3, fs: e.teile[3].fs },
      { nr: '3.3', be: 3, ...letzte }] };
  };

  const bis = f => { let a; do a = f(); while (!a); return a; };
  I.PROBEN.p3 = { t: 'Probe 3: neue Zahlen', ziel: 28, max: 32, min: 65, neu: 1, intro: 'Die Firma in dieser Probe ist eine große Kapitalgesellschaft. Sie bilanziert nach HGB. Sie will den Gewinnausweis so gering wie möglich halten. (Firma und Zahlen sind erfunden. Der Aufbau ist wie beim VESTA-Blatt.)',
    auf: () => { const firma = pick(E.FIRMA); return [vorrat, waehrung, verwendung].map(f => bis(() => f(firma))); } };
  if (typeof module !== 'undefined') module.exports = I.PROBEN.p3;
})(typeof globalThis !== 'undefined' ? globalThis : this);
