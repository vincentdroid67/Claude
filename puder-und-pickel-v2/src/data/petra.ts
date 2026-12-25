// Botch-Petra across the street: what she does to faces, what her customers say, and what the newspaper writes about her.

import type { Text } from '../i18n';

/** Her neon sign. One letter goes out for every five points she loses. */
export const PETRA = 'PETRA';
export const LETTERS = PETRA.length;
/** How the glass tubes are bent, one letter in a box of 10 x 12. */
export const TUBES = ['M2 11V1h3.5a3 3 0 0 1 0 6H2', 'M8 1H2v10h6M2 6h5', 'M1 1h8M5 1v10', 'M2 11V1h3.5a3 3 0 0 1 0 6H2M5.5 7L8.5 11', 'M1 11L5 1l4 10M2.5 7.5h5'];
export const PER_LETTER = 5;
export const PETRA_POINTS = LETTERS * PER_LETTER;
/** The day her salon opens. */
export const PETRA_DAY = 4;
/** In the end the sign is yours. */
export const PETRA_SIGN = 'petra-schild';

/** What can go wrong in a face. Petra makes everybody orange. Whoever tries it at home takes flour for powder. */
export type BotchKind = 'orange' | 'brows' | 'lashes' | 'lips' | 'cheeks' | 'eyes' | 'mehl';

/** Petra's own mistakes, and what her customers say about them. */
export const BOTCHES: Record<Exclude<BotchKind, 'mehl'>, Text[]> = {
  orange: ['Petra sagt, das ist „sonnengeküsst“. Ich bin eine Karotte!', 'Ich wollte Sommerbräune. Jetzt bin ich orange!'],
  brows: ['Meine Brauen! Petra hat dabei telefoniert.', 'Eine Braue ist oben, eine unten. Ich sehe immer erstaunt aus!'],
  lashes: ['Ich kriege das linke Auge nicht mehr auf!', 'Da kleben zwei Spinnen. Petra sagt, das sind Wimpern.'],
  lips: ['Petra malt über den Rand. Weit über den Rand!', 'Alle fragen mich, ob es Spaghetti gab!'],
  cheeks: ['Ein Kind hat mich nach Luftballons gefragt!', 'Petra kann mit dem Rouge nicht aufhören. Hilfe!'],
  eyes: ['Blau bis zur Stirn! Petra sagt, das trägt man so.', 'Petra hat den ganzen Lidschatten genommen. Den GANZEN!'],
};

/** What people say who did it themselves. */
export const SELF_MADE: Text[] = [
  'Mein Puder war leer. Da habe ich Mehl genommen.',
  'Ich habe ein Schmink-Video nachgemacht. Ohne Ton.',
  'Ich habe mich im Bus geschminkt. Dann kam die Kurve.',
  'Im Dunkeln sah es noch gut aus!',
  'Mein kleiner Bruder wollte mich schminken. Ich habe Ja gesagt.',
];

export interface PetraPage {
  headline: Text;
  /** on the table: what happened. The first part is bold */
  lines: [Text, Text][];
}

/** The newspaper: she opens, one page for every letter that goes out, and what becomes of her. */
export const PETRA_PAGES: PetraPage[] = [
  {
    headline: 'Schminken für nur 5 €!',
    lines: [
      ['Das ist Pfusch-Petra.', 'Ihre Kundinnen kommen weinend zu dir.'],
      ['Wisch den Pfusch ab.', 'Dann schmink sie richtig.'],
      ['Jeder Kuss kostet Petra einen Punkt.', 'Nach 5 Punkten geht ein Buchstabe aus.'],
    ],
  },
  { headline: 'Petra weint: Das A ist aus!', lines: [['Auf dem Schild steht nur noch PETR.', 'Petra sagt: „Das ist Absicht!“']] },
  { headline: 'Verkauft Petra jetzt Hamster?', lines: [['Auf dem Schild steht nur noch PET.', '„Pet“ ist Englisch für Haustier. Jetzt wollen alle Hamster.']] },
  { headline: 'Petra schminkt jetzt für 1 €!', lines: [['Auf dem Schild steht nur noch PE.', 'Petra nimmt jetzt Filzstifte. Die sind billiger.']] },
  { headline: 'Bei Petra darf man parken!', lines: [['Auf dem Schild steht nur noch P.', 'Alle denken, das ist ein Parkplatz.']] },
  { headline: 'Petra macht zu!', lines: [['Das ganze Schild ist aus.', 'Der Salon gegenüber ist leer.'], ['Psst!', 'Bald klopft jemand an deine Tür.']] },
  { headline: 'Petra lernt jetzt bei dir!', lines: [['Sie schenkt dir ihr altes Schild.', 'Es hängt schon in deinem Salon.'], ['Pfusch gibt es trotzdem noch.', 'Manche schminken sich nämlich selbst.']] },
];
