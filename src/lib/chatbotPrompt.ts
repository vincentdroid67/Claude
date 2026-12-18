// Instructions for a chatbot (ChatGPT, Claude, ...) that turns photos of
// textbook vocabulary pages into a CSV file for this app.
// Keep in sync with csv.ts: a test parses the example below with parseCsv.

import { ARTICLES, CSV_HEADER, TYPES } from "./csv";

/** Example rows inside the prompt. They must import without errors. */
export const EXAMPLE_ROWS = [
  'mesa;"Tisch; Schreibtisch";la;noun;La mesa es grande.;Der Tisch ist groß.;Unidad 3',
  "estudiante;Student;;noun;;;Unidad 3",
  "amigo;Freund;el;noun;;;Unidad 3",
  "amiga;Freundin;la;noun;;;Unidad 3",
  "alto;groß;;adjective;;;Unidad 3",
  "ducharse;(sich) duschen;;verb;;;Unidad 3",
  "comprar;kaufen;;verb;;;Unidad 3",
];

export const CHATBOT_PROMPT = `Ich lerne Spanisch mit einer Vokabel-App. Ich schicke dir Fotos von Vokabelseiten aus meinem Schulbuch. Mach daraus eine CSV-Datei für die App.

FORMAT
- Erste Zeile genau so: ${CSV_HEADER}
- Trennzeichen ist das Semikolon ;
- Eine Zeile pro Wort. Leere Felder bleiben leer (;;).
- Enthält ein Feld ein ;, setz das ganze Feld in Anführungszeichen: "Tisch; Schreibtisch"

SPALTEN
- spanish: das spanische Wort, ohne Artikel. Beispiel: mesa
- german: die deutsche Bedeutung. Mehrere Bedeutungen mit "; " trennen und das Feld in Anführungszeichen setzen.
- article: nur bei Nomen. Erlaubt: ${ARTICLES.join(", ")}. Sonst leer.
- type: genau eins von: ${TYPES.join(", ")}
- exampleEs und exampleDe: Beispielsatz auf Spanisch und Deutsch, nur wenn er im Buch steht.
- tags: die Lektion als "Unidad N", z. B. Unidad 3.

REGELN
- Nomen, die mit el und la gehen (z. B. estudiante): article leer lassen.
- Männliche und weibliche Form als zwei Zeilen: amigo und amiga.
- Adjektive nur in der männlichen Form: alto.
- Spanische Verben ohne "algo". Also "comprar", nicht "comprar algo".
- Im Deutschen kein "etw.", "jdm." oder "jdn.". Also "kaufen", nicht "etw. kaufen".
- Reflexive Verben auf Deutsch so: (sich) duschen. Auf Spanisch: ducharse.
- Erfinde keine Beispielsätze. Steht keiner im Buch, bleiben exampleEs und exampleDe leer.
- Kein Wort doppelt.
- Kannst du ein Wort nicht sicher lesen (Spiegelung, unscharf, abgeschnitten)? Schreib es nicht in die CSV. Liste es nach der CSV unter "Unsicher:" auf.

AUSGABE
- Gib die CSV als Datei (vokabeln-unidad-N.csv) oder als einen Codeblock aus.
- Danach nur noch die Liste "Unsicher:", falls nötig.

BEISPIEL
${CSV_HEADER}
${EXAMPLE_ROWS.join("\n")}
`;
