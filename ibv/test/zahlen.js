// Prüft alle festen Aufgaben, beide Proben und je 3.000 Zufallsaufgaben.
// Start: node test/zahlen.js
const E = require('../engine.js'); global.E = E;
const I = require('../inhalt.js');
const probleme = []; let felder = 0;
const kaputt = x => /NaN|undefined|Infinity/.test(JSON.stringify(x));
const pruefe = (name, a, probe) => {
  const ids = new Set();
  if (kaputt(a.ang || [])) probleme.push([name, 'Angaben', a.ang]);
  for (const f of E.felder(a)) {
    felder++;
    if (ids.has(f.id)) probleme.push([name, f.id, 'Feldname doppelt']);
    ids.add(f.id);
    if (kaputt([f.l, f.rw, f.tip, f.f, f.m, f.p])) probleme.push([name, f.id, 'Text kaputt', f.rw]);
    if (f.k === 'z') {
      if (!Number.isFinite(f.w)) probleme.push([name, f.id, 'keine Zahl', f.w]);
      if (!E.pruef(f, E.z(f.w, f.d)).ok) probleme.push([name, f.id, 'eigene Lösung gilt als falsch', f.w]);
      if (!f.rw || (!probe && !f.tip)) probleme.push([name, f.id, 'Tipp oder Rechenweg fehlt']); // Proben zeigen keine Tipps
    }
    if (f.k === 'w' && (!f.o.includes(f.r) || new Set(f.o).size !== f.o.length || f.o.length < 2)) probleme.push([name, f.id, 'Auswahl', f.o]);
  }
};
for (const k in I.A) pruefe(k, I.A[k]());
for (const p in I.PROBEN) I.PROBEN[p].auf().forEach((a, i) => pruefe(`${p} Aufgabe ${i + 1}`, a, true));
E.mitIfrs = true;
for (const k in E.neu) for (let i = 0; i < 3000; i++) pruefe('neu: ' + k, E.neu[k]());
console.log(`Felder geprüft: ${felder}. Probleme: ${probleme.length}`);
if (probleme.length) { console.log(probleme.slice(0, 10)); process.exit(1); }
