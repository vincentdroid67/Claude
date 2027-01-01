# Gym-Log

Training abhaken und sehen, was heute dran ist. Eigene App, unabhängig vom Vokabeltrainer.

- **Heute:** was zu tun ist, eine Übung nach der anderen. Ein Tipp auf den Kreis = Satz geschafft.
- **Plan:** Trainingstage und Übungen.
- **Verlauf:** Statistiken (gesamt, Kraft, pro Woche, pro Muskel), alte Trainings, Sicherung.
- **Körper:** Protein eintragen (Essen antippen oder Gramm), Protein der letzten 7 Tage, Gewicht eintragen, Gewichts-Kurve.

## Entscheidungen

- **Startplan:** 2 Tage, die sich abwechseln: „Brust & Bizeps“ und „Brust & Trizeps“ (`startPlan`, Gründe unten). Er kommt einmal automatisch (Merker `plan`) und **ersetzt alle früheren Tage**. So vom Nutzer gewünscht. Für einen neuen Plan `PLAN` ändern. Der Verlauf bleibt. Abgehakte Sätze werden vorher als Training gespeichert. Der Verlauf läuft unter der gleichen Übung weiter, außer das Gewicht war leichter als im neuen Plan.
- **Leicht verständlich** (Nutzer mit LRS): Nur eine Übung ist offen. Nach dem letzten Satz öffnet sich die nächste. „8 Mal“ statt „Wdh.“, „Satz 1“, leerer Kreis zum Abhaken, oben „Noch 18 Sätze“.
- **Fehlt ein Gewicht im Plan**, fragt die App danach („Gewicht?“). Sie erfindet keine Zahl.
- **Arten von Gewicht:** Stange/Gerät, 2 Hanteln (Zahl = eine Hantel), Körper + Extra-Gewicht, nur der Körper. Dazu Sekunden statt Wiederholungen.
- **Steigerung:** jedes Mal eine Wiederholung mehr (Sekunden: 5 mehr). Alle Sätze am Maximum → mehr Gewicht, wieder ab dem Minimum. Ohne Gewicht bleibt es beim Maximum.
- **Festgefahren** (`easier`): Gleiches Gewicht und 3 vollständige Trainings ohne Fortschritt → etwa 10 % weniger, mindestens ein Schritt. Solange die Kurve steigt, passiert das nicht. Die Übung sagt das dazu. Von dort geht es wieder hoch. „10 %“ und „3 Trainings“ sind übliche Faustregeln, nicht nach Studien gesucht.
- **Kurve = geschätzte Kraft** (`oneRep`, Epley-Formel: Gewicht × (1 + Wiederholungen / 30)). Vorher zählte nur das schwerste Gewicht, mehr Wiederholungen sah man nicht. Der beste Satz steht mit dabei. Ab etwa 45 kg kann die Kurve kurz etwas sinken, wenn das Gewicht steigt. Extra-Gewicht (Dips) bleibt ungerechnet: Das Körpergewicht ist freiwillig und fehlt vielleicht.
- **Erinnerung an die Sicherung:** nach dem Training, wenn 5 oder mehr noch nicht gesichert sind (`backup` = Zeitpunkt der letzten Sicherung). Wer das Teilen-Menü schließt, wird wieder erinnert.
- **Updates kommen sofort:** Die neue Version lädt offene Fenster selbst neu (`public/update.js`). Vorher sah man nach einem Update erst beim zweiten Öffnen die neue App. Kommt die App wieder nach vorn, sucht sie nach einem Update (`main.tsx`).
- **Keine Pausenuhr.** Vom Nutzer so gewünscht.
- **Kein Konto, kein Server.** Daten liegen in `localStorage` (Schlüssel `gym-log`).
- Unlesbare Daten bleiben liegen, bis der Nutzer entscheidet. Danach liegt eine Kopie in `gym-log:defekt`.
- Vor dem Einspielen einer Sicherung wird der alte Stand in `gym-log:vorher` gemerkt (Rückgängig).
- Zwei offene Fenster gleichen sich ab (`storage`-Ereignis).
- Getippte Zahlen zählen erst beim Verlassen des Feldes, und zwar beim Loslassen des Fingers. Früher: der Knopf rutscht weg (`afterTap`). Später: React nimmt den Haken desselben Tipps zurück (`App.tsx`). Das Datum ist das des ersten abgehakten Satzes.
- Neue freiwillige Felder (`load`, `seconds`, `hint`, `plan`, `backup`, `weights`, `meals`, `bar`) brauchen keine Migration: Fehlt eins, gilt das alte Verhalten. Bei anderen Änderungen am Datenformat: `version` erhöhen, Migration und Test schreiben.

