// What the salon gets for each star, and what the newspaper writes about it.

import type { Text } from '../i18n';

export interface StarInfo {
  /** the headline in the Pickel-Post */
  headline: Text;
  /** what is new in the salon */
  title: Text;
  text: Text;
}

export const STARS: StarInfo[] = [
  { headline: 'Dieser Salon drückt sich nach oben!', title: 'Neuer Raum: Fußpflege', text: 'Bald kommen auch Kundinnen mit ekligen Füßen.' },
  { headline: 'Hier platzt jeder Pickel!', title: 'Härtefälle', text: 'Pickel, Zähne, Ohr und Füße auf einmal. Dafür zahlen sie das Doppelte.' },
  { headline: 'Die ganze Stadt will drankommen!', title: 'Zwei neue Stammkundinnen', text: 'Steffi läuft Marathon. Gundula testet Salons. Sehr streng.' },
  { headline: 'Promis stehen Schlange!', title: 'Neuer Raum: Promi-Zimmer', text: 'Bald kommen ganz oft Promis.' },
  { headline: 'Der beste Salon im ganzen Land!', title: 'Die Königin', text: 'Bald kommt sogar sie zu dir. Aber heimlich.' },
];
