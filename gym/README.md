# Gym-Log

Training abhaken und sehen, was heute dran ist. Eigene App, unabhängig vom Vokabeltrainer.

- **Heute:** Übungen mit Gewicht und Wiederholungen. Ein Tipp auf die Scheibe = Satz geschafft.
- **Plan:** Trainingstage und Übungen.
- **Verlauf:** Kurve pro Übung, alte Trainings, Sicherung.

## Entscheidungen

- **Startplan:** der Plan des Nutzers für 2 Tage pro Woche (`startPlan`). Er kommt einmal automatisch dazu (Merker `planned`). Eigene Tage und der Verlauf bleiben. Unveränderte Tage des früheren Beispielplans verschwinden. Ihr Verlauf läuft unter der gleichen neuen Übung weiter, außer das Gewicht war leichter als im Plan.
- **Fehlt ein Gewicht im Plan**, fragt die App danach („Gewicht?“). Sie erfindet keine Zahl.
- **Arten von Gewicht:** Stange/Gerät, 2 Hanteln (Zahl = eine Hantel), Körper + Extra-Gewicht, nur der Körper. Dazu Sekunden statt Wiederholungen.
- **Steigerung:** jedes Mal eine Wiederholung mehr (Sekunden: 5 mehr). Alle Sätze am Maximum → mehr Gewicht, wieder ab dem Minimum. Bei „4 × 8“ sind Minimum und Maximum gleich, also steigt gleich das Gewicht.
- **Keine Pausenuhr.** Vom Nutzer so gewünscht.
- **Kein Konto, kein Server.** Daten liegen in `localStorage` (Schlüssel `gym-log`).
- Unlesbare Daten bleiben liegen, bis der Nutzer entscheidet. Danach liegt eine Kopie in `gym-log:defekt`.
- Vor dem Einspielen einer Sicherung wird der alte Stand in `gym-log:vorher` gemerkt (Rückgängig).
- Zwei offene Fenster gleichen sich ab (`storage`-Ereignis).
- Getippte Zahlen zählen erst beim Verlassen des Feldes. Das Datum ist das des ersten abgehakten Satzes.
- Neue freiwillige Felder (`load`, `seconds`, `hint`, `planned`) brauchen keine Migration: Fehlt eins, gilt das alte Verhalten. Bei anderen Änderungen am Datenformat: `version` erhöhen, Migration und Test schreiben.

## Aussehen: Liquid Glass (Stand iOS 27)

Regeln aus Apples Human Interface Guidelines (Materials, Color, Tab bars, Scroll views), „Meet Liquid Glass“ (WWDC25) und „Platforms State of the Union“ (WWDC26):

- **Glas nur für schwebende Bedienung:** Leiste, Ring, Hauptknopf. Listen bleiben ruhig. Nie Glas auf Glas.
- **iOS 27:** stärkere Streuung, dunkle Kante, hellere Glanzlichter.
- **Knöpfe in Listen** sind in Ruhe still und werden erst unter dem Finger zu Glas.
- **Glas antwortet sofort:** Licht beginnt am Finger, das Glas gibt nach und federt zurück (`glass.ts`).
- **Leiste und Tag-Auswahl:** eine Linse, die man antippen oder ziehen kann (`LensBar.tsx`). Sie hebt ab, dehnt sich und färbt den Text genau an ihrer Kante.
- **Oben** wird der große Titel beim Scrollen klein, dahinter liegt ein gleichmäßiger Streifen. **Unten** löst sich der Inhalt weich auf.
- **iPad:** Leiste oben, Wort neben dem Symbol.
- Blau = tippen. Grün = geschafft. Zahl groß, Einheit klein und grau.
- Schrift: Apples eigene auf Apple-Geräten (mit der dort eingestellten Größe), sonst Atkinson Hyperlegible.
- „Bewegung reduzieren“, „Transparenz reduzieren“ und „Kontrast erhöhen“ werden beachtet.
- **Nur dunkel.** Der Nutzer mochte den hellen Entwurf nicht.
- **Grenze im Web:** Safari kann den Hintergrund nicht wirklich brechen (nur weichzeichnen). Darum keine echte Lichtbrechung.

## Befehle

`npm run dev`, `npm test`, `npm run build`, `npm run e2e` (Rundgang auf iPhone- und iPad-Größe)
