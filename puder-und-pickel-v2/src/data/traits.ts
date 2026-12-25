// Difficult customers: they pay more, but they want something special.

import type { Text } from '../i18n';

export type Trait = 'eilig' | 'notfall' | 'waehlerisch' | 'empfindlich' | 'promi' | 'haertefall';

export interface TraitInfo {
  id: Trait;
  /** on the red tape */
  label: Text;
  /** what it means, short and plain */
  text: Text;
  payFactor: number;
  /** stricter with the kisses */
  strict: boolean;
  minDay: number;
  weight: number;
  /** only comes to a salon with so many stars */
  stars?: number;
}

export const TRAITS: TraitInfo[] = [
  { id: 'eilig', label: 'Eilig!', text: 'Sie hat wenig Zeit. Bist du schnell, zahlt sie 50 % mehr.', payFactor: 1.5, strict: false, minDay: 3, weight: 3 },
  { id: 'notfall', label: 'Notfall!', text: 'Ganz viele Pickel. Dafür zahlt sie 60 % mehr.', payFactor: 1.6, strict: false, minDay: 3, weight: 3 },
  { id: 'waehlerisch', label: 'Wählerisch', text: 'Sie will mehr und schaut genau hin. Dafür zahlt sie 50 % mehr.', payFactor: 1.5, strict: true, minDay: 3, weight: 3 },
  { id: 'empfindlich', label: 'Empfindlich', text: 'Zarte Haut: Drück ganz sanft. Dafür zahlt sie 40 % mehr.', payFactor: 1.4, strict: false, minDay: 4, weight: 2 },
  { id: 'promi', label: 'Promi!', text: 'Ein Star! Sie zahlt das Zweieinhalbfache. Aber nur perfekt ist gut genug.', payFactor: 2.5, strict: true, minDay: 6, weight: 1.2 },
  { id: 'haertefall', label: 'Härtefall!', text: 'Pickel, Zähne, Ohr und Füße: alles auf einmal! Dafür zahlt sie das Doppelte.', payFactor: 2, strict: false, minDay: 3, weight: 3, stars: 2 },
];

export const traitById = (id: string | undefined): TraitInfo | undefined => TRAITS.find((t) => t.id === id);

/** Made-up stars. */
export const PROMI_NAMES = ['Mona Mond', 'Vivi Glanz', 'Lola Lux', 'Kiki Krone', 'Stella Stern', 'Gina Gold', 'Pia Pracht', 'Ruby Rampe', 'Coco Kamera', 'Bibi Blitz'];

export const PROMI_WISHES: Text[] = [
  'Psst! Niemand darf wissen, dass ich Pickel habe.',
  'Gleich kommen die Fotografen. Ich muss perfekt aussehen!',
  'Mein Manager sagt, du bist die Beste. Zeig es mir!',
  'Ein Fan hat mein Gesicht herangezoomt. Hilfe!',
  'In meinem Film spiele ich eine Schönheit. Ohne dich glaubt das keiner.',
  'Der Pickel hat schon mehr Fans als ich.',
];

/** Big events a star would come in for. */
export const PROMI_OCCASIONS = ['gala', 'tv', 'shooting', 'oper', 'braut'];

/** Seconds a customer in a hurry gives you. */
export const hurryTime = (reqs: number, pimples: number): number => Math.round(60 + 22 * reqs + 7 * pimples);

/** Sensitive skin: the safe zone on the pressure gauge is smaller. */
export const SENSITIVE_ZONE = { soft: 0.3, hard: 0.6 };
