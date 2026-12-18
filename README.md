# Spanisch-Vokabeltrainer

Persönliche Vokabel-App für Spanisch. Läuft offline auf iPhone, iPad und PC.
Die genaue Beschreibung steht in [spec.md](spec.md).

## Auf iPhone und iPad installieren (kostenlos)

1. Öffne die App-Adresse in **Safari** (nicht Chrome).
2. Tippe auf **Teilen** (Viereck mit Pfeil nach oben).
3. Tippe auf **„Zum Home-Bildschirm“** → **Hinzufügen**.
4. Starte die App ab jetzt immer über das Icon.

**Wichtig:**
- Jedes Gerät hat seinen **eigenen Speicher**. iPhone und iPad teilen keine Daten von selbst.
- Abgleichen: **Backup speichern** → Datei per AirDrop schicken → dort **Backup einspielen** → **Zusammenführen**.
- Mach regelmäßig ein Backup. Die App erinnert dich nach 14 Tagen.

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
| `src/lib/` | Lernlogik ohne Oberfläche: FSRS-Scheduler, Antwortprüfung, Sitzung, CSV, Statistik, Üben, Konjugation, Zusammenführen, Chatbot-Anleitung |
| `src/db.ts` | Datenbank (Dexie / IndexedDB) mit Versionen und Migrationen, Backup |
| `src/pages/` | Bildschirme: Start, Lernen, Üben (Prüfung, Hören, Fehler-Liste, Konjugieren), Wörter, Hinzufügen, Statistik, Einstellungen, Backup |
| `src/components/ui.tsx` | Bausteine: Symbole, Akzent-Leiste, Lautsprecher, Unterschied-Anzeige, Leiste unten |
| `src/components/quiz.tsx` | Bausteine für jede Abfrage: Frage, Vorschau, Lösung, Beispielsatz, Eselsbrücke, Ergebnis |
| `tests/` | Unit-Tests (Vitest), auch für Datenbank-Upgrades |
| `research.md` | 15 Studien zum Vokabellernen, mit Quellen, und was daraus in der App steckt |
