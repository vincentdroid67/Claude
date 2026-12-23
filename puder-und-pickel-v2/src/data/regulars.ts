// Regular customers: they come back, their story goes on, and their skin remembers you.

import type { HairStyle } from '../render/hair';
import type { Earrings, Neckline } from '../render/face';
import type { BrowType } from './brows';
import type { Text } from '../i18n';

export interface Chapter {
  /** occasion id: decides what she orders */
  occasion: string;
  title: Text;
  /** what she says when she comes in */
  wish: Text;
  /** said instead when the last visit went badly (0 or 1 kiss) */
  wishBad?: Text;
}

export interface Regular {
  id: string;
  name: string;
  age: number;
  /** one short line for the album */
  about: Text;
  unlockDay: number;
  seed: number;
  look: {
    tone: number;
    hair: HairStyle;
    hairColor: string;
    brow: BrowType;
    browColor: string;
    top: string;
    neckline: Neckline;
    earrings: Earrings;
    eyeColor: string;
    freckles?: number;
  };
  /** skin at the first visit: 0 bad .. 1 great */
  skin: number;
  chapters: Chapter[];
  /** last line of the story: [went well, went badly] */
  ending: [Text, Text];
  /** quirks */
  likesGoo?: boolean;
  lovesGlitter?: boolean;
  problemSkin?: boolean;
}

