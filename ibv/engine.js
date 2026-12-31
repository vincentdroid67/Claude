/* Rechenkern: Zahlen lesen, Felder prüfen, Aufgaben bauen, neue Zahlen erfinden. */
(function (g) {
  const E = {};
  const R = E.R = (x, d = 2) => { const p = 10 ** d; return Math.round((x + Math.sign(x) * 1e-9) * p) / p; };
  E.ab = (x, d = 2) => { const p = 10 ** d; return Math.floor(x * p + 1e-7) / p; };

  E.z = (n, d) => {
    const auto = d === undefined ? (Math.abs(n - Math.round(n)) < 1e-9 ? 0 : 2) : d;
    return Number(n).toLocaleString('de-DE', { minimumFractionDigits: auto, maximumFractionDigits: Math.max(auto, d === undefined ? 2 : d) }).replace('-', '−');
  };
  const z = E.z;
  E.z4 = n => R(n, 4).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  E.eur = n => z(n) + ' €';

  E.lies = s => {
    let t = String(s ?? '').trim().replace(/[\s\u00a0\u202f']/g, '').replace(/[−–]/g, '-').replace(/[^0-9.,\-]/g, '');
    if (!/\d/.test(t)) return NaN;
    const neg = t.startsWith('-'); t = t.replace(/-/g, '');
    if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
    else if (/^[1-9]\d{0,2}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    if ((t.match(/[.,]/g) || []).length > 1) return NaN;
    const n = Number(t); return neg ? -n : n;
  };

  /* Feldarten: z = Zahl, w = Wahl, t = Text */
  E.Z = (id, l, w, o = {}) => ({ k: 'z', id, l, w, ...o, f: (o.f || []).filter(x => Math.abs(x[0] - w) > 0.02) });
  E.W = (id, l, opt, r, o = {}) => ({ k: 'w', id, l, o: opt, r, ...o });
  E.T = (id, l, muster, punkte, o = {}) => ({ k: 't', id, l, m: muster, p: punkte, ...o });
  const { Z, W, T } = E;

  E.pruef = (f, v) => {
    if (f.k === 'w') return v === undefined || v === '' ? { leer: true } : { ok: v === f.r, msg: v === f.r ? '' : (f.fo && f.fo[v]) || f.tip };
    if (f.k === 't') return { leer: !String(v || '').trim() };
    if (!String(v ?? '').trim()) return { leer: true };
    let n = E.lies(v);
    if (Number.isNaN(n)) return { ok: false, msg: 'Schreib nur eine Zahl, zum Beispiel 1.250,50.' };
    if (n < 0 && f.w >= 0) n = -n;
    const w = f.w, tol = f.tol || (f.d === 2 && Math.abs(w) < 100 ? 0.0051 : 0.0111);
    if (Math.abs(n - w) <= tol) return { ok: true, msg: Math.abs(n - w) > 1e-6 && f.d === 2 ? `Gerundet auf 2 Stellen: ${z(w, 2)}` : '' };
    for (const [x, t] of f.f || []) if (Math.abs(n - x) <= Math.max(tol, Math.abs(x) * 1e-5)) return { ok: false, msg: t };
    if (w && (Math.abs(n * 1000 - w) < 0.6 || Math.abs(n - w * 1000) < 0.6 || Math.abs(n - w * 1e6) < 1)) return { ok: false, msg: `Die Ziffern stimmen. Achte auf die Einheit: ${f.u || ''}.` };
    if (w && Math.abs(n - w) / Math.abs(w) < 0.006) return { ok: false, msg: 'Fast. Prüf das Runden. ' + (f.tip || '') };
    return { ok: false, msg: f.tip || 'Rechne noch einmal nach.' };
  };

  const PV = ['strenges Niederstwertprinzip', 'Anschaffungswertprinzip', 'Höchstwertprinzip'];

  /* ---------- Vorräte ---------- */
  /* rows: {l, i, m, w, vm, vw, tip, rw, f} mit Vorzeichen in m und w. vm/vw = schon ausgefüllt */
  E.vorrat = o => {
    const eh = o.eh || 'kg', rows = o.rows, S = o.s || 'oe';
    const sm = rows.reduce((a, r) => a + (r.m || 0), 0), sw = R(rows.reduce((a, r) => a + (r.w || 0), 0));
    const oe = R(sw / sm), rw = R(oe * o.sb), abw = rows[0].w;
    const erg = { sm, sw, oe, rw, faelle: [] }, teile = [];
    const neg = rows.filter(r => r.w < 0), negm = rows.filter(r => r.m < 0);
    const ohneSb = o.sbf ? [Z('sb', 'Schlussbestand (SB)', o.sb, { u: eh, s: 'oe', ...o.sbf })] : [];
    const summen = [
      Z('sm', 'Summe Menge', sm, { u: eh, s: S, be: o.be && 1, tip: 'Zähl alle Mengen zusammen. Zieh Rücksendungen ab.', rw: rows.filter(r => r.m).map((r, i) => (r.m < 0 ? '− ' : i ? '+ ' : '') + z(Math.abs(r.m))).join(' ') + ` = ${z(sm)} ${eh}`, f: negm.map(r => [sm - r.m, 'Zieh die Rücksendung ab.']) }),
      Z('sw', 'Summe Wert', sw, { u: '€', s: S, be: o.be && 2, tip: 'Zähl alle Werte zusammen. Rabatt und Rücksendung ziehst du ab.', rw: rows.filter(r => r.w).map((r, i) => (r.w < 0 ? '− ' : i ? '+ ' : '') + z(Math.abs(r.w))).join(' ') + ` = ${z(sw)} €`, f: neg.flatMap(r => [[R(sw - r.w), `Da fehlt noch etwas: ${r.l} abziehen.`], [R(sw - 2 * r.w), `${r.l} musst du abziehen, nicht addieren.`]]) }),
      Z('oe', 'Ø-Wert', oe, { u: `€/${eh}`, d: 2, s: S, be: o.be && 1, tip: 'Summe Wert geteilt durch Summe Menge. Runde auf 2 Stellen.', rw: `${z(sw)} € : ${z(sm)} ${eh} = ${z(oe, 2)} €/${eh}`, f: [[R(sm / sw), 'Umgekehrt: Teile den Wert durch die Menge.']] })];
    if (!o.ohneTabelle) teile.push(o.kurz
      ? { t: 'Ø-Wert berechnen', x: 'Mach die Tabelle auf Papier. Trag hier die Ergebnisse ein.', fs: [...ohneSb, ...summen], rows, eh }
      : { t: 'Ø-Wert-Tabelle', x: o.tx || 'Fülle die leeren Felder aus. Alle Werte sind netto.', tab: rows.map((r, i) => ({ l: r.l, i: r.i, m: r.m, w: r.w, vm: r.vm, vw: r.vw, sgn: (r.w || r.m) < 0 ? '−' : i ? '+' : '',
          fm: r.m && !r.vm ? Z('m' + i, r.l + ': Menge', Math.abs(r.m), { u: eh, s: S, tip: r.tipm || 'Lies die Menge aus der Angabe ab.', rw: r.rwm || z(Math.abs(r.m)) + ' ' + eh, f: r.fm }) : null,
          fw: r.w && !r.vw ? Z('w' + i, r.l + ': Wert', Math.abs(r.w), { u: '€', s: r.br ? 'netto' : S, tip: r.tip, rw: r.rw, f: r.f }) : null })), eh, fs: [...summen, ...ohneSb] });
    const faelle = o.faelle || (o.mp ? [{ mp: o.mp }] : []);
    faelle.forEach((c, i) => {
      const bw = R(c.mp * o.sb), herab = rw > bw, ba = Math.min(rw, bw), k = i ? String(i) : '';
      erg.faelle.push({ bw, herab, ba });
      const fRW = Z('rw' + k, 'RW (alter Wert)', rw, { u: '€', s: 'v5', tip: 'RW = Ø-Wert × Schlussbestand.', rw: `${z(oe, 2)} € × ${z(o.sb)} = ${z(rw)} €`, f: [[R(sw / sm * o.sb), 'Rechne mit dem gerundeten Ø-Wert.'], [bw, 'Das ist der neue Wert (bW). Hier brauchst du den Ø-Wert.'], [oe, 'Das ist erst der Ø-Wert. Nimm ihn mal Schlussbestand.']] });
      const fBW = Z('bw' + k, 'bW (neuer Wert)', bw, { u: '€', s: 'v5', tip: 'bW = Marktpreis × Schlussbestand.', rw: `${z(c.mp, 2)} € × ${z(o.sb)} = ${z(bw)} €`, f: [[rw, 'Das ist der alte Wert (RW). Hier brauchst du den Marktpreis.']] });
      const fBA = Z('ba' + k, `BA ${o.st}`, ba, { u: '€', s: 'v5', be: o.be && 1, tip: 'Der niedrigere Wert gewinnt.', rw: `${z(ba)} € ist der niedrigere Wert`, f: [[Math.max(rw, bw), 'Das ist der höhere Wert. Der niedrigere gewinnt.']] });
      const warum = herab ? 'Der niedrigere Wert muss angesetzt werden. Die Dauer ist egal.' : 'Die Anschaffungskosten sind die Obergrenze. Der Gewinn ist nicht realisiert.';
      if (o.be) {
        teile.push({ t: 'Bilanzansatz', fs: [{ ...fRW, be: 0.5 }, { ...fBW, be: 0.5 },
          T('sz', 'Begründung mit Prinzip', herab ? 'Es gilt das strenge Niederstwertprinzip (§ 253 Abs. 4 HGB). Der niedrigere Wert muss angesetzt werden. Die Dauer der Wertminderung ist egal.' : 'Es gilt das Anschaffungswertprinzip (§ 253 Abs. 1 HGB). Die Anschaffungskosten sind die Obergrenze. Der Gewinn ist nicht realisiert.',
            herab ? ['Prinzip genannt: strenges Niederstwertprinzip', 'Erklärt: Der niedrigere Wert muss angesetzt werden'] : ['Prinzip genannt: Anschaffungswertprinzip', 'Erklärt: Die Anschaffungskosten sind die Obergrenze'], { be: 2, s: 'satz' }), fBA] });
      } else teile.push({ t: c.t || 'Die 5 Schritte', x: c.x, fs: [
        ...(i || o.kurzSchritte ? [] : [W('zu', 'Schritt 1: Zuordnung', ['Umlaufvermögen', 'Anlagevermögen', 'Fremdkapital'], 'Umlaufvermögen', { s: 'v5', tip: 'Rohstoffe wechseln schnell. Sie bleiben nicht lange in der Firma.', rw: 'Rohstoffe gehören zum Umlaufvermögen.' })]),
        ...(i ? [] : [{ ...fRW, l: 'Schritt 2: RW (alter Wert)' }]), { ...fBW, l: 'Schritt 2: bW (neuer Wert)' },
        W('fa' + k, 'Schritt 3: Welcher Fall?', ['Wertherabsetzung', 'Werterhöhung'], herab ? 'Wertherabsetzung' : 'Werterhöhung', { s: 'v5', tip: 'Ist der neue Wert kleiner, sinkt der Wert.', rw: `RW ${herab ? '>' : '<'} bW: ${herab ? 'Wertherabsetzung' : 'Werterhöhung'}` }),
        W('pr' + k, 'Schritt 4: Welches Prinzip?', PV, herab ? PV[0] : PV[1], { s: 'v5', tip: 'Wert sinkt: Niederstwertprinzip. Wert steigt: Anschaffungswertprinzip.', rw: herab ? PV[0] : PV[1], fo: { [PV[2]]: 'Das Höchstwertprinzip gilt nur bei Schulden.' } }),
        W('wa' + k, 'Schritt 4: Warum?', ['Der niedrigere Wert muss angesetzt werden. Die Dauer ist egal.', 'Die Anschaffungskosten sind die Obergrenze. Der Gewinn ist nicht realisiert.', 'Die Firma darf sich den Wert aussuchen.'], warum, { s: 'v5', tip: herab ? 'Der Wert ist gesunken. Den Verlust zeigst du sofort.' : 'Der Wert ist nur auf dem Papier gestiegen.', rw: warum }),
        { ...fBA, l: 'Schritt 5: ' + fBA.l }] });
    });
    const ba0 = erg.faelle[0] && erg.faelle[0].ba;
    if (o.verbrauch) teile.push({ t: 'Verbrauch', fs: [
      Z('vm', `Verbrauch in ${eh}`, R(sm - o.sb), { u: eh, s: 'vb', tip: 'Summe Menge minus Schlussbestand.', rw: `${z(sm)} − ${z(o.sb)} = ${z(sm - o.sb)} ${eh}`, f: [[o.sb, 'Das ist der Rest im Lager. Gesucht ist, was weg ist.']] }),
      Z('vw', 'Verbrauch in €', R(sw - ba0), { u: '€', s: 'vb', tip: 'Summe Wert minus Bilanzansatz.', rw: `${z(sw)} − ${z(ba0)} = ${z(R(sw - ba0))} €`, f: [[R(oe * (sm - o.sb)), 'Rechne nicht mit dem Ø-Wert. Nimm Summe Wert minus Bilanzansatz.']] })] });
    if (o.bv) teile.push({ t: 'Bestandsveränderung', fs: [
      Z('bv', 'Höhe der Veränderung', R(Math.abs(ba0 - abw)), { u: '€', s: 'vb', be: o.be && 1, tip: 'Bilanzansatz minus Anfangsbestand, beides in €.', rw: `${z(ba0)} − ${z(abw)} = ${z(R(ba0 - abw))} €` }),
      W('ar', 'Art der Veränderung', ['Mehrung', 'Minderung'], ba0 > abw ? 'Mehrung' : 'Minderung', { s: 'vb', be: o.be && 1, tip: 'Ist am Ende mehr da, ist es eine Mehrung.', rw: ba0 > abw ? 'Ergebnis positiv: Mehrung' : 'Ergebnis negativ: Minderung' })] });
    erg.vm = R(sm - o.sb); erg.vw = R(sw - ba0); erg.bv = R(ba0 - abw);
    return { id: o.id, t: o.t, q: o.q, ang: o.ang, teile, erg };
  };

  /* ---------- Fremdwährung ---------- */
  const PF = { fs: 'strenges Niederstwertprinzip', fk: '§ 256a HGB: Gewinn muss erfasst werden', fl: 'Anschaffungswertprinzip' };
  const PS = { vs: 'Höchstwertprinzip: Verlust muss erfasst werden', vk: '§ 256a HGB: Gewinn muss erfasst werden', vl: 'Höchstwertprinzip: Gewinn darf nicht erfasst werden' };
  E.fw = o => { // art F|V, b, cur, ka, kb, lang
    const eb = o.eb || R(o.b / o.ka), sw = R(o.b / o.kb), steigt = sw > eb, F = o.art === 'F';
    const gewinn = F ? steigt : !steigt, baH = gewinn && o.lang ? eb : sw;
    const pk = (F ? 'f' : 'v') + (F ? (steigt ? (o.lang ? 'l' : 'k') : 's') : (steigt ? 's' : (o.lang ? 'l' : 'k')));
    return { eb, sw, steigt, gewinn, baH, baI: sw, pk, prinzip: F ? PF[pk] : PS[pk], diff: R(Math.abs(sw - eb)) };
  };
  E.waehr = o => {
    const e = E.fw(o), F = o.art === 'F', S = F ? 'fo' : 'vk', c = o.cur, k = o.k || '', d = F ? 'Forderung' : 'Verbindlichkeit';
    const kurs1 = [], fs = [];
    const mal = 'Du hast mal gerechnet. Rechne Betrag geteilt durch Kurs.';
    if (!o.ebVor) kurs1.push(Z('eb' + k, 'Entstehungsbetrag (Rechnungstag)', e.eb, { u: '€', s: 'kurs', tip: 'Betrag in Fremdwährung geteilt durch den Kurs vom Rechnungstag.', rw: `${z(o.b)} ${c} : ${z(o.ka, o.dk || 2)} = ${z(e.eb)} €`, f: [[R(o.b * o.ka), mal], [e.sw, 'Das ist der Kurs vom 31.12. Nimm den Kurs vom Rechnungstag.']] }));
    kurs1.push(Z('sw' + k, 'Stichtagswert (31.12.)', e.sw, { u: '€', s: 'kurs', tip: 'Betrag in Fremdwährung geteilt durch den Kurs vom 31.12.', rw: `${z(o.b)} ${c} : ${z(o.kb, o.dk || 2)} = ${z(e.sw)} €`, f: [[R(o.b * o.kb), mal], [e.eb, 'Das ist der alte Wert. Nimm den Kurs vom 31.12.']] }));
    fs.push(W('zu' + k, 'Schritt 1: Zuordnung', ['Umlaufvermögen', 'Fremdkapital', 'Eigenkapital'], F ? 'Umlaufvermögen' : 'Fremdkapital', { s: S, tip: F ? 'Ein Kunde schuldet dir Geld. Das gehört dir.' : 'Du schuldest Geld. Schulden stehen rechts in der Bilanz.', rw: F ? 'Forderungen gehören zum Umlaufvermögen.' : 'Verbindlichkeiten gehören zum Fremdkapital.' }));
    fs.push(W('rl' + k, 'Schritt 1: Restlaufzeit ab 31.12.', ['bis 1 Jahr', 'über 1 Jahr'], o.lang ? 'über 1 Jahr' : 'bis 1 Jahr', { fix: 1, s: 'rlz', tip: 'Zähl vom 31.12. bis zum Zahltag. Genau 1 Jahr zählt noch als „bis 1 Jahr“.', rw: `Fällig am ${o.faellig}: ${o.lang ? 'über 1 Jahr' : 'bis 1 Jahr'}` }));
    fs.push(W('fa' + k, 'Schritt 3: Was passiert?', ['Kursgewinn', 'Kursverlust'], e.gewinn ? 'Kursgewinn' : 'Kursverlust', { fix: 1, s: S, tip: F ? 'Bekommst du jetzt mehr oder weniger Euro?' : 'Musst du jetzt mehr oder weniger Euro zahlen?', rw: `${d} ${e.steigt ? 'steigt' : 'sinkt'}: ${e.gewinn ? 'Kursgewinn' : 'Kursverlust'}` }));
    fs.push(W('pr' + k, 'Schritt 4: Was gilt nach HGB?', Object.values(F ? PF : PS), e.prinzip, { s: S, tip: e.gewinn ? 'Kursgewinn: Schau auf die Restlaufzeit.' : 'Einen Verlust zeigst du immer sofort.', rw: e.prinzip }));
    fs.push(Z('ba' + k, 'Schritt 5: BA nach HGB', e.baH, { u: '€', s: S, tip: e.gewinn && o.lang ? 'Kursgewinn und über 1 Jahr: Der Entstehungsbetrag bleibt.' : 'Hier gilt der Stichtagswert.', rw: e.gewinn && o.lang ? `Es bleibt beim Entstehungsbetrag: ${z(e.eb)} €` : `Es gilt der Stichtagswert: ${z(e.sw)} €`, f: [[e.baH === e.sw ? e.eb : e.sw, e.gewinn ? 'Schau auf die Restlaufzeit.' : 'Ein Verlust muss immer erfasst werden.']] }));
    if (o.ifrs) fs.push(Z('bi' + k, 'BA nach IFRS', e.sw, { u: '€', s: 'ifrs', tip: 'Nach IFRS gilt immer der Stichtagswert.', rw: `Immer der Stichtagswert: ${z(e.sw)} €`, f: [[e.eb, 'Nach IFRS nimmst du nie den alten Wert.']] }));
    if (o.wirk) {
      const w = e.gewinn ? (o.lang ? 'Der Gewinn bleibt gleich.' : 'Der Gewinn steigt.') : 'Der Gewinn sinkt.';
      fs.push(W('wi' + k, 'Wirkung auf den Gewinn (HGB)', ['Der Gewinn steigt.', 'Der Gewinn sinkt.', 'Der Gewinn bleibt gleich.'], w, { fix: 1, s: S, tip: 'Erfasst du etwas? Dann ändert sich der Gewinn.', rw: w }));
    }
    const teile = [{ t: 'Umrechnen', x: o.x, fs: kurs1 }, { t: 'Die 5 Schritte', fs }];
    return { id: o.id, t: o.t, q: o.q, ang: o.ang, teile, erg: e };
  };

  /* ---------- Kapitalerhöhung ---------- */
  E.kapVor = o => {
    const alle = R(o.gk / o.nw), alt = o.nach ? alle * o.a / (o.a + o.b) : alle, jung = R(alt * o.b / o.a), ag = R(o.kurs - o.nw);
    const e = { alt, jung, dgk: R(jung * o.nw), ag, dkr: R(jung * ag), bank: R(jung * o.kurs) };
    const f1 = o.fak || 1, u = o.u || '€', S = 'kv', f = x => R(x / f1);
    const fs = [
      o.nach ? Z('al', 'Alle Aktien (nach der Erhöhung)', alle, { u: 'Stück', s: S, tip: 'Gez. Kapital geteilt durch Nennwert.', rw: `${z(o.gk)} € : ${z(o.nw)} € = ${z(alle)}` })
        : Z('al', 'Alte Aktien', alt, { u: 'Stück', s: S, tip: 'Gez. Kapital geteilt durch Nennwert.', rw: `${z(o.gk)} € : ${z(o.nw)} € = ${z(alt)}`, f: [[R(o.gk / o.kurs), 'Teile durch den Nennwert, nicht durch den Ausgabekurs.']] }),
      Z('ju', 'Junge Aktien', jung, { u: 'Stück', s: S, be: o.be && 1, tip: o.nach ? `${o.a}:${o.b} sind zusammen ${o.a + o.b} Teile. ${o.b} davon sind jung.` : `${o.a}:${o.b} heißt: Für ${o.a} alte gibt es ${o.b} junge.`, rw: o.nach ? `${z(alle)} : ${o.a + o.b} × ${o.b} = ${z(jung)}` : `${z(alt)} : ${o.a} × ${o.b} = ${z(jung)}`, f: [[R(alt / o.b * o.a), 'Das Verhältnis ist verdreht. Es heißt immer alt : jung.'], ...(o.nach ? [[R(alle / o.a * o.b), 'Das Gez. Kapital gilt schon nach der Erhöhung.']] : [])] }),
      Z('ag', 'Agio je Aktie', ag, { u: '€', d: 2, s: S, tip: 'Ausgabekurs minus Nennwert.', rw: `${z(o.kurs, 2)} − ${z(o.nw, 2)} = ${z(ag, 2)} €` })];
    const fs2 = [
      Z('dg', 'Gez. Kapital: Zunahme', f(e.dgk), { u, s: S, tip: 'Junge Aktien × Nennwert.', rw: `${z(jung)} × ${z(o.nw)} € = ${z(e.dgk)} €`, f: [[f(e.bank), 'Ins Gez. Kapital kommt nur der Nennwert.']] }),
      Z('dk', 'Kapitalrücklage: Zunahme', f(e.dkr), { u, s: S, tip: 'Junge Aktien × Agio.', rw: `${z(jung)} × ${z(ag)} € = ${z(e.dkr)} €`, f: [[f(R(alt * ag)), 'Nur die jungen Aktien bringen Agio.'], [f(e.bank), 'In die Kapitalrücklage kommt nur das Agio.']] }),
      Z('ba', 'Bank: Zunahme', f(e.bank), { u, s: S, tip: 'Junge Aktien × Ausgabekurs. Kontrolle: Gez. Kapital + Kapitalrücklage.', rw: `${z(jung)} × ${z(o.kurs)} € = ${z(e.bank)} €` })];
    return { id: o.id, t: o.t, q: o.q, ang: o.ang, teile: [{ t: 'Aktien zählen', fs }, { t: 'Beträge buchen', x: o.x2, fs: fs2 }], erg: e };
  };
  E.kapRueck = o => {
    const f = o.fak || 1, dg = R(o.gk1 - o.gk0), dk = R(o.kr1 - o.kr0), jung = R(dg * f / o.nw), alt = R(o.gk0 * f / o.nw), kurs = R((dg + dk) * f / jung), u = o.u || '€', S = 'kr';
    const gg = (a, b) => b ? gg(b, a % b) : a, t = gg(alt, jung);
    const e = { dg, dk, jung, alt, kurs, verh: `${alt / t}:${jung / t}`, bf: R(dg + dk) };
    const falsch = [`${jung / t}:${alt / t}`, `${alt / t + 1}:${jung / t}`, `${alt / t + 2}:${jung / t}`].filter(x => x !== e.verh);
    return { id: o.id, t: o.t, q: o.q, ang: o.ang, erg: e, teile: [
      { t: 'Junge Aktien', fs: [
        Z('dg', 'Zunahme Gez. Kapital', dg, { u, s: S, tip: 'Neues Jahr minus altes Jahr.', rw: `${z(o.gk1)} − ${z(o.gk0)} = ${z(dg)} ${u}` }),
        Z('dk', 'Zunahme Kapitalrücklage', dk, { u, s: S, tip: 'Neues Jahr minus altes Jahr.', rw: `${z(o.kr1)} − ${z(o.kr0)} = ${z(dk)} ${u}` }),
        Z('ju', 'Junge Aktien', jung, { u: 'Stück', s: S, tip: 'Zunahme Gez. Kapital geteilt durch Nennwert. Rechne zuerst in € um.', rw: `${z(dg * f)} € : ${z(o.nw)} € = ${z(jung)}`, f: [[R((dg + dk) * f / o.nw), 'Nimm nur die Zunahme vom Gez. Kapital.']] })] },
      { t: 'Kurs und Verhältnis', fs: [
        Z('ku', 'Ausgabekurs', kurs, { u: '€', d: 2, s: S, tip: 'Beide Zunahmen zusammen, geteilt durch die jungen Aktien.', rw: `${z((dg + dk) * f)} € : ${z(jung)} = ${z(kurs, 2)} €`, f: [[R(dk * f / jung), 'Das ist nur das Agio. Der Nennwert fehlt noch.'], [o.nw, 'Das ist der Nennwert. Nimm auch die Kapitalrücklage dazu.']] }),
        W('ve', 'Bezugsverhältnis (alt : jung)', [e.verh, ...falsch.slice(0, 2)], e.verh, { s: S, tip: 'Alte Aktien : junge Aktien. Dann kürzen.', rw: `${z(alt)} : ${z(jung)} = ${e.verh}` }),
        Z('bf', 'Beteiligungsfinanzierung', e.bf, { u, s: 'bf', tip: 'Zunahme Gez. Kapital plus Zunahme Kapitalrücklage.', rw: `${z(dg)} + ${z(dk)} = ${z(e.bf)} ${u}` })] }] };
  };

  /* ---------- Ergebnisverwendung ---------- */
  E.erg = o => {
    const f = o.fak || 1000, vv = o.vv || 0, gv = o.gv || 0, e = {};
    e.grenze = R(o.gk * 0.1); e.vorh = R(o.kr + o.gr); e.luecke = R(e.grenze - e.vorh); e.fuenf = R((o.jue - vv) * 0.05);
    e.einst = e.luecke <= 0 ? 0 : Math.min(e.fuenf, e.luecke); if (o.einst !== undefined) e.einst = o.einst;
    e.max58 = R((o.jue - vv - e.einst) / 2); e.agrE = o.agrE === undefined ? e.max58 : o.agrE;
    e.bg = R(o.jue + gv - vv - e.einst - e.agrE);
    if (o.div !== 'fest') {
      e.akt = R(o.gk * f / o.nw); e.jung = o.jung || 0; e.alt = e.akt - e.jung; e.zaehl = e.alt + e.jung * (o.anteil === undefined ? 1 : o.anteil);
      if (o.div === 'prozent') { e.roh = e.bg / o.gk * 100; e.pro = E.ab(e.roh, 0); e.divi = R(o.gk * e.pro / 100); }
      else { e.roh = e.bg * f / e.zaehl; e.st = E.ab(e.roh, o.div === '10cent' ? 1 : 2); e.stj = R(e.st * (o.anteil === undefined ? 1 : o.anteil)); e.divi = R((e.alt * e.st + e.jung * e.stj) / f); }
    } else e.divi = o.divi;
    e.gvn = R(e.bg - e.divi);
    e.ek0 = R(o.gk + o.kr + o.gr + o.agr + o.jue + gv - vv);
    e.gr1 = R(o.gr + e.einst); e.agr1 = R(o.agr + e.agrE); e.ekt = R(o.gk + o.kr + e.gr1 + e.agr1 + e.bg); e.ek1 = R(e.ekt - e.divi);
    return e;
  };
  E.ergebnis = o => {
    const e = E.erg(o), u = o.u || 'Tsd. €', f = o.fak || 1000, vv = o.vv || 0, gv = o.gv || 0, teile = [], n = x => z(x);
    const abz = vv ? `(${n(o.jue)} − ${n(vv)})` : n(o.jue), klam = vv || e.einst ? `(${n(o.jue)}${vv ? ' − ' + n(vv) : ''}${e.einst ? ' − ' + n(e.einst) : ''})` : n(o.jue);
    if (o.p150 !== false) teile.push({ t: 'Gesetzliche Rücklage (§ 150 AktG)', fs: [
      Z('gz', 'Grenze: 10 % vom Gez. Kapital', e.grenze, { u, lk: 'Grenze (§ 150)', s: 'p150', be: o.be && 0.5, tip: '10 % × Gez. Kapital.', rw: `10 % × ${n(o.gk)} = ${n(e.grenze)}` }),
      Z('vh', 'Schon vorhanden', e.vorh, { u, lk: 'Vorhanden (§ 150)', s: 'p150', be: o.be && 0.5, tip: 'Kapitalrücklage plus gesetzliche Rücklage.', rw: `${n(o.kr)} + ${n(o.gr)} = ${n(e.vorh)}`, f: [[o.gr, 'Die Kapitalrücklage zählt auch dazu.'], [R(e.vorh + o.agr), 'Die anderen Gewinnrücklagen zählen nicht mit.']] }),
      Z('ei', 'Einstellung', e.einst, { u, lk: 'Einstellung gesetzliche Rücklage', s: 'p150', be: o.be && 1, tip: 'Ist die Grenze erreicht? Dann 0. Sonst 5 % × (JÜ − Verlustvortrag), aber nie mehr als die Lücke.',
        rw: e.luecke <= 0 ? `${n(e.vorh)} ist mindestens ${n(e.grenze)}: keine Einstellung, also 0` : `5 % × ${abz} = ${n(e.fuenf)}. Lücke: ${n(e.grenze)} − ${n(e.vorh)} = ${n(e.luecke)}. Der kleinere Wert zählt: ${n(e.einst)}`,
        f: [e.luecke <= 0 ? [e.fuenf, 'Die Grenze ist schon erreicht. Dann ist die Einstellung 0.'] : [e.einst === e.fuenf ? e.luecke : e.fuenf, e.einst === e.fuenf ? 'Das ist die Lücke. Die 5 % sind kleiner.' : 'Nimm nie mehr als die Lücke.'], ...(vv ? [[R(o.jue * 0.05), 'Zieh zuerst den Verlustvortrag ab.']] : []), ...(gv ? [[R((o.jue + gv) * 0.05), 'Der Gewinnvortrag zählt hier nicht mit.']] : [])] })] });
    const max58 = o.agrE === undefined;
    if (max58) teile.push({ t: 'Andere Gewinnrücklagen (§ 58 AktG)', fs: [
      Z('ag', 'Höchstens möglich', e.agrE, { u, lk: 'Einstellung andere Gewinnrücklagen', s: 'p58', be: o.be && 1, tip: '50 % × (JÜ − Verlustvortrag − Einstellung gesetzliche Rücklage).', rw: `50 % × ${klam} = ${n(e.agrE)}`,
        f: [...(vv || e.einst ? [[R(o.jue / 2), 'Zieh erst Verlustvortrag und gesetzliche Rücklage ab.']] : []), ...(gv ? [[R((o.jue + gv - e.einst) / 2), 'Der Gewinnvortrag zählt hier nicht mit.']] : []), ...(vv && e.einst ? [[R((o.jue - vv) / 2), 'Die Einstellung in die gesetzliche Rücklage musst du auch abziehen.']] : [])] })] });
    const dv = [Z('bg', 'Bilanzgewinn', e.bg, { u, s: 'dv', be: o.be && 1, tip: 'JÜ, plus Gewinnvortrag oder minus Verlustvortrag, minus beide Einstellungen.', rw: `${n(o.jue)}${gv ? ' + ' + n(gv) : ''}${vv ? ' − ' + n(vv) : ''}${e.einst ? ' − ' + n(e.einst) : ''} − ${n(e.agrE)} = ${n(e.bg)}`, f: gv ? [[R(e.bg - gv), 'Der Gewinnvortrag fehlt noch.'], [R(e.bg - 2 * gv), 'Ein Gewinnvortrag kommt dazu.']] : vv ? [[R(e.bg + vv), 'Der Verlustvortrag fehlt noch.'], [R(e.bg + 2 * vv), 'Ein Verlustvortrag wird abgezogen.']] : [] })];
    if (o.div === 'prozent') dv.push(Z('pr', 'Dividende in ganzen Prozent', e.pro, { u: '%', s: 'dv', tip: 'Bilanzgewinn : Gez. Kapital × 100. Dann abrunden.', rw: `${n(e.bg)} : ${n(o.gk)} × 100 = ${z(R(e.roh), 2)} %, abgerundet ${e.pro} %`, f: [[e.pro + 1, 'Immer abrunden. Sonst reicht das Geld nicht.'], [R(e.roh), 'Runde auf ganze Prozent ab.']] }));
    else if (o.div !== 'fest') {
      dv.push(Z('ak', e.jung && o.anteil !== undefined && o.anteil !== 1 ? 'Aktien (junge nur anteilig gezählt)' : 'Anzahl aller Aktien', e.zaehl, { u: 'Stück', s: 'dv', be: o.be && 1, tip: 'Gez. Kapital in € geteilt durch Nennwert.' + (e.jung && o.anteil !== 1 && o.anteil !== undefined ? ' Junge Aktien zählen nur anteilig.' : ''), rw: e.jung && o.anteil !== undefined && o.anteil !== 1 ? `${n(e.alt)} + ${n(e.jung)} × ${z(o.anteil)} = ${n(e.zaehl)}` : `${n(o.gk * f)} € : ${n(o.nw)} € = ${n(e.akt)}`, f: [[e.akt, 'Die jungen Aktien zählen nur anteilig.']].filter(x => x[0] !== e.zaehl) }));
      dv.push(Z('st', e.jung ? 'Dividende je alte Aktie' : 'Dividende je Aktie', e.st, { u: '€', d: 2, s: 'dv', be: o.be && 1, tip: `Bilanzgewinn in € geteilt durch Aktien. Dann auf volle ${o.div === '10cent' ? '10 Cent' : 'Cent'} abrunden.`, rw: `${n(e.bg * f)} € : ${n(e.zaehl)} = ${E.z4(e.roh)} €, abgerundet ${z(e.st, 2)} €`, f: [[R(e.st + (o.div === '10cent' ? 0.1 : 0.01)), 'Immer abrunden. Sonst reicht das Geld nicht.'], ...(o.div === '10cent' && E.ab(e.roh, 2) !== e.st ? [[E.ab(e.roh, 2), 'Hier sind volle 10 Cent gefragt.']] : [])] }));
    }
    dv.push(Z('di', 'Dividende insgesamt', e.divi, { u, s: 'dv', be: o.be && 1, tip: o.div === 'prozent' ? 'Abgerundeter Prozentsatz × Gez. Kapital.' : 'Abgerundete Dividende × Aktien.', rw: o.div === 'prozent' ? `${e.pro} % × ${n(o.gk)} = ${n(e.divi)}` : e.jung && e.stj !== e.st ? `${n(e.alt)} × ${z(e.st, 2)} € + ${n(e.jung)} × ${z(e.stj, 2)} € = ${n(R(e.divi * f))} €` : `${n(e.zaehl)} × ${z(e.st || 0, 2)} € = ${n(R(e.divi * f))} €`, f: [[e.bg, 'Nimm die abgerundete Dividende.']].filter(x => x[0] !== e.divi) }));
    dv.push(Z('gn', 'Gewinnvortrag (neu)', e.gvn, { u, s: 'dv', be: o.be && 1, tip: 'Bilanzgewinn minus Dividende.', rw: `${n(e.bg)} − ${n(e.divi)} = ${n(e.gvn)}` }));
    teile.push({ t: 'Bilanzgewinn und Dividende', x: max58 ? '' : o.xd, fs: dv });
    if (o.ek) teile.push({ t: 'Eigenkapital nach vollständiger Verwendung', fs: [
      Z('e2', 'Gesetzliche Rücklage', e.gr1, { u, s: 'ek', be: o.be && 1, tip: 'Alter Stand plus Einstellung.', rw: `${n(o.gr)} + ${n(e.einst)} = ${n(e.gr1)}` }),
      Z('e3', 'Andere Gewinnrücklagen', e.agr1, { u, s: 'ek', be: o.be && 1, tip: 'Alter Stand plus Einstellung.', rw: `${n(o.agr)} + ${n(e.agrE)} = ${n(e.agr1)}`, f: [[o.agr, 'Die Einstellung kommt noch dazu.']] }),
      Z('e5', 'Summe Eigenkapital', e.ek1, { u, s: 'ek', be: o.be && 1, tip: 'Gez. Kapital + Kapitalrücklage + beide Rücklagen + neuer Gewinnvortrag. Der JÜ ist weg.', rw: `${n(o.gk)} + ${n(o.kr)} + ${n(e.gr1)} + ${n(e.agr1)} + ${n(e.gvn)} = ${n(e.ek1)}`, f: [[e.ekt, 'Zieh die Dividende noch ab. Sie ist jetzt eine Schuld.'], [e.ek0, 'Das ist der Stand vor der Verwendung.']] })] });
    return { id: o.id, t: o.t, q: o.q, ang: o.ang, teile, erg: e, o };
  };

  /* Jahresüberschuss rückwärts aus zwei Bilanzen nach teilweiser Verwendung. dp = Dividende in %, sonst st = € je Aktie */
  E.jueRueck = o => {
    const f = 1000, u = 'Tsd. €', S = 'jr', akt = R(o.gk * f / o.nw), d0 = o.dp ? R(o.gk * o.dp / 100) : R(akt * o.st / f), gv = R(o.b0 - d0), eg = R(o.r1 - o.r0), ea = R(o.a1 - o.a0), jue = R(o.b1 + eg + ea - gv);
    return { id: o.id, t: o.t, q: o.q, erg: { d0, gv, eg, ea, jue }, ang: ['Zwei Bilanzen nach teilweiser Verwendung:', '| in Tsd. € | 2025 | 2026 |', `| Gez. Kapital | ${z(o.gk)} | ${z(o.gk)} |`, `| Kapitalrücklage | ${z(o.kr)} | ${z(o.kr)} |`, `| Gesetzliche Rücklage | ${z(o.r0)} | ${z(o.r1)} |`, `| Andere Gewinnrücklagen | ${z(o.a0)} | ${z(o.a1)} |`, `| Bilanzgewinn | ${z(o.b0)} | ${z(o.b1)} |`, `Nennwert je Aktie: ${z(o.nw, 2)} €`, `Dividende für 2025: ${o.dp ? z(o.dp) + ' % vom Gez. Kapital' : z(o.st, 2) + ' € je Aktie'}`, 'Gesucht: der Jahresüberschuss 2026'], teile: [
      { t: 'Zuerst 2025: Was blieb übrig?', fs: [
        Z('d0', 'Dividende für 2025', d0, { u, s: S, tip: o.dp ? `${z(o.dp)} % vom Gez. Kapital.` : 'Gez. Kapital in € geteilt durch Nennwert. Dann mal Dividende je Aktie.', rw: o.dp ? `${z(o.dp)} % × ${z(o.gk)} = ${z(d0)}` : `${z(akt)} Aktien × ${z(o.st, 2)} € = ${z(d0 * f)} €` }),
        Z('gv', 'Gewinnvortrag aus 2025', gv, { u, s: S, tip: 'Bilanzgewinn 2025 minus Dividende.', rw: `${z(o.b0)} − ${z(d0)} = ${z(gv)}`, f: [[o.b0, 'Zieh die Dividende für 2025 noch ab.']] })] },
      { t: 'Dann 2026: das Schema rückwärts', fs: [
        Z('eg', 'Einstellung gesetzliche Rücklage', eg, { u, s: S, tip: 'Rücklage 2026 minus Rücklage 2025.', rw: `${z(o.r1)} − ${z(o.r0)} = ${z(eg)}`, f: [[o.r1, 'Das ist der neue Stand. Gesucht ist, was dazukam.']] }),
        Z('ea', 'Einstellung andere Gewinnrücklagen', ea, { u, s: S, tip: 'Rücklage 2026 minus Rücklage 2025.', rw: `${z(o.a1)} − ${z(o.a0)} = ${z(ea)}`, f: [[o.a1, 'Das ist der neue Stand. Gesucht ist, was dazukam.']] }),
        Z('ju', 'Jahresüberschuss 2026', jue, { u, s: S, tip: 'Bilanzgewinn 2026 plus beide Einstellungen minus Gewinnvortrag.', rw: `${z(o.b1)}${eg ? ' + ' + z(eg) : ''} + ${z(ea)} − ${z(gv)} = ${z(jue)}`, f: [[o.b1, 'Rechne die Einstellungen dazu und zieh den Gewinnvortrag ab.'], [R(jue + gv), 'Zieh den Gewinnvortrag noch ab. Er kam aus 2025.'], [R(jue + 2 * gv), 'Den Gewinnvortrag ziehst du ab. Er kam aus 2025.'], [R(o.b1 - eg - ea + gv), 'Hier läuft das Schema rückwärts. Plus und Minus sind vertauscht.']] })] }] };
  };

  /* ---------- Neue Zahlen ---------- */
  E.rnd = Math.random;
  const ri = (a, b, s = 1) => a + Math.floor(E.rnd() * (Math.floor((b - a) / s) + 1)) * s, pick = a => a[Math.floor(E.rnd() * a.length)];
  const WARE = [['Holz', 'Das Holz', 'Schrauben'], ['Stahl', 'Der Stahl', 'Schweißdraht'], ['Kupfer', 'Das Kupfer', 'Nieten'], ['Leder', 'Das Leder', 'Garn'], ['Kunststoff', 'Der Kunststoff', 'Kleber'], ['Baumwolle', 'Die Baumwolle', 'Knöpfe'], ['Glas', 'Das Glas', 'Dichtungen'], ['Kakao', 'Der Kakao', 'Papier']];
  const FIRMA = ['ALMTAL AG', 'NORDLICHT AG', 'ISARTAL AG', 'BERGBLICK AG', 'LUMATIS AG', 'FELDWEG AG', 'SOLVARIA AG', 'MERATON AG', 'TALBACH AG', 'ORMUNDA AG', 'WINTERAU AG', 'DORNFELD AG'];
  const geb = {};
  geb.vorrat = leicht => {
    for (; ;) {
      const [w, , hilf] = pick(WARE), firma = pick(FIRMA), p = ri(30, 180) / 10, J = 2026;
      const m0 = ri(200, 900, 100), p0 = R(p * (1 + ri(-6, 6) / 100), 1), w0 = R(m0 * p0);
      const m1 = ri(1000, 3000, 100), p1 = R(p * (1 + ri(-8, 8) / 100), 1), w1 = R(m1 * p1), rab = pick([5, 10, 20]), fr = ri(100, 600, 20);
      const m2 = ri(600, 2000, 100), p2 = R(p * (1 + ri(-4, 14) / 100), 1), w2 = R(m2 * p2), ret = pick([5, 10, 20]), mr = m2 * ret / 100;
      const rows = [
        { l: 'Anfangsbestand 01.01.', i: `${z(m0)} kg für ${E.eur(w0)}`, m: m0, w: w0, vm: 1, vw: 1 },
        { l: '10.03. Einkauf', i: `${z(m1)} kg zu ${z(p1, 2)} €/kg`, m: m1, w: w1, vm: leicht, tip: 'Menge × Preis je kg.', rw: `${z(m1)} × ${z(p1, 2)} € = ${E.eur(w1)}` },
        { l: 'Rabatt', i: `${rab} % auf den Einkauf vom 10.03.`, m: null, w: -R(w1 * rab / 100), tip: `${rab} % vom Warenwert. Die Menge bleibt gleich.`, rw: `${E.eur(w1)} × ${rab} % = ${E.eur(R(w1 * rab / 100))}`, f: [[R(w1 * (1 - rab / 100)), 'Trag nur den Rabatt ein, nicht den Rest.']] },
        { l: 'Bezugskosten', i: `${z(R(fr * 1.19), 2)} € brutto`, m: null, w: fr, br: 1, tip: 'Brutto geteilt durch 1,19.', rw: `${z(R(fr * 1.19), 2)} € : 1,19 = ${E.eur(fr)}`, f: [[R(fr * 1.19), 'Das ist noch brutto. Teile durch 1,19.'], [R(fr * 1.19 * 0.81), 'Nicht 19 % abziehen. Teile durch 1,19.']] },
        { l: '05.10. Einkauf', i: `${z(m2)} kg zu ${z(p2, 2)} €/kg`, m: m2, w: w2, vm: leicht, tip: 'Menge × Preis je kg.', rw: `${z(m2)} × ${z(p2, 2)} € = ${E.eur(w2)}` },
        { l: 'Rücksendung', i: `${ret} % der Ware vom 05.10.`, m: -mr, w: -R(mr * p2), tipm: `${ret} % von ${z(m2)} kg.`, rwm: `${z(m2)} × ${ret} % = ${z(mr)} kg`, tip: 'Zurückgeschickte Menge × Preis dieser Lieferung.', rw: `${z(mr)} kg × ${z(p2, 2)} € = ${E.eur(R(mr * p2))}` }];
      const sm = rows.reduce((a, r) => a + (r.m || 0), 0), sw = rows.reduce((a, r) => a + (r.w || 0), 0), oe = R(sw / sm);
      const sb = ri(150, 900, 50), d = pick([-1, -1, 1, 1, -1]) * ri(3, 12) / 100, mp = R(oe * (1 + d), 1);
      if (Math.abs(mp - oe) < 0.1 || sb > sm * 0.5) continue;
      const ang = [`Die ${firma} bewertet den Rohstoff ${w}.`, `Anfangsbestand 01.01.${J}: ${z(m0)} kg für ${E.eur(w0)}`, `10.03.: ${z(m1)} kg zu ${z(p1, 2)} €/kg netto, ${rab} % Rabatt. Bezugskosten: ${z(R(fr * 1.19), 2)} € brutto`, `05.10.: ${z(m2)} kg zu ${z(p2, 2)} €/kg netto. Davon gehen ${ret} % zurück.`];
      if (!leicht) ang.push(`Auf der Rechnung vom 05.10. stehen auch ${hilf} (Hilfsstoff) für ${E.eur(ri(80, 400, 10))}.`);
      ang.push(`Inventur 31.12.${J}: ${z(sb)} kg. Marktpreis: ${z(mp, 2)} €/kg`);
      return E.vorrat({ id: 'g-vorrat', t: firma, q: 'Neue Zahlen', ang, rows, sb, mp, st: '31.12.' + J, kurz: !leicht, verbrauch: !leicht, bv: !leicht });
    }
  };
  const CUR = [['USD', 1.05, 1.25, 'US-Dollar'], ['CHF', 0.9, 1.05, 'Schweizer Franken'], ['GBP', 0.8, 0.92, 'Pfund'], ['PLN', 4.1, 4.7, 'Zloty'], ['CZK', 24, 28, 'Tschechische Kronen'], ['SEK', 10.4, 11.8, 'Schwedische Kronen'], ['NOK', 10.8, 12, 'Norwegische Kronen'], ['TRY', 38, 46, 'Türkische Lira'], ['JPY', 140, 170, 'Yen']];
  geb.fw = (art, ifrs) => {
    for (; ;) {
      const [c, lo, hi, name] = pick(CUR), dk = 2, ka = R(lo + E.rnd() * (hi - lo), hi > 20 ? 1 : 2), kb = R(ka * (1 + pick([-1, 1]) * ri(3, 12) / 100), hi > 20 ? 1 : 2);
      const eb = ri(8, 240) * 1000, b = R(eb * ka), lang = E.rnd() < 0.55;
      if (Math.abs(b - Math.round(b)) > 1e-6 || ka === kb || ka === 1 || kb === 1) continue;
      const tag = lang ? pick(['15.01.2028', '10.02.2028', '01.03.2028', '30.06.2029']) : pick(['20.01.2027', '15.02.2027', '01.09.2027', '31.12.2027']);
      const firma = pick(FIRMA), F = art === 'F';
      return E.waehr({ id: 'g-' + art, t: firma, q: 'Neue Zahlen', art, b, cur: c, ka, kb, lang, faellig: tag, ifrs, wirk: 1, dk,
        ang: [F ? `Die ${firma} verkauft Ware ins Ausland. Rechnung vom 14.11.2026: ${z(b)} ${c} (${name}).` : `Die ${firma} kauft Ware im Ausland. Rechnung vom 14.11.2026: ${z(b)} ${c} (${name}).`, `Kurs am 14.11.2026: 1 € = ${z(ka, dk)} ${c}`, `Kurs am 31.12.2026: 1 € = ${z(kb, dk)} ${c}`, `Zahltag: ${tag}. Die Rechnung ist am 31.12.2026 noch offen.`] });
    }
  };
  geb.kapv = () => {
    const nw = pick([1, 5, 10, 50]), [a, b] = pick([[3, 1], [4, 1], [5, 1], [5, 2], [8, 1], [3, 2], [2, 1]]), jung = ri(40, 400, 20) * 1000 * b, alt = jung / b * a, kurs = R(nw * (1 + ri(2, 30) / 10) , 2), firma = pick(FIRMA);
    return E.kapVor({ id: 'g-kapv', t: firma, q: 'Neue Zahlen', gk: alt * nw, nw, a, b, kurs, ang: [`Die ${firma} hat ein Gez. Kapital von ${E.eur(alt * nw)}.`, `Nennwert je Aktie: ${z(nw, 2)} €`, `Kapitalerhöhung im Verhältnis ${a}:${b}`, `Ausgabekurs: ${z(kurs, 2)} € je junge Aktie`] });
  };
  geb.kapr = () => {
    const nw = pick([5, 10, 50]), a = pick([3, 4, 5, 6, 8]), jt = ri(40, 300, 20), ag = nw * ri(1, 24) / 10, dg = jt * nw, gk0 = dg * a, kr0 = ri(200, 2000, 100), dk = R(jt * ag), firma = pick(FIRMA);
    return E.kapRueck({ id: 'g-kapr', t: firma, q: 'Neue Zahlen', gk0, gk1: gk0 + dg, kr0, kr1: R(kr0 + dk), nw, fak: 1000, u: 'Tsd. €', ang: [`Die Bilanzen der ${firma} zeigen:`, '| in Tsd. € | 2025 | 2026 |', `| Gez. Kapital | ${z(gk0)} | ${z(gk0 + dg)} |`, `| Kapitalrücklage | ${z(kr0)} | ${z(R(kr0 + dk))} |`, `Nennwert je Aktie: ${z(nw, 2)} €`] });
  };
  geb.erg = (voll) => {
    for (; ;) {
      const nw = pick([5, 10, 50]), gk = ri(4, 30) * 1000, art = pick(['erreicht', 'luecke', 'fuenf', 'fuenf']), jue = ri(8, 40) * 100, plus = E.rnd() < 0.5, vt = ri(1, 9) * 10;
      const vv = plus ? 0 : vt, gv = plus ? vt : 0, gr0 = gk * 0.1, f5 = (jue - vv) * 0.05;
      const vorh = art === 'erreicht' ? gr0 + ri(5, 60) * 10 : art === 'luecke' ? gr0 - Math.max(10, Math.floor(f5 * 0.6 / 10) * 10) : gr0 - Math.ceil(f5 * 1.6 / 10) * 10;
      if (vorh < 100) continue;
      const gr = Math.min(ri(5, 30) * 10, vorh - 50), kr = vorh - gr, agr = ri(5, 40) * 100, div = pick(['cent', '10cent', 'prozent']), firma = pick(FIRMA);
      if (gr <= 0 || kr <= 0) continue;
      const o = { id: 'g-erg', t: firma, q: 'Neue Zahlen', gk, nw, kr, gr, agr, vv, gv, jue, div, ek: voll };
      const e = E.erg(o); if ((div === '10cent' && e.st < 0.1) || (div === 'cent' && e.st < 0.02) || (div === 'prozent' && e.pro < 1) || e.bg <= 0 || e.einst % 1 || e.agrE % 1) continue;
      o.ang = [`Bilanz der ${firma} vor Verwendung:`, '| Position | Tsd. € |', `| Gez. Kapital | ${z(gk)} |`, `| Kapitalrücklage | ${z(kr)} |`, `| Gesetzliche Rücklage | ${z(gr)} |`, `| Andere Gewinnrücklagen | ${z(agr)} |`, `| ${gv ? 'Gewinnvortrag' : 'Verlustvortrag'} | ${gv ? z(gv) : '− ' + z(vv)} |`, `| Jahresüberschuss | ${z(jue)} |`, `Nennwert je Aktie: ${z(nw, 2)} €`, 'Gesetzliche Rücklage: nach § 150 AktG', 'Andere Gewinnrücklagen: höchster Betrag nach § 58 AktG', div === 'prozent' ? 'Ausgeschüttet wird der höchste ganze Prozentsatz vom Gez. Kapital.' : `Ausgeschüttet wird die höchste Dividende in vollen ${div === '10cent' ? '10 Cent' : 'Cent'}.`];
      return E.ergebnis(o);
    }
  };
  geb.juer = () => {
    for (; ;) {
      const nw = pick([1, 5, 10, 50]), gk = ri(4, 30) * 1000, dp = ri(2, 9), jue = ri(8, 40) * 100, gv = ri(1, 9) * 10, voll = E.rnd() < 0.35, eg = voll ? 0 : jue * 0.05, ea = ri(4, Math.floor((jue - eg) / 40)) * 20, r0 = ri(8, 30) * 10;
      const kr = voll ? gk * 0.1 - r0 + ri(1, 40) * 10 : gk * 0.1 - r0 - eg - ri(0, 20) * 10, b1 = jue + gv - eg - ea, st = R(nw * dp / 100), proz = nw === 1 || E.rnd() < 0.5;
      if (kr < 50 || kr % 1 || eg % 1 || b1 < 50) continue;
      const a0 = ri(5, 40) * 100;
      return E.jueRueck({ id: 'g-juer', t: pick(FIRMA), q: 'Neue Zahlen', gk, nw, kr, r0, r1: r0 + eg, a0, a1: a0 + ea, b0: gk * dp / 100 + gv, b1, ...(proz ? { dp } : { st }) });
    }
  };
  geb.netto = () => { const n = ri(4, 120) * 10, b = R(n * 1.19); return { id: 'g-netto', t: 'Brutto in netto', q: 'Neue Zahlen', ang: [`Frachtkosten: ${z(b, 2)} € brutto (19 % Umsatzsteuer)`], teile: [{ t: 'Umrechnen', fs: [Z('n', 'Netto', n, { u: '€', s: 'netto', tip: 'Brutto geteilt durch 1,19.', rw: `${z(b, 2)} € : 1,19 = ${E.eur(n)}`, f: [[R(b * 0.81), 'Nicht 19 % abziehen. Teile durch 1,19.'], [b, 'Das ist noch brutto.']] })] }] }; };
  E.neu = {
    vorratL: () => geb.vorrat(true), vorrat: () => geb.vorrat(false), fo: () => geb.fw('F', E.rnd() < 0.5 && !!E.mitIfrs), foH: () => geb.fw('F', false), vk: () => geb.fw('V', true), kapv: geb.kapv, kapr: geb.kapr,
    ruecklage: () => { const a = geb.erg(false); a.teile = a.teile.slice(0, 2); return a; }, erg: () => geb.erg(true), juer: geb.juer, netto: geb.netto };
  Object.assign(E, { ri, pick, WARE, FIRMA });
  E.felder = a => a.teile.flatMap(t => [...(t.tab || []).flatMap(r => [r.fm, r.fw]).filter(Boolean), ...t.fs]);
  g.E = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof globalThis !== 'undefined' ? globalThis : this);