## Statistik (`stats.ts`, `charts.tsx`)

- **Bewegt** = Gewicht × Wiederholungen. Zwei Hanteln zählen doppelt. Das eigene Körpergewicht (z. B. bei Dips) und Halten nach Sekunden zählen nicht mit.
- **Pro Woche:** die letzten 8 Wochen, Montag bis Sonntag. Leere Wochen bleiben sichtbar. Umschalten zwischen Kilo, Sätzen und Trainingstagen.
- **Pro Muskel:** die letzten 4 Wochen. Die Zuordnung steht fest in `MUSCLE` und gilt für die Übungen aus dem Startplan. Dips zählen zur Brust. Eigene Übungen heißen „Andere“. Bei neuen Plan-Übungen dort ergänzen (ein Test prüft das).
- **Kurven** zeigen echte Zeitabstände. Die Gewichts-Kurve zeigt mindestens 4 kg Spanne, damit kleine Schwankungen nicht groß aussehen.
- **Körpergewicht:** ein Wert pro Tag, der letzte zählt. Keine Bewertung und kein Zielgewicht.

## Protein

**1,6 bis 2 g pro kg Körpergewicht am Tag**, gerundet auf 5 g. Dazu ein Beispiel mit 4 Mahlzeiten.

| Zahl | Quelle |
|---|---|
| 1,6 g/kg | Darüber brachte mehr Protein im Schnitt keine zusätzlichen Muskeln: [Morton 2018](https://pubmed.ncbi.nlm.nih.gov/28698222/), 49 Studien. Der genaue Wert ist unsicher |
| bis 2 g/kg | Obere Grenze der [DGE für Sport](https://www.germanjournalsportsmedicine.com/archive/archive-2020/issue-7-8-9/protein-intake-in-sports-position-of-the-working-group-sports-nutrition-of-the-german-nutrition-society-dge/) (1,2 bis 2 g/kg, ab etwa 5 Stunden Sport pro Woche) |
| 4 Mahlzeiten | etwa 0,4 g/kg je Mahlzeit: [Schoenfeld 2018](https://pubmed.ncbi.nlm.nih.gov/29497353/). Die DGE nennt 3 bis 4 Portionen |

- Ohne viel Sport nennt die DGE 0,8 g/kg. Bei starkem Übergewicht ist die Zahl der App vermutlich zu hoch (nicht nachgeschlagen).
- Werte für Lebensmittel (`FOOD` in `Protein.tsx`): gerundet aus einer Websuche, Fleisch roh gewogen. Die Quellen schwanken stark, z. B. Hähnchenbrust 23 bis 31 g, Rindfleisch 20 bis 26 g, Hackfleisch 18 bis 25 g pro 100 g, Shake aus 30 g Pulver 22 bis 25 g. Für gemischtes Hackfleisch gab es keine gute Quelle, 28 g pro 150 g ist vorsichtig geschätzt.
- **Riegel:** Der Wert ist je nach Marke anders. Die App fragt einmal danach und merkt ihn sich (`bar`).
- **Eintragen:** Ein Tipp zählt sofort und lässt sich rückgängig machen. Ein Tag geht von Mitternacht bis Mitternacht. Der Balken ist bei 1,6 g/kg voll. Löschen geht für die letzten 7 Tage, ältere Einträge bleiben gespeichert.
- „Iss etwas mehr, als du verbrauchst“: steht so in vielen Ratgebern (oft von Herstellern), Studien dazu wurden nicht gelesen. Darum nennt die App keine Kalorien.
- **Grenzen:** Gelesen wurden nur Zusammenfassungen aus der Suche.

## Warum diese Übungen

Der Nutzer will **nur Brust und Arme** trainieren (vorher: K1-Kickboxen und No-Gi-Grappling, Commit `a555fbe`). Beide Tage treffen Brust, Bizeps und Trizeps. Pro Woche: Brust 14 Sätze, Bizeps 11, Trizeps 8 (dazu 3 Sätze Dips), Unterarme 3.

| Übung | Grund | Quelle |
|---|---|---|
| Bankdrücken flach und schräg | Flach belastet mehr die mittlere, schräg mehr die obere Brust. Dass schräg oben auch mehr Muskel aufbaut, ist nicht belegt | Suche, Messungen der Muskel-Aktivität |
| Dips | untere Brust und Trizeps. Kein direkter Vergleich mit Bankdrücken über längere Zeit gefunden | Suche |
| Trizeps über Kopf | Trizeps wuchs mehr als mit Armen unten: 19,9 % statt 13,9 % | [Maeo 2023](https://pubmed.ncbi.nlm.nih.gov/35819335/) |
| Schräg-Curls und Scott-Curls | Schräg: mehr Wachstum oben am Bizeps. Scott: mehr unten (63 Frauen). Andere Studien fanden keinen Unterschied | [2025](https://pubmed.ncbi.nlm.nih.gov/39809454/) |
| Butterfly, Hammer-Curls, Trizeps-Drücken, Unterarm-Curls | Erfahrung aus dem Training, nicht nach Studien gesucht | – |

**Grenzen:** Gelesen wurden nur Zusammenfassungen aus der Suche. Die Seiten der Studien sind im Container gesperrt.

## Aussehen: Liquid Glass (Stand iOS 27)

Regeln aus Apples Human Interface Guidelines (Materials, Color, Tab bars, Scroll views), „Meet Liquid Glass“ (WWDC25) und „Platforms State of the Union“ (WWDC26):

- **Glas nur für schwebende Bedienung:** Leiste, Ring, Hauptknopf. Listen bleiben ruhig. Nie Glas auf Glas.
- **iOS 27:** stärkere Streuung, dunkle Kante, hellere Glanzlichter.
- **Knöpfe in Listen** sind in Ruhe still und werden erst unter dem Finger zu Glas.
- **Glas antwortet sofort:** Licht beginnt am Finger, das Glas gibt nach und federt zurück (`glass.ts`).
- **Leiste und Tag-Auswahl:** eine Linse, die man antippen oder ziehen kann (`LensBar.tsx`). Sie hebt ab, dehnt sich und färbt den Text genau an ihrer Kante.
- **Oben** wird der große Titel beim Scrollen klein, dahinter liegt ein gleichmäßiger Streifen. **Unten** löst sich der Inhalt weich auf.
- **iPad:** Leiste oben, Wort neben dem Symbol.
- **Dynamic Island:** Die Seite beginnt oben immer schwarz, damit die Insel darin verschwindet. Beim Scrollen läuft nichts unter Uhr und Insel durch.
  - Seit iOS 26.1 legt das iPhone bei `apple-mobile-web-app-status-bar-style: black-translucent` einen verschwommenen Streifen darüber. Darum gibt es diese Angabe nicht mehr. Die App beginnt dann unter der Insel, `safe-area-inset-top` ist 0.
  - Zusätzlich braucht iOS einen festen, deckenden, antippbaren Kasten über die ganze Breite, höher als 10 px (`.top` in `index.html`). Dessen Farbe bekommt der Bereich um die Insel. Der Rundgang prüft das auf jedem Bildschirm.
  - iOS liest die Angabe nur beim Hinzufügen zum Home-Bildschirm. Wer die App vorher hatte, muss sie neu hinzufügen. Jedes Symbol hat eigene Daten: vorher Sicherung speichern.
  - Quelle: übereinstimmende Berichte von Entwicklern (u. a. „ios-pwa-top-blur“, WebKit-Fehler 317153 und 301994). Hier nicht auf einem echten iPhone geprüft.
- Blau = tippen. Grün = geschafft. Zahl groß, Einheit klein und grau.
- Schrift: Apples eigene auf Apple-Geräten (mit der dort eingestellten Größe), sonst Atkinson Hyperlegible.
- „Bewegung reduzieren“, „Transparenz reduzieren“ und „Kontrast erhöhen“ werden beachtet.
- **Nur dunkel.** Der Nutzer mochte den hellen Entwurf nicht.
- **Grenze im Web:** Safari kann den Hintergrund nicht wirklich brechen (nur weichzeichnen). Darum keine echte Lichtbrechung.

## Befehle

`npm run dev`, `npm test`, `npm run build`, `npm run e2e` (Rundgang auf iPhone- und iPad-Größe)
