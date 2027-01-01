# Spanisch-Vokabeltrainer – Spezifikation für Claude Code

Dec 17, 2026 · überarbeitet Dec 18, 2026 (FSRS, LRS-Abfrage, dunkles Design, Üben-Seite, Konjugation, Sync)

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

Zwei Prinzipien tragen die App: **Abrufen üben** und **verteilt wiederholen**. Jede Zeile unten verbindet eine Studie mit einer Regel für den Code. Alle 15 Studien mit Quellen stehen in [research.md](research.md).

| Studie | Ergebnis | Regel für die App |
|---|---|---|
| Dunlosky et al. 2013 | Von 10 Lernmethoden sind Selbst-Abfragen und verteiltes Lernen am besten. Nochmal Lesen und Markieren bringen wenig. | Die App fragt immer ab. Es gibt keinen Modus „Liste nur anschauen". |
| Karpicke & Roediger 2008 | 40 Studierende lernten Suaheli-Vokabeln. Wiederholtes Abrufen verbesserte das Behalten nach 1 Woche, wiederholtes Anschauen nicht. | Die Lösung erscheint erst **nach** der Antwort. Deutsch → Spanisch: Eintippen. Spanisch → Deutsch: im Kopf abrufen, dann umdrehen (LRS, siehe „Lernablauf“). |
| Cepeda et al. 2008 | Über 1.350 Personen. Der beste Abstand zwischen Wiederholungen wächst mit der Zeit bis zur Prüfung. | Abstände werden länger, je sicherer ein Wort sitzt. Später: Prüfungsmodus. |
| Nakata, Suzuki & He 2023 | Lange Abstände lohnen sich bei Vokabeln trotz anfänglicher Nachteile. Verteiltes Abfragen wirkt aber erst, wenn ein Wort schon einmal abrufbar ist. | Neue Wörter bleiben in der Sitzung, bis sie **2× richtig** beantwortet wurden. Erst dann starten die Abstände. |
| Pyc & Rawson 2009; Rawson & Dunlosky 2011 | Mehrmals richtig abrufen in der ersten Sitzung hilft dem Behalten. | Siehe Zeile darüber: 2× richtig statt 1×. |
| Ye, Su & Cao 2022; Su et al. 2023 | FSRS sagt Vergessen genauer voraus als feste Fächer. | Scheduler ist FSRS (`ts-fsrs`), nicht mehr Leitner. |
| Atkinson & Raugh 1975 | Schlüsselwort-Methode: Fremdwort über ein ähnlich klingendes Wort und ein Bild im Kopf merken. Spätere Ergebnisse sind gemischt. | Optionales Feld „Eselsbrücke“ pro Wort. Erscheint nach einer falschen Antwort. |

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
| Offline | vite-plugin-pwa | Installierbar auf Handy und Tablet. Updates laden von selbst (beim Start und wenn die App wieder nach vorne kommt). Die Seite lädt neu, aber nie mitten in einer Abfrage. |
| Scheduler | `ts-fsrs` 5.4.2 (fest gepinnt) | FSRS-Rechnung aus einer geprüften Bibliothek |
| Schrift | Atkinson Hyperlegible Next (variabel, lokal gebündelt) | Für Leseschwäche entworfen, offline verfügbar |
| Tests | Vitest + fake-indexeddb, Playwright für iPhone/iPad | Logik, Datenbank-Upgrades und Bildschirme |
| Backup und Sync | JSON-Datei, per AirDrop zwischen Geräten, Zusammenführen | Keine Daten verlieren, ohne Konto und Server |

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
  mnemonic?: string;      // Eselsbrücke, z. B. "caballo → Kabel"
  tags: string[];         // z. B. "Unidad 3", "false friend"
  createdAt: number;
  updatedAt?: number;     // letzte Änderung, fürs Zusammenführen von Backups
}

type Direction = "es-de" | "de-es";
type CardState = "new" | "learning" | "review" | "suspended";