export const REGULARS: Regular[] = [
  {
    id: 'lena',
    name: 'Lena',
    age: 24,
    about: 'Verliebt in Tim. Wird sie ihn heiraten?',
    unlockDay: 2,
    seed: 4711,
    look: { tone: 1, hair: 'wellen', hairColor: '#9A4320', brow: 'rund', browColor: '#6A3A22', top: '#7FA3C9', neckline: 'v', earrings: 'stecker', eyeColor: '#4C7246', freckles: 0.7 },
    skin: 0.6,
    chapters: [
      { occasion: 'date', title: 'Erstes Date mit Tim', wish: 'Heute treffe ich Tim. Zum ersten Mal! Bitte ganz natürlich.' },
      {
        occasion: 'bewerbung',
        title: 'Tims Eltern',
        wish: 'Das Date war toll! Heute lerne ich seine Eltern kennen. Hilfe!',
        wishBad: 'Das Date war komisch. Aber Tim will mich wiedersehen. Heute: seine Eltern!',
      },
      {
        occasion: 'hochzeit',
        title: 'Verlobungsfeier',
        wish: 'Er hat mich gefragt! Heute feiern wir Verlobung!',
        wishBad: 'Seine Mutter mag mich nicht. Aber Tim hat trotzdem gefragt!',
      },
      {
        occasion: 'braut',
        title: 'Die Hochzeit',
        wish: 'Heute ist es so weit. Ich heirate Tim!',
        wishBad: 'Ich bin so nervös. Heute heirate ich! Bitte mach es perfekt.',
      },
    ],
    ending: ['Danke für alles! Du kommst auf jedes Familienfoto.', 'Naja. Hauptsache, Tim sagt Ja.'],
  },
  {
    id: 'mai',
    name: 'Mai',
    age: 19,
    about: 'Geht auf die FOS. Schafft sie ihren Abschluss?',
    unlockDay: 3,
    seed: 1903,
    look: { tone: 2, hair: 'dutt', hairColor: '#1E1714', brow: 'gerade', browColor: '#2A1C16', top: '#9C2F3A', neckline: 'rund', earrings: 'creolen', eyeColor: '#3A2414' },
    skin: 0.45,
    chapters: [
      { occasion: 'klassenfoto', title: 'Das Referat', wish: 'Heute halte ich mein Referat. Die ganze Klasse schaut mich an!' },
      {
        occasion: 'bewerbung',
        title: 'Das Praktikum',
        wish: 'Das Referat lief super! Heute ist mein Gespräch für das Praktikum.',
        wishBad: 'Beim Referat hat einer gelacht. Heute will ich seriös aussehen.',
      },
      {
        occasion: 'abiball',
        title: 'Abschlussball',
        wish: 'Ich habe bestanden! Heute ist Abschlussball!',
        wishBad: 'Knapp bestanden! Egal, heute wird gefeiert.',
      },
    ],
    ending: ['Das war der schönste Abend der ganzen Schulzeit!', 'Na ja. Die Fotos lösche ich wohl.'],
  },
  {
    id: 'doris',
    name: 'Doris',
    age: 67,
    about: 'Oma mit rosa Haaren. Will berühmt werden im Internet.',
    unlockDay: 4,
    seed: 6767,
    look: { tone: 0, hair: 'pixie', hairColor: '#D46F98', brow: 'schmal', browColor: '#8A7468', top: '#C7922E', neckline: 'v', earrings: 'tropfen', eyeColor: '#4A77A6' },
    skin: 0.7,
    lovesGlitter: true,
    chapters: [
      { occasion: 'geburtstag', title: 'Erstes Foto fürs Internet', wish: 'Mein Enkel sagt, ich soll ins Internet. Mach mich hübsch für ein Foto!' },
      {
        occasion: 'shooting',
        title: 'Ein echtes Fotoshooting',
        wish: 'Mein Foto hat 500 Herzen! Heute kommt ein echter Fotograf.',
        wishBad: 'Nur 3 Herzen für mein Foto. Heute kommt ein Fotograf. Neuer Versuch!',
      },
      {
        occasion: 'festival',
        title: 'Oma auf Tour',
        wish: 'Ich habe jetzt 10.000 Fans! Heute filme ich auf einem Festival.',
        wishBad: 'Meine Fans wollen mich bunter sehen. Ab aufs Festival!',
      },
    ],
    ending: ['Meine Fans lieben dich! Ich zeige allen deinen Salon.', 'Hm. Ich nehme lieber einen Filter.'],
  },
  {
    id: 'zeynep',
    name: 'Zeynep',
    age: 33,
    about: 'Hat schwierige Haut. Mit dir wird sie besser.',
    unlockDay: 5,
    seed: 3333,
    look: { tone: 4, hair: 'kopftuch', hairColor: '#3D4F7A', brow: 'buschig', browColor: '#2A1C16', top: '#E8E2D6', neckline: 'rund', earrings: 'keine', eyeColor: '#5B3A21' },
    skin: 0.15,
    problemSkin: true,
    chapters: [
      { occasion: 'bewerbung', title: 'Das Vorstellungsgespräch', wish: 'Meine Haut ist so schlimm. Und heute ist mein Vorstellungsgespräch!' },
      {
        occasion: 'klassentreffen',
        title: 'Klassentreffen',
        wish: 'Ich habe den Job! Und meine Haut wird besser. Heute: Klassentreffen.',
        wishBad: 'Meine Haut ist schlimmer geworden. Und heute ist Klassentreffen.',
      },
      {
        occasion: 'gala',
        title: 'Firmengala',
        wish: 'Meine Chefin lädt mich zur Gala ein! Meine Haut ist fast gut.',
        wishBad: 'Heute ist die Gala von der Firma. Bitte deck alles ab!',
      },
    ],
    ending: ['Ich fühle mich endlich wohl in meiner Haut. Danke!', 'Ich gehe wohl doch mal zur Hautärztin.'],
  },
  {
    id: 'amara',
    name: 'Amara',
    age: 29,
    about: 'Singt für ihr Leben gern. Wird sie ein Star?',
    unlockDay: 6,
    seed: 2929,
    look: { tone: 7, hair: 'afro', hairColor: '#1E1714', brow: 'bogen', browColor: '#1A1210', top: '#C7922E', neckline: 'schulterfrei', earrings: 'creolen', eyeColor: '#3A2414' },
    skin: 0.6,
    chapters: [
      { occasion: 'karaoke', title: 'Erster Auftritt', wish: 'Heute singe ich zum ersten Mal vor Publikum. Ich zittere!' },
      {
        occasion: 'rock',
        title: 'Mit einer echten Band',
        wish: 'Alle haben geklatscht! Jetzt singe ich mit einer echten Band.',
        wishBad: 'Ich habe den Text vergessen. Aber die Band will mich trotzdem!',
      },
      {
        occasion: 'tv',
        title: 'Im Fernsehen',
        wish: 'Unser Lied läuft im Radio! Heute komme ich ins Fernsehen.',
        wishBad: 'Das Konzert war nicht so gut. Heute ist meine zweite Chance: Fernsehen!',
      },
      {
        occasion: 'gala',
        title: 'Preisverleihung',
        wish: 'Ich bin für einen Preis nominiert! Roter Teppich!',
        wishBad: 'Nominiert! Bitte, diesmal muss alles sitzen.',
      },
    ],
    ending: ['Ich habe gewonnen! Und ich danke dir auf der Bühne.', 'Kein Preis. Nächstes Jahr wieder!'],
  },
  {
    id: 'helga',
    name: 'Helga',
    age: 58,
    about: 'Liebt Horrorfilme. Je ekliger, desto besser.',
    unlockDay: 7,
    seed: 6660,
    look: { tone: 1, hair: 'bob', hairColor: '#1E1714', brow: 'eckig', browColor: '#2A1C16', top: '#1C1A1F', neckline: 'rollkragen', earrings: 'stecker', eyeColor: '#6F838F' },
    skin: 0.4,
    likesGoo: true,
    chapters: [
      { occasion: 'halloween', title: 'Gruselabend', wish: 'Ich liebe Horrorfilme! Und ich liebe es, wenn es spritzt.' },
      {
        occasion: 'rock',
        title: 'Horror-Konzert',
        wish: 'Mein Filmclub war begeistert! Heute gehe ich zum Horror-Rock-Konzert.',
        wishBad: 'Das war zu brav! Heute bitte dunkler. Horror-Rock-Konzert!',
      },
      {
        occasion: 'theater',
        title: 'Filmpremiere',
        wish: 'Ich spiele in einem Gruselfilm mit! Heute ist Premiere.',
        wishBad: 'Ich habe nur eine kleine Rolle im Gruselfilm. Trotzdem: Premiere!',
      },
    ],
    ending: ['Ihh, war das schön eklig hier. Bis bald!', 'Zu wenig Blut. Aber danke.'],
  },
];

export const regularById = (id: string): Regular | undefined => REGULARS.find((r) => r.id === id);
