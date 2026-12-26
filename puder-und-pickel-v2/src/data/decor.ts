// The salon itself: wall colour, table top, mirror bulbs and things in the room behind you.

import type { Text } from '../i18n';

export type DecorSlot = 'wall' | 'table' | 'bulbs' | 'item';

export interface Decor {
  id: string;
  slot: DecorSlot;
  name: Text;
  price: number; // 0 = you start with it, -1 = only as a present
  /** wall: [wall, wall dark, room top, room bottom]. bulbs: glow colour per bulb, repeating. */
  colors: string[];
  /** a big conversion: only for a salon with so many stars */
  stars?: number;
  /** what the conversion does for you, as soon as it is yours */
  text?: Text;
}

export const COFFEE_TIP = 5;
/** The green zone on the pressure gauge grows at both ends. */
export const CHAIR_ZONE = { soft: 0.05, hard: 0.08 };
/** Seconds more for customers in a hurry. */
export const FISH_TIME = 30;
export const CHANDELIER_TIP = 10;

export const DECOR: Decor[] = [
  { id: 'wand-gruen', slot: 'wall', name: 'Garderobengrün', price: 0, colors: ['#1F4743', '#153330', '#2F5F59', '#1A3936'] },
  { id: 'wand-mint', slot: 'wall', name: 'Friseur-Mint', price: 40, colors: ['#4F8F78', '#3B705E', '#7DB99A', '#4C8570'] },
  { id: 'wand-bordeaux', slot: 'wall', name: 'Bordeaux', price: 50, colors: ['#5A1A2B', '#3D0F1C', '#7A2B40', '#43121F'] },
  { id: 'wand-nacht', slot: 'wall', name: 'Nachtblau', price: 50, colors: ['#1C2541', '#121931', '#2D3A66', '#161E3A'] },
  { id: 'tisch-rosa', slot: 'table', name: 'Terrazzo rosa', price: 0, colors: [] },
  { id: 'tisch-mint', slot: 'table', name: 'Terrazzo mint', price: 35, colors: [] },
  { id: 'tisch-holz', slot: 'table', name: 'Helles Holz', price: 45, colors: [] },
  { id: 'tisch-marmor', slot: 'table', name: 'Marmor', price: 60, colors: [] },
  { id: 'birnen-warm', slot: 'bulbs', name: 'Warmweiß', price: 0, colors: ['#FFE7A8'] },
  { id: 'birnen-rosa', slot: 'bulbs', name: 'Rosa Birnen', price: 30, colors: ['#FFC9D8'] },
  { id: 'birnen-bunt', slot: 'bulbs', name: 'Bunte Birnen', price: 45, colors: ['#FF9DBB', '#FFE28A', '#A6E8C6', '#A9CBFF'] },
  { id: 'birnen-zucker', slot: 'bulbs', name: 'Rot-weiße Birnen', price: 40, colors: ['#FF6F6F', '#FFF4D6'] },
  { id: 'pflanze', slot: 'item', name: 'Monstera', price: 30, colors: [] },
  { id: 'poster', slot: 'item', name: 'Lippen-Poster', price: 35, colors: [] },
  { id: 'lichterkette', slot: 'item', name: 'Lichterkette', price: 40, colors: [] },
  { id: 'neon', slot: 'item', name: 'Neon-Lippen', price: 60, colors: [] },
  { id: 'diskokugel', slot: 'item', name: 'Diskokugel', price: 70, colors: [] },
  { id: 'papierstern', slot: 'item', name: 'Papierstern', price: 35, colors: [] },
  { id: 'christbaum', slot: 'item', name: 'Christbaum', price: 65, colors: [] },
  { id: 'petra-schild', slot: 'item', name: 'Petras altes Schild', price: -1, colors: [] },
  { id: 'kaffeebar', slot: 'item', name: 'Kaffeebar', price: 400, colors: [], stars: 1, text: 'Jede Kundin gibt 5 € mehr Trinkgeld.' },
  { id: 'sessel', slot: 'item', name: 'Samtsessel', price: 1000, colors: [], stars: 2, text: 'Sie sitzt bequem. Beim Drücken ist der grüne Bereich größer.' },
  { id: 'aquarium', slot: 'item', name: 'Aquarium', price: 2000, colors: [], stars: 3, text: 'Eilige Kundinnen schauen den Fischen zu. Du hast 30 Sekunden mehr.' },
  { id: 'kronleuchter', slot: 'item', name: 'Kronleuchter', price: 3500, colors: [], stars: 4, text: 'Für 3 Küsse gibt es 10 € extra.' },
  { id: 'goldspiegel', slot: 'item', name: 'Goldener Spiegel', price: 5000, colors: [], stars: 5, text: 'Der Spiegel einer Königin. Auch deine Fotos bekommen einen goldenen Rahmen.' },
];

export const DEFAULT_DECOR = { wall: 'wand-gruen', table: 'tisch-rosa', bulbs: 'birnen-warm' } as const;

export const decorById = (id: string): Decor | undefined => DECOR.find((d) => d.id === id);