interface Card {
  id: string;
  wordId: string;
  direction: Direction;
  state: CardState;
  box: number;            // Fach 0–6 nur zur Anzeige (0 = neu), aus dem Intervall berechnet
  due: number;            // Zeitstempel, wann fällig
  lastReviewed?: number;
  lapses: number;         // wie oft vergessen
  reps: number;           // Anzahl Abfragen gesamt
  stability?: number;     // FSRS: Tage, bis die Erinnerung auf 90 % fällt
  difficulty?: number;    // FSRS: 1 (leicht) bis 10 (schwer)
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
  studyMode: "type" | "flip"; // nur Deutsch → Spanisch, Standard "type"
  accentShortcuts: boolean;   // a' → á, n~ → ñ; Standard true
  genderColors: boolean;      // el blau, la rot; Standard true
  examSpacing: number;        // vor einem Test: Abstand = Anteil der Restzeit, Standard 0.2
  conjTenses: Tense[];        // diese Zeiten trägt die App bei jedem Verb ein, Standard ["presente"]
  syllableColors: boolean;    // spanische Wörter in farbigen Silben, Standard true
}
// Word.autoTenses?: Tense[]  – Zeiten, die bei diesem Verb erledigt sind (eingetragen oder im Editor gespeichert)
// VerbForm.auto?: boolean    – Form stammt von der App und wurde nicht von Hand geändert
// Keine neuen Indizes: keine neue Dexie-Version nötig.
```

`darkMode` ist weg: Die App ist nur noch dunkel (siehe „LRS und Barrierefreiheit“).

**Konjugation (seit Datenbank-Version 3):**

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

```ts
type ConjCard = Omit<Card, "direction">; // id = id der VerbForm
```

VerbForms bekommen eigene Cards (`conjCards`) mit demselben Scheduler. Antworten landen im selben `ReviewLog`.

**Prüfungstermine (seit Datenbank-Version 4):**

```ts
interface ExamDate {
  id: string;
  date: string;           // "YYYY-MM-DD"
  tags: string[];         // z. B. ["Unidad 3"]
}
```

### Datenbank-Versionen

Updates dürfen **nie** Lerndaten löschen. Jede Änderung am Speicher ist eine neue Dexie-Version mit Migration. Jede Migration hat einen Test.

| Version | Änderung | Migration |
|---|---|---|
| 1 | Start (Leitner) | – |
| 2 | FSRS | Gelernte Karten bekommen `stability` und `difficulty`. Dafür spielt die App die ReviewLogs der Karte durch FSRS ab. Ohne Logs: `stability` = letztes geplantes Intervall. `due`, `box`, `reps`, `lapses` bleiben gleich. Alte Backups werden beim Einspielen genauso umgerechnet. |
| 3 | Konjugation | Zwei neue, leere Tabellen `verbForms` und `conjCards`. Nichts anderes ändert sich. |
| 4 | Prüfungstermine | Eine neue, leere Tabelle `exams`. Nichts anderes ändert sich. |

## Lernablauf einer Sitzung

Eine Sitzung arbeitet erst die fälligen Wiederholungen ab, dann neue Wörter. Die Antwort kommt immer vom Nutzer, bevor die Lösung erscheint.

### Reihenfolge

1. Alle Cards mit `state = "review"` und `due <= jetzt` laden, maximal `maxReviewsPerDay`.
2. Dazu bis zu `newCardsPerDay` neue Cards (`state = "new"`).
3. Alles gemischt abfragen, nicht nach Lektion sortiert.
4. Beide Richtungen eines Wortes nicht direkt hintereinander zeigen. Mindestens 5 andere Karten dazwischen.

### Ablauf einer neuen Karte

1. **Vorschau (einmalig):** Spanisch mit Artikel, Deutsch, Beispielsatz, Eselsbrücke, Audio. Button „Weiter“.
2. Danach **Abfrage**, nach 3–5 anderen Karten.
3. Falsch → Lösung zeigen, Karte kommt in derselben Sitzung nach 3–5 Karten wieder.
4. Richtig → Karte kommt noch einmal nach 6–9 Karten. Erst nach **2× richtig** in der Sitzung ist sie fertig.
5. Jede Antwort, auch eine Wiederholung in derselben Sitzung, geht durch den Scheduler.

### Ablauf einer Abfrage

Die Richtung bestimmt, wie man antwortet (LRS):

| Richtung | Antwort | Grund |
|---|---|---|
| Spanisch → Deutsch | **Umdrehen**, kein Tippen | Deutsch schreiben ist mit LRS der anstrengende Teil, nicht das Erinnern. |
| Deutsch → Spanisch | **Eintippen** (einstellbar: Umdrehen) | Spanisch schreiben gehört zum Können: Akzente, Artikel, Rechtschreibung. |

**Eintippen:**

1. Bildschirm zeigt nur: Wort (groß), Wortart, Eingabefeld. Den deutschen Beispielsatz als Hilfe, wenn es einen gibt.
2. Nutzer tippt, `Enter` = prüfen.
3. Ergebnis: ✓ richtig, ≈ fast richtig, ✗ falsch. Immer Symbol **und** Farbe **und** Wort.
4. Lösung mit farbiger Unterschied-Anzeige, Beispielsatz, Audio. Nach ✗ zusätzlich die Eselsbrücke.
5. `Enter` oder Button „Weiter“ → nächste Karte.

**Umdrehen:**

1. Wort groß, Audio spielt automatisch, spanischer Beispielsatz als Hilfe.
2. Nutzer sucht die Antwort im Kopf (laut sagen hilft) und tippt „Umdrehen“.
3. Nutzer bewertet sich: „Nicht gewusst“ (Taste 1) oder „Gewusst“ (Taste 2).
4. „Gewusst“ → sofort weiter. „Nicht gewusst“ → Lösung, Beispielsatz, Eselsbrücke, dann „Weiter“.

### Beispielsätze

- Vor der Antwort: der Beispielsatz in der Sprache der Frage, als Hilfe. Er verrät die Lösung nicht.
- Nach der Antwort: beide Sätze, gut sichtbar mit Lautsprecher-Button.
- Die App erzeugt **nie** Beispielsätze von selbst. Sie kommen vom Nutzer (Formular oder CSV).

### Eselsbrücke

- Optionales Feld pro Wort (`mnemonic`).
- Erscheint in der Vorschau und nach einer **falschen** Antwort.
- Hat das Wort noch keine, kann man sie direkt dort eintragen.

### Ende der Sitzung

Kurze Übersicht: Anzahl Abfragen, Anteil gewusst, Wörter mit Fehlern zum Nochmal-Anschauen.

## Wiederholungs-Algorithmus

Seit Dec 18, 2026 nutzt die App **FSRS** statt Leitner. FSRS (Free Spaced Repetition Scheduler) schätzt für jede Karte, wie gut sie noch sitzt. Die Rechnung kommt aus `ts-fsrs` mit den Standard-Gewichten (FSRS-6). Grund: genauer als feste Fächer (siehe research.md). Der Scheduler bleibt eine austauschbare reine Funktion.

### Schnittstelle

```ts
interface Scheduler {
  schedule<T extends Omit<Card, "direction">>(card: T, result: Result, now: number, settings: Settings): T;
}
```

Wort-Karten und Konjugations-Karten nutzen denselben Scheduler.

### FSRS-Regeln

- **Ziel:** 90 % behalten (`DESIRED_RETENTION = 0.9`). Die Karte kommt wieder, wenn die Chance auf 90 % gefallen ist.
- **Höchstens 365 Tage** Abstand. Jedes Wort kommt mindestens einmal im Jahr.
- **correct** und **almost** zählen gleich („Good“). Tippfehler und fehlende Akzente sind mit LRS keine Gedächtnislücke. „Hard“ und „Easy“ gibt es nicht: weniger Knöpfe, weniger Entscheidungen.
- **wrong** bei einer neuen Karte → bleibt `learning`, kommt in dieser Sitzung wieder. Kein Lapse.
- **wrong** bei einer gelernten Karte → `lapses + 1` (nur wenn seit der letzten Abfrage ein Tag vergangen ist), kurzer Abstand, kommt in dieser Sitzung wieder.
- **Fach (box)** gibt es nur noch zur Anzeige: Fach 1 = Abstand unter 2 Tagen, 2 = ab 2, 3 = ab 4, 4 = ab 8, 5 = ab 16, 6 = ab 32 Tagen.

### Tage richtig rechnen

- Fälligkeit nach **Lerntagen** in lokaler Zeit, nicht nach exakten Stunden.
- Ein neuer Lerntag beginnt um `dayStartsAtHour` (Standard 4 Uhr). Wer um 1 Uhr nachts lernt, lernt noch "gestern".
- Kleiner Zufall (±10 %) auf Intervalle ab 8 Tagen. So kommen nicht alle Karten eines Tages gleichzeitig wieder.

### Statistik aus FSRS

- „Weißt du jetzt (geschätzt)“: mittlere Erinnerungs-Chance aller gelernten Karten.

### Prüfungstermin

Ich trage ein Datum und die Unidades ein (Üben → Prüfungstermin). Bis dahin plant die App so, dass jedes Wort davon mehrmals drankommt. Mehrere Termine gleichzeitig gehen.

- **Faustregel aus Cepeda et al. 2008:** Abstand ≈ 10–30 % der Zeit bis zum Test. Das ist eine Ableitung, keine exakte Zahl aus der Studie. Darum einstellbar: „Öfter“ 10 %, „Normal“ 20 % (Standard), „Seltener“ 30 % (`examSpacing`).
- **Rechnung** (`effectiveDue` in `src/lib/examPlan.ts`): Abstand = `examSpacing` × Tage von der letzten Abfrage bis zum Test, mindestens 1 Tag. Spätestens am **Tag vor dem Test**. Nie später als der normale FSRS-Termin.
- **Letzte Wiederholung am Tag vor dem Test.** Danach (und ab dem Testtag) gilt wieder der normale Plan.
- **Neue Wörter** des nächsten Tests kommen vor anderen neuen Wörtern dran.
- Reichen die Tage für die neuen Wörter nicht (`newCardsPerDay` × Tage bis zum Test), zeigt die Seite einen Hinweis mit Link zu den Einstellungen.
- **Nichts Gespeichertes ändert sich.** Der Termin verschiebt nur, wann eine Karte als fällig gilt (beim Planen des Tages). Termin löschen → alles wie vorher.
- Vorbei gegangene Termine löscht die App beim Öffnen der Seite.
- Gilt für Wort-Karten. Verbformen (Konjugieren) behalten ihren eigenen Plan.
- Pro Wort zählt nur der **nächste** Test mit einem seiner Tags.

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

Spanisch braucht vier Extras: Akzente, Artikel, Konjugation und Audio.

### Akzente tippen

- **Keine Akzent-Leiste** mehr (entfernt im Dezember 2026). Der Nutzer fand die Knopf-Reihe störend. Die iPhone-/iPad-Tastatur hat alle Akzente: Buchstaben lange drücken.
- Abkürzung bleibt: Vokal tippen, dann `'` → wird zu á/é/í/ó/ú. `n~` → ñ. Einstellbar, Standard an.

