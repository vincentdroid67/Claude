# Puder & Pickel

Ein Handy-Spiel. Kundinnen setzen sich an deinen Schminktisch.
Erst drückst du ihre Pickel aus. Dann schminkst du sie nach ihrem Auftrag.

## So spielst du

1. **Termin wählen:** Tippe auf einen gelben Zettel am Spiegel.
2. **Pickel ausdrücken:** Tippe auf einen Pickel. Halte dann den Finger auf dem Glas.
   Bleib im grünen Bereich. Zu fest tut weh und blutet. Mit zwei Fingern kneifen geht auch.
3. **Sauber machen:** Das Taschentuch wischt die Haut ab. Der Lappen putzt den Spiegel.
4. **Schminken:** Produkt wählen, Farbe wählen, mit dem Finger malen.
   Der Zettel hakt erledigte Wünsche ab.
5. **Klingel drücken:** Die Kundin gibt dir bis zu drei Küsse. Du bekommst Lohn und Trinkgeld.
6. **Laden:** Kauf neue Produkte. Dann kommen auch Kundinnen mit größeren Wünschen.

## Auf dem Samsung-Handy

Seite in Chrome oder Samsung Internet öffnen. Im Menü **„App installieren“** oder
**„Zum Startbildschirm“** wählen. Dann startet das Spiel wie eine App, auch ohne Internet.

## Für Entwickler

```bash
npm install
npm run dev     # Spiel im Browser
npm test        # Tests
npm run build   # fertige Dateien in dist/
```

Kein Framework, nur TypeScript, Canvas und SVG.

| Ordner | Inhalt |
| --- | --- |
| `src/render/` | Gesichter, Haare, Make-up-Ebenen, Pickel, Eiter auf dem Spiegel |
| `src/game/` | Kundinnen, Aufträge, Bewertung, Speicherstand |
| `src/data/` | Produkte und Anlässe |
| `src/ui/` | Alle Bildschirme und die Zeichnungen der Produkte |
| `DESIGN.md` | Warum das Spiel so aussieht |

Der Spielstand liegt im Browser (localStorage). Alle Töne entstehen im Code (Web Audio).

## Lizenzen

Schriften: Shantell Sans und Atkinson Hyperlegible Next, beide unter der SIL Open Font License
(siehe `src/fonts/`).
