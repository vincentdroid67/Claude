# Spanisch-Vokabeltrainer

Persönliche Vokabel-App für Spanisch. Läuft offline auf iPhone, iPad und PC.
Die genaue Beschreibung steht in [spec.md](spec.md).

## Auf iPhone und iPad installieren (kostenlos)

1. Öffne die App-Adresse in **Safari** (nicht Chrome).
2. Tippe auf **Teilen** (Viereck mit Pfeil nach oben).
3. Tippe auf **„Zum Home-Bildschirm“** → **Hinzufügen**.
4. Starte die App ab jetzt immer über das Icon.

**Wichtig:**
- Jedes Gerät hat seinen **eigenen Speicher**. iPhone und iPad teilen keine Daten.
- Daten von einem Gerät aufs andere: **Backup speichern** → Datei per AirDrop schicken → dort **Backup einspielen**.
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
| `src/lib/` | Lernlogik ohne Oberfläche: Scheduler, Antwortprüfung, Sitzung, CSV, Statistik |
| `src/db.ts` | Datenbank (Dexie / IndexedDB), Backup |
| `src/pages/` | Bildschirme: Start, Lernen, Wörter, Hinzufügen, Statistik, Einstellungen, Backup |
| `src/components/` | Bausteine: Akzent-Leiste, Lautsprecher, Unterschied-Anzeige |
| `tests/` | Unit-Tests (Vitest) |