### Artikel und Genus

- Nomen werden immer mit Artikel angezeigt: "la mesa".
- Optionale Farbe als Merkhilfe: el = blau, la = rot. Zusätzlich das Wort "m" / "f" klein daneben.
- Ausnahmen markierbar per Tag, z. B. "el agua", "la mano", "el problema".

### Konjugationsmodus

- Abfrage: Verb „tener“, Person „yo“, Zeit „Presente“ → Eingabe „tengo“. Immer Eintippen, Akzent ist Pflicht.
- **Die App trägt die Formen selbst ein** (Entscheidung geändert am 25.12.2026 auf Wunsch des Nutzers: „Warum muss ICH die Konjugationen eintragen?“). Früher: nur regelmäßiges Presente auf Knopfdruck, unregelmäßige Formen von Hand.
  - `src/lib/conjugator.ts`: 5 Zeiten, regelmäßige Endungen, Rechtschreib-Regeln (busqué, conozco, cojo, sigo), Stammwechsel (pienso, duermo, pido, juego), etwa 100 unregelmäßige Verben und ihre Zusammensetzungen (mantener, proponer, deshacer), reflexive Verben (me ducho), Zusatzwörter (tener que → tengo que), gustar-Verben (me gusta, te gusta …).
  - Welche Zeiten: Einstellungen → Verbformen, Standard nur Presente.
  - Wann: beim Start der App, nach dem Speichern eines Wortes, nach CSV-Import und Backup.
  - Jede Zeit nur einmal pro Verb (`autoTenses`). Vorhandene Formen fasst die App nie an. Ein im Editor geleertes Feld bleibt leer. Ein Tippfehler im Verb („hablr“) gibt keine Formen; nach der Korrektur kommen sie.
  - Schreibweise korrigiert: Formen der App folgen, mit Lernstand. Von Hand geänderte Formen bleiben.
  - **Risiko:** Ein seltenes unregelmäßiges Verb, das in keiner Liste steht, wird regelmäßig gebildet und damit falsch. Darum bleibt der Editor: „Automatisch ausfüllen“ und jede Form änderbar.
