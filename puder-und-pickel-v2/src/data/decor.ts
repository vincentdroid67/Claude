// The salon itself: wall colour, table top, mirror bulbs and things in the room behind you.

import type { Text } from '../i18n';

export type DecorSlot = 'wall' | 'table' | 'bulbs' | 'item';

export interface Decor {
  id: string;
  slot: DecorSlot;
  name: Text;
  price: number; // 0 = you start with it, -1 = only from the advent calendar
  /** wall: [wall, wall dark, room top, room bottom]. bulbs: glow colour per bulb, repeating. */
  colors: string[];
}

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
  { id: 'birnen-zucker', slot: 'bulbs', name: 'Rot-weiße Birnen', price: -1, colors: ['#FF6F6F', '#FFF4D6'] },
  { id: 'pflanze', slot: 'item', name: 'Monstera', price: 30, colors: [] },
  { id: 'poster', slot: 'item', name: 'Lippen-Poster', price: 35, colors: [] },
  { id: 'lichterkette', slot: 'item', name: 'Lichterkette', price: 40, colors: [] },
  { id: 'neon', slot: 'item', name: 'Neon-Lippen', price: 60, colors: [] },
  { id: 'diskokugel', slot: 'item', name: 'Diskokugel', price: 70, colors: [] },
  { id: 'papierstern', slot: 'item', name: 'Papierstern', price: -1, colors: [] },
  { id: 'christbaum', slot: 'item', name: 'Christbaum', price: -1, colors: [] },
];

export const DEFAULT_DECOR = { wall: 'wand-gruen', table: 'tisch-rosa', bulbs: 'birnen-warm' } as const;

export const decorById = (id: string): Decor | undefined => DECOR.find((d) => d.id === id);
