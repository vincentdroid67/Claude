# Gym-Log

Training abhaken und sehen, was heute dran ist. Eigene App, unabhängig vom Vokabeltrainer.

- **Heute:** Übungen mit Gewicht und Wiederholungen. Ein Tipp auf die Scheibe = Satz geschafft.
- **Plan:** Trainingstage und Übungen.
- **Verlauf:** Kurve pro Übung, alte Trainings, Sicherung.

## Entscheidungen

- **Steigerung:** jedes Mal eine Wiederholung mehr. Alle Sätze am Maximum → mehr Gewicht, wieder ab dem Minimum.
- **Keine Pausenuhr.** Vom Nutzer so gewünscht.
- **Kein Konto, kein Server.** Daten liegen in `localStorage` (Schlüssel `gym-log`).
- Unlesbare Daten bleiben liegen, bis der Nutzer entscheidet. Danach liegt eine Kopie in `gym-log:defekt`.
- Vor dem Einspielen einer Sicherung wird der alte Stand in `gym-log:vorher` gemerkt (Rückgängig).
- Zwei offene Fenster gleichen sich ab (`storage`-Ereignis).
- Getippte Zahlen zählen erst beim Verlassen des Feldes. Das Datum ist das des ersten abgehakten Satzes.
- Ändert sich das Datenformat: `version` erhöhen, Migration und Test schreiben.

## Befehle

`npm run dev`, `npm test`, `npm run build`, `npm run e2e` (Rundgang auf iPhone- und iPad-Größe)