- **Editor:** Üben → Konjugieren → Verb antippen. Zeit wählen, sechs Felder, „Speichern“. Leere Felder werden nicht abgefragt. Speichern zählt die Zeit als erledigt.
- `irregular` wird beim Speichern berechnet: nur im Presente bekannt (Form ≠ regelmäßige Form). Nach der Antwort steht dann „unregelmäßig“.
- Eine geänderte Form behält ihren Lernstand. Ein geleertes Feld löscht Form, Karte und Log.
- Sitzung: fällige Formen, Formen in `learning`, dazu höchstens 12 neue (Verb für Verb, yo bis ellos). Neue Formen: erst Vorschau, dann 2× richtig, wie bei Wörtern.
- **„Darum“ nach einer falschen Form** (`explainForm` in `src/lib/conjugator.ts`): ein kurzer Grund aus denselben Regeln, mit denen die App die Form bildet. Beispiele: „pensar: e wird zu ie. Nicht bei nosotros und vosotros.“, „Bei yo: c wird zu zc (conozco).“, „Regelmäßig. Stamm: habl. Endung: as.“ Wörter statt Pfeile und Plus-Zeichen (LRS); nur die Endung der gefragten Person, damit keine falsche Form nahegelegt wird; jeder Satz eine Zeile; spanische Teile mit `lang="es"`. Nur wenn die gespeicherte Form die der App ist (eine von Hand geänderte Form folgt vielleicht keiner Regel).

### Audio

- Web Speech API, kostenlos und ohne Server. Die App nimmt die natürlichste spanische Stimme des Geräts (`src/lib/voices.ts`): Spanien zuerst (wie im Buch), dann Premium > verbessert > einfach; Spaß-Stimmen (Eddy, Grandma …) zuletzt. Wunsch des Nutzers (31.12.2026): „Es hört sich halt echt Kacke an.“
- Einstellungen → Audio: Stimme wählen (gespeichert als `voiceURI`, gilt nur auf diesem Gerät; fehlt sie, nimmt die App wieder die beste). Ist nur eine einfache Stimme da: Anleitung, wie man in iOS eine Premium-Stimme lädt (kostenlos).
- **Echte Stimmen** (seit 01.01.2027, Wunsch des Nutzers: „für so viele Wörter wie möglich echte Stimmen“): Einzelne Wörter (höchstens zwei, ohne Artikel) spielt die App als Aufnahme von Muttersprachlern ab. Quelle: Lingua Libre auf Wikimedia Commons, Dateien „LL-Q1321 (spa)-Sprecher-wort.wav“, meist CC BY-SA 4.0. Kein Konto, keine Kosten. Regeln: `src/lib/recordings.ts`, Laden und Abspielen: `src/recordings.ts`.
  - Suche: erst direkt nach dem Wort bei bekannten Sprechern (eine Anfrage, bis 50 Dateinamen, ohne Suchmaschine), sonst die Wikimedia-Suche. Neu gefundene Sprecher merkt sich die App.
  - Abspielen wartet nie auf das Internet: Ist die Aufnahme auf dem Gerät, spielt sie sofort. Sonst spricht sofort die iPhone-Stimme (iPhone erlaubt Ton nur direkt nach dem Tippen), und die App holt die Aufnahme im Hintergrund: ab dem nächsten Mal echte Stimme. Der erste Tipp in der App schaltet Aufnahmen und iPhone-Stimme frei.
  - Jede Anfrage höchstens 15 s; „Stopp“ bricht auch die laufende ab. Eine Datei, die es nicht mehr gibt, wird vergessen und neu gesucht. Fehlerantworten von Wikimedia werden nie als „keine Aufnahme“ gespeichert. Passt eine Datei nicht mehr in den Speicher: Hinweis „Speicher voll“.
  - **Von selbst** (Wunsch des Nutzers: „Mach du alles für mich“): 2 s nach dem Start lädt die App die Aufnahmen aller Wörter und Verbformen im Hintergrund, eins nach dem anderen mit Pause. Neue Wörter kommen automatisch dazu. Überlastet oder nicht erreichbar: 30 s warten, 3 Versuche, dann wieder, sobald die App wieder sichtbar ist oder das Internet zurückkommt (oder „Nochmal versuchen“). Schon geprüfte und gespeicherte Wörter werden übersprungen; eine einzelne kaputte Datei wird übersprungen, die anderen laden weiter. Die Fundstellen liest die App einmal ein und behält sie im Speicher (sonst wird die Einstellungsseite bei vielen Wörtern träge).
  - Einstellungen → Echte Stimmen: zwei Zahlen „Echte Stimme“ und „iPhone-Stimme“ (Wörter und Verbformen), der Stand im Hintergrund, „Wer spricht?“.
  - Gespeichert: Fundstellen in `localStorage` („keine Aufnahme“ wird nach 30 Tagen neu geprüft), Tondateien im Cache Storage, also danach auch offline. Das sind keine Lerndaten (nicht im Backup, verloren = neu suchen).
  - An Wikimedia geht nur das spanische Wort. Abschaltbar.
  - „Wer spricht?“ in den Einstellungen: Wort, Sprecher, Lizenz, Link zur Datei (Pflicht der Lizenz).
  - Grenzen: keine Sätze; nicht jedes Wort hat eine Aufnahme; das Land des Sprechers kann variieren (Spanien, Lateinamerika); iPhone spielt Ton erst nach dem ersten Tippen (der erste Tipp schaltet ihn frei).
