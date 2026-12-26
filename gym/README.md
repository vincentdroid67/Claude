# Gym-Log

Training abhaken und sehen, was heute dran ist. Eigene App, unabhängig vom Vokabeltrainer.

- **Heute:** was zu tun ist, eine Übung nach der anderen. Ein Tipp auf den Kreis = Satz geschafft.
- **Plan:** Trainingstage und Übungen.
- **Verlauf:** Kurve pro Übung, alte Trainings, Sicherung.

## Entscheidungen

- **Startplan:** 2 Tage, die sich abwechseln: „K1 & Arme“ und „NoGi & Arme“ (`startPlan`, Gründe unten). Er kommt einmal automatisch (Merker `plan`) und **ersetzt alle früheren Tage**. So vom Nutzer gewünscht. Der Verlauf bleibt. Abgehakte Sätze werden vorher als Training gespeichert. Der Verlauf läuft unter der gleichen Übung weiter, außer das Gewicht war leichter als im neuen Plan.
- **Leicht verständlich** (Nutzer mit LRS): Nur eine Übung ist offen. Nach dem letzten Satz öffnet sich die nächste. „8 Mal“ statt „Wdh.“, „Satz 1“, leerer Kreis zum Abhaken, oben „Noch 24 Sätze“.
- **Fehlt ein Gewicht im Plan**, fragt die App danach („Gewicht?“). Sie erfindet keine Zahl.
- **Arten von Gewicht:** Stange/Gerät, 2 Hanteln (Zahl = eine Hantel), Körper + Extra-Gewicht, nur der Körper. Dazu Sekunden statt Wiederholungen.
- **Steigerung:** jedes Mal eine Wiederholung mehr (Sekunden: 5 mehr). Alle Sätze am Maximum → mehr Gewicht, wieder ab dem Minimum. Ohne Gewicht bleibt es beim Maximum.
- **Updates kommen sofort:** Die neue Version lädt offene Fenster selbst neu (`public/update.js`). Vorher sah man nach einem Update erst beim zweiten Öffnen die neue App. Kommt die App wieder nach vorn, sucht sie nach einem Update (`main.tsx`).
- **Keine Pausenuhr.** Vom Nutzer so gewünscht.
- **Kein Konto, kein Server.** Daten liegen in `localStorage` (Schlüssel `gym-log`).
- Unlesbare Daten bleiben liegen, bis der Nutzer entscheidet. Danach liegt eine Kopie in `gym-log:defekt`.
- Vor dem Einspielen einer Sicherung wird der alte Stand in `gym-log:vorher` gemerkt (Rückgängig).
- Zwei offene Fenster gleichen sich ab (`storage`-Ereignis).
- Getippte Zahlen zählen erst beim Verlassen des Feldes, und zwar beim Loslassen des Fingers. Früher: der Knopf rutscht weg (`afterTap`). Später: React nimmt den Haken desselben Tipps zurück (`App.tsx`). Das Datum ist das des ersten abgehakten Satzes.
- Neue freiwillige Felder (`load`, `seconds`, `hint`, `plan`) brauchen keine Migration: Fehlt eins, gilt das alte Verhalten. Bei anderen Änderungen am Datenformat: `version` erhöhen, Migration und Test schreiben.

## Warum diese Übungen

Ziele des Nutzers: K1-Kickboxen, No-Gi-Grappling, vor allem große Arme. Pro Woche 8 Sätze direkt für den Bizeps und 8 für den Trizeps. Dazu kommen Rudern, Klimmzüge, Bankdrücken und Schulterdrücken.

| Übung | Grund | Quelle |
|---|---|---|
| Kniebeuge mit Sprung, Kniebeuge | Kraft und Tempo der Beine hängen eng mit harten Schlägen zusammen (15 Boxer) | [Loturco 2016](https://pubmed.ncbi.nlm.nih.gov/26110348/) |
| Kniebeuge, Bankdrücken, Klimmzüge | machten Grappler stärker, Grappling allein nicht (14 Personen) | [Øvretveit 2018](https://ntnuopen.ntnu.no/ntnu-xmlui/handle/11250/2592737) |
| Trizeps über Kopf | Trizeps wuchs mehr als mit Armen unten: 19,9 % statt 13,9 % | [Maeo 2023](https://pubmed.ncbi.nlm.nih.gov/35819335/) |
| Schräg-Curls | mehr Wachstum oben am Bizeps, Scott-Curls mehr unten (63 Frauen). Andere Studien fanden keinen Unterschied | [2025](https://pubmed.ncbi.nlm.nih.gov/39809454/) |
| Holzhacker, Copenhagen Plank | Rumpf: Halten brachte mehr Schlagkraft, Bewegen mehr Tempo (12 Personen, Muay Thai) | [Lee & McGill 2017](https://pubmed.ncbi.nlm.nih.gov/27690749) |
| Copenhagen Plank | macht die Innenseite der Oberschenkel stark (Fußball) | [Ishøi 2016](https://pubmed.ncbi.nlm.nih.gov/26589483/) |
| Kreuzheben, Ausfallschritte, Farmers Walk, Hammer-Curls | Erfahrung aus dem Training, keine Studie mit Kämpfern gefunden | – |

**Grenzen:** Die Studien sind klein. Zu K1 gibt es kaum eigene Trainings-Studien. Nackentraining fehlt, weil der Nutzen bei Erwachsenen [nicht belegt](https://pmc.ncbi.nlm.nih.gov/articles/PMC7838928/) ist.

## Aussehen: Liquid Glass (Stand iOS 27)

Regeln aus Apples Human Interface Guidelines (Materials, Color, Tab bars, Scroll views), „Meet Liquid Glass“ (WWDC25) und „Platforms State of the Union“ (WWDC26):

- **Glas nur für schwebende Bedienung:** Leiste, Ring, Hauptknopf. Listen bleiben ruhig. Nie Glas auf Glas.
- **iOS 27:** stärkere Streuung, dunkle Kante, hellere Glanzlichter.
- **Knöpfe in Listen** sind in Ruhe still und werden erst unter dem Finger zu Glas.
- **Glas antwortet sofort:** Licht beginnt am Finger, das Glas gibt nach und federt zurück (`glass.ts`).
- **Leiste und Tag-Auswahl:** eine Linse, die man antippen oder ziehen kann (`LensBar.tsx`). Sie hebt ab, dehnt sich und färbt den Text genau an ihrer Kante.
- **Oben** wird der große Titel beim Scrollen klein, dahinter liegt ein gleichmäßiger Streifen. **Unten** löst sich der Inhalt weich auf.
- **iPad:** Leiste oben, Wort neben dem Symbol.
- **Dynamic Island:** Die Seite beginnt oben schwarz, damit die Insel darin verschwindet. Beim Scrollen läuft nichts unter Uhr und Insel durch. Ohne Insel gibt es keinen Streifen.
- Blau = tippen. Grün = geschafft. Zahl groß, Einheit klein und grau.
- Schrift: Apples eigene auf Apple-Geräten (mit der dort eingestellten Größe), sonst Atkinson Hyperlegible.
- „Bewegung reduzieren“, „Transparenz reduzieren“ und „Kontrast erhöhen“ werden beachtet.
- **Nur dunkel.** Der Nutzer mochte den hellen Entwurf nicht.
- **Grenze im Web:** Safari kann den Hintergrund nicht wirklich brechen (nur weichzeichnen). Darum keine echte Lichtbrechung.

## Befehle

`npm run dev`, `npm test`, `npm run build`, `npm run e2e` (Rundgang auf iPhone- und iPad-Größe)
