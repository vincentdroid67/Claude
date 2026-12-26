# Gym-Log

Training abhaken und sehen, was heute dran ist. Eigene App, unabhängig vom Vokabeltrainer.

- **Heute:** Übungen mit Gewicht und Wiederholungen. Ein Tipp auf die Scheibe = Satz geschafft.
- **Plan:** Trainingstage und Übungen.
- **Verlauf:** Kurve pro Übung, alte Trainings, Sicherung.

## Entscheidungen

- **Steigerung:** jedes Mal eine Wiederholung mehr. Alle Sätze am Maximum → mehr Gewicht, wieder ab dem Minimum.
- **Keine Pausenuhr.** Vom Nutzer so gewünscht.
- **Kein Konto, kein Server.** Daten liegen in `localStorage` (Schlüssel `gym-log`).
- Unlesbare Daten werden nie überschrieben, sondern nach `gym-log:defekt` kopiert.
- Ändert sich das Datenformat: `version` erhöhen, Migration und Test schreiben.

## Befehle

`npm run dev`, `npm test`, `npm run build`, `npm run e2e` (Rundgang auf iPhone- und iPad-Größe)
