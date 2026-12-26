// The contests at the other places: a theme, three judges who each like something else, and two salons that want to win too.

import type { Req } from '../game/orders';
import type { BandId } from '../render/headband';
import type { AwayId, PlaceId } from './places';
import type { Regular } from './regulars';
import type { Text } from '../i18n';

export type JudgeId = 'hanna' | 'lola' | 'gitti' | 'bella' | 'agathe' | 'zoe' | 'gudrun' | 'dora' | 'berta';

export interface Judge {
  id: JudgeId;
  name: Text;
  /** what she looks for, on the order and on the poster */
  likes: Text;
  seed: number;
  age: number;
  look: Regular['look'];
  /** what she says when she got all of it, some of it, nothing */
  says: readonly [Text, Text, Text];
}

export const JUDGES: readonly Judge[] = [
  {
    id: 'hanna',
    name: 'Haut-Hanna',
    likes: 'Hanna: reine Haut',
    seed: 9011,
    age: 67,
    look: { tone: 2, hair: 'dutt', hairColor: '#C9C4C6', brow: 'schmal', browColor: '#8A8086', top: '#F1ECE4', neckline: 'rollkragen', earrings: 'stecker', eyeColor: '#6F838F' },
    says: ['So glatt! Ich will drüber rutschen.', 'Ganz gut. Aber ich sehe noch was.', 'Ich zähle die Pickel. Mir fehlen Finger.'],
  },
  {
    id: 'lola',
    name: 'Lippen-Lola',
    likes: 'Lola: schöne Lippen',
    seed: 9022,
    age: 34,
    look: { tone: 6, hair: 'locken', hairColor: '#2A1A14', brow: 'bogen', browColor: '#1E1714', top: '#C2182F', neckline: 'v', earrings: 'creolen', eyeColor: '#3A2414' },
    says: ['Diese Lippen! Ich will sie einrahmen.', 'Nette Lippen. Mehr Glanz, Schatz!', 'Wo sind die Lippen? Ich sehe keine.'],
  },
  {
    id: 'gitti',
    name: 'Glitzer-Gitti',
    likes: 'Gitti: viel Glitzer',
    seed: 9033,
    age: 52,
    look: { tone: 1, hair: 'wellen', hairColor: '#E2D4B4', brow: 'rund', browColor: '#A98B5A', top: '#D65A9C', neckline: 'schulterfrei', earrings: 'tropfen', eyeColor: '#4A77A6', band: 'sterne' },
    says: ['Ich bin blind vor Glitzer. Herrlich!', 'Das glitzert ein bisschen. Nur ein bisschen.', 'Kein Glitzer? Ich weine gleich.'],
  },
  {
    id: 'bella',
    name: 'Bunte Bella',
    likes: 'Bella: bunte Farben',
    seed: 9044,
    age: 23,
    look: { tone: 4, hair: 'bob', hairColor: '#7A3FB0', brow: 'natur', browColor: '#3B2417', top: '#F2B632', neckline: 'rund', earrings: 'creolen', eyeColor: '#5B3A21', band: 'blumen' },
    says: ['So bunt wie mein Papagei!', 'Da geht noch eine Farbe.', 'Grau. Alles grau. Ich schlafe gleich ein.'],
  },
  {
    id: 'agathe',
    name: 'Augen-Agathe',
    likes: 'Agathe: große Augen',
    seed: 9055,
    age: 45,
    look: { tone: 0, hair: 'lang', hairColor: '#1E1714', brow: 'eckig', browColor: '#1E1714', top: '#1F5A55', neckline: 'v', earrings: 'tropfen', eyeColor: '#4C7246' },
    says: ['Diese Augen sehen mich sogar von hinten!', 'Schöne Augen. Aber da fehlt was.', 'Ist sie wach? Ich sehe keine Augen.'],
  },
  {
    id: 'zoe',
    name: 'Zwillings-Zoe',
    likes: 'Zoe: links wie rechts',
    seed: 9066,
    age: 29,
    look: { tone: 7, hair: 'zoepfe', hairColor: '#1E1714', brow: 'gerade', browColor: '#1E1714', top: '#3E6FB5', neckline: 'rund', earrings: 'stecker', eyeColor: '#3A2414' },
    says: ['Links wie rechts. Ich bin verliebt!', 'Fast gleich. Fast!', 'Zwei halbe Gesichter. Und keins passt.'],
  },
  {
    id: 'gudrun',
    name: 'Gruft-Gudrun',
    likes: 'Gudrun: hohle Wangen',
    seed: 9077,
    age: 71,
    look: { tone: 0, hair: 'dutt', hairColor: '#8E8894', brow: 'bogen', browColor: '#3A3038', top: '#2B2230', neckline: 'rollkragen', earrings: 'tropfen', eyeColor: '#6F838F' },
    says: ['So hohl! Wie meine Gruft. Wunderschön!', 'Ein bisschen Schatten. Ich will mehr Gruft!', 'So runde Wangen? Das ist mir zu lebendig.'],
  },
  {
    id: 'dora',
    name: 'Düster-Dora',
    likes: 'Dora: dunkle Farben',
    seed: 9088,
    age: 27,
    look: { tone: 1, hair: 'bob', hairColor: '#1A141C', brow: 'eckig', browColor: '#1A141C', top: '#1E1A22', neckline: 'v', earrings: 'stecker', eyeColor: '#4C7246', band: 'fledermaus' },
    says: ['So dunkel wie mein Zimmer. Danke!', 'Das geht noch dunkler. Viel dunkler.', 'So fröhliche Farben? Mir wird schlecht.'],
  },
  {
    id: 'berta',
    name: 'Brauen-Berta',
    likes: 'Berta: starke Brauen',
    seed: 9099,
    age: 58,
    look: { tone: 3, hair: 'kurz', hairColor: '#6E4A33', brow: 'buschig', browColor: '#2A1A14', top: '#7A2E4A', neckline: 'rund', earrings: 'creolen', eyeColor: '#5B3A21' },
    says: ['Diese Brauen! Damit kann man fegen!', 'Nette Brauen. Da geht noch mehr Busch.', 'Hat sie Brauen? Ich suche noch.'],
  },
];

