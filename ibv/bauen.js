// Baut die Web-App: node bauen.js <Zielordner>
// Kopiert alle Dateien der App und trägt sie mit einer Prüfsumme in sw.js ein.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ziel = path.resolve(process.argv[2] || 'dist'), KEINE_APP = ['bauen.js', 'sw.js', 'package.json'];
const dateien = fs.readdirSync(__dirname).filter(f => /\.(html|js|css|woff2|png|svg|webmanifest|txt)$/.test(f) && !KEINE_APP.includes(f)).sort();
const summe = crypto.createHash('sha256'); [...dateien, 'sw.js'].forEach(f => summe.update(f).update(fs.readFileSync(path.join(__dirname, f))));
const fassung = summe.digest('hex').slice(0, 12), liste = dateien.map(f => f === 'index.html' ? './' : f);
const setze = (t, alt, neu) => { if (t.split(alt).length !== 2) throw new Error(`sw.js: „${alt}“ muss genau einmal vorkommen`); return t.replace(alt, neu); };

fs.rmSync(ziel, { recursive: true, force: true }); fs.mkdirSync(ziel, { recursive: true });
dateien.forEach(f => fs.copyFileSync(path.join(__dirname, f), path.join(ziel, f)));
const sw = fs.readFileSync(path.join(__dirname, 'sw.js'), 'utf8');
fs.writeFileSync(path.join(ziel, 'sw.js'), setze(setze(sw, 'FASSUNG', fassung), '/*DATEIEN*/', JSON.stringify(liste).slice(1, -1)));
console.log(`Fassung ${fassung}, ${dateien.length} Dateien in ${ziel}`);
