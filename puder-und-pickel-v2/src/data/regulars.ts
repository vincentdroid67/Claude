// Regular customers: they come back, their story goes on, and their skin remembers you.

import type { HairStyle } from '../render/hair';
import type { Earrings, Neckline } from '../render/face';
import type { BandId } from '../render/headband';
import type { BrowType } from './brows';
import type { CoverId } from './covers';
import type { AwayId } from './places';
import { PETRA_DAY } from './petra';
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
  /** only comes to a salon with so many stars. At another place: with so many stars there */
  stars?: number;
  /** lives at this place */
  place?: AwayId;
  /** always has this on her face */
  cover?: CoverId;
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
    band?: BandId;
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
  smellyFeet?: boolean;
  dirtyTeeth?: boolean;
  /** pays so many times as much */
  pays?: number;
  /** Botch-Petra: comes only when her own salon is closed */
  rival?: boolean;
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
  {
    id: 'steffi',
    name: 'Steffi',
    age: 38,
    about: 'Läuft Marathon. Das riecht man.',
    unlockDay: 1,
    stars: 3,
    seed: 4242,
    look: { tone: 2, hair: 'zopf', hairColor: '#B98A4E', brow: 'natur', browColor: '#7A5A36', top: '#2F8F8A', neckline: 'rund', earrings: 'stecker', eyeColor: '#4A77A6', freckles: 0.5 },
    skin: 0.55,
    smellyFeet: true,
    chapters: [
      { occasion: 'klassenfoto', title: 'Der erste Lauf', wish: 'Heute laufe ich 5 Kilometer. Meine Füße sehen aus wie nach 500!' },
      {
        occasion: 'shooting',
        title: 'Der halbe Marathon',
        wish: 'Ich war im Ziel! Heute laufe ich 21 Kilometer. Es gibt Fotos!',
        wishBad: 'Eine Oma mit Rollator hat mich überholt. Heute laufe ich 21 Kilometer!',
      },
      {
        occasion: 'tv',
        title: 'Der Marathon',
        wish: '42 Kilometer! Das Fernsehen filmt mein Gesicht. Und hoffentlich nicht die Füße.',
        wishBad: 'Ich bin im Ziel eingeschlafen. Heute sind es 42 Kilometer. Jetzt erst recht!',
      },
    ],
    ending: ['Ich war im Ziel! Und meine Füße glänzen mehr als die Medaille.', 'Nächstes Mal nehme ich den Bus.'],
  },
  {
    id: 'gundula',
    name: 'Gundula',
    age: 54,
    about: 'Testet Salons für die Pickel-Post. Sehr streng.',
    unlockDay: 1,
    stars: 3,
    seed: 5454,
    look: { tone: 1, hair: 'dutt', hairColor: '#8E8B90', brow: 'eckig', browColor: '#5A565C', top: '#4A2A5E', neckline: 'rollkragen', earrings: 'tropfen', eyeColor: '#6F838F' },
    skin: 0.5,
    chapters: [
      { occasion: 'bewerbung', title: 'Der Test', wish: 'Ich teste Salons für die Pickel-Post. Der letzte hat jetzt zu.' },
      {
        occasion: 'theater',
        title: 'Der zweite Test',
        wish: 'Meine Leser lieben deinen Salon. Das glaube ich erst beim zweiten Mal.',
        wishBad: 'Mein Artikel über dich hieß „Naja“. Du bekommst noch eine Chance.',
      },
      {
        occasion: 'gala',
        title: 'Die Titelseite',
        wish: 'Du kommst auf die Titelseite! Und ich bin das Foto.',
        wishBad: 'Heute ist der letzte Test. Ich habe eine Lupe dabei.',
      },
    ],
    ending: ['Ich höre auf zu testen. Besser wird es nicht mehr.', 'Ich schreibe: „Es war warm und es gab Stühle.“'],
  },
  {
    id: 'kunigunde',
    name: 'Kunigunde',
    age: 71,
    about: 'Die Königin. Psst! Niemand darf es wissen.',
    unlockDay: 1,
    stars: 5,
    seed: 7171,
    look: { tone: 0, hair: 'wellen', hairColor: '#E4E2E6', brow: 'schmal', browColor: '#9A9298', top: '#7E0A29', neckline: 'v', earrings: 'tropfen', eyeColor: '#4A77A6', band: 'krone' },
    skin: 0.2,
    problemSkin: true,
    smellyFeet: true,
    dirtyTeeth: true,
    pays: 2,
    chapters: [
      { occasion: 'gala', title: 'Geheimer Besuch', wish: 'Ich bin ganz heimlich hier. Krone? Welche Krone?' },
      {
        occasion: 'shooting',
        title: 'Die neue Briefmarke',
        wish: 'Das Volk sagt, ich sehe jünger aus! Heute komme ich auf die Briefmarke.',
        wishBad: 'Der Hofnarr hat gelacht. Und heute komme ich auf die Briefmarke!',
      },
      {
        occasion: 'oper',
        title: 'Der große Ball',
        wish: 'Alle Könige kommen. Und alle fragen, wer mich so schön macht!',
        wishBad: 'Auf der Briefmarke sehe ich aus wie ein Frosch. Heute ist der große Ball!',
      },
    ],
    ending: ['Hiermit bist du Königin. Königin der Pickel!', 'Ab in den Kerker! Nein, Spaß. Fast.'],
  },
  {
    id: 'petra',
    name: 'Petra',
    age: 48,
    about: 'Hatte den Salon gegenüber. Jetzt lernt sie bei dir.',
    unlockDay: PETRA_DAY,
    rival: true,
    seed: 4848,
    look: { tone: 1, hair: 'locken', hairColor: '#F0D27A', brow: 'schmal', browColor: '#6B4A34', top: '#E0338A', neckline: 'v', earrings: 'creolen', eyeColor: '#5E8C6A' },
    skin: 0.2,
    problemSkin: true,
    chapters: [{ occasion: 'bewerbung', title: 'Bewerbung bei dir', wish: 'Ja, ich bin Petra. Ich suche Arbeit. Geschminkt habe ich mich selbst …' }],
    ending: ['So geht das also! Wann kann ich anfangen?', 'Naja, das kann ich auch. Darf ich trotzdem bei dir lernen?'],
  },
  {
    id: 'jule',
    name: 'Jule',
    age: 26,
    about: 'Rettet Leben am Strand. Vergisst immer die Sonnencreme.',
    unlockDay: 1,
    place: 'strand',
    stars: 1,
    cover: 'sonnenbrand',
    seed: 2626,
    look: { tone: 1, hair: 'zopf', hairColor: '#D9B271', brow: 'natur', browColor: '#8A6A3E', top: '#D8322F', neckline: 'rund', earrings: 'stecker', eyeColor: '#4A77A6', freckles: 0.8 },
    skin: 0.5,
    chapters: [
      { occasion: 'surfkurs', title: 'Der erste Tag auf dem Turm', wish: 'Heute rette ich zum ersten Mal Leben. Nur mein Gesicht rettet keiner!' },
      {
        occasion: 'delfin',
        title: 'Foto für die Zeitung',
        wish: 'Ich habe einen Dackel gerettet! Heute kommt die Zeitung.',
        wishBad: 'Ein Dackel hat mich gerettet. Heute kommt die Zeitung.',
      },
      {
        occasion: 'strandparty',
        title: 'Die Medaille',
        wish: 'Ich bekomme eine Medaille! Und der Dackel kommt auch.',
        wishBad: 'Der Dackel bekommt eine Medaille. Ich darf die Leine halten.',
      },
    ],
    ending: ['Der Dackel und ich sagen danke! Er bellt nur, wenn er sich freut.', 'Der Dackel findet es schön. Immerhin einer.'],
  },
  {
    id: 'karla',
    name: 'Karla',
    age: 61,
    about: 'Kapitänin. Seit 40 Jahren auf See. Das Meer wächst auf ihr.',
    unlockDay: 1,
    place: 'strand',
    stars: 1,
    cover: 'seepocken',
    seed: 6161,
    look: { tone: 3, hair: 'kurz', hairColor: '#B9B4B8', brow: 'buschig', browColor: '#6E686C', top: '#22345E', neckline: 'rollkragen', earrings: 'creolen', eyeColor: '#6F838F', band: 'kapitaen' },
    skin: 0.35,
    chapters: [
      { occasion: 'kreuzfahrt', title: 'Endlich an Land', wish: '40 Jahre auf See! Mein Schiff hat weniger Muscheln als ich.' },
      {
        occasion: 'sandburg',
        title: 'Das neue Schiff',
        wish: 'Heute taufe ich mein neues Schiff. Es heißt „Pickel“.',
        wishBad: 'Mein Schiff ist gesunken. Heute taufe ich ein neues.',
      },
      {
        occasion: 'piratin',
        title: 'Der Kapitäns-Ball',
        wish: 'Mein Schiff schwimmt! Heute ist der große Kapitäns-Ball.',
        wishBad: 'Mein Schiff fährt nur rückwärts. Egal. Heute ist Kapitäns-Ball!',
      },
    ],
    ending: ['Ahoi! Das nächste Schiff heißt wie dein Salon.', 'Ich fahre wieder raus. Die Muscheln mögen mich wenigstens.'],
  },
  {
    id: 'ondina',
    name: 'Ondina',
    age: 32,
    about: 'Sagt, sie ist ein normaler Mensch. Riecht nach Fisch.',
    unlockDay: 1,
    place: 'strand',
    stars: 2,
    cover: 'qualle',
    seed: 3232,
    look: { tone: 0, hair: 'wellen', hairColor: '#2B7A73', brow: 'bogen', browColor: '#1F5A55', top: '#8C6BB8', neckline: 'schulterfrei', earrings: 'tropfen', eyeColor: '#4C7246', band: 'muscheln' },
    skin: 0.6,
    lovesGlitter: true,
    chapters: [
      { occasion: 'eis', title: 'Das erste Eis', wish: 'Guten Tag, ich bin ein normaler Mensch. Die Qualle ist mein Hut.' },
      {
        occasion: 'leuchtturm',
        title: 'Date mit einem Landmann',
        wish: 'Eis ist toll! Und der Eismann auch. Heute gehen wir Treppen steigen.',
        wishBad: 'Der Eismann sagt, ich tropfe. Heute treffen wir uns trotzdem.',
      },
      {
        occasion: 'nixenshow',
        title: 'Das große Geheimnis',
        wish: 'Heute sage ich es allen: Ich bin eine Meerjungfrau!',
        wishBad: 'Alle wissen es schon. Es war der Geruch. Ich sage es trotzdem.',
      },
    ],
    ending: ['Komm mich mal besuchen! Nimm viel Luft mit.', 'Ich gehe zurück ins Wasser. Da ist es dunkel.'],
  },
  // at the haunted castle
  {
    id: 'nofi',
    name: 'Nofi',
    age: 34,
    about: 'Hat dreitausend Jahre geschlafen. Ist immer noch müde.',
    unlockDay: 1,
    place: 'schloss',
    stars: 1,
    cover: 'mumie',
    seed: 3434,
    look: { tone: 5, hair: 'lang', hairColor: '#1A1214', brow: 'gerade', browColor: '#1A1214', top: '#C9A24A', neckline: 'rund', earrings: 'creolen', eyeColor: '#3A2414' },
    skin: 0.45,
    chapters: [
      { occasion: 'fuehrung', title: 'Endlich wach', wish: 'Guten Morgen! Welches Jahr ist heute? … Oh.' },
      {
        occasion: 'gespenst',
        title: 'Das erste Handy',
        wish: 'Ich habe jetzt ein Handy! Heute mache ich mein erstes Selfie.',
        wishBad: 'Mein Handy erkennt mein Gesicht nicht. Ich auch nicht.',
      },
      {
        occasion: 'oma',
        title: 'Ihr großer Geburtstag',
        wish: 'Heute werde ich dreitausend! Der Kuchen ist auch schon so alt.',
        wishBad: 'Ich werde dreitausend. Und so sehe ich auch aus. Hilf mir!',
      },
    ],
    ending: ['Ich lege mich wieder hin. Weck mich in tausend Jahren!', 'Gute Nacht. Im Sarg sieht mich wenigstens keiner.'],
  },
  {
    id: 'hulda',
    name: 'Hulda',
    age: 58,
    about: 'Hexe. Hat den falschen Frosch geküsst. Daher die Warzen.',
    unlockDay: 1,
    place: 'schloss',
    stars: 1,
    cover: 'warzen',
    seed: 5858,
    look: { tone: 2, hair: 'lang', hairColor: '#B7B2BC', brow: 'buschig', browColor: '#6E686C', top: '#3F2A5A', neckline: 'v', earrings: 'tropfen', eyeColor: '#4C7246', band: 'hexe' },
    skin: 0.4,
    chapters: [
      { occasion: 'besen', title: 'Die Flug-Prüfung', wish: 'Heute ist Flug-Prüfung! Die Warzen bremsen. Die müssen weg.' },
      {
        occasion: 'friedhof',
        title: 'Der nette Förster',
        wish: 'Bestanden! Ich bin beim Förster im Baum gelandet. Er bringt Kuchen mit.',
        wishBad: 'Durchgefallen! Direkt in den Baum vom Förster. Er bringt Kuchen mit.',
      },
      {
        occasion: 'mitternacht',
        title: 'Hulda sagt Ja',
        wish: 'Der Förster hat gefragt! Ich fliege zur Hochzeit. Er geht lieber zu Fuß.',
        wishBad: 'Er sagt, er liebt jede Warze. Wir heiraten! Mach sie trotzdem weg.',
      },
    ],
    ending: ['Zum Dank zaubere ich dir was. Nein, keine Warze!', 'Der Förster findet mich schön. Er braucht eine Brille.'],
  },
  {
    id: 'vlada',
    name: 'Vlada',
    age: 48,
    about: 'Vampirin. Ihr Haus-Geist hat immer Schnupfen.',
    unlockDay: 1,
    place: 'schloss',
    stars: 2,
    cover: 'schleim',
    seed: 4848,
    look: { tone: 0, hair: 'wellen', hairColor: '#17101A', brow: 'eckig', browColor: '#17101A', top: '#7A0F2A', neckline: 'v', earrings: 'tropfen', eyeColor: '#8A2A2A' },
    skin: 0.3,
    lovesGlitter: true,
    chapters: [
      { occasion: 'geisterball', title: 'Das erste Spiegelbild', wish: 'Dein Spiegel zeigt MICH! Das kann sonst keiner. Wer ist diese Frau?' },
      {
        occasion: 'sarg',
        title: 'Der neue Sarg',
        wish: 'Ich kaufe einen neuen Sarg. Mit Heizung und Radio!',
        wishBad: 'Ich kaufe einen Sarg mit dickem Deckel. Dann sieht mich keiner.',
      },
      {
        occasion: 'gruseldinner',
        title: 'Das Familien-Foto',
        wish: 'Familien-Foto! Wir sind zwölf Vampire. Man sieht nur mich. Zum Glück!',
        wishBad: 'Familien-Foto! Wir sind zwölf Vampire. Man sieht nur mich. Leider.',
      },
    ],
    ending: ['Du hast was gut. Ich beiße dich NICHT. Versprochen!', 'Ich gehe zurück in den Sarg. Deckel zu.'],
  },
];

export const regularById = (id: string): Regular | undefined => REGULARS.find((r) => r.id === id);