export const judgeById = (id: JudgeId): Judge => JUDGES.find((j) => j.id === id)!;

export type ContestId = 'sonnenuntergang' | 'piratenbraut' | 'meerjungfrau' | 'zombiebraut' | 'vampirgraefin' | 'nachtkoenigin';

export interface Contest {
  id: ContestId;
  place: AwayId;
  /** the theme */
  title: Text;
  /** what the model says when she sits down */
  wish: Text;
  /** what belongs to the theme */
  reqs: readonly Req[];
  judges: readonly [JudgeId, JudgeId, JudgeId];
  /** the other salons, and about how many points they get */
  rivals: readonly [Rival, Rival];
  band?: BandId;
}

export type RivalId = 'sandfloh' | 'haarhai' | 'sarg' | 'gruft';

interface Rival {
  id: RivalId;
  points: number;
}

export const RIVALS: Record<RivalId, Text> = { sandfloh: 'Salon Sandfloh', haarhai: 'Haar-Hai', sarg: 'Salon Sarg', gruft: 'Gruft & Glanz' };

/** In this order: one for each star at the place. */
export const CONTESTS: readonly Contest[] = [
  {
    id: 'sonnenuntergang',
    place: 'strand',
    title: 'Sonnenuntergang',
    wish: 'Mach mich zum Sonnenuntergang! Aber bitte ohne Mücken.',
    reqs: [{ kind: 'clean' }, { kind: 'eyes', family: 'gold' }, { kind: 'lips', family: 'orange' }, { kind: 'cheeks', family: 'pfirsich' }],
    judges: ['hanna', 'lola', 'bella'],
    rivals: [
      { id: 'sandfloh', points: 18 },
      { id: 'haarhai', points: 14 },
    ],
    band: 'strohhut',
  },
  {
    id: 'piratenbraut',
    place: 'strand',
    title: 'Piratenbraut',
    wish: 'Ich heirate einen Piraten. Er hat nur ein Auge. Mach meine zwei schön!',
    reqs: [{ kind: 'clean' }, { kind: 'eyes', family: 'dunkel' }, { kind: 'liner', wing: true }, { kind: 'lips', family: 'rot' }],
    judges: ['agathe', 'lola', 'zoe'],
    rivals: [
      { id: 'haarhai', points: 21 },
      { id: 'sandfloh', points: 17 },
    ],
    band: 'pirat',
  },
  {
    id: 'meerjungfrau',
    place: 'strand',
    title: 'Meerjungfrau',
    wish: 'Das ist das Finale! Ich war noch nie so schuppig.',
    reqs: [{ kind: 'clean' }, { kind: 'eyes', family: 'gruen' }, { kind: 'lips', family: 'pink' }, { kind: 'glitter' }],
    judges: ['gitti', 'agathe', 'bella'],
    rivals: [
      { id: 'haarhai', points: 24 },
      { id: 'sandfloh', points: 19 },
    ],
    band: 'muscheln',
  },
  {
    id: 'zombiebraut',
    place: 'schloss',
    title: 'Zombie-Braut',
    wish: 'Heute heirate ich. Ich bin leider schon tot. Mach was draus!',
    reqs: [{ kind: 'clean' }, { kind: 'eyes', family: 'dunkel' }, { kind: 'contour' }, { kind: 'lips', family: 'beere' }],
    judges: ['gudrun', 'dora', 'agathe'],
    rivals: [
      { id: 'sarg', points: 22 },
      { id: 'gruft', points: 17 },
    ],
    band: 'schleier',
  },
  {
    id: 'vampirgraefin',
    place: 'schloss',
    title: 'Vampir-Gräfin',
    wish: 'Ich schlafe im Sarg. Aber nur in Seide. Mach mich edel!',
    reqs: [{ kind: 'clean' }, { kind: 'lips', family: 'rot' }, { kind: 'eyes', family: 'lila' }, { kind: 'liner', wing: true }],
    judges: ['lola', 'berta', 'zoe'],
    rivals: [
      { id: 'gruft', points: 24 },
      { id: 'sarg', points: 19 },
    ],
    band: 'fledermaus',
  },
  {
    id: 'nachtkoenigin',
    place: 'schloss',
    title: 'Königin der Nacht',
    wish: 'Das letzte Finale! Heute will ich schöner sein als der Mond.',
    reqs: [{ kind: 'clean' }, { kind: 'eyes', family: 'silber' }, { kind: 'lips', family: 'schwarz' }, { kind: 'glitter' }],
    judges: ['gitti', 'gudrun', 'berta'],
    rivals: [
      { id: 'sarg', points: 26 },
      { id: 'gruft', points: 22 },
    ],
    band: 'krone',
  },
];

export const contestById = (id: string): Contest | undefined => CONTESTS.find((c) => c.id === id);
export const contestsAt = (place: PlaceId): Contest[] => CONTESTS.filter((c) => c.place === place);
