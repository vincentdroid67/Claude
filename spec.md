# Spanisch-Vokabeltrainer – Spezifikation für Claude Code

Dec 17, 2026

## Kontext und Ziel

Baue eine persönliche Vokabel-App, mit der ich Spanisch lerne. Muttersprache: Deutsch. Ziel: Vokabeln **langfristig behalten**, nicht nur bis zum nächsten Test.

- **Nutzer:** nur ich. Kein Login, kein Server in Version 1.
- **Geräte:** Handy, Tablet und PC. Die App muss offline laufen.
- **Besonderheit:** Ich habe LRS (Lese-Rechtschreib-Schwäche). Die Oberfläche braucht wenig Text, große Schrift und Audio. Details in Abschnitt „LRS und Barrierefreiheit".
- **Grundlage:** Jedes Kern-Feature folgt aus der Lernforschung. Abschnitt „Wissenschaftliche Grundlage" erklärt, warum.

### Arbeitsweise für Claude Code

1. Arbeite **Meilenstein für Meilenstein** (siehe Abschnitt „Meilensteine"). Nicht alles auf einmal.
2. Erkläre nach jedem Meilenstein in **kurzen, einfachen Sätzen**, was du gebaut hast. Ich will mitlernen.
3. Sag mir nach jedem Meilenstein, **wie ich die App starte und teste**.
4. Code und Variablennamen auf Englisch. Erklärungen an mich auf Deutsch.
5. Frag nach, bevor du eine Entscheidung aus diesem Dokument änderst.
6. Schreibe für Scheduler und Antwortprüfung **Unit-Tests**. Dort passieren die meisten Fehler.

## Wissenschaftliche Grundlage

Zwei Prinzipien tragen die App: **Abrufen üben** und **verteilt wiederholen**. Jede Zeile unten verbindet eine Studie mit einer Regel für den Code.

| Studie | Ergebnis | Regel für die App |
|---|---|---|
| Dunlosky et al. 2013 | Von 10 Lernmethoden sind Selbst-Abfragen und verteiltes Lernen am besten. Nochmal Lesen und Markieren bringen wenig. | Die App fragt immer ab. Es gibt keinen Modus „Liste nur anschauen". |
| Karpicke & Roediger 2008 | 40 Studierende lernten Suaheli-Vokabeln. Wiederholtes Abrufen verbesserte das Behalten nach 1 Woche, wiederholtes Anschauen nicht. | Die Lösung erscheint erst **nach** der Antwort. Standard ist Eintippen. |
| Cepeda et al. 2008 | Über 1.350 Personen. Der beste Abstand zwischen Wiederholungen wächst mit der Zeit bis zur Prüfung. | Abstände werden länger, je sicherer ein Wort sitzt. Später: Prüfungsmodus. |
| Nakata, Suzuki & He 2022 | Lange Abstände lohnen sich bei Vokabeln trotz anfänglicher Nachteile. Verteiltes Abfragen wirkt aber erst, wenn ein Wort schon einmal abrufbar ist. | Neue Wörter bleiben in der Sitzung, bis sie 1× richtig beantwortet wurden. Erst dann starten die Abstände. |
| Atkinson & Raugh 1975 | Schlüsselwort-Methode: Fremdwort über ein ähnlich klingendes Wort und ein Bild im Kopf merken. Spätere Ergebnisse sind gemischt. | Optionales Feld „Merkhilfe" pro Wort. Kein Pflichtfeld. |

**Begriffe kurz erklärt:**

- **Retrieval Practice (Abrufübung):** Wissen aktiv aus dem Kopf holen, statt es nur anzusehen.
- **Spacing (verteiltes Lernen):** Wiederholungen mit Pausen dazwischen, statt alles auf einmal.
- **Spaced Repetition:** Software, die für jede Karte berechnet, wann sie wiederkommt.

## Tech-Stack

Vorschlag: eine **Web-App als PWA**, die auf allen Geräten läuft. Eine **PWA** (Progressive Web App) ist eine Website, die man wie eine App installieren und offline nutzen kann.

| Bereich | Wahl | Grund |
|---|---|---|
| Framework | React + TypeScript + Vite | Verbreitet, gut für Claude Code, Typen verhindern Fehler |
| Styling | Tailwind CSS | Schnell, einheitliches Design |
| Speicher | IndexedDB über Dexie.js | Lokal im Browser, hält tausende Karten, offline |
| Audio | Web Speech API, Stimme `es-ES` | Kostenlos im Browser eingebaut |
| Offline | vite-plugin-pwa | Installierbar auf Handy und Tablet |
| Tests | Vitest | Für Scheduler und Antwortprüfung |
| Backup | Export/Import als JSON-Datei | Keine Daten verlieren, ohne Server |

Wenn Claude Code einen besseren Weg sieht: erst vorschlagen und begründen, dann umsetzen.

**Architektur-Regel:** Lernlogik (Scheduler, Antwortprüfung) liegt in reinen Funktionen ohne UI-Code. So ist sie testbar und später austauschbar.

## Datenmodell

Ein **Word** speichert den Inhalt. Daraus entstehen automatisch zwei **Cards**, eine pro Richtung. Jede Card hat ihren eigenen Lernstand.

```ts
type WordType = "noun" | "verb" | "adjective" | "adverb" | "phrase" | "other";
type Article = "el" | "la" | "los" | "las" | null;

interface Word {
  id: string;
  spanish: string;        // "mesa" (ohne Artikel)
  german: string;         // "Tisch; Schreibtisch" (mehrere Antworten mit ;)
  article: Article;       // nur bei Nomen
  wordType: WordType;
  exampleEs?: string;     // "La mesa es grande."
  exampleDe?: string;
  mnemonic?: string;      // Merkhilfe, z. B. "caballo → Kabel"
  tags: string[];         // z. B. "Lektion 3", "false friend"
  createdAt: number;
}

type Direction = "es-de" | "de-es";
type CardState = "new" | "learning" | "review" | "suspended";

interface Card {
  id: string;
  wordId: string;
  direction: Direction;
  state: CardState;
  box: number;            // Leitner-Fach 0–6 (0 = neu)
  due: number;            // Zeitstempel, wann fällig
  lastReviewed?: number;
  lapses: number;         // wie oft vergessen
  reps: number;           // Anzahl Abfragen gesamt
}

type Result = "correct" | "almost" | "wrong";

interface ReviewLog {
  id: string;
  cardId: string;
  timestamp: number;
  result: Result;
  userAnswer: string;
  responseTimeMs: number;
}

interface Settings {
  newCardsPerDay: number;     // Standard 10
  maxReviewsPerDay: number;   // Standard 100
  dayStartsAtHour: number;    // Standard 4 (Tageswechsel um 4 Uhr)
  fontSize: number;           // Standard 22 px
  autoPlayAudio: boolean;     // Standard true
  speechRate: number;         // Standard 0.85
  typoTolerance: number;      // Standard 1 (Levenshtein)
  requireArticle: boolean;    // Standard true
  darkMode: boolean;
}
```

**Später (Meilenstein Konjugation):**

```ts
type Person = "yo" | "tu" | "el" | "nosotros" | "vosotros" | "ellos";
type Tense = "presente" | "indefinido" | "imperfecto" | "futuro" | "perfecto";

interface VerbForm {
  id: string;
  wordId: string;         // verweist auf ein Word mit wordType "verb"
  tense: Tense;
  person: Person;
  form: string;           // "tengo"
  irregular: boolean;
}
```

VerbForms bekommen eigene Cards mit demselben Scheduler.

## Lernablauf einer Sitzung

Eine Sitzung arbeitet erst die fälligen Wiederholungen ab, dann neue Wörter. Die Antwort kommt immer vom Nutzer, bevor die Lösung erscheint.

### Reihenfolge

1. Alle Cards mit `state = "review"` und `due <= jetzt` laden, maximal `maxReviewsPerDay`.
2. Dazu bis zu `newCardsPerDay` neue Cards (`state = "new"`).
3. Alles gemischt abfragen, nicht nach Lektion sortiert.
4. Beide Richtungen eines Wortes nicht direkt hintereinander zeigen. Mindestens 5 andere Karten dazwischen.

### Ablauf einer neuen Karte

1. **Vorschau (einmalig):** Spanisch mit Artikel, Deutsch, Beispielsatz, Audio. Button „Weiter".
2. Danach sofort **Abfrage**, nach 3–5 anderen Karten.
3. Falsch → Lösung zeigen, Karte kommt in derselben Sitzung nach 3–5 Karten wieder.
4. Erst nach **1× richtig** wechselt sie zu `state = "review"`, `box = 1`.

### Ablauf einer Abfrage

1. Bildschirm zeigt nur: Wort (groß), Lautsprecher-Button, Eingabefeld, Akzent-Leiste.
2. Bei Richtung `es-de` spielt das Audio automatisch (wenn eingeschaltet).
3. Nutzer tippt, `Enter` = prüfen.
4. Ergebnis: ✓ richtig, ≈ fast richtig, ✗ falsch. Immer Symbol **und** Farbe.
5. Lösung mit farbiger Unterschied-Anzeige, Beispielsatz, Merkhilfe, Audio.
6. `Enter` oder Button „Weiter" → nächste Karte.

### Zweiter Modus: Umdrehen (optional)

Für unterwegs ohne Tippen. Karte zeigen → Nutzer denkt → „Zeigen" → Nutzer bewertet sich selbst mit „Gewusst" / „Nicht gewusst". Nicht der Standard, weil Eintippen ehrlicher prüft.

### Ende der Sitzung

Kurze Übersicht: Anzahl Karten, Trefferquote, Wörter mit Fehlern zum Nochmal-Anschauen.

## Wiederholungs-Algorithmus

Version 1 nutzt das **Leitner-System** mit 6 Fächern. Der Scheduler ist eine austauschbare reine Funktion, damit später SM-2 oder FSRS reinpassen.

### Schnittstelle

```ts
interface Scheduler {
  schedule(card: Card, result: Result, now: number, settings: Settings): Card;
}
```

### Leitner-Regeln

| Fach (box) | Nächste Wiederholung nach |
|---|---|
| 1 | 1 Tag |
| 2 | 2 Tagen |
| 3 | 4 Tagen |
| 4 | 8 Tagen |
| 5 | 16 Tagen |
| 6 | 32 Tagen (gilt als "sicher") |

- **correct** → `box + 1` (maximal 6), `due` = Tagesbeginn heute + Intervall des neuen Fachs.
- **almost** → wie correct. Der Fehler wird nur angezeigt und geloggt.
- **wrong** → `box = 1`, `lapses + 1`. Karte kommt in **dieser Sitzung** nach 3–5 Karten nochmal. Danach `due` = morgen.
- Fach 6 richtig → bleibt in Fach 6, Intervall 32 Tage.

### Tage richtig rechnen

- Fälligkeit nach **Kalendertagen** in lokaler Zeit (Europe/Berlin), nicht nach exakten Stunden.
- Ein neuer Lerntag beginnt um `dayStartsAtHour` (Standard 4 Uhr). Wer um 1 Uhr nachts lernt, lernt noch "gestern".
- Kleiner Zufall (±10 %) auf Intervalle ab 8 Tagen. So kommen nicht alle Karten eines Tages gleichzeitig wieder.

### Später: Prüfungsmodus

Nutzer gibt ein Prüfungsdatum und Tags ein (z. B. "Lektion 5"). Bis dahin plant die App so, dass jede Karte vor der Prüfung mehrmals drankommt.

- Faustregel aus Cepeda et al. 2008: Abstand etwa 10–30 % der Restzeit bis zur Prüfung, aber mindestens 1 Tag.
- Letzte Wiederholung 1 Tag vor der Prüfung.
- Das ist eine Ableitung, keine exakte Zahl aus der Studie. Bitte als einstellbaren Wert bauen.

### Später: SM-2 oder FSRS

- **SM-2:** klassischer Algorithmus mit einem "Leichtigkeits-Faktor" pro Karte.
- **FSRS:** moderner Algorithmus, der aus der eigenen Lerngeschichte lernt. Es gibt eine Open-Source-Bibliothek (`ts-fsrs`).
- Dafür sammelt der `ReviewLog` schon ab Version 1 alle Daten.

## Antwortprüfung

Die Prüfung ist streng bei Bedeutung und Artikel, aber nachsichtig bei kleinen Tippfehlern. Grund: LRS soll nicht bestraft werden, echte Wissenslücken aber schon.

```ts
function checkAnswer(input: string, card: Card, word: Word, settings: Settings): {
  result: Result;
  expected: string;     // passende richtige Lösung
  diff: DiffPart[];     // für die farbige Anzeige
  hints: string[];      // z. B. "Akzent fehlt: á", "Artikel falsch"
}
```

### Schritte

1. **Normalisieren:** trim, Kleinschreibung, mehrere Leerzeichen zu einem, `¿ ¡ . , ! ?` entfernen.
2. **Mehrere Lösungen:** `german` an `;` trennen. Jede gültige Lösung zählt.
3. **Klammern optional:** `(sich) erinnern` akzeptiert "erinnern" und "sich erinnern".
4. **Exakt gleich** → `correct`.
5. **Nur Akzente anders** (Vergleich nach `normalize("NFD")` ohne Diakritika, ñ zählt dazu) → `almost`, Hinweis welcher Akzent fehlt.
6. **Tippfehler:** Levenshtein-Distanz ≤ `typoTolerance` bei Wörtern ab 5 Buchstaben → `almost`. Kürzere Wörter müssen exakt stimmen.
7. **Sonst** → `wrong`.

**Levenshtein-Distanz** = Anzahl der Buchstaben, die man ändern, einfügen oder löschen muss.

### Artikel (Richtung de-es, nur Nomen)

- Bei `requireArticle = true` muss der Artikel mitgetippt werden: "la mesa".
- Artikel fehlt → `wrong`, Hinweis "Artikel fehlt: la".
- Artikel falsch (el statt la) → `wrong`, Hinweis "Genus falsch". Das Genus ist echtes Wissen.
- Richtung es-de: deutscher Artikel ist egal.

### Unterschied-Anzeige

- Eingabe und Lösung untereinander, Buchstabe für Buchstabe.
- Richtig = grün, falsch/fehlend = rot und unterstrichen. Nie nur Farbe.

### Verben (Konjugationsmodus)

- Akzentfehler sind hier `wrong`, wenn sie die Form ändern: "habló" ≠ "hablo" (er sprach / ich spreche).
- Liste solcher Paare nicht nötig: im Konjugationsmodus gilt Akzent immer als Pflicht.

## Spanisch-spezifische Features

Spanisch braucht vier Extras: Akzent-Tasten, Artikel, Konjugation und Audio.

### Akzent-Leiste

- Buttons direkt über dem Eingabefeld: á é í ó ú ü ñ ¿ ¡
- Klick fügt das Zeichen an der Cursor-Position ein. Fokus bleibt im Feld.
- Am PC zusätzlich: Vokal tippen, dann `'` → wird zu á/é/í/ó/ú. `n~` → ñ. Einstellbar, Standard an.

### Artikel und Genus

- Nomen werden immer mit Artikel angezeigt: "la mesa".
- Optionale Farbe als Merkhilfe: el = blau, la = rot. Zusätzlich das Wort "m" / "f" klein daneben.
- Ausnahmen markierbar per Tag, z. B. "el agua", "la mano", "el problema".

### Konjugationsmodus

- Abfrage: "tener · yo · presente" → "tengo".
- **Regelmäßige Verben** (-ar, -er, -ir) im Presente erzeugt die App automatisch. Der Nutzer prüft und bestätigt.
- **Unregelmäßige Formen** gibt der Nutzer selbst ein. Keine automatische Erzeugung, weil sie Fehler machen kann.
- Start mit Presente. Weitere Zeiten nach Bedarf.

### Audio

- Web Speech API mit einer Stimme `es-ES`. Gibt es keine, Hinweis anzeigen.
- Geschwindigkeit einstellbar, Standard 0,85.
- Lautsprecher-Button beim Wort und beim Beispielsatz.

### Weitere Tags

- "false friend" (z. B. "embarazada" = schwanger, nicht peinlich). Diese Karten mit kleinem Warnsymbol zeigen.
- Tags für Lektion / Schulbuch-Kapitel, damit ich vor Tests gezielt filtern kann.

## LRS und Barrierefreiheit

Die Oberfläche zeigt pro Bildschirm nur eine Aufgabe und so wenig Text wie möglich. Lesen soll nie der anstrengende Teil sein.

| Bereich | Regel |
|---|---|
| Schriftgröße | Abfrage-Wort mindestens 32 px, Rest mindestens 20 px, einstellbar |
| Schriftart | Gut lesbare serifenlose Schrift, z. B. Atkinson Hyperlegible oder Lexend; keine Kursivschrift |
| Zeilen | Zeilenabstand 1,5; linksbündig; kein Blocksatz; Zeilen höchstens ca. 60 Zeichen |
| Text | Kurze Labels ("Prüfen", "Weiter"), keine langen Erklärtexte |
| Audio | Jedes spanische Wort und jeder Beispielsatz hat einen Lautsprecher-Button |
| Feedback | Immer Symbol + Farbe + Wort (✓ Richtig), nie nur Farbe |
| Kontrast | Mindestens WCAG AA; Dark Mode verfügbar |
| Bedienung | Buttons mindestens 44 × 44 px; alles per Tastatur bedienbar (`Enter` = Prüfen/Weiter) |
| Tippfehler | Toleranz wie in "Antwortprüfung"; Unterschied farbig zeigen statt nur "falsch" |
| Ruhe | Keine Animationen, die ablenken; kein Zeitdruck oder Countdown |

**Begriff: WCAG AA** ist ein Standard für gut lesbare Webseiten, z. B. genug Kontrast zwischen Schrift und Hintergrund.

## Wörter eingeben und importieren

Wörter kommen auf drei Wegen in die App: Formular, CSV-Import und JSON-Backup.

### Formular

- Felder: Spanisch, Deutsch, Wortart, Artikel (nur bei Nomen sichtbar), Beispielsatz ES/DE, Merkhilfe, Tags.
- Pflicht: nur Spanisch und Deutsch.
- Speichern erzeugt automatisch 2 Cards (es-de und de-es).
- Nach dem Speichern bleibt das Formular offen und leer, für das nächste Wort.
- Warnung bei Duplikat (gleiches Spanisch-Wort existiert schon).

### CSV-Import

**CSV** = einfache Tabellen-Datei, Werte durch Trennzeichen getrennt. Trennzeichen `;`, weil Kommas in Beispielsätzen vorkommen.

```
spanish;german;article;type;exampleEs;exampleDe;tags
mesa;Tisch;la;noun;La mesa es grande.;Der Tisch ist groß.;Lektion 3
tener;haben;;verb;Tengo un perro.;Ich habe einen Hund.;Lektion 3
```

- Vorschau vor dem Import mit Anzahl neu / Duplikat / fehlerhaft.
- Fehlerhafte Zeilen rot markieren und überspringen, nicht alles abbrechen.

### Wortliste

- Suche (findet auch ohne Akzente: "manana" findet "mañana").
- Filter nach Tag und Fach.
- Bearbeiten, Löschen, Karte pausieren (`suspended`).

### Backup

- Export: alle Words, Cards, ReviewLogs, Settings als eine JSON-Datei mit Datum im Namen.
- Import: Backup einspielen, vorher Warnung, dass aktuelle Daten ersetzt werden.
- Erinnerung, wenn das letzte Backup älter als 14 Tage ist.

## Startseite und Statistik

Die Startseite beantwortet nur eine Frage: Was lerne ich heute?

### Startseite

- Große Zahl: **"Heute fällig: 34"** und "Neu: 10".
- Ein großer Button **"Lernen"**.
- Kleine Links: Wörter, Hinzufügen, Statistik, Einstellungen.
- Nichts fällig → "Alles erledigt für heute" + Datum der nächsten fälligen Karte.

### Statistik

- Lern-Serie in Tagen (Streak).
- Karten pro Fach (Balkendiagramm Fach 1–6).
- Trefferquote der letzten 7 und 30 Tage.
- Top 10 der schwersten Wörter (meiste `lapses`).
- Vorschau: wie viele Karten in den nächsten 7 Tagen fällig werden.
- Tagesziel (z. B. alle fälligen Karten) mit Fortschrittsbalken.

## Bewusst nicht bauen

Diese Features wirken nützlich, schaden aber dem Lernen oder kosten zu viel Zeit.

- **Liste anschauen und "gelernt" markieren:** Das ist Wiederlesen, laut Dunlosky et al. wenig wirksam.
- **Multiple Choice als Standard:** Wiedererkennen ist leichter als selbst abrufen. Höchstens als Option für ganz neue Wörter.
- **Punkte und Belohnungen für Tempo:** verleiten zum schnellen Durchklicken.
- **Zeitlimit pro Karte:** erzeugt Stress, besonders mit LRS.
- **Login, Cloud, Mehrnutzer:** in Version 1 unnötig. Das Backup reicht.
- **KI-generierte Vokabellisten ohne Prüfung:** Fehler würden mitgelernt.

## Meilensteine

Sieben Meilensteine, jeder ergibt eine benutzbare App. Nach Meilenstein 3 kann ich schon richtig lernen.

1. **Grundgerüst:** Projekt-Setup, Datenmodell, IndexedDB, Formular "Wort hinzufügen", Wortliste.
2. **Lernen:** Lernsitzung mit Eintippen, Antwortprüfung, Leitner-Scheduler. Unit-Tests für beides.
3. **Spanisch + LRS:** Akzent-Leiste, Audio, Unterschied-Anzeige, LRS-Design, Einstellungen.
4. **Daten:** CSV-Import, JSON-Export/-Import, Backup-Erinnerung.
5. **Überblick:** Startseite mit Zahlen, Statistik, Tagesziel, PWA (offline, installierbar).
6. **Konjugation:** VerbForms, automatische regelmäßige Formen im Presente, eigener Abfragemodus.
7. **Profi:** Prüfungsmodus, danach Wechsel auf FSRS (`ts-fsrs`) als Option.

## Akzeptanzkriterien und Testfälle

Diese Fälle müssen als automatische Tests laufen. Ein Meilenstein ist erst fertig, wenn seine Tests grün sind.

| Eingabe / Situation | Erwartet |
|---|---|
| Karte "morgen" (de-es), Eingabe `manana` | `almost`, Hinweis "ñ fehlt" |
| Karte "Tisch" (de-es), Eingabe `mesa` | `wrong`, Hinweis "Artikel fehlt: la" |
| Karte "Tisch" (de-es), Eingabe `el mesa` | `wrong`, Hinweis "Genus falsch" |
| Karte "Tisch" (de-es), Eingabe `La Mesa` | `correct` (Großschreibung und Leerzeichen egal) |
| Karte "mesa" (es-de), Lösung `Tisch; Schreibtisch`, Eingabe `schreibtisch` | `correct` |
| Karte "(sich) erinnern", Eingabe `erinnern` | `correct` |
| Eingabe `entonzes` statt `entonces` | `almost` (1 Tippfehler, ≥ 5 Buchstaben) |
| Eingabe `sol` statt `sal` | `wrong` (kurzes Wort, keine Toleranz) |
| Konjugation hablar · él · indefinido, Eingabe `hablo` | `wrong` (Akzent ist Pflicht) |
| Card in Fach 2, Ergebnis `correct` | Fach 3, fällig in 4 Tagen |
| Card in Fach 5, Ergebnis `wrong` | Fach 1, `lapses + 1`, kommt in dieser Sitzung wieder |
| Neue Karte falsch beantwortet | kommt nach 3–5 Karten in derselben Sitzung wieder |
| Lernen um 1:30 Uhr nachts | zählt zum Vortag (`dayStartsAtHour = 4`) |
| Flugmodus an | App startet und Lernen funktioniert |
| Export, alles löschen, Import | Alle Daten identisch wiederhergestellt |
