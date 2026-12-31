/* Lernstand mitnehmen: packt den Fortschritt in einen Code zum Kopieren und liest ihn wieder ein.
   Aufbau: IBV1.<Prüfsumme>.<Inhalt>. Der Punkt am Ende zeigt, dass nichts abgeschnitten ist. */
(function (g) {
  const M = {};
  const istObj = x => !!x && typeof x === 'object' && !Array.isArray(x), istZahl = x => typeof x === 'number' && Number.isFinite(x), istTag = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x);
  const nur = (o, gut, bau) => Object.fromEntries(Object.entries(istObj(o) ? o : {}).filter(([k, v]) => gut(k, v)).map(([k, v]) => [k, bau ? bau(v) : v]));
  const zahlen = (o, namen) => Object.fromEntries(namen.filter(n => istZahl(o[n])).map(n => [n, o[n]]));

  /* Nur bekannte Felder in der richtigen Form. Der Code kommt von außen und kann kaputt oder gebastelt sein. */
  const einheit = e => {
    const aus = { i: Number.isInteger(e.i) && e.i >= 0 ? e.i : 0, fa: Number.isInteger(e.fa) && e.fa >= 1 ? e.fa : 1, ...zahlen(e, ['d']) };
    if (Array.isArray(e.sw) && e.sw.every(x => Object.values(I.SK).some(s => s.g === x))) aus.sw = e.sw;
    if (Array.isArray(e.wq) && e.wq.every(x => I.FRAGEN.some(f => f.id === x))) aus.wq = e.wq;
    return aus;
  };
  const probe = p => {
    const id = k => /^[\w.]+$/.test(k), aus = { ...zahlen(p, ['start', 'ab', 'dauer', 'ts', 'n']), ...([0, 1, 2].includes(p.ai) ? { ai: p.ai } : {}), v: nur(p.v, (k, v) => id(k) && typeof v === 'string', v => v.slice(0, 5000)) };
    if (p.h !== undefined) aus.h = nur(p.h, (k, v) => id(k) && Array.isArray(v), v => Array.from(v, Boolean));
    if (p.be !== undefined) aus.be = nur(p.be, (k, v) => id(k) && istZahl(v));
    if (p.vl !== undefined) aus.vl = nur(p.vl, (k, v) => Object.hasOwn(I.SK, k) && istZahl(v));
    return aus;
  };
  const saubern = s => {
    if (!istObj(s) || s.v !== 1 || !istTag(s.ex)) return null;
    const eh = k => I.EH.some(u => String(u.n) === k), sk = k => Object.hasOwn(I.SK, k);
    return {
      v: 1, ex: s.ex, plan: nur(s.plan, (k, v) => eh(k) && istTag(v)), eh: nur(s.eh, (k, v) => eh(k) && istObj(v), einheit),
      sk: nur(s.sk, (k, v) => sk(k) && Array.isArray(v), v => v.slice(-8).map(x => x ? 1 : 0)),
      sz: nur(s.sz, (k, v) => sk(k) && istZahl(v), v => Math.min(v, Date.now())),
      fe: (Array.isArray(s.fe) ? s.fe : []).filter(f => istObj(f) && sk(f.s)).slice(-40).map(f => ({ s: f.s, a: String(f.a ?? '').slice(0, 200), l: String(f.l ?? '').slice(0, 200), t: istZahl(f.t) ? f.t : 0 })),
      wd: nur(s.wd, (k, v) => I.FRAGEN.some(f => f.id === k) && istObj(v) && ['r', 'f', 't'].every(n => istZahl(v[n])), v => zahlen(v, ['r', 'f', 't'])),
      pr: nur(s.pr, (k, v) => Object.hasOwn(I.PROBEN, k) && istObj(v), probe),
      set: { gr: istObj(s.set) && [0, 1, 2].includes(s.set.gr) ? s.set.gr : 0 }, saat: istZahl(s.saat) ? s.saat : 1, ts: istZahl(s.ts) ? Math.min(s.ts, Date.now()) : 0,
    };
  };

  const summe = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193) >>> 0; return h.toString(16).padStart(8, '0'); };
  M.siegeln = text => {
    const inhalt = btoa(Array.from(new TextEncoder().encode(text), b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    return `IBV1.${summe(inhalt)}.${inhalt}.`;
  };
  M.packen = stand => M.siegeln(JSON.stringify(saubern(stand)));
  /* Ergebnis: { stand } oder { fehler: 'leer' | 'fremd' | 'kaputt' } */
  M.lesen = text => {
    const t = String(text ?? '').replace(/\s+/g, ''), m = /IBV1\.([0-9a-f]{8})\.([\w-]+)\./.exec(t);
    if (!m) return { fehler: !t ? 'leer' : t.includes('IBV1') ? 'kaputt' : 'fremd' };
    if (summe(m[2]) !== m[1]) return { fehler: 'kaputt' };
    try {
      const roh = atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), stand = saubern(JSON.parse(new TextDecoder().decode(Uint8Array.from(roh, z => z.charCodeAt(0)))));
      return stand ? { stand } : { fehler: 'kaputt' };
    } catch { return { fehler: 'kaputt' }; }
  };
  g.M = M;
  if (typeof module !== 'undefined') module.exports = M;
})(typeof globalThis !== 'undefined' ? globalThis : this);
