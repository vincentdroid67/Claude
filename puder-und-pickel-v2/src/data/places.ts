// Where the salon can be besides at home. Everything that belongs to a place and is not drawn.

import type { StarInfo } from './stars';
import type { View } from '../render/window';
import type { StarShape } from './star-shapes';
import type { Text } from '../i18n';

export type AwayId = 'strand' | 'schloss';
export type PlaceId = 'salon' | AwayId;

export interface Place {
  id: AwayId;
  name: Text;
  /** on the postcard: what is there */
  text: Text;
  /** when the salon can travel there: with so many stars at home, or after the last contest at another place */
  opens: { stars: number } | { after: AwayId };
  /** what you have to do for that */
  need: Text;
  /** what the newspaper writes when you can go there */
  headline: Text;
  /** … and what is waiting for you, in one line */
  news: Text;
  /** wall, wall in the shade, and the room from top to bottom: the same four as a wall from the shop */
  colors: readonly [string, string, string, string];
  /** the top of the table, see `tableTop` */
  table: string;
  /** above the theme on the bill of a contest */
  bill: Text;
  /** the curtain behind the contests, and its fringe */
  curtain: readonly [cloth: string, fringe: string];
  /** what the stars look like here, and what they are called: one, many */
  star: StarShape;
  starName: readonly [Text, Text];
  /** the regulars you have not met yet, in the album: when a star is missing ({n}), and when not */
  meet: readonly [Text, Text];
  /** which monsters come at night */
  night: View;
  /** what every star brings */
  stars: readonly StarInfo[];
}

export const AWAY: readonly Place[] = [
  {
    id: 'strand',
    name: 'Strand',
    text: 'Sonne, Sand und Haut, die sich schält.',
    opens: { stars: 2 },
    need: 'Dafür brauchst du 2 Sterne.',
    headline: 'Der Strand ruft nach Hilfe!',
    news: 'Alle haben Sonnenbrand. Und Seeigel im Gesicht.',
    colors: ['#2C7A80', '#1E5A62', '#8FD3E0', '#EBD3A0'],
    table: 'tisch-strand',
    bill: 'Wettkampf am Strand',
    curtain: ['#D2553A', '#FFD98A'],
    star: 'seestern',
    starName: ['Seestern', 'Seesterne'],
    meet: ['Am Strand, ab Seestern {n}.', 'Am Strand, kommt bald.'],
    night: 'sommer',
    stars: [
      { headline: 'Muscheln wachsen jetzt im Gesicht!', title: 'Neuer Ekel: Seepocken', text: 'Kapitänin Karla bringt sie mit. Und Jule rettet Leben.' },
      { headline: 'Quallen-Alarm am Strand!', title: 'Neuer Ekel: Quallen', text: 'Sie kleben im Gesicht. Und Ondina riecht nach Fisch.' },
      { headline: 'Der beste Salon am ganzen Meer!', title: 'Das große Finale', text: 'Gewinn den letzten Wettkampf. Dann geht die Reise weiter.' },
    ],
  },
  {
    id: 'schloss',
    name: 'Spukschloss',
    text: 'Mumien, Spinnen und Gäste ohne Puls.',
    opens: { after: 'strand' },
    need: 'Gewinn erst alle Wettkämpfe am Strand.',
    headline: 'Spukschloss sucht mutigen Salon!',
    news: 'Die Gäste sind sehr alt. Und sehr eklig.',
    colors: ['#4B2F63', '#331D47', '#6A5582', '#3B2A52'],
    table: 'tisch-schloss',
    bill: 'Wettkampf im Schloss',
    curtain: ['#5A2A7E', '#E9B44C'],
    star: 'kuerbis',
    starName: ['Kürbis', 'Kürbisse'],
    meet: ['Im Spukschloss, ab Kürbis {n}.', 'Im Spukschloss, kommt bald.'],
    night: 'halloween',
    stars: [
      { headline: 'Hexen-Warzen auf dem Vormarsch!', title: 'Neuer Ekel: Hexen-Warzen', text: 'Hexe Hulda bringt sie mit. Und eine Mumie zieht aus.' },
      { headline: 'Gespenst niest die Gäste voll!', title: 'Neuer Ekel: Geister-Schleim', text: 'Er bewegt sich. Und da steckt noch was drin.' },
      { headline: 'Sogar Tote wollen in diesen Salon!', title: 'Das letzte Finale', text: 'Gewinn auch hier alle Pokale. Dann bist du die Königin der Nacht.' },
    ],
  },
];

export const placeById = (id: PlaceId): Place | undefined => AWAY.find((p) => p.id === id);
