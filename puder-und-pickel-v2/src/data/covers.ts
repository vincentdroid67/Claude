// What covers a face at the other places. It has to come off before the pimples.

import type { AwayId } from './places';
import type { CoverTool } from '../render/covers/cover';
import type { Text } from '../i18n';

export type CoverId = 'sonnenbrand' | 'stacheln' | 'seepocken' | 'qualle';

export interface CoverInfo {
  id: CoverId;
  place: AwayId;
  /** only comes when you have so many stars there */
  stars: number;
  /** what she orders */
  wish: Text;
  /** what is wrong with her face */
  trouble: Text;
  /** what comes first today */
  first: Text;
  /** money for taking it off */
  pay: number;
}

export const COVERS: readonly CoverInfo[] = [
  { id: 'sonnenbrand', place: 'strand', stars: 0, wish: 'Kein Sonnenbrand', trouble: 'schlimmen Sonnenbrand', first: 'der Sonnenbrand', pay: 14 },
  { id: 'stacheln', place: 'strand', stars: 0, wish: 'Seeigel-Stacheln raus', trouble: 'Seeigel-Stacheln im Gesicht', first: 'die Stacheln', pay: 14 },
  { id: 'seepocken', place: 'strand', stars: 1, wish: 'Seepocken abkratzen', trouble: 'Muscheln, die im Gesicht wachsen', first: 'die Seepocken', pay: 16 },
  { id: 'qualle', place: 'strand', stars: 2, wish: 'Qualle runter vom Gesicht', trouble: 'eine Qualle im Gesicht', first: 'die Qualle', pay: 18 },
];

export const coverById = (id: CoverId): CoverInfo => COVERS.find((c) => c.id === id)!;

/** What one tool needs to know to be told apart from the others. */
interface ToolTalk {
  name: Text;
  /** what to do with it */
  hint: Text;
  /** what is still to do, for the table. {n}: so many pieces */
  todo: Text;
  /** the same when nothing is left to count, but one big thing is still there */
  rest?: Text;
  /** when you want to go too early */
  halt: Text;
}

/** Everything that is said while it comes off. */
export interface CoverTalk {
  tools: Partial<Record<CoverTool, ToolTalk>>;
  /** the second tool in your hand while there is still something for the first one */
  early: Text;
  /** what the second tool has done so far. {n}: percent */
  progress: Text;
  begin: readonly Text[];
  out: readonly Text[];
  /** too fast, in the wrong direction, or it cracks */
  rip: readonly Text[];
  pop?: readonly Text[];
  /** all of it is held up to the mirror */
  shown: readonly Text[];
  /** under it, for the second tool. {n}: centimetres */
  sum?: Text;
  done: readonly Text[];
}

