/* Oberfläche: Startseite, Einheiten, Üben, Nachschlagen, Proben, Claude */
{
  'use strict';
  const E = globalThis.E, I = globalThis.I;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* Was zusammengehört, bricht nicht um: Zahl mit Einheit, Rechenzeichen mit Zahl, Paragraf mit Gesetz */
  const nb = s => s.replace(/1 € = (?=[\d…])/g, '1\u00a0€\u00a0=\u00a0')
    .replace(/(\d) (?=(€|%|kg\b|t\b|Cent\b|Aktien\b|Stück\b|Tsd\.|Mio\.|BE\b|Minuten\b|Punkte|Jahr|Monat|Tag|[A-Z]{3}\b))/g, '$1\u00a0')
    .replace(/(Tsd\.|Mio\.) (?=€)/g, '$1\u00a0')
    .replace(/= ([+−]) (?=\d)/g, '=\u00a0$1\u00a0').replace(/(^|\s)([+−×:=]) (?=[\d(])/g, '$1$2\u00a0')
    .replace(/\(\d[^()A-Za-zÄÖÜäöü]{0,22}\)/g, m => m.replace(/ /g, '\u00a0'))
    .replace(/(§|Abs\.|Nr\.|S\.) (?=\d)/g, '$1\u00a0').replace(/(§\u00a0\d+[a-z]?) (?=Abs\.)/g, '$1\u00a0').replace(/(§[^A-Z]{2,7}|Abs\.\u00a0\d) (?=HGB|AktG)/g, '$1\u00a0')
    .replace(/z\. B\./g, 'z.\u00a0B.').replace(/(Gez\.) (?=Kapital)|(Summe) (?=Menge|Wert)|([Jj]unge|[Aa]lte) (?=Aktien)/g, m => m.slice(0, -1) + '\u00a0').replace(/Ø-(?=Wert)/g, 'Ø\u2060-\u2060');
  /* Lange Wörter an der richtigen Stelle trennen */
  const TR = ['Niederst-wert-prinzip', 'Anschaffungs-wert-prinzip', 'Höchst-wert-prinzip', 'Vorsichts-prinzip', 'Entstehungs-betrag', 'Stichtags-wert', 'Anschaffungs-kosten', 'Beteiligungs-finanzierung', 'Ergebnis-verwendung', 'Gewinn-rücklage', 'Kapital-rücklage', 'Gewinn-vortrag', 'Verlust-vortrag', 'Jahres-überschuss', 'Kapital-erhöhung', 'Verbindlich-keit', 'Bestands-veränderung', 'Fremd-währung', 'Bezugs-verhältnis', 'Selbst-finanzierung', 'Außen-finanzierung', 'Eigen-finanzierung', 'Wert-herabsetzung', 'Bilanz-gewinn', 'Schluss-bestand', 'Anfangs-bestand'].map(w => [w.replace(/-/g, ''), w.replace(/-/g, '\u00ad')]);
  const trenn = s => TR.reduce((t, [a, b]) => t.split(a).join(b), s), blank = s => s.replace(/[\u00ad\u2060]/g, '').replace(/\u00a0/g, ' ');
  const tx = s => trenn(nb(esc(s))), pz = n => E.R(n).toLocaleString('de-DE', { maximumFractionDigits: 2 });
  const app = $('#app'), hilfe = $('#hilfe');
  const IC = { claude: '<path d="M4 5h16v11H11l-5 4v-4H4z"/><path d="M8 9h8M8 12h5"/>', zu: '<path d="m6 6 12 12M18 6 6 18"/>', ton: '<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>', foto: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.500"/>', senden: '<path d="M4 12h15M13 6l6 6-6 6"/>', stopp: '<rect x="7" y="7" width="10" height="10"/>' };
  const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

  /* ---------- Text in Seiteninhalt ---------- */
  const inl = t => tx(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[\s(])\*([^*\s][^*]*)\*(?=[\s).,!?:]|$)/g, '$1$2');
  const istZahl = c => /^[+−-]?\s?[\d.,]+\s?(€|%|kg|Tsd\. €)?$/.test(c) || /^[+−]$/.test(c);
  const tabelle = r => {
    r = r.filter(z => !z.every(c => /^:?-+:?$/.test(c)));
    const n = Math.max(...r.map(z => z.length)), zs = [...Array(n).keys()].map(j => r.slice(1).some(z => istZahl(z[j] || '')) && r.slice(1).every(z => !z[j] || istZahl(z[j]) || z[j] === 'weg' || z[j] === '?'));
    const zelle = (t, z) => [...Array(n).keys()].map(j => `<${t}${zs[j] ? ' class="z"' : ''}>${inl(z[j] || '')}</${t}>`).join('');
    return `<div class="scroll"><table${n > 3 ? ' class="eng"' : ''}><thead><tr>${zelle('th', r[0])}</tr></thead><tbody>${r.slice(1).map(z => `<tr${/^(Summe|=)/.test(z[0]) ? ' class="su"' : ''}>${zelle('td', z)}</tr>`).join('')}</tbody></table></div>`;
  };
  const md = src => {
    const out = [], l = String(src).split('\n'); let i = 0;
    const nimm = (re, f) => { const r = []; while (i < l.length && re.test(l[i].trim())) r.push(f(l[i++].trim())); return r; };
    while (i < l.length) {
      const z = l[i].trim();
      if (!z || /^-{3,}$/.test(z)) i++;
      else if (z.startsWith('|')) out.push(tabelle(nimm(/^\|/, x => x.replace(/^\||\|$/g, '').split('|').map(c => c.trim()))));
      else if (/^[-•*] /.test(z)) out.push('<ul>' + nimm(/^[-•*] /, x => `<li>${inl(x.slice(2))}</li>`).join('') + '</ul>');
      else if (/^\d+[.)] /.test(z)) { const s = parseInt(z); out.push(`<ol${s > 1 ? ` start="${s}"` : ''}>` + nimm(/^\d+[.)] /, x => `<li>${inl(x.replace(/^\d+[.)] /, ''))}</li>`).join('') + '</ol>'); }
      else if (z.startsWith('> ')) out.push(`<p class="merk">${nimm(/^> /, x => inl(x.slice(2))).join('<br>')}</p>`);
      else if (z.startsWith('= ')) out.push(`<div class="rech">${nimm(/^= /, x => `<p>${inl(x.slice(2)).replace(/ ([+−×:=]) /g, ' $1\u00a0')}</p>`).join('')}</div>`);
      else if (/^#+ /.test(z)) { out.push(`<p><b>${inl(z.replace(/^#+ /, ''))}</b></p>`); i++; }
      else out.push(`<p>${nimm(/^(?!\||[-•*] |\d+[.)] |> |= |#+ )\S/, inl).join('<br>')}</p>`);
    }
    return `<div class="md">${out.join('')}</div>`;
  };
  const angaben = l => { let o = '', i = 0; while (i < l.length) { const x = l[i];
    if (x.startsWith('|')) { const r = []; while (i < l.length && l[i].startsWith('|')) r.push(l[i++].replace(/^\||\|$/g, '').split('|').map(c => c.trim())); o += tabelle(r); }
    else if (x.endsWith(':')) { o += `<p>${inl(x)}</p>`; i++; }
    else { o += '<ul>'; while (i < l.length && !l[i].startsWith('|') && !l[i].endsWith(':')) o += `<li>${inl(l[i++])}</li>`; o += '</ul>'; } } return o; };
  const reintext = s => String(s).replace(/\*\*/g, '').replace(/^\|(.*)\|$/gm, (_, x) => x.split('|').map(c => c.trim()).filter(Boolean).join(', ') + '.').replace(/^[>=-] /gm, '').replace(/≥/g, ' mindestens ').replace(/ : /g, ' geteilt durch ').replace(/ × /g, ' mal ').replace(/ − /g, ' minus ').replace(/ = /g, ' gleich ');

  /* ---------- Speicher ---------- */
  const KEY = 'ibv-trainer-1';
  const frisch = (gen = 0) => ({ v: 1, gen, ex: '2027-01-12', plan: {}, eh: {}, sk: {}, sz: {}, fe: [], wd: {}, pr: {}, chat: [], set: { gr: 0 }, saat: Math.floor(Math.random() * 1e9), ts: 0 });
  let S = frisch(), leer = true, doc = null, dbOk = false, haelt = true, schreibt = false, offen = false, uhrDb = 0;
  const laden = d => { if (d && d.v === 1) { S = { ...frisch(), ...d }; leer = false; } };
  const misch = r => {
    if (!r || r.v !== 1) return; anpassen(r); const ga = S.gen || 0, gb = r.gen || 0; if (gb < ga) return; if (gb > ga) { S = { ...frisch(), ...r, wo: S.wo }; leer = false; return; } const neu = leer || r.ts > S.ts; leer = false;
    for (const n in r.eh) { const a = S.eh[n], b = r.eh[n]; if (!a || (b.d && !a.d) || (!a.d && !b.d && (b.i || 0) > (a.i || 0))) S.eh[n] = b; }
    /* Pro Baustein gilt der Stand, der zuletzt geübt wurde (sz). Seine offenen Fehler kommen mit. Ohne Zeit gewinnt, wo mehr geübt wurde. */
    const zeit = (x, k) => (x.sz || {})[k] || 0, dort = Object.keys(r.sk || {}).filter(k => { if (!S.sk[k]) return true; const d = zeit(r, k) - zeit(S, k) || r.sk[k].length - S.sk[k].length; return d ? d > 0 : neu; });
    const bleibt = S.fe.filter(f => !dort.includes(f.s)), dazu = (r.fe || []).filter(f => dort.includes(f.s) || (!S.sk[f.s] && !bleibt.some(x => x.s === f.s)));
    S.fe = [...bleibt, ...dazu].sort((a, b) => a.t - b.t).slice(-40); for (const k of dort) { S.sk[k] = r.sk[k]; S.sz[k] = zeit(r, k); }
    for (const k in r.wd) if (!S.wd[k] || r.wd[k].t > S.wd[k].t) S.wd[k] = r.wd[k];
    for (const k in r.pr) if (!S.pr[k] || (r.pr[k].ts || 0) > (S.pr[k].ts || 0)) S.pr[k] = r.pr[k];
    if (neu) for (const k of ['ex', 'plan', 'chat', 'set', 'saat']) S[k] = r[k] ?? S[k]; S.ts = Math.max(S.ts, r.ts || 0);
  };
  /* Ein Code füllt auf, der neuere Stand gewinnt. Ist hier noch nichts gelernt, gilt er ganz. Sonst behält das Gerät seine Schriftgröße. */
  const uebernimm = r => { if (!Object.keys(S.sk).length && !Object.keys(S.pr).length && !Object.values(S.eh).some(e => e.i || e.d)) leer = true; misch({ ...r, gen: S.gen, set: leer ? r.set : S.set }); sichern(); };
  const inDb = async () => {
    if (!doc || !dbOk) return; if (schreibt) { offen = true; return; }
    schreibt = true; try { await doc.set({ ts: S.ts, j: JSON.stringify(S) }); } catch (e) { if (e && ['revoked', 'not_granted', 'capability_disabled', 'invalid_argument'].includes(e.code)) doc = null; }
    schreibt = false; if (offen) { offen = false; inDb(); }
  };
  const sichern = () => { S.ts = Date.now(); if (S.wo) S.wo.t = S.ts; try { localStorage.setItem(KEY, JSON.stringify(S)); haelt = true; } catch { haelt = false; } clearTimeout(uhrDb); uhrDb = setTimeout(inDb, 900); };
  try { laden(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { }

  /* ---------- Datum und Plan ---------- */
  const TG = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dat = s => { const [y, m, t] = s.split('-').map(Number); return new Date(y, m - 1, t); };
  const heute = () => iso(new Date()), tage = (a, b) => Math.round((dat(b) - dat(a)) / 864e5);
  const tag = s => { const d = dat(s); return `${TG[d.getDay()]} ${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}.`; };
  const wann = u => S.plan[u.n] || u.d, istFertig = n => !!(S.eh[n] && S.eh[n].d);
  const naechste = () => I.EH.find(u => !istFertig(u.n));
  const planNeu = () => {
    const off = I.EH.filter(u => !istFertig(u.n)), start = heute(), D = Math.max(1, tage(start, S.ex));
    off.forEach((u, k) => { const x = new Date(dat(start)); x.setDate(x.getDate() + (off.length < 2 ? 0 : Math.floor(k * (D - 1) / (off.length - 1)))); S.plan[u.n] = iso(x); });
    sichern();
  };

  /* ---------- Lernstand ---------- */
  const skLog = (s, ok) => { if (!I.SK[s]) return; (S.sk[s] = S.sk[s] || []).push(ok ? 1 : 0); S.sk[s] = S.sk[s].slice(-8); S.sz[s] = Date.now(); if (ok) { const i = S.fe.findIndex(f => f.s === s); if (i >= 0) S.fe.splice(i, 1); } };
  const skWert = s => { const a = (S.sk[s] || []).slice(-4); return a.reduce((x, y) => x + y, 0) / 4; };
  const skName = s => { const n = (S.sk[s] || []).length, v = skWert(s); return !n ? 'noch offen' : v >= 0.75 ? 'sitzt' : v >= 0.5 ? 'fast' : 'noch wackelig'; };
  const thWert = th => { const k = Object.keys(I.SK).filter(s => I.SK[s].th === th); return k.reduce((x, s) => x + skWert(s), 0) / k.length; };
  const geuebt = s => (S.sk[s] || []).length > 0;
  const schwach = (n, neu) => { const f = s => S.fe.filter(x => x.s === s).length, g = [], nimm = l => l.forEach(s => { if (g.length < n && !g.includes(I.SK[s].g)) g.push(I.SK[s].g); });
    const k = Object.keys(I.SK).filter(s => I.SK[s].g !== 'satz' && I.SK[s].th !== 'basis'), da = k.filter(geuebt).sort((a, b) => skWert(a) - f(a) * 0.1 - skWert(b) + f(b) * 0.1);
    nimm(da.filter(s => skWert(s) < 0.75 || f(s))); if (neu || !da.length) nimm(k.filter(s => !geuebt(s))); nimm(da); return g; };
  const fehler = (f, k) => { if (f.s && I.SK[f.s]) { S.fe.push({ s: f.s, a: k.a ? k.a.t : '', l: f.l, t: Date.now() }); S.fe = S.fe.slice(-40); } };

  /* ---------- Zufall, der beim Neuladen gleich bleibt ---------- */
  const strom = a => { a >>>= 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, zuf = n => strom(n ^ S.saat);
  const erfinde = (g, n) => { E.mitIfrs = istFertig(7) || geuebt('ifrs'); E.rnd = n === undefined ? Math.random : zuf(n * 7919 + 13); const a = E.neu[g](); E.rnd = Math.random; return a; };
  const misc = (a, r = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const teileKarten = (a, x = {}) => a.teile.map((t, ti) => ({ k: 'teil', a, ti, ...x, ende: ti === a.teile.length - 1 }));
  const satzWahl = () => { const l = Object.keys(I.SAETZE), d = l.filter(k => istFertig(I.SAETZE[k].ab)); return misc(d.length ? d : ['S1', 'S2']).slice(0, 5).map(id => ({ k: 'satz', id })); };
  const wahlFragen = (gut, n, r) => misc(I.FRAGEN.filter(gut), r).sort((a, b) => { const g = f => { const w = S.wd[f.id]; return !w ? 1 : w.f > w.r ? 0 : 2 + w.r; }; return g(a) - g(b); }).slice(0, n);
  const ehv = n => S.eh[n] = S.eh[n] || { i: 0, fa: I.FASSUNG };
  const karten = (n, eh = ehv(n)) => {
    const U = I.EH.find(u => u.n === n), out = [];
    U.s.forEach((s, si) => {
      const nr = n * 100 + si, ab = out.length;
      if (s.k === 'auf') out.push(...teileKarten(I.A[s.a]()));
      else if (s.k === 'neu') out.push(...teileKarten(erfinde(s.n, nr), { vor: s.t }));
      else if (s.k === 'schwach') { eh.sw = eh.sw || schwach(s.n, 1); eh.sw.forEach((g, j) => out.push(...teileKarten(erfinde(g, nr + 50 + j), { vor: 'Hier hakt es noch' }))); }
      else if (s.k === 'satz') s.ids.forEach(id => out.push({ k: 'satz', id }));
      else if (s.k === 'wdh') { eh.wq = eh.wq || wahlFragen(f => s.th.includes(f.th) && f.ab < n, 3, zuf(nr)).map(f => f.id); eh.wq.forEach((id, j) => out.push({ k: 'quiz', f: I.FRAGEN.find(f => f.id === id), vor: `Wiederholung ${j + 1} von ${eh.wq.length}` })); }
      else if (s.k === 'quiz') out.push({ k: 'quiz', f: typeof s.f === 'string' ? I.FRAGEN.find(f => f.id === s.f) : s.f });
      else out.push(s);
      if (s.neu) out.slice(ab).forEach((_, j) => { out[ab + j] = { ...out[ab + j], neu: 1 }; });
    });
    out.push({ k: 'ende', n }); return out;
  };
  /* Neue Karten verschieben die gemerkte Nummer. Ein alter Lernstand rückt einmal auf dieselbe Karte. Halbe Eingaben fallen weg, denn neue Zahlen passen nicht dazu. */
  const anpassen = d => { for (const n in d.eh) { const eh = d.eh[n]; if ((eh.fa || 1) >= I.FASSUNG || !I.EH.some(u => u.n === +n)) continue; if (eh.i) { const alt = karten(+n, eh).flatMap((k, j) => k.neu ? [] : [j]); eh.i = alt[Math.min(eh.i, alt.length - 1)]; } delete eh.z; eh.fa = I.FASSUNG; } };

  /* ---------- Ansichten ---------- */
  let seite = 'heute', P = null; const stapel = [];
  /* In der Web-App ohne Internet gibt es keinen Chat (web.js) */
  const ohneKi = !!(globalThis.claude && claude.ohneKi);
  const NAV = [['heute', 'Heute'], ['ueben', 'Üben'], ['nachschlagen', 'Nachschlagen'], ['claude', 'Claude']].filter(([k]) => k !== 'claude' || !ohneKi), gibtEs = s => NAV.some(([k]) => k === s);
  const nav = () => `<nav class="nav" aria-label="Bereiche"><div>${NAV.map(([k, t]) => `<button type="button" data-s="${k}"${k === seite ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</div></nav>`;
  const geh = s => { seite = s; P = null; S.wo = null; stapel.length = 0; ({ heute: zHeute, ueben: zUeben, nachschlagen: zZettel, claude: zClaude }[s] || zHeute)(); if (location.hash.slice(1) !== s && (s !== 'heute' || location.hash)) try { history.replaceState(null, '', '#' + s); } catch { } scrollTo(0, 0); };
  const huelle = (h, kl = '') => { app.innerHTML = `<div class="seite ${kl}"><main>${h}</main>${nav()}</div>`; $$('.nav button', app).forEach(b => b.onclick = () => geh(b.dataset.s)); };
  const sag = t => { $('#ansage').textContent = ''; setTimeout(() => $('#ansage').textContent = t, 30); };

  /* ---------- Startseite ---------- */
  /* So verteilen sich die 32 Punkte in beiden Proben */
  const PUNKTE = [['vorrat', 'Vorräte', 10, [1, 2]], ['erg', 'Ergebnisverwendung', 11, [4, 5]], ['ford', 'Fremdwährung', 8, [6, 7]], ['kap', 'Kapitalerhöhung', 3, [3]]];
  /* Anteil der gelernten Karten einer Einheit. karten() nur für angefangene Einheiten aufrufen, denn es legt die Wiederholung fest. */
  const gelernt = n => { const eh = S.eh[n]; return !eh ? 0 : eh.d ? 1 : eh.i ? eh.i / (karten(n, eh).length - 1) : 0; };
  const blatt = vor => { const w = (f, th) => th === 'ford' ? (f('ford') + f('verb')) / 2 : f(th);
    return `<div class="rahmen"><div class="blatt"><p>Ein Kästchen ist ein Punkt in der Probe.</p><p class="leg"><span><i class="gel"></i>gelernt</span><span><i></i>kannst du allein</span></p>${PUNKTE.map(([th, t, n, eh]) => { const v = Math.round(w(thWert, th) * 100), gel = Math.round(eh.reduce((a, x) => a + gelernt(x), 0) / eh.length * 100); return `<button type="button" class="pos" data-th="${th}" data-f="${v}" style="--n:${n};--f:${vor ? w(x => vor[x] || 0, th) : v}%" aria-label="${t}: ${n} Punkte, ${gel} Prozent gelernt, ${v} Prozent kannst du allein"><span><b>${t}</b>${n} Punkte</span><span class="kaestchen"><i class="gel" style="--f:${gel}%"></i><i></i></span></button>`; }).join('')}</div></div>`; };
  function zHeute() {
    const u = naechste(), rest = tage(heute(), S.ex), fert = I.EH.filter(x => istFertig(x.n)).length, spaet = I.EH.filter(x => !istFertig(x.n) && wann(x) < heute()), eh = u && S.eh[u.n], ges = u ? karten(u.n).length : 1, pro = eh ? Math.round((eh.i || 0) / ges * 100) : 0;
    const frist = rest > 1 ? `Noch ${rest} Tage` : rest === 1 ? 'Morgen ist es so weit' : rest === 0 ? 'Heute gilt es' : 'Geschafft';
    const jetzt1 = u ? `<h1>${tx(u.t)}</h1><p>${u.probe ? '' : `Einheit\u00a0${u.n}, `}${u.probe ? 'Rund' : 'rund'} ${u.min}\u00a0Minuten</p>${pro ? `<div class="balken" role="img" aria-label="${pro} Prozent geschafft"><i style="--f:${pro}%"></i></div><p id="kst">${eh.i} von ${ges - 1} Karten gelernt.${haelt || dbOk ? ' Das ist gespeichert.' : ''}</p>` : ''}<button type="button" class="kn haupt voll" id="los">${pro ? 'Weiterlernen' : 'Starten'}</button>`
      : `<h1>Alle Einheiten sind geschafft</h1><p>Übe jetzt mit neuen Zahlen, bis jeder Baustein sitzt.</p><button type="button" class="kn haupt voll" id="uebl">Zu den Übungen</button>`;
    huelle(`<section class="band"><div class="mitte"><div class="kopfz"><p class="frist"><b>${frist}</b>Schulaufgabe am ${tag(S.ex).replace(' ', '\u00a0')}</p><button type="button" class="link" id="einst">Einstellungen</button></div>
      <div class="held"><div class="dran1">${jetzt1}</div>${blatt()}</div></div></section>
      <div class="mitte abschnitt">
      ${!haelt && !dbOk ? '<div class="hinw"><p><b>Dein Lernstand wird gerade nicht gespeichert.</b> Mach Speicher auf dem Gerät frei. Oder beende das private Surfen.</p></div>' : ''}
      ${spaet.length && rest > 0 ? `<div class="hinw"><p><b>${spaet.length === 1 ? 'Eine Einheit ist' : spaet.length + ' Einheiten sind'} überfällig.</b> Ich verteile den Rest neu auf die Tage bis zur Schulaufgabe.</p><button type="button" class="kn klein" id="neuplan">Plan anpassen</button></div>` : ''}
      <div><h2>Dein Plan</h2>${fert ? `<p class="leise">${fert} von ${I.EH.length} Einheiten geschafft</p>` : ''}</div><ol class="plan">${I.EH.map(x => { const f = istFertig(x.n), d = u && x.n === u.n, sp = !f && wann(x) < heute(), [wt, da] = tag(wann(x)).split(' '); const pr = x.probe && S.pr[x.probe]; return `<li class="${f ? 'fertig' : d ? 'dran' : ''} ${sp ? 'spaet' : ''}"><button type="button" data-n="${x.n}"><span class="wann">${x.bis && !S.plan[x.n] ? 'bis ' : ''}${wt}<b>${da}</b></span><span class="was"><b>${tx(x.t)}</b><small>Einheit\u00a0${x.n}, ${f ? (pr && pr.ab ? `${pz(peSumme(x.probe))} von 32 Punkten` : 'geschafft') : `rund ${x.min}\u00a0Minuten`}</small></span>${f ? '<span class="hk" aria-hidden="true">✓</span>' : ''}</button></li>`; }).join('')}</ol></div>`);
    if ($('#los')) $('#los').onclick = () => einheit(u.n); if ($('#uebl')) $('#uebl').onclick = () => geh('ueben');
    if ($('#neuplan')) $('#neuplan').onclick = () => { planNeu(); zHeute(); sag('Der Plan ist angepasst.'); };
    $('#einst').onclick = zEinst; $$('.plan button').forEach(b => b.onclick = () => einheit(+b.dataset.n)); $$('.pos').forEach(b => b.onclick = () => { geh('ueben'); const x = $(`[data-thh=${b.dataset.th}]`); if (x) x.scrollIntoView({ block: 'start' }); });
  }
  function zEinst() {
    huelle(`<div class="schmal abschnitt"><h1>Einstellungen</h1><div class="felder" style="margin-top:20px">
      <div class="feld"><label for="ex">Tag der Schulaufgabe</label><div class="ein"><input type="date" id="ex" value="${S.ex}" min="${heute()}"></div><p class="rm tipp" style="margin-top:8px">Änderst du den Tag, verteile ich die offenen Einheiten neu.</p></div>
      <fieldset class="feld"><legend>Schriftgröße</legend><div class="reiter">${['Normal', 'Groß', 'Sehr groß'].map((t, i) => `<button type="button" data-gr="${i}" aria-pressed="${(S.set.gr || 0) === i}">${t}</button>`).join('')}</div></fieldset>
      <div class="feld"><p><b>Lernstand mitnehmen</b></p><p class="leise" style="margin-bottom:10px">Der Code enthält deinen ganzen Fortschritt. Heb ihn auch als Sicherung auf.</p><button type="button" class="kn klein" id="mk">Code kopieren</button>${navigator.share ? ' <button type="button" class="kn klein" id="mg">Code teilen</button>' : ''}<p class="rm" id="mks"></p><textarea id="mt" readonly hidden aria-label="Dein Code" style="margin-top:10px"></textarea>
        <label for="mc" style="margin-top:22px">Code von einem anderen Gerät</label><textarea id="mc" placeholder="Hier einfügen" autocomplete="off" autocapitalize="off" spellcheck="false" style="min-height:92px"></textarea><button type="button" class="kn klein" id="mn" style="margin-top:10px">Übernehmen</button><p class="rm" id="ms"></p></div>
      <div class="feld"><p><b>Von vorn anfangen</b></p><p class="leise" style="margin-bottom:10px">Das löscht deinen ganzen Lernstand.</p><button type="button" class="kn klein" id="weg">Lernstand löschen</button><div id="sicher" hidden class="hinw" style="margin-top:10px"><p>Wirklich alles löschen? Das geht nicht zurück.</p><button type="button" class="kn klein" id="ja">Ja, alles löschen</button></div></div>
      <button type="button" class="kn voll" id="zur">Fertig</button></div></div>`);
    $('#ex').onchange = e => { if (e.target.value) { S.ex = e.target.value; planNeu(); sag('Gespeichert. Der Plan ist angepasst.'); } };
    $$('[data-gr]', app).forEach(b => b.onclick = () => { S.set.gr = +b.dataset.gr; groesse(); sichern(); zEinst(); });
    const melde = (el, art, text) => { el.className = 'rm ' + art; el.textContent = text; sag(text); };
    const gib = async (weg, text) => { const code = M.packen(S), t = $('#mt'), m = $('#mks'); try { await weg(code); melde(m, 'gut', text); } catch (e) { if (e && e.name === 'AbortError') return; t.value = code; t.hidden = false; t.focus(); t.select(); melde(m, 'tipp', 'Kopier diesen Text. Füg ihn auf dem anderen Gerät in den Einstellungen ein.'); } };
    $('#mk').onclick = () => gib(c => navigator.clipboard.writeText(c), 'Kopiert. Füg den Code auf dem anderen Gerät in den Einstellungen ein.');
    if ($('#mg')) $('#mg').onclick = () => gib(text => navigator.share({ text }), 'Geteilt. Füg den Code auf dem anderen Gerät in den Einstellungen ein.');
    $('#mn').onclick = () => { const r = M.lesen($('#mc').value); if (r.fehler) return melde($('#ms'), 'falsch', { leer: 'Füg zuerst den Code ein.', fremd: 'Das ist kein Lernstand-Code. Er fängt mit IBV1 an.', kaputt: 'Der Code ist nicht vollständig. Kopier ihn noch einmal.' }[r.fehler]);
      uebernimm(r.stand); groesse(); zEinst(); $('#mn').focus(); melde($('#ms'), 'gut', `Übernommen. Geschafft: ${I.EH.filter(x => istFertig(x.n)).length} von ${I.EH.length} Einheiten. Geübt: ${Object.keys(S.sk).length} von ${Object.keys(I.SK).length} Bausteinen.`); };
    $('#weg').onclick = () => { $('#sicher').hidden = false; }; $('#ja').onclick = () => { S = frisch((S.gen || 0) + 1); sichern(); groesse(); geh('heute'); }; $('#zur').onclick = () => geh('heute');
  }
  const groesse = () => { document.documentElement.dataset.gr = S.set.gr || 0; };

  /* ---------- Spieler ---------- */
  function einheit(n) { const U = I.EH.find(u => u.n === n); if (U.probe) return zProbe(U.probe); const k = karten(n), eh = S.eh[n]; if (!eh.i) eh.vor = Object.fromEntries(Object.keys(I.TH).filter(t => t !== 'basis').map(t => [t, Math.round(thWert(t) * 100)])); if (eh.d && (eh.i || 0) >= k.length - 1) eh.i = 0; P = { art: 'eh', n, k, i: Math.min(eh.i || 0, k.length - 1), t: U.t, z: {} }; if (eh.z && eh.z.i === P.i && eh.z.s === S.saat) P.z[P.i] = eh.z.z; zKarte(); }
  function uebung(k, t, ub) { if (P) stapel.push(P); P = { art: 'ueb', k, i: ub ? ub.i : 0, t, z: ub ? ub.z : {}, ub }; zKarte(); }
  const ueb = (g, alt) => { if (g === 'satz') return uebung([...satzWahl(), { k: 'uende', g }], 'Begründungen'); const n = alt ? alt.n : 1e4 + Math.floor(Math.random() * 1e6); uebung([...teileKarten(erfinde(g, n)), { k: 'uende', g }], 'Neue Zahlen', { g, n, i: alt ? alt.i : 0, z: alt ? alt.z : {} }); };
  const raus = () => { schliess(); tonAus(); if (stapel.length) { P = stapel.pop(); zKarte(); } else geh(P && P.art === 'ueb' ? 'ueben' : 'heute'); };
  const jetzt = () => P.k[P.i], zst = () => P.z[P.i] = P.z[P.i] || { v: {}, s: {} };
  const ort = () => { if (P.art === 'eh') { const e = ehv(P.n); e.i = P.i; e.z = { i: P.i, z: zst(), s: S.saat }; S.wo = { eh: P.n }; } else S.wo = P.ub && jetzt().k !== 'uende' ? { ub: { g: P.ub.g, n: P.ub.n, i: P.i, z: P.z }, eh: stapel.length && stapel[0].art === 'eh' ? stapel[0].n : 0 } : null; };
  const merke = () => { if (P) ort(); sichern(); };
  function weiter() { tonAus(); if (P.i >= P.k.length - 1) return raus(); P.i++; if (P.art === 'eh') { const e = ehv(P.n); e.i = P.i; delete e.z; if (jetzt().k === 'ende' && !e.d) e.d = Date.now(); } sichern(); zKarte(); }
  function zurueck() { if (P.i > 0) { P.i--; if (P.art === 'eh') ehv(P.n).i = P.i; sichern(); zKarte(); } }
  const felder = k => { const t = k.a.teile[k.ti]; return [...(t.tab || []).flatMap(r => [r.fm, r.fw]).filter(Boolean), ...t.fs]; };

  function zKarte() {
    ort(); const k = jetzt(), z = zst(), pro = Math.round(P.i / Math.max(1, P.k.length - 1) * 100);
    app.innerHTML = `<div class="seite"><header class="oben"><div><button type="button" class="rund" id="zu" aria-label="Schließen">${ic('zu')}</button><div class="weg"><div class="balken" role="progressbar" aria-label="Fortschritt" aria-valuenow="${pro}" aria-valuemin="0" aria-valuemax="100"><i style="--f:${pro}%"></i></div>${k.k === 'quiz' && k.vor ? `<small>${tx(k.vor)}</small>` : ''}</div><button type="button" class="rund" id="ton" aria-label="Vorlesen" aria-pressed="false" ${tts ? '' : 'hidden'}>${ic('ton')}</button><button type="button" class="rund" id="frag" aria-label="Claude fragen" ${sample ? '' : 'hidden'}>${ic('claude')}</button></div></header><main class="mitte karte" id="ka" tabindex="-1" style="outline:0"></main><footer class="unten"><div id="un"></div></footer></div>`;
    $('#zu').onclick = raus; $('#ton').onclick = () => ton(vorlesen(jetzt())); $('#frag').onclick = () => oeffne();
    ({ text: kText, quiz: kQuiz, teil: kTeil, satz: kSatz, ordnen: kOrdnen, ende: kEnde, uende: kUende, fende: kFende }[k.k])(k, z); scrollTo(0, 0); $('#ka').focus({ preventScroll: true });
  }
  const unten = (...b) => { const u = $('#un'); u.innerHTML = b.filter(Boolean).map(([t, , kl], i) => `<button type="button" class="kn ${kl || ''}" data-i="${i}">${t}</button>`).join(''); $$('button', u).forEach(x => x.onclick = b.filter(Boolean)[+x.dataset.i][1]); };
  const zurB = () => P.i > 0 && P.art === 'eh' ? ['Zurück', zurueck] : null;

  function kText(k) { $('#ka').innerHTML = `<h1>${tx(k.t)}</h1>${k.b ? BILD[k.b]() : ''}${md(k.md)}`; unten(zurB(), ['Weiter', weiter, 'haupt']); }

  function kQuiz(k, z) {
    const f = k.f; z.o = z.o || misc(f.o);
    $('#ka').innerHTML = `<h1 class="frage">${tx(f.q)}</h1><div class="opt">${z.o.map((o, i) => `<button type="button" data-i="${i}">${tx(o)}</button>`).join('')}</div><div id="fb"></div>`;
    const male = () => { $$('.opt button').forEach((b, i) => { const o = z.o[i]; b.disabled = !!z.fertig; b.className = z.fertig && o === f.r ? 'gut' : z.w === o && o !== f.r ? 'falsch' : ''; }); if (z.fertig) { $('#fb').innerHTML = `<div class="fertigz${z.w === f.r ? '' : ' halb'}"><p><b>${z.w === f.r ? 'Stimmt.' : 'Noch nicht. Richtig ist: ' + tx(f.r)}</b></p><p>${tx(f.e)}</p></div>`; unten(['Weiter', weiter, 'haupt']); } else unten(zurB()); };
    $$('.opt button').forEach((b, i) => b.onclick = () => { z.w = z.o[i]; z.fertig = 1; const ok = z.w === f.r; if (f.id) { const w = S.wd[f.id] = S.wd[f.id] || { r: 0, f: 0 }; ok ? w.r++ : w.f++; w.t = Date.now(); } merke(); male(); sag(ok ? 'Stimmt.' : 'Noch nicht.'); $('#un .haupt').focus({ preventScroll: true }); });
    male();
  }

  /* Aufgaben */
  const eingabe = (f, s, z, klein) => { const id = 'f-' + f.id; return `<div class="ein">${f.sgn ? `<span class="vz">${f.sgn}</span>` : ''}<input id="${id}" data-f="${f.id}" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" value="${esc(z.v[f.id] ?? '')}" ${s.ok || s.gez ? 'readonly' : ''} ${klein ? `aria-label="${esc(f.l)}"` : ''}>${f.u ? `<span class="u">${tx(f.u)}</span>` : ''}</div>`; };
  const meldung = (f, s) => { if (s.ok) return s.msg ? ['gut', tx(s.msg)] : ['', '']; if (s.gez) return ['gez', 'So geht es: ' + tx(f.rw)]; if (s.n && s.msg) return ['falsch', `${tx(s.msg)}${s.tipp && f.tip && !s.msg.includes(f.tip) ? `<br><b>Tipp:</b> ${tx(f.tip)}` : ''}${s.n >= 2 ? `<button type="button" data-zeig="${f.id}">Rechenweg zeigen</button>` : ''}`]; if (s.tipp) return ['tipp', 'Tipp: ' + tx(f.tip || '')]; if (s.leer) return ['tipp', 'Hier fehlt noch etwas.']; return ['', '']; };
  const stand = s => s.ok ? 'gut' : s.gez ? 'gez' : s.n && s.msg ? 'falsch' : s.leer ? 'leer' : 'offen';
  const wahl = (f, s, z, k) => { z.p = z.p || {}; const o = z.p[f.id] = z.p[f.id] || (f.fix ? f.o : misc(f.o)); const [kl, t] = meldung(f, s); return `<fieldset class="feld" data-w="${f.id}"><legend>${tx(f.l)}</legend><div class="opt${o.every(x => x.length < 26) ? ' kurz' : ''}">${o.map((x, i) => `<button type="button" data-o="${i}" class="${(s.ok || s.gez) && x === f.r ? 'gut' : (s.x || []).includes(x) ? 'falsch' : ''}" ${s.ok || s.gez || (s.x || []).includes(x) ? 'disabled' : ''}>${tx(x)}</button>`).join('')}</div><p class="rm ${kl}">${t}</p></fieldset>`; };
  const textfeld = (f, s, z) => `<div class="feld" data-t="${f.id}"><label for="f-${f.id}">${tx(f.l)}</label><textarea id="f-${f.id}" data-f="${f.id}" placeholder="Schreib es hier oder auf Papier.">${esc(z.v[f.id] ?? '')}</textarea>${s.vgl ? vergleich(f, s) : `<button type="button" class="kn klein" data-vgl="${f.id}" style="margin-top:8px">Vergleichen</button>`}</div>`;
  const vergleich = (f, s) => `<div class="fertigz muster" style="margin-top:12px"><p><b>Musterlösung</b></p><p>${tx(f.m)}</p><div class="haken"><p class="leise">Was hattest du auch?</p>${f.p.map((p, i) => `<label><input type="checkbox" data-h="${f.id}" data-i="${i}" ${s.h && s.h[i] ? 'checked' : ''}>${tx(p)}</label>`).join('')}</div>${sample ? `<button type="button" class="kn klein" data-ki="${f.id}">Claude prüfen lassen</button><p class="rm" data-kir="${f.id}"></p>` : ''}</div>`;

  /* Zahlen aus den Teilen davor */
  const bisher = k => { const l = k.a.teile.slice(0, k.ti).flatMap(t => t.fs).filter(f => f.k === 'z'); return l.length ? `<details class="ang" ${l.length < 6 ? 'open' : ''}><summary>Schon ausgerechnet</summary><dl class="inn bish">${l.map(f => `<div><dt>${tx(f.lk || f.l.replace(/^Schritt \d: /, ''))}</dt><dd>${tx(E.z(f.w, f.d) + ' ' + (f.u || ''))}</dd></div>`).join('')}</dl></details>` : ''; };
  function kTeil(k, z) {
    const a = k.a, t = a.teile[k.ti], fs = felder(k); const st = f => z.s[f.id] = z.s[f.id] || { n: 0 };
    const zelle = (f, wert, vor, u) => f ? `<div class="zelle" data-z="${f.id}">${eingabe(f, st(f), z, 1)}</div>` : wert ? `<div class="zelle fest">${vor}${E.z(Math.abs(wert))}\u00a0${u}</div>` : '<div class="zelle"></div>';
    $('#ka').innerHTML = `<div><h1>${tx(a.t)}</h1><p class="quelle">${tx([k.vor || a.q, a.teile.length > 1 ? `Teil ${k.ti + 1} von ${a.teile.length}` : ''].filter(Boolean).join('. '))}</p></div>
      ${a.ang && a.ang.length ? `<details class="ang" id="ang" ${P.angZu ? '' : 'open'}><summary>Angaben</summary><div class="inn">${angaben(a.ang)}</div></details>` : ''}${bisher(k)}
      <h2>${tx(t.t)}</h2>${t.x ? md(t.x) : ''}<div id="fe"></div><div id="fb"></div>`;
    const lauf = P; if ($('#ang')) $('#ang').ontoggle = e => { lauf.angZu = !e.target.open; };
    const male = () => {
      const tab = t.tab ? `<div class="otab"><div class="zeile kopf"><span>Vorgang</span><span>Menge in ${tx(t.eh || 'kg')}</span><span>Wert in €</span></div>${t.tab.map(r => { const m = [r.fm, r.fw].filter(Boolean).map(f => [f, meldung(f, st(f))]).filter(x => x[1][1]); return `<div class="zeile"><div class="vg"><b>${r.sgn === '−' ? '− ' : ''}${tx(r.l)}</b><small>${tx(r.i || '')}</small></div>${zelle(r.fm && { ...r.fm, sgn: r.sgn === '−' ? '−' : '' }, r.m, r.sgn === '−' ? '− ' : '', tx(t.eh || 'kg'))}${zelle(r.fw && { ...r.fw, sgn: r.sgn === '−' ? '−' : '' }, r.w, r.sgn === '−' ? '− ' : '', '€')}${m.map(([f, [kl, x]]) => `<p class="rm ${kl}">${m.length > 1 ? `<b>${f.u}:</b> ` : ''}${x}</p>`).join('')}</div>`; }).join('')}</div>` : '';
      $('#fe').innerHTML = `${tab}<div class="felder" ${tab ? 'style="margin-top:18px"' : ''}>${t.fs.map(f => { const s = st(f); if (f.k === 'w') return wahl(f, s, z, k); if (f.k === 't') return textfeld(f, s, z); const [kl, x] = meldung(f, s); return `<div class="feld" data-z="${f.id}"><label for="f-${f.id}">${tx(f.l)}</label>${eingabe(f, s, z)}<p class="rm ${kl}">${x}</p></div>`; }).join('')}</div>`;
      $$('[data-z]').forEach(d => d.dataset.st = stand(z.s[d.dataset.z])); bind();
    };
    const fertig = () => fs.every(f => { const s = st(f); return s.ok || s.gez || s.vgl; });
    const abschluss = () => {
      if (z.fertig || !fertig()) return; z.fertig = 1; const g = {};
      fs.forEach(f => { if (!f.s) return; const s = st(f), v = s.schau ? null : f.k === 't' ? (s.h || []).filter(Boolean).length / f.p.length : s.erst ? (s.tipp ? 0.5 : 1) : 0; (g[f.s] = g[f.s] || []).push(v); });
      /* Nur angeschaut (null) zählt weder als Fehler noch als Erfolg */
      if (!fs.every(f => f.k === 't')) for (const s in g) if (g[s].some(x => x !== null)) skLog(s, g[s].reduce((x, y) => x + y, 0) / g[s].length >= 0.75);
      z.gut = fs.filter(f => f.k !== 't').every(f => st(f).erst);
    };
    const leiste = () => {
      const fb = $('#fb');
      if (z.fertig) {
        const w = fs.filter(f => f.k !== 't' && !st(f).erst && f.s && I.SK[f.s] && I.SK[f.s].g !== 'satz'), g = w[0] && I.SK[w[0].s].g, schau = !z.gut && fs.filter(f => f.k !== 't').every(f => st(f).schau);
        fb.innerHTML = `<div class="fertigz${z.gut ? '' : ' halb'}"><p><b>${z.gut ? 'Alles richtig.' : schau ? 'Angeschaut. Das zählt nicht als Fehler.' : 'Geschafft. Ein Teil war noch wackelig.'}</b></p>${g ? `<p>${schau ? 'Probier es jetzt selbst mit neuen Zahlen.' : 'Übe es kurz mit neuen Zahlen. Dann sitzt es.'}</p><button type="button" class="kn klein" id="aehn">Ähnliche Aufgabe</button>` : ''}</div>`;
        if ($('#aehn')) $('#aehn').onclick = () => { merke(); ueb(g); }; unten(['Weiter', weiter, 'haupt']);
      } else { fb.innerHTML = ''; const nurW = fs.every(f => f.k !== 'z'); unten(['Tipp', tipp], ['Lösung', loesung], nurW ? null : ['Prüfen', pruefen, 'haupt']); }
    };
    const nach = () => { abschluss(); merke(); const y = scrollY; male(); leiste(); scrollTo(0, y); };
    const pruefen = () => {
      let leer = 0, falsch = 0;
      fs.forEach(f => { const s = st(f); if (s.ok || s.gez || s.vgl) return; const r = E.pruef(f, z.v[f.id]); if (r.leer || f.k !== 'z') { s.leer = 1; leer++; return; } s.leer = 0; if (s.alt === z.v[f.id] && s.n) { falsch++; return; } s.alt = z.v[f.id]; s.n++; s.msg = r.msg; if (r.ok) { s.ok = 1; if (s.n === 1) s.erst = 1; } else { falsch++; if (s.n === 1) fehler(f, k); } });
      nach(); sag(z.fertig ? 'Alles gelöst.' : falsch ? `${falsch} ${falsch === 1 ? 'Feld stimmt' : 'Felder stimmen'} noch nicht.` : leer ? 'Da fehlt noch etwas.' : 'Stimmt.');
      const x = $('[data-st=falsch] input, [data-st=leer] input'); if (z.fertig) $('#fb').scrollIntoView({ block: 'center' }); else if (x) { x.closest('.zeile, .feld').scrollIntoView({ block: 'center' }); }
    };
    const tipp = () => { const f = fs.find(f => { const s = st(f); return !s.ok && !s.gez && !s.vgl && !s.tipp && f.tip && !(s.n && s.msg && s.msg.includes(f.tip)); }); if (!f) { const t = 'Mehr Tipps gibt es hier nicht. Tippe auf „Lösung“.'; $('#fb').innerHTML = `<p class="rm tipp">${t}</p>`; $('#fb').scrollIntoView({ block: 'center' }); sag(t); return; } st(f).tipp = 1; nach(); const el = $(`[data-z="${f.id}"], [data-w="${f.id}"]`); if (el) el.scrollIntoView({ block: 'center' }); };
    const loesung = () => { fs.forEach(f => { const s = st(f); if (s.ok || s.gez || s.vgl) return; if (!s.n) s.schau = 1; if (f.k === 't') { s.vgl = 1; s.h = s.h || []; return; } s.gez = 1; if (f.k === 'z') z.v[f.id] = E.z(f.w, f.d); }); nach(); };
    const bind = () => {
      const ins = $$('#fe input[data-f]');
      ins.forEach((e, i) => { e.oninput = () => { z.v[e.dataset.f] = e.value; const s = z.s[e.dataset.f]; if (s) s.leer = 0; }; e.onchange = merke; e.onkeydown = v => { if (v.key === 'Enter') { v.preventDefault(); const n = ins.slice(i + 1).find(x => !x.readOnly && !x.value); if (n) n.focus(); else pruefen(); } }; });
      $$('#fe textarea').forEach(e => { e.oninput = () => { z.v[e.dataset.f] = e.value; }; e.onchange = merke; });
      $$('#fe [data-w]').forEach(w => { const f = fs.find(x => x.id === w.dataset.w), s = st(f); $$('button[data-o]', w).forEach(b => b.onclick = () => { const x = z.p[f.id][+b.dataset.o]; s.n++; s.leer = 0; if (x === f.r) { s.ok = 1; s.msg = ''; if (s.n === 1) s.erst = 1; sag('Stimmt.'); } else { (s.x = s.x || []).push(x); s.msg = (f.fo && f.fo[x]) || f.tip || 'Noch nicht.'; if (s.n === 1) fehler(f, k); sag('Noch nicht. ' + s.msg); } nach(); }); });
      $$('#fe [data-zeig]').forEach(b => b.onclick = () => { const f = fs.find(x => x.id === b.dataset.zeig), s = st(f); s.gez = 1; if (f.k === 'z') z.v[f.id] = E.z(f.w, f.d); nach(); });
      $$('#fe [data-vgl]').forEach(b => b.onclick = () => { const s = st(fs.find(x => x.id === b.dataset.vgl)); s.vgl = 1; s.h = []; nach(); });
      bindVgl($('#fe'), id => [fs.find(x => x.id === id), z.s[id], z.v[id], a]);
    };
    male(); leiste();
  }
  const bindVgl = (el, hol) => {
    $$('[data-h]', el).forEach(c => c.onchange = () => { const [, s] = hol(c.dataset.h); s.h = s.h || []; s.h[+c.dataset.i] = c.checked; merke(); });
    $$('[data-ki]', el).forEach(b => b.onclick = async () => { const [f, s, v] = hol(b.dataset.ki), r = $(`[data-kir="${f.id}"]`, el); if (!String(v || '').trim()) { r.className = 'rm tipp'; r.textContent = 'Tippe zuerst deine Begründung ein.'; return; } b.disabled = true; r.className = 'rm tipp'; r.textContent = 'Claude liest deinen Text …'; try { const [x] = await bewerte([{ f, v }]); s.h = x.punkte; $$(`[data-h="${f.id}"]`, el).forEach((c, i) => c.checked = !!s.h[i]); r.className = 'rm gez'; r.textContent = x.hinweis; merke(); } catch (e) { r.className = 'rm falsch'; r.textContent = kiFehler(e); } b.disabled = false; });
  };

  function kSatz(k, z) {
    const x = I.SAETZE[k.id], f = { id: 'satz', l: `${/^[SFV]/.test(k.id) ? 'Schritt 4: ' : ''}Schreib die ${/^[BI]/.test(k.id) ? 'Antwort' : 'Begründung'} aus dem Kopf.`, m: x.s, p: x.p }; const s = z.s.satz = z.s.satz || {};
    const male = () => {
      $('#ka').innerHTML = `<h1 class="frage">${tx(x.w)}</h1>${textfeld(f, s, z)}`;
      const t = $('#ka textarea'); t.oninput = () => { z.v.satz = t.value; }; t.onchange = merke; bindVgl($('#ka'), () => [f, s, z.v.satz]);
      if (s.vgl) unten(['Nochmal üben', () => fertig(0)], ['Konnte ich', () => fertig(1), 'haupt']); else { unten(zurB(), ['Vergleichen', auf, 'haupt']); $('[data-vgl]').remove(); }
    };
    const auf = () => { s.vgl = 1; s.h = []; merke(); male(); };
    const fertig = ok => { if (!z.fertig) { z.fertig = 1; skLog('satz', ok); if (!ok && !k.zweit) P.k.splice(Math.min(P.k.length - 1, P.i + 3), 0, { ...k, zweit: 1 }); } weiter(); };
    male();
  }

  function kOrdnen(k, z) {
    z.d = z.d || []; z.o = z.o || misc(k.items.map((_, i) => i));
    const male = nein => {
      const rest = z.o.filter(i => !z.d.includes(i));
      $('#ka').innerHTML = `<div><h1 class="frage">${tx(k.t)}</h1><p class="quelle">${tx(k.x)}</p></div><ol class="reihe">${z.d.map(i => `<li>${tx(k.items[i])}</li>`).join('')}</ol><div class="chips">${rest.map(i => `<button type="button" data-i="${i}" class="${nein === i ? 'nein' : ''}">${tx(k.items[i])}</button>`).join('')}</div>${nein !== undefined ? '<p class="rm falsch">Das kommt später. Was ist vorher dran?</p>' : ''}${!rest.length ? `<div class="fertigz${z.f ? ' halb' : ''}"><p><b>${z.f ? 'Geschafft. Schau dir die Reihenfolge nochmal an.' : 'Alles in der richtigen Reihenfolge.'}</b></p></div>` : ''}`;
      $$('.chips button').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (i === z.d.length) { z.d.push(i); if (z.d.length === k.items.length && !z.fertig) { z.fertig = 1; skLog(k.s, (z.f || 0) < 2); } merke(); male(); } else { z.f = (z.f || 0) + 1; merke(); male(i); } });
      rest.length ? unten(zurB()) : unten(['Weiter', weiter, 'haupt']);
    }; male();
  }

  function kEnde(k) {
    const u = I.EH.find(x => x.n === k.n), sk = [...new Set(P.k.filter(x => x.k === 'teil').flatMap(x => felder(x).map(f => f.s)).filter(s => I.SK[s]))], n = naechste();
    $('#ka').innerHTML = `<h1>Einheit\u00a0${u.n} ist geschafft</h1>${blatt((S.eh[k.n] || {}).vor)}<div><h2>Dein Stand</h2>${sk.map(s => `<div class="sk"><span><b>${tx(I.SK[s].t)}</b><small>${skName(s)}</small></span>${punkte(s)}<span></span></div>`).join('')}</div>${sk.some(s => skWert(s) < 0.75) ? '<p>Was noch nicht sitzt, findest du unter „Üben“. Dort gibt es immer neue Zahlen.</p>' : ''}${n ? `<div class="naechst"><h2>Als Nächstes: ${tx(n.t)}</h2><p class="leise">${n.bis && !S.plan[n.n] ? 'Bis ' : ''}${tag(wann(n))}, rund ${n.min}\u00a0Minuten</p></div>` : ''}`;
    $$('#ka .pos').forEach(b => b.disabled = true); requestAnimationFrame(() => requestAnimationFrame(() => $$('#ka .pos').forEach(b => b.style.setProperty('--f', b.dataset.f + '%'))));
    unten(['Zur Übersicht', () => { P = null; stapel.length = 0; geh('heute'); }, 'haupt']);
  }
  function kUende(k) {
    const s = P.z, gut = P.k.slice(0, -1).every((x, i) => x.k === 'satz' || (s[i] && s[i].gut)), innen = stapel.length;
    $('#ka').innerHTML = `<h1>${k.g === 'satz' ? 'Runde geschafft' : gut ? 'Alles richtig' : 'Aufgabe geschafft'}</h1><p>${k.g === 'satz' ? 'Schreib die Sätze auch einmal auf Papier.' : gut ? 'Schaffst du das dreimal hintereinander, sitzt es.' : 'Mach gleich noch eine. So wird es sicher.'}</p>`;
    unten(['Noch eine', () => { P = null; ueb(k.g); }], [innen ? 'Zurück zur Einheit' : 'Fertig', raus, 'haupt']);
  }
  const punkte = s => `<span class="pkte" role="img" aria-label="${skName(s)}">${[0, 1, 2, 3].map(i => { const a = (S.sk[s] || []).slice(-4); return `<i class="${a[i] === 1 ? 'g' : a[i] === 0 ? 'f' : ''}"></i>`; }).join('')}</span>`;

  /* ---------- Bilder ---------- */
  const tk = (l, r) => `<div class="bild tk"><b>Aktiva</b><b>Passiva</b><div>${l.map(([t, a]) => `<span class="${a ? 'an' : ''}">${t}</span>`).join('')}</div><div>${r.map(([t, a]) => `<span class="${a ? 'an' : ''}">${t}</span>`).join('')}</div></div>`;
  const BILD = {
    bilanz: () => tk([['Maschinen'], ['Vorräte im Lager'], ['Offene Rechnungen von Kunden'], ['Geld auf der Bank']], [['Eigenes Geld (Eigenkapital)'], ['Geliehenes Geld (Fremdkapital)']]),
    themen: () => tk([['Vorräte', 1], ['Forderungen in Fremdwährung', 1], ['Bank']], [['Gez. Kapital, Kapital&shy;rücklage: Kapital&shy;erhöhung', 1], ['Gewinn&shy;rücklagen: Ergebnis&shy;verwendung', 1], ['Verbindlich&shy;keiten in Fremdwährung', 1]]),
    zweiwerte: () => `<div class="bild saeulen"><div><b>15 €</b><i style="height:120px"></i><span>RW<br>alter Wert</span></div><div class="an"><b>12,50 € gewinnt</b><i style="height:100px"></i><span>bW<br>neuer Wert</span></div></div>`,
    aktie: () => `<div class="bild"><b>1 junge Aktie kostet 8 €</b><div class="leiste"><span class="bl" style="flex:5">Nennwert 5 €</span><span class="an" style="flex:3">Agio 3 €</span></div><div class="leiste" style="margin-bottom:0"><span class="lu" style="flex:5">Gezeichnetes Kapital</span><span class="lu" style="flex:3">Kapital&shy;rücklage</span></div></div>`,
    gewinn: () => `<div class="bild"><b>100 € Gewinn</b><div class="leiste"><span class="bl" style="flex:50">50 € Rücklage</span><span class="an" style="flex:50">50 € Bilanzgewinn</span></div><b>Aus dem Bilanzgewinn wird</b><div class="leiste" style="margin-bottom:0"><span class="an" style="flex:64">40 € Dividende</span><span class="lu" style="flex:36">10 € Gewinn&shy;vortrag</span></div></div>`,
    grenze: () => `<div class="bild"><b>Grenze: 10 % von 5.000 = 500</b><div class="leiste"><span class="bl" style="flex:300">300 schon da</span><span class="an" style="flex:90">+ 40</span><span class="lu" style="flex:110">Lücke</span></div><p>Die AG stellt 40 ein. Bis zur Grenze fehlt danach immer noch etwas.</p></div>`,
    baum: () => `<div class="bild baum"><div class="w">Was macht der Kurs?</div><div class="r"><div><b>Verlust</b></div><div>immer Stichtagswert</div></div><div class="r"><div><b>Gewinn</b></div><div>bis 1 Jahr: Stichtagswert</div><div class="an">über 1 Jahr: alter Wert bleibt</div></div></div>` };

  /* ---------- Üben ---------- */
  function zUeben() {
    const w = schwach(1)[0], gab = Object.keys(S.sk).length, fe = Object.entries(S.fe.reduce((a, f) => { (a[f.s] = a[f.s] || []).push(f); return a; }, {})).sort((a, b) => b[1].length - a[1].length);
    const reihen = Object.keys(I.TH).filter(t => t !== 'basis').map(t => `<section class="th" data-thh="${t}"><h2>${tx(I.TH[t].t)}</h2>${Object.keys(I.SK).filter(s => I.SK[s].th === t).map(skz).join('')}</section>`).join('');
    huelle(`<div class="schmal abschnitt"><h1>Üben</h1><p class="leise" style="margin-top:6px">Jede Aufgabe hat neue Zahlen. Vier volle Kästchen heißen: Es sitzt.</p>
      <div class="raster"><button type="button" class="kachel stark" data-g="${w}"><b>${gab ? 'Das übst du am besten jetzt' : 'Gleich loslegen'}</b><small>${tx(Object.values(I.SK).find(s => s.g === w).t)}</small></button><button type="button" class="kachel" id="schnell"><b>Schnelle Fragen</b><small>Aus den Themen, die schon dran waren</small></button></div>
      ${fe.length ? `<section class="th"><h2>Deine Fehler</h2>${fe.slice(0, 5).map(([s, l]) => `<div class="sk"><span><b>${tx(I.SK[s].t)}</b><small>${l.length === 1 ? 'einmal' : l.length + '-mal'}, zuletzt: ${tx(l[l.length - 1].l)}</small></span><span></span><button type="button" class="kn klein" data-g="${I.SK[s].g}">Üben</button></div>`).join('')}</section>` : ''}
      ${reihen}<section class="th"><h2>Grundlagen</h2>${['netto', 'satz'].map(skz).join('')}</section>
      <section class="th"><h2>Proben</h2>${Object.keys(I.PROBEN).map(p => { const x = S.pr[p]; return `<div class="sk"><span><b>${I.PROBEN[p].t}</b><small>${x && x.ab ? `${pz(peSumme(p))} von 32 Punkten` : x && x.start ? 'läuft gerade' : I.PROBEN[p].neu ? 'Jedes Mal andere Zahlen. Schreib zuerst Probe 1 und 2.' : `Heb sie dir für ${tag(wann(I.EH.find(u => u.probe === p)))} auf.`}</small></span><span></span><button type="button" class="kn klein" data-p="${p}">Öffnen</button></div>`; }).join('')}</section></div>`);
    $$('[data-g]', app).forEach(b => b.onclick = () => ueb(b.dataset.g)); $$('[data-p]', app).forEach(b => b.onclick = () => zProbe(b.dataset.p));
    $('#schnell').onclick = () => { const l = wahlFragen(f => f.ab === 1 || istFertig(f.ab), 10); uebung([...l.map((f, i) => ({ k: 'quiz', f, vor: `Frage ${i + 1} von ${l.length}` })), { k: 'fende' }], 'Schnelle Fragen'); };
  }
  const skz = s => `<div class="sk"><span><b>${tx(I.SK[s].t)}</b><small>${skName(s)}</small></span>${punkte(s)}<button type="button" class="kn klein" data-g="${I.SK[s].g}" aria-label="${I.SK[s].t} üben">Üben</button></div>`;

  /* ---------- Nachschlagen ---------- */
  function zZettel() {
    huelle(`<div class="schmal abschnitt"><h1>Nachschlagen</h1><div class="such ein"><input id="su" type="search" placeholder="Wort suchen, z. B. Agio" aria-label="Wort suchen"></div><div id="zl">${I.ZETTEL.map(z => `<details class="zettel"><summary>${tx(z.t)}</summary>${md(z.md)}</details>`).join('')}<details class="zettel"><summary>Sätze für die Begründung</summary><div class="md">${Object.values(I.SAETZE).map(s => `<div class="satzz"><p><b>${tx(s.w)}</b></p><p>${tx(s.s)}</p></div>`).join('')}</div></details></div><p id="nix" hidden>Dazu steht hier nichts. ${ohneKi ? 'Such ein anderes Wort.' : 'Frag Claude.'}</p></div>`);
    $('#su').oninput = e => { const q = e.target.value.trim().toLowerCase(); let n = 0; $$('.zettel').forEach(d => { const t = q.length > 1 && blank(d.textContent).toLowerCase().includes(q); d.hidden = q.length > 1 && !t; d.open = !!t; n += !d.hidden; $$('tr,li,.rech p,.merk,.satzz', d).forEach(x => x.style.background = t && blank(x.textContent).toLowerCase().includes(q) ? 'var(--stift)' : ''); $$('.merk', d).forEach(x => x.style.background = ''); }); $('#nix').hidden = !!n; };
  }

  /* ---------- Proben ---------- */
  let takt = 0;
  const peT = (p, id) => { const pr = S.pr[p]; return pr.be && pr.be[id] !== undefined ? pr.be[id] : 0; };
  const peSumme = p => S.pr[p] && S.pr[p].be ? E.R(Object.values(S.pr[p].be).reduce((a, b) => a + b, 0), 1) : 0;
  /* Der Startwert n macht die Zahlen von Probe 3 fest, auch nach dem Neuladen und auf einem anderen Gerät */
  const aufg = p => { E.rnd = strom((S.pr[p] || {}).n || 0); try { return I.PROBEN[p].auf(); } finally { E.rnd = Math.random; } };
  const pid = (ai, ti, f) => `${ai}.${ti}.${f.id}`;
  function zProbe(p) {
    clearInterval(takt); P = null; const pb = I.PROBEN[p], pr = S.pr[p]; seite = 'heute';
    if (pr && pr.ab) return zAuswert(p); if (pr && pr.start) return zLauf(p, pr.ai || 0);
    const zuf1 = p === 'p1' && I.EH.slice(0, 7).some(u => !istFertig(u.n));
    app.innerHTML = `<div class="seite"><header class="oben"><div><button type="button" class="rund" id="zu" aria-label="Schließen">${ic('zu')}</button><b>${tx(pb.t)}</b></div></header><main class="mitte karte"><h1>65 Minuten wie in der Schulaufgabe</h1>${md(`Drei Aufgaben, 32 Punkte (BE). Keine Tipps, keine Hilfe.

1. Leg Papier, Stift und Taschenrechner bereit.
2. Schreib alles auf Papier, auch die Begründungen.
3. Tippe nur die Ergebnisse hier ein.
4. Danach zeige ich dir jeden Punkt.

> Ziel: mindestens ${pb.ziel} von 32 Punkten. Das ist mein Richtwert. Euren Notenschlüssel kenne ich nicht.`)}${zuf1 ? '<div class="hinw"><p>Mach zuerst die Einheiten 1 bis 7. Sonst verbrauchst du die Probe zu früh.</p></div>' : ''}</main><footer class="unten"><div><button type="button" class="kn haupt" id="st">Probe starten</button></div></footer></div>`;
    $('#zu').onclick = () => geh('heute'); $('#st').onclick = () => { S.pr[p] = { start: Date.now(), v: {}, ts: Date.now(), ...(pb.neu ? { n: Math.floor(Math.random() * 1e9) } : {}) }; sichern(); zLauf(p, 0); }; scrollTo(0, 0);
  }
  const pfeld = (f, id, v, i) => f.k === 'z' ? `<div class="feld"><label for="p${i}">${tx(f.lk || f.l)}</label><div class="ein"><input id="p${i}" data-id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${esc(v ?? '')}">${f.u ? `<span class="u">${tx(f.u)}</span>` : ''}</div></div>` : f.k === 'w' ? `<fieldset class="feld"><legend>${tx(f.lk || f.l)}</legend><div class="opt kurz">${f.o.map(o => `<button type="button" data-id="${id}" data-v="${esc(o)}" aria-pressed="${v === o}" class="${v === o ? 'an' : ''}">${tx(o)}</button>`).join('')}</div></fieldset>` : `<div class="feld"><label for="p${i}">${tx(f.lk || f.l)}</label><textarea id="p${i}" data-id="${id}" placeholder="${ohneKi ? 'Schreib auf Papier oder hier.' : 'Auf Papier schreiben. Tippst du es hier ein, kann Claude es bewerten.'}">${esc(v ?? '')}</textarea></div>`;
  function zLauf(p, ai) {
    const pb = I.PROBEN[p], pr = S.pr[p], A = aufg(p), a = A[ai]; let n = 0; pr.ai = ai; S.wo = { pr: p };
    app.innerHTML = `<div class="seite"><header class="oben"><div><button type="button" class="rund" id="zu" aria-label="Probe verlassen">${ic('zu')}</button><div class="reiter" style="flex:1;flex-wrap:nowrap">${A.map((x, i) => `<button type="button" data-a="${i}" aria-pressed="${i === ai}" aria-label="${x.t}">${i + 1}</button>`).join('')}</div><span class="uhr" id="uhr" role="timer"></span></div></header><main class="mitte karte">${ai === 0 ? md(pb.intro) : ''}<h1>${a.t} <span class="leise">${a.be}\u00a0BE</span></h1>${md(a.md)}${a.teile.map((t, ti) => `<section class="pteil"><p><b>${t.nr}</b> ${tx(t.q)} <b>(${t.be} BE)</b></p><div class="felder">${t.fs.map(f => pfeld(f, pid(ai, ti, f), pr.v[pid(ai, ti, f)], n++)).join('')}</div></section>`).join('')}</main><footer class="unten"><div>${ai < 2 ? `<button type="button" class="kn haupt" id="wt">Weiter zu Aufgabe ${ai + 2}</button>` : '<button type="button" class="kn haupt" id="ab">Abgeben</button>'}</div><div id="sich" hidden></div></footer></div>`;
    const spei = () => { pr.ts = Date.now(); sichern(); };
    $$('[data-id]').forEach(e => { if (e.matches('button')) e.onclick = () => { pr.v[e.dataset.id] = e.dataset.v; $$(`[data-id="${e.dataset.id}"]`).forEach(x => { x.className = x === e ? 'an' : ''; x.setAttribute('aria-pressed', x === e); }); spei(); }; else { e.oninput = () => { pr.v[e.dataset.id] = e.value; }; e.onchange = spei; } });
    $$('[data-a]').forEach(b => b.onclick = () => { spei(); zLauf(p, +b.dataset.a); scrollTo(0, 0); }); $('#zu').onclick = () => { clearInterval(takt); spei(); geh('heute'); };
    if ($('#wt')) $('#wt').onclick = () => { spei(); zLauf(p, ai + 1); scrollTo(0, 0); };
    if ($('#ab')) $('#ab').onclick = () => { const leer = A.flatMap((x, i) => x.teile.flatMap((t, ti) => t.fs.filter(f => f.k !== 't' && !String(pr.v[pid(i, ti, f)] ?? '').trim()))).length, s = $('#sich'); s.hidden = false; s.innerHTML = `<p style="flex:1">${leer ? `${leer} ${leer === 1 ? 'Feld ist' : 'Felder sind'} noch leer.` : 'Alles ausgefüllt.'} Jetzt abgeben?</p><button type="button" class="kn klein" id="abj">Ja, abgeben</button>`; $('#abj').onclick = () => { clearInterval(takt); abgeben(p); }; };
    const tick = () => { const u = $('#uhr'); if (!u) return clearInterval(takt); const r = pb.min * 60 - Math.floor((Date.now() - pr.start) / 1000), m = Math.floor(Math.abs(r) / 60), s = String(Math.abs(r) % 60).padStart(2, '0'); u.textContent = r >= 0 ? `${m}:${s}` : `+${m}:${s}`; u.classList.toggle('rot', r < 300); u.setAttribute('aria-label', r >= 0 ? `Noch ${m} Minuten` : 'Zeit ist um'); };
    clearInterval(takt); tick(); takt = setInterval(tick, 1000);
  }
  function abgeben(p) {
    const A = aufg(p), pr = S.pr[p]; S.wo = null; pr.ab = Date.now(); pr.dauer = Math.round((pr.ab - pr.start) / 60000); pr.be = {}; pr.h = pr.h || {}; pr.vl = {}; const g = {};
    A.forEach((a, ai) => a.teile.forEach((t, ti) => { let s = 0; t.fs.forEach(f => { if (f.k === 't') return; const r = E.pruef(f, pr.v[pid(ai, ti, f)]); if (r.ok) s += f.be || 0; else if (I.SK[f.s] && I.SK[f.s].g !== 'satz') pr.vl[f.s] = (pr.vl[f.s] || 0) + (f.be || 0.5); if (f.s) (g[f.s] = g[f.s] || []).push(r.ok ? 1 : 0); if (!r.ok && f.s) fehler(f, { a: { t: I.PROBEN[p].t } }); }); pr.be[`${ai}.${ti}`] = E.R(s, 1); }));
    for (const s in g) skLog(s, g[s].reduce((x, y) => x + y, 0) / g[s].length >= 0.75);
    const u = I.EH.find(x => x.probe === p); if (u) S.eh[u.n] = { i: 0, fa: I.FASSUNG, d: Date.now() }; pr.ts = Date.now(); sichern(); zAuswert(p); scrollTo(0, 0);
  }
  function zAuswert(p) {
    const pb = I.PROBEN[p], pr = S.pr[p], A = aufg(p); pr.h = pr.h || {};
    const texte = A.flatMap((a, ai) => a.teile.flatMap((t, ti) => t.fs.filter(f => f.k === 't').map(f => ({ f, id: pid(ai, ti, f), k: `${ai}.${ti}`, max: t.be }))));
    const verl = Object.keys(pr.vl || {}).sort((a, b) => pr.vl[b] - pr.vl[a]).filter((s, i, l) => l.findIndex(x => I.SK[x].g === I.SK[s].g) === i).slice(0, 3);
    app.innerHTML = `<div class="seite"><header class="oben"><div><button type="button" class="rund" id="zu" aria-label="Schließen">${ic('zu')}</button><b style="flex:1">${tx(pb.t)}</b><button type="button" class="rund" id="frag" aria-label="Claude fragen" ${sample ? '' : 'hidden'}>${ic('claude')}</button></div></header><main class="mitte karte"><div class="zahl" id="zahl"></div>
      <p>Die Ergebnisse sind schon gezählt. <b>Hak jetzt ab, was in deinen Begründungen steht.</b> Dafür gibt es die restlichen Punkte.</p>${sample && texte.some(x => String(pr.v[x.id] || '').trim()) ? '<div><button type="button" class="kn" id="alleki">Begründungen von Claude bewerten lassen</button><p class="rm" id="kis"></p></div>' : ''}
      ${A.map((a, ai) => `<h2>${a.t}</h2>${a.teile.map((t, ti) => `<section class="pteil"><div class="stufe"><p><b>${t.nr}</b> <span data-bs="${ai}.${ti}"></span> von ${t.be} Punkten</p><div><button type="button" class="rund" data-mi="${ai}.${ti}" aria-label="Halben Punkt weniger">−</button><button type="button" class="rund" data-pl="${ai}.${ti}" data-max="${t.be}" aria-label="Halben Punkt mehr">+</button></div></div>
        <div>${t.fs.filter(f => f.k !== 't').map(f => { const v = pr.v[pid(ai, ti, f)], r = E.pruef(f, v); return `<div class="aw"><span>${tx(f.lk || f.l)}: <b>${f.k === 'z' ? E.z(f.w, f.d) + ' ' + tx(f.u || '') : tx(f.r)}</b></span><span class="${r.ok ? 'g' : 'f'}">${r.ok ? '✓ ' + pz(f.be || 0) : r.leer ? 'leer' : tx(v)}</span><small>${tx(f.rw || '')}</small></div>`; }).join('')}</div>
        ${t.tab ? `<details class="ang"><summary>Tabelle ansehen</summary>${tabelle([['Vorgang', 'kg', '€'], ...t.tab.map(r => [`${r.l}${r.i ? ' (' + r.i + ')' : ''}`, r.m ? E.z(r.m) : '', r.w ? E.z(r.w) : ''])])}</details>` : ''}
        ${t.fs.filter(f => f.k === 't').map(f => { const id = pid(ai, ti, f), h = pr.h[id] || []; return `<div class="fertigz muster"><p><b>${tx(f.l)}</b></p>${String(pr.v[id] || '').trim() ? `<p class="leise">Dein Text: ${tx(pr.v[id])}</p>` : ''}<p><b>Muster:</b> ${tx(f.m)}</p><div class="haken">${f.p.map((x, i) => `<label><input type="checkbox" data-hh="${id}" data-i="${i}" data-k="${ai}.${ti}" ${h[i] ? 'checked' : ''}><span>${tx(x)} <b>(${pz(f.be / f.p.length)} BE)</b></span></label>`).join('')}</div><p class="rm" data-kih="${id}"></p></div>`; }).join('')}</section>`).join('')}`).join('')}
      <div class="naechst">${verl.length ? `<h2>Das übst du jetzt</h2><p>Hier hast du die meisten Punkte verloren:</p><div class="vor">${verl.map(s => `<button type="button" class="kn klein" data-g="${I.SK[s].g}">${tx(I.SK[s].t)}</button>`).join('')}</div>` : '<h2>Alle Zahlen stimmen</h2><p>Schau jetzt noch auf deine Begründungen.</p>'}<button type="button" class="kn klein" id="nochmal">${pb.neu ? 'Neue Probe mit anderen Zahlen' : 'Probe noch einmal schreiben'}</button>${pb.neu ? '' : '<p class="leise">Andere Zahlen gibt es in Probe 3. Du findest sie unter „Üben“.</p>'}</div></main><footer class="unten"><div><button type="button" class="kn haupt" id="fe">Fertig</button></div></footer></div>`;
    const zahl = () => { const s = peSumme(p); $('#zahl').innerHTML = `<p>Geschafft in ${pr.dauer} Minuten</p><p class="gross">${pz(s)} von 32</p><div class="rahmen"><div class="ziel" role="img" aria-label="${pz(s)} von 32 Kästchen sind blau. Das Ziel sind ${pb.ziel}."><span class="kaestchen"><i style="--f:${Math.min(16, s) / 16 * 100}%"></i></span><span class="kaestchen"><i style="--f:${Math.max(0, s - 16) / 16 * 100}%"></i><u style="left:${(pb.ziel - 16) / 16 * 100}%"></u></span></div></div><p>${s >= pb.ziel ? `Ziel erreicht: mindestens ${pb.ziel} Punkte.` : `Der rote Strich ist das Ziel: ${pb.ziel} Punkte. Es fehlen noch ${pz(pb.ziel - s)}.`}</p>`; $$('[data-bs]').forEach(e => e.textContent = pz(peT(p, e.dataset.bs))); };
    const merk = () => { pr.ts = Date.now(); sichern(); zahl(); };
    const plus = (k, d, max) => { pr.be[k] = Math.max(0, Math.min(max, E.R(peT(p, k) + d, 1))); };
    const maxv = k => { const [x, y] = k.split('.').map(Number); return A[x].teile[y].be; };
    const hak = (id, i, an, k, wert) => { const h = pr.h[id] = pr.h[id] || []; if (!!h[i] === an) return; h[i] = an; plus(k, an ? wert : -wert, maxv(k)); };
    $$('[data-hh]').forEach(c => c.onchange = () => { const t = texte.find(x => x.id === c.dataset.hh); hak(t.id, +c.dataset.i, c.checked, t.k, t.f.be / t.f.p.length); merk(); });
    $$('[data-mi]').forEach(b => b.onclick = () => { plus(b.dataset.mi, -0.5, maxv(b.dataset.mi)); merk(); }); $$('[data-pl]').forEach(b => b.onclick = () => { plus(b.dataset.pl, 0.5, maxv(b.dataset.pl)); merk(); });
    if ($('#alleki')) $('#alleki').onclick = async e => { const b = e.target, k = $('#kis'), l = texte.filter(x => String(pr.v[x.id] || '').trim()); b.disabled = true; k.className = 'rm tipp'; k.textContent = 'Claude liest deine Begründungen. Das dauert bis zu einer Minute.'; try { const r = await bewerte(l.map(x => ({ f: x.f, v: pr.v[x.id] }))); l.forEach((x, j) => { x.f.p.forEach((_, i) => { hak(x.id, i, !!r[j].punkte[i], x.k, x.f.be / x.f.p.length); const c = $(`[data-hh="${x.id}"][data-i="${i}"]`); if (c) c.checked = !!r[j].punkte[i]; }); const h = $(`[data-kih="${x.id}"]`); h.className = 'rm gez'; h.textContent = r[j].hinweis; }); merk(); k.className = 'rm gut'; k.textContent = 'Fertig. Schau unten nach den Hinweisen.'; } catch (x) { k.className = 'rm falsch'; k.textContent = kiFehler(x); } b.disabled = false; };
    $('#zu').onclick = $('#fe').onclick = () => geh('heute'); $('#frag').onclick = () => oeffne(); $$('[data-g]', app).forEach(b => b.onclick = () => ueb(b.dataset.g));
    $('#nochmal').onclick = () => { S.pr[p] = { ts: Date.now() }; sichern(); zProbe(p); }; zahl();
  }

  /* ---------- Claude ---------- */
  let sample = null, bilder = null, tts = null, spricht = false, stopp = null, foto = null;
  const REGELN = `Du bist Nachhilfelehrer für IBV (Rechnungswesen, FOS Bayern). Dein Schüler startet bei null und schreibt bald eine Schulaufgabe. Er will eine 1.
So antwortest du:
- Deutsch, du-Form. Sätze mit höchstens 15 Wörtern. Einfache Wörter.
- Höchstens 8 kurze Zeilen. Nutze Listen mit "- " oder "1. " und **fett** für das Wichtigste. Keine Tabellen, keine Überschriften, kein LaTeX, keine Emojis.
- Fang direkt mit der Antwort an. Kein Lob, keine Einleitung.
- Erklär Fachwörter beim ersten Mal in einem Satz.
- Verrate die Lösung der aktuellen Aufgabe nicht sofort. Gib erst einen Tipp. Rechne nur vor, wenn er "Lösung" schreibt oder es schon zweimal versucht hat.
- Rechne jede Zahl selbst nach. Nutze genau die Methode und die Sätze aus dem Wissen unten.
- Stell höchstens eine Frage auf einmal. Tippfehler sind egal.
- Bist du unsicher, sag es. Erfinde keine Paragrafen, Zahlen oder Quellen.
- Bleib bei IBV und beim Lernen.`;
  const WISSEN = () => 'WISSEN (so wird es im Unterricht gerechnet):\n' + I.ZETTEL.map(z => `## ${z.t}\n${z.md}`).join('\n\n') + '\n\n## Sätze für die Begründung\n' + Object.values(I.SAETZE).map(s => `- ${s.w}: ${s.s}`).join('\n');
  const kontext = () => {
    if (!P) return ''; const k = jetzt(), z = zst();
    if (k.k === 'teil') { const t = k.a.teile[k.ti]; return `AKTUELLE AUFGABE: ${k.a.t}, ${t.t}\nAngaben:\n${(k.a.ang || []).map(x => x.startsWith('|') ? x : '- ' + x).join('\n')}\nGefragte Felder, seine Eingabe und die Lösung (Lösung nur für dich):\n${felder(k).map(f => `- ${f.l}: Eingabe "${z.v[f.id] ?? (z.s[f.id] && z.s[f.id].ok ? f.r : '')}", Lösung ${f.k === 'z' ? E.z(f.w, f.d) + ' ' + (f.u || '') : f.k === 'w' ? f.r : f.m}. Rechenweg: ${f.rw || ''}`).join('\n')}`; }
    if (k.k === 'text') return `AKTUELLE SEITE: ${k.t}\n${k.md}`; if (k.k === 'quiz') return `AKTUELLE FRAGE: ${k.f.q}\nMöglich: ${k.f.o.join(' / ')}\nRichtig (nur für dich, außer er hat schon geantwortet): ${k.f.r}. ${k.f.e}`;
    if (k.k === 'satz') return `AKTUELLE ÜBUNG: Begründung schreiben. Fall: ${I.SAETZE[k.id].w}\nMuster: ${I.SAETZE[k.id].s}`; return '';
  };
  const kLabel = () => { if (!P) return ''; const k = jetzt(); return k.k === 'teil' ? `${k.a.t}: ${k.a.teile[k.ti].t}` : k.k === 'text' ? k.t : k.k === 'quiz' ? k.f.q : k.k === 'satz' ? I.SAETZE[k.id].w : ''; };
  const standText = () => { const l = Object.keys(I.SK).filter(s => (S.sk[s] || []).length); return `STAND: Heute ist der ${heute()}. Schulaufgabe am ${S.ex}. Fertige Einheiten: ${I.EH.filter(u => istFertig(u.n)).map(u => u.t).join(', ') || 'noch keine'}. ${l.length ? 'Bausteine: ' + l.map(s => `${I.SK[s].t} (${skName(s)})`).join(', ') + '.' : ''}`; };
  const kiFehler = e => ({ rate_limited: 'Claude braucht gerade eine Pause. Versuch es später noch einmal.', not_granted: 'Claude ist für diese Seite nicht erlaubt. Lade die Seite neu und tippe dann auf „Erlauben“.', image_rejected: 'Dieses Foto geht nicht. Nimm ein anderes.', images_unavailable: 'Fotos gehen hier leider nicht.', session_expired: 'Melde dich bei Claude neu an.' }[e && e.code] || 'Das hat nicht geklappt. Versuch es noch einmal.');
  const bewerte = async l => {
    const r = await sample.json(`Du korrigierst Begründungen in einer IBV-Schulaufgabe (FOS Bayern). Rechtschreibung ist egal. Es zählt der Inhalt, auch mit anderen Wörtern.
Gib für jeden Text zurück: "punkte" (eine Liste mit true oder false, genau ein Wert pro Kriterium, in der gleichen Reihenfolge) und "hinweis" (höchstens 2 kurze, einfache Sätze auf Deutsch in der du-Form: was fehlt oder was gut passt).
Sei fair, aber genau: true nur, wenn der Punkt wirklich im Text steht.
Antworte nur mit einem JSON-Array, zum Beispiel [{"punkte":[true,false],"hinweis":"Das Prinzip stimmt. Schreib noch dazu, warum."}]

${l.map((x, i) => `TEXT ${i + 1}\nFrage: ${x.f.l}\nKriterien: ${x.f.p.map((p, j) => `(${j + 1}) ${p}`).join(' ')}\nMusterlösung: ${x.f.m}\nText des Schülers: """${String(x.v).slice(0, 2500)}"""`).join('\n\n')}`, { cache: false });
    if (!Array.isArray(r) || r.length < l.length) throw { code: 'invalid_json' };
    return l.map((x, i) => ({ punkte: x.f.p.map((_, j) => !!(r[i].punkte || [])[j]), hinweis: String(r[i].hinweis || '').slice(0, 400) }));
  };
  const VOR = () => P ? ['Erklär mir das einfacher', 'Gib mir ein Beispiel mit kleinen Zahlen', 'Was ist mein nächster Schritt?'] : ['Was soll ich heute lernen?', 'Frag mich ab', 'Erklär mir die 5 Schritte', 'Wann nehme ich den Entstehungsbetrag?'];
  const blase = m => `<div class="blase ${m.r}">${m.r === 'a' ? md(m.t) : tx(m.t)}</div>`;
  const chatHtml = lab => `<div class="chat" id="ch">${lab ? `<p class="leise">Zu: ${tx(lab)}</p>` : ''}${S.chat.length ? S.chat.slice(-16).map(blase).join('') : `<div><p>Frag, was du willst. Ich erkläre es dir in kleinen Schritten.</p>${bilder ? '<p class="leise" style="margin-top:6px">Du kannst auch deine Rechnung fotografieren. Ich suche den Fehler.</p>' : ''}</div>`}<div class="vor" id="vo">${VOR().map(t => `<button type="button" class="kn klein">${t}</button>`).join('')}</div></div>
    <div class="schr"><div class="anh" id="an" hidden></div><form id="fo">${bilder ? `<button type="button" class="rund" id="ft" aria-label="Foto anhängen">${ic('foto')}</button><input type="file" id="fi" accept="${esc(bilder.mediaTypes ? bilder.mediaTypes.join(',') : 'image/*')}" hidden>` : ''}<textarea id="tx" rows="1" placeholder="Deine Frage" aria-label="Deine Frage"></textarea><button type="submit" class="rund haupt" id="se" aria-label="Senden">${ic('senden')}</button></form></div>`;
  function bindChat(w) {
    const ch = $('#ch', w), tx = $('#tx', w); const run = () => ch.scrollTo(0, 1e9); run(); if (!P) scrollTo(0, 1e9);
    const anh = () => { const a = $('#an', w); if (!a) return; a.hidden = !foto; if (foto) { a.innerHTML = `<img alt="Dein Foto"><span style="flex:1">Foto von deiner Rechnung</span><button type="button" class="rund" aria-label="Foto entfernen">${ic('zu')}</button>`; $('img', a).src = URL.createObjectURL(foto); $('button', a).onclick = () => { foto = null; anh(); }; } }; anh();
    if ($('#ft', w)) { $('#ft', w).onclick = () => $('#fi', w).click(); $('#fi', w).onchange = e => { foto = e.target.files[0] || null; anh(); if (foto && !tx.value) tx.value = P ? 'Prüf meine Rechnung auf dem Foto.' : 'Das ist meine Rechnung. Findest du einen Fehler?'; }; }
    tx.oninput = () => { tx.style.height = 'auto'; tx.style.height = Math.min(150, tx.scrollHeight + 4) + 'px'; }; tx.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(hover:hover)').matches) { e.preventDefault(); $('#fo', w).requestSubmit(); } };
    $$('#vo button', w).forEach(b => b.onclick = () => los(b.textContent)); $('#fo', w).onsubmit = e => { e.preventDefault(); if (stopp) return stopp.abort(); los(tx.value); };
    const los = async t => {
      t = t.trim(); if ((!t && !foto) || stopp) return; const bild = foto; foto = null; anh(); tx.value = ''; tx.style.height = 'auto'; if ($('#vo', w)) $('#vo', w).remove();
      const ku = { r: 'u', t: (bild ? '[Foto] ' : '') + (t || 'Prüf mein Foto.') }; S.chat.push(ku); ch.insertAdjacentHTML('beforeend', blase(ku) + '<div class="blase a" id="neu"><p class="leise">Claude denkt nach …</p></div>'); run(); if (!P) scrollTo(0, 1e9);
      const el = $('#neu', w), se = $('#se', w); el.id = ''; stopp = new AbortController(); se.innerHTML = ic('stopp'); se.setAttribute('aria-label', 'Stoppen');
      const vorher = S.chat.slice(-9, -1).map(m => ({ role: m.r === 'u' ? 'user' : 'assistant', content: m.t })); while (vorher.length && vorher[0].role !== 'user') vorher.shift();
      const k = kontext();
      const frage = (k ? k + '\n\n' : '') + (bild ? 'Auf dem Foto ist meine handschriftliche Rechnung. Vergleiche sie Zeile für Zeile. Sag kurz, was stimmt. Nenn dann den ersten Fehler und erklär ihn. Sag auch, ob Einheit, Prinzip oder Begründung fehlen. Kannst du etwas nicht lesen, sag welche Zeile.\n\n' : '') + 'MEINE NACHRICHT: ' + (t || 'Prüf mein Foto.');
      let antwort = '';
      try { const l = [...vorher, { role: 'user', content: frage }]; l[0] = { role: 'user', content: REGELN + '\n\n' + WISSEN() + '\n\n' + standText() + '\n\n' + l[0].content }; const r = await sample(l, { cache: false, signal: stopp.signal, ...(bild ? { images: [bild], modelTier: 'complex' } : {}), onText: ({ text }) => { el.innerHTML = md(text); run(); } }); antwort = r.text; el.innerHTML = md(antwort); }
      catch (e) { antwort = (e && e.text) || ''; el.innerHTML = (antwort ? md(antwort) : '') + (e && e.code === 'cancelled' ? (antwort ? '' : '<p class="leise">Gestoppt.</p>') : `<p class="rm falsch">${kiFehler(e)}</p>`); }
      stopp = null; se.innerHTML = ic('senden'); se.setAttribute('aria-label', 'Senden'); if (antwort) { S.chat.push({ r: 'a', t: antwort }); S.chat = S.chat.slice(-24); } else S.chat.pop(); sichern(); run(); sag('Claude hat geantwortet.');
    };
  }
  function zClaude() {
    if (!sample) { huelle(`<div class="schmal abschnitt"><h1>Claude fragen</h1><p style="margin-top:12px">${wartet ? 'Claude wird verbunden. Das dauert ein paar Sekunden.' : 'Claude ist hier gerade nicht erreichbar. Öffne die Seite in deiner Claude-App und melde dich an. Alles andere funktioniert auch so.'}</p></div>`); return; }
    huelle(`<div class="schmal chatseite"><div class="kopfz"><h1>Claude fragen</h1>${S.chat.length ? '<button type="button" class="kn klein" id="leeren">Neuer Chat</button>' : ''}</div>${chatHtml('')}</div>`, 'cl'); bindChat(app); if ($('#leeren')) $('#leeren').onclick = () => { S.chat = []; sichern(); zClaude(); };
  }
  function oeffne() { if (!sample) return; hilfe.hidden = false; hilfe.setAttribute('role', 'dialog'); hilfe.setAttribute('aria-label', 'Claude fragen'); hilfe.innerHTML = `<header class="oben"><div><button type="button" class="rund" id="hz" aria-label="Schließen">${ic('zu')}</button><b style="flex:1">Claude fragen</b></div></header>${chatHtml(kLabel())}`; bindChat(hilfe); $('#hz').onclick = schliess; $('#hz').focus(); app.inert = true; }
  function schliess() { if (hilfe.hidden) return; if (stopp) stopp.abort(); hilfe.hidden = true; hilfe.innerHTML = ''; app.inert = false; const f = $('#frag'); if (f) f.focus({ preventScroll: true }); }
  addEventListener('keydown', e => { if (e.key === 'Escape' && !hilfe.hidden) schliess(); });

  /* Vorlesen */
  const vorlesen = k => { const a = []; if (k.k === 'text') a.push(k.t, ...reintext(k.md).split('\n')); if (k.k === 'quiz') a.push(k.f.q, ...k.f.o); if (k.k === 'satz') a.push(I.SAETZE[k.id].w); if (k.k === 'ordnen') a.push(k.t); if (k.k === 'teil') a.push(k.a.t, ...(k.a.ang || []).map(reintext), k.a.teile[k.ti].t, reintext(k.a.teile[k.ti].x || ''), ...k.a.teile[k.ti].fs.map(f => f.l)); return a.map(s => s.trim()).filter(Boolean); };
  const ton = async z => { if (!tts) return; if (spricht) { tts.stop(); return; } try { await tts.speak(z.map(text => ({ text: text.slice(0, 1800) })), { language: 'de', rate: 0.95 }); } catch (e) { if (e && ['not_granted', 'capability_disabled'].includes(e.code)) { tts = null; const b = $('#ton'); if (b) b.hidden = true; } } };
  const tonAus = () => { if (tts && spricht) try { tts.stop(); } catch { } };

  /* ---------- Start ---------- */
  let wartet = true;
  const kFende = () => { const r = P.k.slice(0, -1).filter((x, i) => P.z[i] && P.z[i].w === x.f.r).length; $('#ka').innerHTML = `<h1>${r} von ${P.k.length - 1} richtig</h1><p>${r >= P.k.length - 2 ? 'Das Grundwissen sitzt.' : 'Die falschen Fragen kommen beim nächsten Mal wieder.'}</p>`; unten(['Fertig', raus, 'haupt']); };
  const start = d => {
    laden(d); anpassen(S); groesse(); const h = location.hash.slice(1); const wo = S.wo && Date.now() - (S.wo.t || 0) < 30 * 6e4 ? S.wo : null; geh(gibtEs(h) ? h : 'heute');
    if (wo) { if (wo.pr && S.pr[wo.pr] && S.pr[wo.pr].start && !S.pr[wo.pr].ab) zProbe(wo.pr); else if (wo.eh) einheit(wo.eh); if (wo.ub) ueb(wo.ub.g, wo.ub); }
    const nutze = async n => { try { return globalThis.claude && claude.use ? await claude.use(n) : null; } catch { return null; } };
    nutze('sample').then(async s => { wartet = false; if (s) { sample = s; try { bilder = (await s.limits()).images || null; } catch { } const b = $('#frag'); if (b) b.hidden = false; } if (seite === 'claude' && !P) zClaude(); });
    nutze('tts').then(t => { if (!t) return; tts = t; t.onState(({ state }) => { spricht = state === 'speaking'; const b = $('#ton'); if (b) b.setAttribute('aria-pressed', spricht); }); const b = $('#ton'); if (b) b.hidden = false; });
    Promise.all([nutze('db'), nutze('user')]).then(async ([db, user]) => { if (!db || !user) return; const id = await user.id(); if (!id) return; doc = db.doc(`data/users/${id}/stand`);
      doc.onSnapshot(s => { if (s.metadata.hasPendingWrites) return; const x = s.exists ? s.data() : null; let r = null; try { r = x && JSON.parse(x.j); } catch { } const vor = JSON.stringify([S.eh, S.sk, S.pr, S.ex]); misch(r); if (!s.metadata.fromCache && !dbOk) { dbOk = true; if (S.ts > (r ? r.ts : 0)) inDb(); } try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } if (!P && seite === 'heute' && $('.held') && JSON.stringify([S.eh, S.sk, S.pr, S.ex]) !== vor) { groesse(); zHeute(); } }, () => { doc = null; }); });
  };
  addEventListener('hashchange', () => { const h = location.hash.slice(1); if (!P && h !== seite && gibtEs(h)) geh(h); });
  addEventListener('pagehide', () => { if (S.wo) S.wo.t = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { } inDb(); });
  const hot = globalThis.claude && claude.hot; if (hot && hot.snapshot) hot.snapshot(() => S);
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
  if (location.hostname === '127.0.0.1') globalThis.__t = { get S() { return S; }, get P() { return P; }, karten, felder, aufg, zeig: i => { P.i = i; zKarte(); }, geh };
}