- Grenze: Die App kann nur Stimmen nutzen, die iOS dem Browser gibt. Siri-Stimmen gibt es dort nicht. Bessere Stimmen aus dem Internet (KI-Stimmen) brauchen Konto oder kosten Geld: erst fragen.
- Geschwindigkeit einstellbar, Standard 0,85.
- Lautsprecher-Button beim Wort und beim Beispielsatz.

### Weitere Tags

- "false friend" (z. B. "embarazada" = schwanger, nicht peinlich). Diese Karten mit kleinem Warnsymbol zeigen.
- Tags für die Lektion: „Unidad N“. Unidades stehen in Listen immer zuerst, nach Nummer sortiert.

## LRS und Barrierefreiheit

Die Oberfläche zeigt pro Bildschirm nur eine Aufgabe und so wenig Text wie möglich. Lesen soll nie der anstrengende Teil sein.

| Bereich | Regel |
|---|---|
| Schriftgröße | Abfrage-Wort mindestens 32 px, Rest mindestens 20 px, einstellbar |
| Schriftart | Atkinson Hyperlegible Next; keine Kursivschrift |
| Zeilen | Zeilenabstand 1,5; linksbündig; kein Blocksatz; Zeilen höchstens ca. 60 Zeichen |
| Text | Kurze Labels ("Prüfen", "Weiter"), keine langen Erklärtexte |
| Audio | Jedes spanische Wort und jeder Beispielsatz hat einen Lautsprecher-Button |
| Feedback | Immer Symbol + Farbe + Wort (✓ Richtig), nie nur Farbe |
| Kontrast | Mindestens WCAG AA für jede Textfarbe (geprüft). Nur dunkles Design „Jacaranda bei Nacht“: weniger Blendung, ruhiger |
| Bedienung | Buttons mindestens 44 × 44 px; alles per Tastatur bedienbar (`Enter` = Prüfen/Weiter) |
| Tippfehler | Toleranz wie in "Antwortprüfung"; Unterschied farbig zeigen statt nur "falsch" |
| Ruhe | Keine Animationen, die ablenken; kein Zeitdruck oder Countdown |
| Schreiben | Spanisch → Deutsch ohne Tippen (Umdrehen). Hör-Modus ganz ohne Schreiben |
| Navigation | Leiste unten: Start, Üben, Wörter, Statistik. Beim Abfragen ausgeblendet: ein Bildschirm, eine Aufgabe |
| Silben farbig | Spanische Wörter in Silben, abwechselnd zwei Farben: weiß/lila, bei el/la-Wörtern Geschlechter-Farbe/weiß (`src/lib/syllables.ts`). Abschaltbar. Ehrlich: Nutzen für LRS ist nicht sicher belegt |
| Doppeltipp | 400 ms nach einem Knopfwechsel zählt kein Tipp. So speichert ein Doppeltipp keine Antwort, die nicht gegeben wurde |

**Begriff: WCAG AA** ist ein Standard für gut lesbare Webseiten, z. B. genug Kontrast zwischen Schrift und Hintergrund.

## Wörter eingeben und importieren

Wörter kommen auf drei Wegen in die App: Formular, CSV-Import und JSON-Backup.

### Formular

- Felder: Spanisch, Deutsch, Wortart, Artikel (nur bei Nomen sichtbar), Beispielsatz ES/DE, Eselsbrücke, Tags.
- Pflicht: nur Spanisch und Deutsch.
- Speichern erzeugt automatisch 2 Cards (es-de und de-es).
- Nach dem Speichern bleibt das Formular offen und leer, für das nächste Wort.
- Warnung bei Duplikat (gleiches Spanisch-Wort existiert schon).

### CSV-Import

**CSV** = einfache Tabellen-Datei, Werte durch Trennzeichen getrennt. Trennzeichen `;`, weil Kommas in Beispielsätzen vorkommen.

```
spanish;german;article;type;exampleEs;exampleDe;tags
mesa;"Tisch; Schreibtisch";la;noun;La mesa es grande.;Der Tisch ist groß.;Unidad 3
tener;haben;;verb;Tengo un perro.;Ich habe einen Hund.;Unidad 3
```

