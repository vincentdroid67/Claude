# Spanisch-Vokabeltrainer

Persönliche Vokabel-App für Spanisch. Läuft offline auf iPhone, iPad und PC.
Die genaue Beschreibung steht in [spec.md](spec.md).

## Installieren (iPhone und iPad)

In **Safari** öffnen → **Teilen** → **„Zum Home-Bildschirm“**. Danach immer übers Icon starten.

Jedes Gerät speichert für sich. Abgleichen: **Backup speichern** → AirDrop → **Backup einspielen** → **Zusammenführen**.

## Wo wird gespeichert?

- Alles liegt in **IndexedDB** im Browser. Das ist eine Datenbank direkt auf dem Gerät.
- Jede Antwort wird **sofort** gespeichert. App zu = nichts verloren.
- Die App bittet den Browser, die Daten dauerhaft zu behalten.

## Auf dem PC starten (zum Entwickeln)

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20.

```bash
npm install      # einmalig: Pakete laden
npm run dev      # App starten → http://localhost:5173
npm test         # alle Unit-Tests ausführen
npm run build    # fertige App in den Ordner dist/ bauen
```

## Ordner

| Ordner | Inhalt |
|---|---|
| `src/lib/` | Lernlogik ohne Oberfläche: FSRS-Scheduler, Antwortprüfung, Sitzung, CSV, Statistik, Üben, Konjugation (`conjugator.ts`: Formen automatisch), Lückensätze, Silben, Zusammenführen, Chatbot-Anleitung |
| `src/db.ts` | Datenbank (Dexie / IndexedDB) mit Versionen und Migrationen, Backup |
| `src/pages/` | Bildschirme: Start, Lernen, Üben (Prüfung, Hören, Fehler-Liste, Konjugieren), Wörter, Hinzufügen, Statistik, Einstellungen, Backup |
| `src/components/ui.tsx` | Bausteine: Symbole, Eingabefeld, Lautsprecher, Unterschied-Anzeige, Leiste unten |
| `src/components/quiz.tsx` | Bausteine für jede Abfrage: Frage, Vorschau, Lösung, Beispielsatz, Eselsbrücke, Ergebnis |
| `tests/` | Unit-Tests (Vitest), auch für Datenbank-Upgrades; `tests/ui/`: Bildschirm-Tests im simulierten Browser |
| `e2e/` | `npm run e2e`: Rundgang durch alle Bildschirme auf iPhone- und iPad-Größe (Playwright) |
| `research.md` | 15 Studien zum Vokabellernen, mit Quellen, und was daraus in der App steckt |
