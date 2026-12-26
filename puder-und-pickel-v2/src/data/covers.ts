// What covers a face at the other places. It has to come off before the pimples.

import type { AwayId } from './places';
import type { CoverTool } from '../render/covers/cover';
import type { Text } from '../i18n';

export type CoverId = 'sonnenbrand' | 'stacheln' | 'seepocken' | 'qualle' | 'mumie' | 'spinnen' | 'warzen' | 'schleim';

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
  { id: 'mumie', place: 'schloss', stars: 0, wish: 'Mumie auswickeln', trouble: 'alten Stoff um den Kopf', first: 'das Auswickeln', pay: 16 },
  { id: 'spinnen', place: 'schloss', stars: 0, wish: 'Spinnen raus aus dem Gesicht', trouble: 'Spinnen-Eier im Gesicht', first: 'die Spinnen', pay: 16 },
  { id: 'warzen', place: 'schloss', stars: 1, wish: 'Hexen-Warzen weg', trouble: 'dicke Hexen-Warzen', first: 'die Warzen', pay: 18 },
  { id: 'schleim', place: 'schloss', stars: 2, wish: 'Geister-Schleim weg', trouble: 'Geister-Schleim im Gesicht', first: 'der Schleim', pay: 20 },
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
  /** how far the tool is that works as long as you hold or rub it. {n}: percent */
  progress?: Text;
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
  mumie: {
    tools: {
      finger: { name: 'Abwickeln', hint: 'Zieh den Stoff hin und her.', todo: 'Noch {n} {n|Runde|Runden} Stoff.', halt: 'Halt! Ich bin noch halb Mumie!' },
      pinsel: { name: 'Pinsel', hint: 'Pinsel den alten Staub weg.', todo: 'Jetzt noch den Staub wegpinseln.', halt: 'Und der Staub? Ich muss gleich niesen!' },
    },
    early: 'Erst den Stoff ab. Dann der Pinsel.',
    progress: 'Abgestaubt: {n} %',
    begin: ['Ich habe nur kurz geschlafen. 300 Jahre.', 'Ist da jemand? Ich sehe nur Stoff!', 'Zieh nicht so wild! Das ist alles alt.'],
    out: ['Oh! Licht!', 'Das kitzelt in der Nase!', 'Huiii! Mir wird schwindlig!', 'Weiter! Ich kriege wieder Luft!'],
    rip: ['Ratsch! Das war mein bester Stoff!', 'Langsam! Der ist älter als du!'],
    pop: ['IIIH! Was krabbelt da?!', 'Der Käfer hat bei mir gewohnt!'],
    shown: ['Mein Gesicht! Auf einem Knäuel!', 'Das kommt ins Museum!'],
    done: ['Ahh! Frische Luft!', 'Ich fühle mich wieder jung. Wie tausend!'],
  },
  spinnen: {
    tools: {
      stab: { name: 'Stab', hint: 'Wickel das Netz im Kreis auf.', todo: 'Noch {n} {n|Netz|Netze}.', halt: 'Halt! Ich hänge noch im Netz!' },
      zange: { name: 'Pinzette', hint: 'Zieh die Eier ganz langsam raus.', todo: 'Noch {n} {n|Spinnen-Ei|Spinnen-Eier}.', halt: 'Und die Eier? Da schlüpft gleich was!' },
    },
    early: 'Erst die Netze aufwickeln. Dann die Eier.',
    begin: ['Ich habe nur kurz den Keller aufgeräumt.', 'Nicht bewegen! Sonst wachen sie auf.', 'Da krabbelt was. Sag, dass das nicht stimmt!'],
    out: ['Iiih! Weg damit! Weit weg!', 'Das klebt wie Zuckerwatte!', 'Uaah! Das kitzelt!', 'Wie viele sind das denn noch?!'],
    rip: ['Es ist GEPLATZT! Sie laufen los!', 'AAAH! Überall Baby-Spinnen!'],
    shown: ['Zuckerwatte! … Nein. Doch nicht.', 'Oh! Die Mama sitzt oben drauf!'],
    done: ['Keiner krabbelt mehr. Danke!', 'Ich gehe nie wieder in den Keller!'],
  },
  warzen: {
    tools: {
      eis: { name: 'Eis-Spray', hint: 'Sprüh, bis die Warzen blau sind.', todo: 'Noch {n} {n|Warze|Warzen} einfrieren.', halt: 'Halt! So küsst mich kein Frosch!' },
      hammer: { name: 'Hammer', hint: 'Klopf auf die blauen Warzen.', todo: 'Noch {n} {n|Warze|Warzen} zerklopfen.', halt: 'Und die Warzen? Die frieren auf mir!' },
    },
    early: 'Erst alle Warzen einfrieren. Dann klopfen.',
    progress: 'Gefroren: {n} %',
    begin: ['Ich habe einen Frosch geküsst. Den falschen.', 'Eine Hexe war sauer auf mich.', 'Eine davon schaut mich immer an!'],
    out: ['Klirr! Eine weniger!', 'Wie ein Eiswürfel!', 'Die hatte sogar Haare!', 'Weiter! Das macht Spaß!'],
    rip: ['AUA! Das war ICH, keine Warze!', 'Autsch! Daneben!'],
    pop: ['Brrr! Das ist KALT!', 'Meine Nase friert ein!'],
    shown: ['Die größte! In Eis! Wie schön!', 'Sie guckt mich IMMER noch an!'],
    done: ['Glatt wie ein Ei!', 'Jetzt küsst mich sogar der Prinz!'],
  },
  schleim: {
    tools: {
      sauger: { name: 'Sauger', hint: 'Halt den Sauger in den Schleim.', todo: 'Saug den ganzen Schleim ab.', halt: 'Halt! Der Schleim wohnt noch auf mir!' },
      finger: { name: 'Rausziehen', hint: 'Zieh langsam raus, was noch klebt.', todo: 'Da {n|klebt|kleben} noch {n} {n|Ding|Dinge}.', halt: 'Und der Rest? Da klebt noch was!' },
    },
    early: 'Erst den Schleim absaugen. Dann rausziehen.',
    progress: 'Abgesaugt: {n} %',
    begin: ['Ein Geist hat mich angeniest. Volle Ladung!', 'Er war nett. Aber er hatte Schnupfen.', 'Hilfe! Der Schleim singt!'],
    out: ['Plopp! Was war DAS?!', 'Wie kommt das in mein Gesicht?!', 'Das suche ich seit Tagen!', 'Iiih! Es zieht Fäden!'],
    rip: ['Klatsch! Voll ins Gesicht!', 'Flutsch! Wieder drin!'],
    shown: ['Oh! Da schwimmt ja ein Geist!', 'Er winkt! Tschüss, kleiner Geist!'],
    done: ['Nichts klebt mehr! Ich bin frei!', 'Gesundheit, lieber Geist!'],
  },
};
