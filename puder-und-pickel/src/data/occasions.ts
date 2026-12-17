// Why customers come in, and what they want for it.

import { type Rng, pick, chance } from '../game/rng';
import type { Req } from '../game/orders';

export interface Occasion {
  id: string;
  title: string;
  wishes: string[];
  pay: number;
  ages: [number, number];
  minDay: number;
  build: (r: Rng) => Req[];
}

export const OCCASIONS: Occasion[] = [
  {
    id: 'abiball',
    title: 'Abiball',
    wishes: ['Heute ist mein Abiball! Ich will auf jedem Foto gut aussehen.', 'Abiball! Mach was Edles. Und bitte weg mit den Pickeln.'],
    pay: 40,
    ages: [18, 20],
    minDay: 1,
    build: (r) => [
      { kind: 'clean' },
      { kind: 'lips', family: pick(r, ['rot', 'rot', 'beere']) },
      { kind: 'eyes', family: pick(r, ['dunkel', 'gold', 'gold']) },
      { kind: 'mascara' },
      ...(chance(r, 0.5) ? [{ kind: 'liner', wing: true } as Req] : []),
    ],
  },
  {
    id: 'date',
    title: 'Erstes Date',
    wishes: ['Erstes Date heute Abend. Natürlich, aber hübsch.', 'Ich treffe heute jemanden aus dem Internet. Bloß nicht zu viel!'],
    pay: 30,
    ages: [19, 40],
    minDay: 1,
    build: (r) => [{ kind: 'clean' }, { kind: 'subtle' }, { kind: 'gloss' }, { kind: 'cheeks', family: pick(r, ['rosa', 'pfirsich']) }, { kind: 'mascara' }],
  },
  {
    id: 'bewerbung',
    title: 'Vorstellungsgespräch',
    wishes: ['Morgen ist mein Vorstellungsgespräch. Bitte seriös!', 'Ich will den Job. Sauber und ruhig, bitte.'],
    pay: 30,
    ages: [18, 58],
    minDay: 1,
    build: (r) => [{ kind: 'clean' }, { kind: 'even' }, { kind: 'subtle' }, { kind: 'lips', family: pick(r, ['nude', 'rosa']) }, { kind: 'eyes', family: 'braun' }],
  },
  {
    id: 'hochzeit',
    title: 'Hochzeit',
    wishes: ['Meine beste Freundin heiratet. Ich bin Trauzeugin!', 'Heute heiratet meine Tochter. Ich will strahlen.'],
    pay: 45,
    ages: [22, 68],
    minDay: 1,
    build: (r) => [{ kind: 'clean' }, { kind: 'even' }, { kind: 'lips', family: pick(r, ['rosa', 'rot']) }, { kind: 'cheeks', family: 'rosa' }, { kind: 'mascara' }],
  },
  {
    id: 'geburtstag',
    title: 'Runder Geburtstag',
    wishes: ['Ich werde heute 70! Mach mich frisch.', 'Mein Geburtstag. Die ganze Familie kommt. Bitte hübsch machen.'],
    pay: 35,
    ages: [55, 72],
    minDay: 1,
    build: (r) => [{ kind: 'clean' }, { kind: 'cheeks', family: pick(r, ['pfirsich', 'rosa']) }, { kind: 'lips', family: pick(r, ['rosa', 'nude']) }, { kind: 'mascara' }],
  },
  {
    id: 'halloween',
    title: 'Halloween-Party',
    wishes: ['Halloween! Ich will gruselig aussehen. Die Pickel dürfen bleiben.', 'Ich gehe als Vampirin. Ganz dunkel, bitte!'],
    pay: 35,
    ages: [18, 40],
    minDay: 2,
    build: (r) => [{ kind: 'lips', family: pick(r, ['schwarz', 'beere']) }, { kind: 'eyes', family: pick(r, ['dunkel', 'lila']) }, { kind: 'liner', wing: true }],
  },
  {
    id: 'festival',
    title: 'Festival',
    wishes: ['Ab aufs Festival! Bunt und glitzernd, bitte.', 'Drei Tage Musik. Ich will leuchten!'],
    pay: 35,
    ages: [18, 32],
    minDay: 2,
    build: (r) => [{ kind: 'eyes', family: pick(r, ['blau', 'gruen', 'pink']) }, { kind: 'glitter' }, { kind: 'highlight' }],
  },
  {
    id: 'shooting',
    title: 'Fotoshooting',
    wishes: ['Ich habe ein Fotoshooting. Die Kamera sieht alles!', 'Bewerbungsfotos heute. Jede Pore zählt.'],
    pay: 50,
    ages: [18, 45],
    minDay: 2,
    build: (r) => [{ kind: 'clean' }, { kind: 'even' }, { kind: 'contour' }, { kind: 'highlight' }, { kind: 'liner', wing: false }, { kind: 'lips', family: pick(r, ['beere', 'rot']) }],
  },
  {
    id: 'karaoke',
    title: 'Karaoke-Abend',
    wishes: ['Karaoke mit meinen Freundinnen! Hauptsache pink.', 'Heute singe ich vor allen. Ich brauche Mut im Gesicht!'],
    pay: 30,
    ages: [18, 45],
    minDay: 2,
    build: (r) => [{ kind: 'lips', family: 'pink' }, { kind: 'eyes', family: pick(r, ['pink', 'lila']) }, { kind: 'glitter' }],
  },
  {
    id: 'theater',
    title: 'Theaterpremiere',
    wishes: ['Premiere! Ich stehe heute auf der Bühne.', 'Ich spiele die Hauptrolle. Man muss mich bis in die letzte Reihe sehen.'],
    pay: 45,
    ages: [20, 60],
    minDay: 2,
    build: () => [{ kind: 'clean' }, { kind: 'eyes', family: 'gold' }, { kind: 'liner', wing: true }, { kind: 'lips', family: 'rot' }, { kind: 'brows' }],
  },
  {
    id: 'fasching',
    title: 'Fasching',
    wishes: ['Fasching! Ich will Sommersprossen und rote Bäckchen.', 'Ich verkleide mich als Bauernmädchen. Mit Sommersprossen!'],
    pay: 30,
    ages: [18, 50],
    minDay: 3,
    build: (r) => [{ kind: 'freckles' }, { kind: 'cheeks', family: pick(r, ['koralle', 'rosa']) }, { kind: 'lips', family: 'orange' }],
  },
  {
    id: 'klassentreffen',
    title: 'Klassentreffen',
    wishes: ['Klassentreffen nach 20 Jahren. Alle sollen staunen!', 'Ich sehe heute meine Ex-Klasse wieder. Hilfe!'],
    pay: 40,
    ages: [35, 58],
    minDay: 2,
    build: (r) => [{ kind: 'clean' }, { kind: 'even' }, { kind: 'eyes', family: pick(r, ['braun', 'gold']) }, { kind: 'lips', family: pick(r, ['beere', 'rot']) }, { kind: 'mascara' }],
  },
  {
    id: 'gala',
    title: 'Gala',
    wishes: ['Eine Gala mit rotem Teppich. Ich will funkeln.', 'Heute Abend ist ein Ball. Mit allem, bitte!'],
    pay: 55,
    ages: [24, 65],
    minDay: 3,
    build: (r) => [{ kind: 'clean' }, { kind: 'even' }, { kind: 'eyes', family: pick(r, ['silber', 'dunkel']) }, { kind: 'gems' }, { kind: 'lips', family: 'rot' }, { kind: 'highlight' }],
  },
];

export const NAMES = [
  'Lena', 'Amara', 'Aylin', 'Mai', 'Sofia', 'Jana', 'Fatma', 'Zeynep', 'Olga', 'Ines', 'Chiara', 'Hannah', 'Leonie', 'Mia',
  'Emilia', 'Nour', 'Jasmin', 'Kim', 'Svenja', 'Marta', 'Ada', 'Ebru', 'Doris', 'Brigitte', 'Renate', 'Yasmin', 'Thuy',
  'Priya', 'Ana', 'Lucía', 'Ewa', 'Gül', 'Selin', 'Nia', 'Ama', 'Ikram', 'Paula', 'Greta', 'Frieda', 'Lotte', 'Ronja',
  'Rosa', 'Vera', 'Helga', 'Ingrid', 'Malika', 'Dilara', 'Esra', 'Linh', 'Hiba', 'Zoe', 'Elif', 'Mira', 'Tanja', 'Bianca',
  'Rahel', 'Adaeze', 'Wanjiru', 'Maja', 'Carla',
];
