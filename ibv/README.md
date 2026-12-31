# IBV Trainer

Lernen für eine IBV-Schulaufgabe. Eigene App, unabhängig vom Vokabeltrainer. Läuft ohne Internet.

## Installieren

**iPad und iPhone:** In **Safari** öffnen → **Teilen** → **„Zum Home-Bildschirm“**. Einmal mit Internet öffnen, danach geht es ohne.

- Jedes Gerät speichert für sich. Es gibt kein Konto und keinen Server.
- **Lernstand mitnehmen:** Einstellungen → **Code kopieren** → auf dem anderen Gerät einfügen → **Übernehmen**. Der Code ist auch die Sicherung.
- Kommt beim ersten Mal der Vokabeltrainer oder eine leere Seite: einmal neu laden. Dessen alter Offline-Speicher kennt `/ibv/` noch nicht.

## Zwei Ausgaben

Den Trainer gibt es auch als Artifact in Claude. `app.js`, `engine.js`, `inhalt.js`, `stil.css` und die Schriften laufen in beiden Ausgaben.

| Nur hier | Zweck |
|---|---|
| `web.js` | Vorlesen mit der Stimme des Geräts, Offline-Speicher anmelden. Setzt `claude.ohneKi`: `app.js` lässt dann den Chat weg |
| `sw.js` | Offline-Speicher. Löscht nur Speicher, die mit `ibv-` anfangen, denn die anderen Apps liegen auf derselben Adresse |
| `bauen.js` | Kopiert die App und trägt Dateiliste und Prüfsumme in `sw.js` ein |
| `manifest.webmanifest`, `icon*`, `apple-touch-icon.png` | Name und Symbol auf dem Startbildschirm |

`index.html` ist in beiden Ausgaben verschieden. Bekommt das Artifact dieses `app.js`, braucht es auch `mitnehmen.js`, `probe.js` und deren Zeilen in `index.html`.

## Regeln

- **Lernstand:** localStorage `ibv-trainer-1`. Name und Aufbau bleiben gleich.
- **Code zum Mitnehmen** (`mitnehmen.js`): Er füllt auf, pro Baustein gilt der zuletzt geübte Stand (`misch`, Zeit in `sz`). Neue Felder im Lernstand auch in `saubern` eintragen, sonst fehlen sie im Code. Halbe Eingaben und der Chat kommen nicht mit.
- **Probe 3** (`probe.js`): jedes Mal neue Zahlen. Der Startwert `n` steht im Lernstand, daraus entstehen immer dieselben Zahlen. Ändert sich `probe.js`, ändern sich die Zahlen einer laufenden Probe.
- **„Lösung“ ansehen** zählt weder als Fehler noch als Erfolg (`schau`).
- **Scheitert das Speichern,** steht es auf der Startseite. Hier ist das Gerät der einzige Speicher.
- **Reihenfolge der Karten:** Der Lernstand merkt sich die Kartennummer. Neue Karten mit `NEU(...)` markieren und `I.FASSUNG` um 1 erhöhen. `anpassen()` in `app.js` rückt die Nummer zurecht. Prüfen mit `test/lernstand.js`.
- **Eine neue Fassung** gilt ab dem nächsten Start. So stört sie keine laufende Probe.
- **Proben:** VESTA AG und TALWIND AG kommen in keiner Übung vor.
- **Texte:** Deutsch, du-Form, höchstens 15 Wörter pro Satz. Jedes Fachwort beim ersten Mal erklären.
- **Aussehen:** Schulheft, nachts Schultafel. Ein Kästchen ist ein Punkt in der Probe. Farben stehen oben in `stil.css`.

## Befehle

Es gibt keine Pakete. Die Browser-Tests brauchen Playwright.

- `npm test`: alle Rechnungen, der Stoff, der Code zum Mitnehmen und Probe 3 (aus dem Aufgabentext unabhängig nachgerechnet)
- `npm run build`: fertige App nach `dist/`
- `npm run e2e`: ohne Internet, Vorlesen, Update, Lernstand mitnehmen
- `node test/lernen.js richtig 820 hell 0` (auch `falsch`, `loesung`): lernt alle Einheiten durch
- `node test/seite.js 820 dunkel 2`: Proben, Üben, Nachschlagen, Einstellungen
- `node test/lernstand.js <Ordner mit der bisherigen Fassung>`