export const COVER_TALK: Record<CoverId, CoverTalk> = {
  sonnenbrand: {
    tools: {
      finger: { name: 'Abziehen', hint: 'Zieh die Haut langsam ab.', todo: 'Noch {n} {n|Stück|Stücke} Haut.', halt: 'Halt! Meine Haut hängt noch runter!' },
      gel: { name: 'Kühl-Gel', hint: 'Streich das Gel überall hin.', todo: 'Jetzt noch alles kühlen.', halt: 'Und das Gel? Mein Gesicht brennt!' },
    },
    early: 'Erst die Haut abziehen. Dann das Gel.',
    progress: 'Gekühlt: {n} %',
    begin: ['Ich habe nur kurz geschlafen. Fünf Stunden.', 'Nicht anfassen! … Na gut. Aber langsam.', 'Ich glühe! Auf mir kann man Eier braten.'],
    out: ['Das war mal mein Gesicht?!', 'Iiih, wie Folie!', 'Nicht aufhören! Das tut so gut!', 'Darf ich das behalten?'],
    rip: ['AUA! Langsamer!', 'Autsch! Abgerissen!'],
    pop: ['Platsch! Was war das?!', 'Iiih, da war Wasser drin!'],
    shown: ['Das sieht aus wie ICH!', 'Tschüss, altes Gesicht!'],
    sum: 'Zusammen {n} cm Haut!',
    done: ['Ahh! Endlich kühl.', 'Ich bin wie neu!'],
  },
  stacheln: {
    tools: {
      zange: { name: 'Pinzette', hint: 'Pack einen Stachel. Zieh ihn gerade raus.', todo: 'Noch {n} {n|Stachel|Stacheln}.', halt: 'Halt! Ich bin noch ein Igel!' },
      essig: { name: 'Essig', hint: 'Sprüh Essig auf die schwarzen Spitzen.', todo: 'Die Spitzen stecken noch drin.', halt: 'Und die schwarzen Spitzen? Die jucken!' },
    },
    early: 'Erst alle Stacheln raus. Dann der Essig.',
    progress: 'Aufgelöst: {n} %',
    begin: ['Ich habe den Seeigel geküsst. Er war so süß.', 'Er war schneller als ich.', 'Lach nicht! Das pikst!'],
    out: ['AU! … Oh. Besser!', 'Der war so lang wie mein Finger!', 'Noch einer! Schnell!', 'Plopp! Iiih!'],
    rip: ['AUA! Er ist abgebrochen!', 'Knack! Das war nicht gut.'],
    shown: ['Oh nein, da ist er wieder!', 'Hallo, kleiner Igel!'],
    done: ['Ich pikse nicht mehr!', 'Endlich kann ich wieder lachen!'],
  },
  seepocken: {
    tools: {
      spachtel: { name: 'Spachtel', hint: 'Kratz die Muscheln ab.', todo: 'Noch {n} {n|Muschel|Muscheln}.', halt: 'Halt! In meinem Gesicht wohnen noch Tiere!' },
      essig: { name: 'Essig', hint: 'Sprüh Essig auf die weißen Ringe.', todo: 'Die weißen Ringe kleben noch fest.', halt: 'Und die weißen Ringe? So gehe ich nicht!' },
    },
    early: 'Erst alle Muscheln abkratzen. Dann der Essig.',
    progress: 'Aufgelöst: {n} %',
    begin: ['Ich war nur kurz im Wasser. Drei Wochen.', 'Die sind aus Stein. Und sie winken mir!'],
    out: ['Da war ja ein Tier drin!', 'Iiih, es winkt!', 'Knack! Wieder eine weg.', 'Das hat in mir GEWOHNT?!'],
    rip: ['Das kratzt bis in die Zähne!'],
    shown: ['Oh! Eine Kette! Sie lebt noch.', 'Die ziehe ich heute Abend an!'],
    done: ['So glatt war ich noch nie!', 'Mein Schiff wird neidisch!'],
  },
  qualle: {
    tools: {
      finger: { name: 'Abziehen', hint: 'Zieh die Arme ab. Dann die Qualle.', todo: 'Noch {n} {n|Arm|Arme}.', rest: 'Und jetzt die ganze Qualle!', halt: 'Halt! Die Qualle sitzt noch auf mir!' },
      essig: { name: 'Essig', hint: 'Sprüh Essig auf die roten Streifen.', todo: 'Die roten Streifen brennen noch.', halt: 'Und die Streifen? Die brennen wie Feuer!' },
    },
    early: 'Erst die Qualle abziehen. Dann der Essig.',
    progress: 'Gelöscht: {n} %',
    begin: ['Hilfe! Ich sehe nur Glibber!', 'Sie umarmt mich. Seit heute früh!'],
    out: ['Plopp! Das kitzelt!', 'Iiih, der Arm bewegt sich noch!', 'Der klebt wie Kaugummi!'],
    rip: ['AUA! Das brennt!'],
    shown: ['Tschüss, du Wackelpudding!', 'Sie hat mich GEKÜSST!'],
    done: ['Endlich brennt nichts mehr!', 'Nie wieder ein Hut, der lebt!'],
  },
};