- Kopfzeile steht einmal im Code (`CSV_HEADER` in `src/lib/csv.ts`).
- Datei wählen oder Text einfügen, dann „Vorschau“.
- Man darf die ganze Chatbot-Antwort einfügen: Zeilen ohne `;` (Text, ```-Zeilen, die Liste „Unsicher“) und die Kopfzeile überspringt die App, egal wo sie stehen.
- Vorschau vor dem Import mit Anzahl neu / ergänzt / doppelt / fehlerhaft.
- **Ergänzen** (seit 31.12.2026): Ein Wort, das es schon gibt, bekommt aus der Liste seinen fehlenden Beispielsatz („+ ergänzt“). Nur leere Felder, nie überschreiben. Die deutsche Hälfte kommt nur zum selben spanischen Satz (und umgekehrt), damit das Paar zusammenpasst. Nur dasselbe Wort: gleicher Artikel und mindestens eine gemeinsame deutsche Bedeutung („el capital“ = Kapital bekommt nicht den Satz von „la capital“ = Hauptstadt). Passt es zu mehreren Wörtern: nichts. Alles in einer Transaktion (`importCsv`), die Regel wird beim Speichern noch einmal geprüft. Der Zeitstempel „bearbeitet“ bleibt, damit ein ergänzter Satz beim Abgleich keine Änderung vom anderen Gerät verdrängt. Grund: Lückensätze brauchen Beispielsätze.
- Fehlerhafte Zeilen rot markieren und überspringen, nicht alles abbrechen.

### Vokabeln vom Foto (über einen Chatbot)

Die App liest keine Fotos. Ich schicke Fotos der Buchseiten an einen Chatbot und importiere die fertige CSV.

- Button **„Anleitung für Chatbot kopieren“** auf der Seite „Backup und Import“, direkt beim CSV-Import.
- Kopiert über die Clipboard API. Fallback für ältere iOS-Safari: verstecktes Textfeld + `execCommand("copy")`. Klappt beides nicht, erscheint der Text zum Markieren.
- Danach steht auf dem Button „Kopiert“.
- Der Text steht an einer Stelle: `src/lib/chatbotPrompt.ts`. Kopfzeile, Artikel und Wortarten kommen direkt aus `csv.ts`.
- Regeln im Text: Kopfzeile und `;`; Felder mit `;` in Anführungszeichen; Spanisch ohne Artikel, Artikel in eigener Spalte; Nomen mit el und la (estudiante) ohne Artikel; männlich und weiblich als zwei Zeilen (amigo / amiga); Adjektive nur männlich; kein „algo“ bei Verben; kein „etw./jdm./jdn.“ im Deutschen; reflexiv als „(sich) duschen“; mehrere Bedeutungen mit „; “; Tag „Unidad N“; keine erfundenen Beispielsätze; keine Duplikate; unsichere Wörter (Spiegelung, unscharf) nicht in die CSV, sondern als Liste am Ende; Ausgabe als Datei oder Codeblock.
- Test: Die Kopfzeile im Text ist die, die `parseCsv` erwartet. Das Beispiel im Text importiert ohne Fehler.

### Wortliste

- Suche (findet auch ohne Akzente: "manana" findet "mañana").
- Filter nach Tag und Fach.
- Bearbeiten, Löschen, Wort pausieren (`suspended`). Pausieren gilt für beide Karten und alle Verbformen. Pausierte Wörter kommen auch in Prüfung, Hören und Fehler-Liste nicht vor.

### Backup

- Export: alle Words, Cards, ReviewLogs, Settings, VerbForms, ConjCards, Prüfungstermine als eine JSON-Datei mit Datum im Namen. Auf iPhone/iPad öffnet sich das Teilen-Menü (AirDrop, „In Dateien sichern“).
- Import: Datei wählen, dann **„Zusammenführen“** oder **„Alles ersetzen“** (mit Warnung).
- Alte Backups (ohne FSRS-Daten, ohne Konjugation) lassen sich weiter einspielen.
- Erinnerung, wenn das letzte Backup älter als 14 Tage ist.
- **Speicher-Warnung** (`backupAdvice` in `src/lib/backupAdvice.ts`): schützt der Browser die Daten nicht (`navigator.storage.persisted()` = false), kann iOS sie bei wenig Speicher löschen. Dann schon nach 7 Tagen ohne Backup ein roter Hinweis „Daten nicht geschützt“ auf der Startseite. Einstellungen zeigen „✗ nicht geschützt“. Weiß der Browser es nicht: nur die normale Erinnerung. Die Startseite wartet auf die Antwort der Anfrage beim Start und prüft neu, wenn die App wieder offen ist.

### Sync iPhone ↔ iPad

Geprüft (Dec 18, 2026): Automatischer Sync braucht immer ein Konto, einen Server oder Geld.

| Weg | Haken |
|---|---|
| iCloud für Web-Apps (CloudKit JS) | Apple-Entwicklerkonto (kostet jährlich), Anmeldung mit Apple-ID |
| Google Drive / Dropbox | Konto und App-Anmeldung |
| Direkt Gerät zu Gerät (WebRTC) | braucht einen Vermittlungs-Server, beide Geräte gleichzeitig offen |
| Eigener Server / Firebase / Supabase | Konto, Server, ggf. Kosten |

Darum (bis ich etwas anderes entscheide): Backup-Datei per AirDrop und **Zusammenführen**. Kein Konto, kein Server, keine Kosten.

1. iPhone: „Backup speichern“ → AirDrop an das iPad.
2. iPad: „Backup einspielen“ → „Zusammenführen“.
3. Auch auf dem iPad gelernt? Dasselbe umgekehrt.

Regeln beim Zusammenführen (`mergeBackups` in `src/lib/merge.ts`):

- Beispielsätze: Ein leerer Beispielsatz wird beim Zusammenführen vom anderen Gerät gefüllt (nie überschrieben).
- Wörter von beiden Geräten. Gleiche id → die neuere Änderung (`updatedAt`) gewinnt.
- Gleiches Wort auf beiden Geräten neu angelegt (gleiches Spanisch, andere id), z. B. dieselbe Liste auf iPhone und iPad importiert → nur einmal, unter der lokalen id. Karten, Verbformen und Logs vom anderen Gerät ziehen zum lokalen Wort um. So geht kein Lernstand verloren.
- Karten: die zuletzt abgefragte gewinnt (`lastReviewed`). Logs: alle.
- Verbformen: gleiche Verb + Zeit + Person nur einmal (lokaler Text). Beim Lernstand gewinnt die zuletzt abgefragte Karte.
- Prüfungstermine: von beiden Geräten.
- Einstellungen bleiben, wie sie auf dem Gerät sind.
- Grenze: Ein Wort, das nur auf einem Gerät gelöscht wurde, kommt zurück.

## Startseite und Statistik

Die Startseite beantwortet nur eine Frage: Was lerne ich heute?

### Startseite

- Große Zahl: fällige Karten, darunter „und N neue Wörter“.
- Ein großer Button **"Lernen"**. Darunter „Heute geschafft“ mit Fortschrittsbalken.
- Steht ein Test an: Hinweis „Test in N Tagen“ mit den Unidades.
- Unter „Lernen“: Knopf **„Verbformen üben (N)“** (fällige Formen + höchstens 12 neue). Startet direkt die Verb-Runde.
- Leiste unten: Start, Üben, Wörter, Statistik. Einstellungen über das Symbol oben rechts.
- Nichts fällig → "Alles erledigt" + Datum der nächsten fälligen Karte + großer Knopf **„Frei üben“**.

### Statistik

- Lern-Serie in Tagen (Streak).
- Anzahl Wörter und „weißt du jetzt (geschätzt)“ aus FSRS.
- Trefferquote der letzten 7 und 30 Tage.
- Karten pro Fach (Fach 1–6).
- Top 10 der schwersten Wörter (meiste `lapses`).
- **Verbformen** (wenn es welche gibt): gelernt von allen, „weißt du jetzt (geschätzt)“, die 5 schwersten Formen.
- Vorschau: wie viele Karten in den nächsten 7 Tagen fällig werden.

## Üben

Eigener Tab neben dem normalen Lernplan. Vier Modi:

| Modus | Was | Zählt für den Lernplan? |
|---|---|---|
| **Prüfungstermin** | Datum und Unidades eintragen. Siehe „Prüfungstermin“. | **Ja**, die Wörter kommen öfter dran. |
| **Prüfung üben** | Eine oder mehrere Unidades (Tag „Unidad N“) wählen, Richtung wählen (es→de, de→es, beide). Alle Wörter dieser Tags, egal ob fällig. Am Ende: Prozent und Liste der falschen Wörter, „Falsche nochmal üben“. | **Nein.** Karten und Logs bleiben unverändert. |
| **Lückensätze** | Der eigene Beispielsatz mit Lücke: „La ___ es grande.“ → „mesa“. Das Wort wird auch als Mehrzahl, anderes Geschlecht oder Verbform gefunden („Tengo“, „he hablado“). Unidad wählen oder alle, 20 pro Runde. Fehlender Akzent oder kleiner Tippfehler = fast richtig. Danach ganzer Satz + Übersetzung. | **Nein**, wie „Prüfung üben“. |
| **Frei üben** | Zufällige Fragen aus allem, was gespeichert ist, auch Gelerntes: Wörter, Verbformen oder beides (dann etwa halb und halb). Unidad wählen oder alle. 20 pro Runde, „Noch eine Runde“. Nie dasselbe Wort zweimal hintereinander. Wunsch des Nutzers (25.12.2026): nach den Tageswörtern weiterlernen. | **Nein.** Nichts wird gespeichert, auch nicht die Statistik. |
| **Hören** | Die App spricht das spanische Wort (es-ES). Bedeutung aus 4 antippen. Kein Lesen, kein Schreiben. Höchstens 20 pro Runde. Ohne spanische Stimme steht das Wort zusätzlich da. | **Nein.** Wiedererkennen ist leichter als Abrufen, der Plan würde zu optimistisch. |
| **Fehler-Liste** | Wörter mit mindestens 2 falschen Antworten (beide Richtungen zusammen). Nach 3× richtig hintereinander fliegen sie raus. „Alle üben“. Seit 31.12.2026 auch **Verbformen** nach derselben Regel, mit eigenem Knopf (Runde nur mit diesen Formen). | **Ja.** Wie normales Lernen. |
| **Konjugieren** | Siehe „Konjugationsmodus“. | **Ja**, mit eigenen Karten. |

## Bewusst nicht bauen

Diese Features wirken nützlich, schaden aber dem Lernen oder kosten zu viel Zeit.

- **Liste anschauen und "gelernt" markieren:** Das ist Wiederlesen, laut Dunlosky et al. wenig wirksam.
- **Multiple Choice als Standard:** Wiedererkennen ist leichter als selbst abrufen. Nur im Hör-Modus und nur zum Üben (zählt nicht für den Lernplan).
- **Punkte und Belohnungen für Tempo:** verleiten zum schnellen Durchklicken.
- **Zeitlimit pro Karte:** erzeugt Stress, besonders mit LRS.
- **Login, Cloud, Mehrnutzer:** unnötig. Sync über Backup-Zusammenführen (siehe „Sync“). Vor Konto, Server oder Kosten: erst fragen.
- **KI-generierte Vokabellisten ohne Prüfung:** Fehler würden mitgelernt. Die Chatbot-CSV geht immer durch die Import-Vorschau.
- **Automatische Beispielsätze:** Die App erzeugt keine Sätze ohne Nachfrage.
- **Tägliche Erinnerung (Push):** bewusst gestrichen (Dec 18, 2026).
- **Foto → Vokabeln in der App:** bewusst gestrichen (Dec 18, 2026). Weg über Chatbot + CSV-Import (siehe „Vokabeln vom Foto“).

## Meilensteine

Sieben Meilensteine, jeder ergibt eine benutzbare App. Stand Dec 18, 2026: **alle erledigt**, auch die Planung bis zum Prüfungsdatum.

1. ✓ **Grundgerüst:** Projekt-Setup, Datenmodell, IndexedDB, Formular "Wort hinzufügen", Wortliste.
2. ✓ **Lernen:** Lernsitzung, Antwortprüfung, Scheduler. Unit-Tests für beides.
3. ✓ **Spanisch + LRS:** Akzente, Audio, Unterschied-Anzeige, LRS-Design, Einstellungen.
4. ✓ **Daten:** CSV-Import, JSON-Export/-Import, Backup-Erinnerung.
5. ✓ **Überblick:** Startseite mit Zahlen, Statistik, Tagesziel, PWA (offline, installierbar).
6. ✓ **Konjugation:** VerbForms, regelmäßige Formen im Presente auf Knopfdruck, eigener Abfragemodus.
7. ✓ **Profi:** Prüfungstermin mit Planung, Prüfung üben pro Unidad, FSRS (`ts-fsrs`) als Standard statt Option, Hören, Fehler-Liste, Sync per Zusammenführen.
8. ✓ **Dezember 2026:** Verbformen automatisch (auch unregelmäßig), „Verbformen üben“ auf der Startseite, Lückensätze, Silben farbig, Bildschirm-Tests (jsdom) und `npm run e2e` (Playwright, iPhone + iPad).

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
| Neue Karte, Ergebnis `correct` | `review`, bekommt `stability`/`difficulty`, fällig in ≥ 1 Tag |
| Neue Karte, Ergebnis `almost` | wie `correct` |
| Gelernte Karte, `correct` an einem späteren Tag | Abstand wächst |
| Gelernte Karte, `wrong` | `lapses + 1`, viel kürzerer Abstand, kommt in dieser Sitzung wieder |
| Zweites `wrong` am selben Tag | kein zweiter Lapse |
| Sehr stabile Karte | nie mehr als 365 Tage Abstand |
| Neue Karte falsch beantwortet | kommt nach 3–5 Karten in derselben Sitzung wieder |
| Neue Karte richtig | kommt nach 6–9 Karten noch einmal (2× richtig) |
| Beide Richtungen eines Wortes | mindestens 5 Karten Abstand |
| Spanisch → Deutsch | immer Umdrehen; Deutsch → Spanisch nach Einstellung |
| Lernen um 1:30 Uhr nachts | zählt zum Vortag (`dayStartsAtHour = 4`) |
| Datenbank Version 1 → 3 | alle Wörter, Karten, Logs, Einstellungen bleiben; gelernte Karten bekommen FSRS-Daten; `due` und Fach unverändert |
| Datenbank Version 2 → 4 | alles bleibt, leere Tabellen für Konjugation und Prüfungstermine |
| Datenbank Version 3 → 4 | Verbformen und ihre Karten bleiben |
| Prüfungstermin in 30 Tagen, letzte Abfrage heute | nächste Abfrage in 6 Tagen (20 %), bei „Öfter“ in 3 |
| Prüfungstermin, normaler Termin wäre früher | normaler Termin bleibt |
| Tag vor dem Test | jede Karte des Tests ist fällig; nach dieser Abfrage wieder normaler Plan |
| Neue Wörter, ein Test steht an | Wörter des Tests zuerst |
| Ohne Prüfungstermin | Plan genau wie vorher |
| Altes Backup einspielen | wird wie die Datenbank umgerechnet |
| Prüfung | jedes Wort einmal (bei „beide“: zweimal, ≥ 5 Karten Abstand); Karten unverändert |
| Hören | 4 verschiedene Bedeutungen, die richtige dabei, gleiche Wortart bevorzugt |
| Fehler-Liste | ab 2× falsch; nach 3× richtig hintereinander raus; pausierte Wörter nicht |
| Wort pausieren | auch seine Verbformen; Fortsetzen bringt den Lernstand zurück |
| `regularPresente("hablar")` | hablo, hablas, habla, hablamos, habláis, hablan |
| `regularPresente("ducharse")` | me ducho … se duchan |
| `regularPresente("tener que")` | `null` (keine einfache Grundform) |
| Verbform geleert | Form, Karte und Log gelöscht; andere Formen behalten ihren Lernstand |
| `conjugate("tener", "presente")` | tengo, tienes, tiene, tenemos, tenéis, tienen (alle Zeiten: `tests/conjugator.test.ts`) |
| Neues Verb gespeichert | Formen der gewählten Zeiten kommen dazu, einmal; pausiertes Wort → pausierte Karten |
| Verb mit Tippfehler, dann korrigiert | erst keine Formen, nach der Korrektur alle |
| Abgleich: Form von Hand vs. Form der App | die von Hand gewinnt; beide von der App: neuere Schreibweise des Verbs |
| Lückensatz „Tengo dos hermanos.“ (tener) | „___ dos hermanos.“, Lösung „Tengo“; „estar“ trifft nicht „Esta“ |
| `syllables("ventana")` | ven · ta · na (36 Wörter: `tests/syllables.test.ts`) |
| Doppeltipp auf „Umdrehen“ | nur umgedreht, keine Antwort gespeichert (`tests/ui/quiz.test.tsx`, `npm run e2e`) |
| Verbform 2× falsch | steht in der Fehler-Liste; nach 3× richtig hintereinander weg; pausierte nicht |
| Liste mit Beispielsatz für ein vorhandenes Wort ohne Satz | „+ ergänzt“, Satz wird gespeichert; vorhandener Satz bleibt unverändert |
| Frei üben, eine Runde | gelernte und neue Wörter, Verbformen; pausierte nicht; nie zweimal dasselbe Wort hintereinander; Karten, Logs und Statistik unverändert |
| Wort löschen | auch seine Verbformen, Konjugations-Karten und Logs weg |
| Zusammenführen | neuere Änderung gewinnt; zuletzt abgefragte Karte gewinnt; gleiches Wort nur einmal; Einstellungen lokal; mit sich selbst = unverändert |
| Chatbot-Anleitung | enthält genau `CSV_HEADER`; ihr Beispiel importiert ohne Fehler |
| Ganze Chatbot-Antwort eingefügt (Text, ```, Kopfzeile, „Unsicher:“) | nur die Wortzeilen zählen, keine Fehler |
| Flugmodus an | App startet und Lernen funktioniert |
| Export, alles löschen, Import | Alle Daten identisch wiederhergestellt (auch Verbformen) |

Zusätzlich vor jedem Push: Playwright-Durchlauf auf iPhone- und iPad-Größe durch alle Bildschirme (keine Konsolenfehler, kein seitliches Scrollen).
