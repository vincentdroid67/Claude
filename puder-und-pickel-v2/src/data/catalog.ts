// Everything that can lie on the table: products, their shades and how they paint.

import { BROW_TYPES } from './brows';
import type { Text } from '../i18n';

export type Kind =
  | 'foundation'
  | 'concealer'
  | 'contour'
  | 'blush'
  | 'highlight'
  | 'shadow'
  | 'liner'
  | 'mascara'
  | 'brow'
  | 'stencil'
  | 'lipstick'
  | 'gloss'
  | 'glitter'
  | 'gems'
  | 'freckles'
  | 'lashes';

export type Category = 'haut' | 'augen' | 'wangen' | 'lippen' | 'extras';

export type LayerId =
  | 'foundation'
  | 'concealer'
  | 'contour'
  | 'blush'
  | 'highlight'
  | 'shadow'
  | 'liner'
  | 'brow'
  | 'lips'
  | 'gloss'
  | 'deco';

export type Drawing = 'bottle' | 'stick' | 'compact' | 'palette' | 'pencil' | 'wand' | 'tube' | 'gloss' | 'jar' | 'pot' | 'lashes' | 'stencil';

export interface Shade {
  id: string;
  name: Text;
  hex: string;
  family: string;
}

export interface Product {
  id: string;
  name: Text;
  kind: Kind;
  category: Category;
  /** 0 = you start with it, -1 = only as a present */
  price: number;
  drawing: Drawing;
  shades: Shade[];
  /** The colour comes from the customer's skin ("passt sich an"). */
  matchesSkin?: boolean;
  /** only behind a door of the advent calendar */
  advent?: boolean;
}

export const CATEGORIES: { id: Category; name: Text }[] = [
  { id: 'haut', name: 'Haut' },
  { id: 'augen', name: 'Augen' },
  { id: 'wangen', name: 'Wangen' },
  { id: 'lippen', name: 'Lippen' },
  { id: 'extras', name: 'Extras' },
];

export const FAMILY_NAMES: Record<string, Text> = {
  rot: 'rot',
  pink: 'pink',
  rosa: 'rosa',
  nude: 'nude',
  beere: 'beerig',
  schwarz: 'schwarz',
  orange: 'orange',
  dunkel: 'dunkel',
  braun: 'braun',
  gold: 'gold',
  lila: 'lila',
  blau: 'blau',
  gruen: 'grün',
  rose: 'rosé',
  silber: 'silber',
  pfirsich: 'pfirsich',
  koralle: 'koralle',
  bronze: 'bronze',
  kupfer: 'kupfer',
};

const s = (id: string, name: Text, hex: string, family: string): Shade => ({ id, name, hex, family });

export const PRODUCTS: Product[] = [
  // Haut
  {
    id: 'foundation',
    name: 'Foundation',
    kind: 'foundation',
    category: 'haut',
    price: 0,
    drawing: 'bottle',
    shades: [
      s('f1', 'Porzellan', '#F0CFBA', 'haut'),
      s('f2', 'Hell', '#E7BB9C', 'haut'),
      s('f3', 'Hell-oliv', '#D8AA82', 'haut'),
      s('f4', 'Mittel', '#C38A61', 'haut'),
      s('f5', 'Oliv', '#B27F51', 'haut'),
      s('f6', 'Karamell', '#9E653F', 'haut'),
      s('f7', 'Braun', '#83502F', 'haut'),
      s('f8', 'Tiefbraun', '#613A24', 'haut'),
    ],
  },
  {
    id: 'concealer',
    name: 'Abdeckstift',
    kind: 'concealer',
    category: 'haut',
    price: 0,
    drawing: 'stick',
    matchesSkin: true,
    shades: [s('c1', 'Passt sich an', '#E2B596', 'haut')],
  },
  {
    id: 'contour',
    name: 'Kontur',
    kind: 'contour',
    category: 'haut',
    price: 30,
    drawing: 'compact',
    shades: [
      s('k1', 'Dunkelbraun', '#4F3020', 'braun'),
      s('k2', 'Espresso', '#2A1812', 'braun'),
      s('k3', 'Graubraun', '#6B5A50', 'braun'),
      s('k4', 'Karamell', '#8F5A2C', 'braun'),
      s('k5', 'Rotbraun', '#7A3B26', 'braun'),
    ],
  },
  {
    id: 'highlight',
    name: 'Highlighter',
    kind: 'highlight',
    category: 'haut',
    price: 35,
    drawing: 'compact',
    shades: [s('h1', 'Perle', '#F6ECDF', 'perle'), s('h2', 'Gold', '#EBCB83', 'gold')],
  },
  {
    id: 'seiden-foundation',
    name: 'Seiden-Foundation',
    kind: 'foundation',
    category: 'haut',
    price: 85,
    drawing: 'bottle',
    matchesSkin: true,
    shades: [s('f9', 'Passt sich an', '#D9A88A', 'haut')],
  },
  // Augen
  {
    id: 'palette-alltag',
    name: 'Lidschatten Alltag',
    kind: 'shadow',
    category: 'augen',
    price: 0,
    drawing: 'palette',
    shades: [
      s('a1', 'Braun', '#7A5644', 'braun'),
      s('a2', 'Taupe', '#9E8574', 'braun'),
      s('a3', 'Gold', '#C9A04A', 'gold'),
      s('a4', 'Rosé', '#D79C9C', 'rose'),
    ],
  },
  {
    id: 'palette-nacht',
    name: 'Lidschatten Nacht',
    kind: 'shadow',
    category: 'augen',
    price: 40,
    drawing: 'palette',
    shades: [
      s('n1', 'Schwarz', '#252127', 'dunkel'),
      s('n2', 'Rauchgrau', '#5D5862', 'dunkel'),
      s('n3', 'Lila', '#6E3F86', 'lila'),
      s('n4', 'Silber', '#C9C6CF', 'silber'),
    ],
  },
  {
    id: 'palette-bunt',
    name: 'Lidschatten Bunt',
    kind: 'shadow',
    category: 'augen',
    price: 45,
    drawing: 'palette',
    shades: [
      s('b1', 'Blau', '#2F67B8', 'blau'),
      s('b2', 'Türkis', '#249A9A', 'blau'),
      s('b3', 'Grün', '#3E8A5A', 'gruen'),
      s('b4', 'Pink', '#D6458C', 'pink'),
    ],
  },
  {
    id: 'palette-galaxie',
    name: 'Lidschatten Galaxie',
    kind: 'shadow',
    category: 'augen',
    price: 65,
    drawing: 'palette',
    shades: [
      s('g5', 'Mitternacht', '#1D2A6B', 'blau'),
      s('g6', 'Smaragd', '#1F7A55', 'gruen'),
      s('g7', 'Kupfer', '#B4643A', 'kupfer'),
      s('g8', 'Amethyst', '#8E4FB0', 'lila'),
    ],
  },
  {
    id: 'liner',
    name: 'Eyeliner',
    kind: 'liner',
    category: 'augen',
    price: 0,
    drawing: 'pencil',
    shades: [s('l1', 'Schwarz', '#141012', 'schwarz')],
  },
  {
    id: 'liner-bunt',
    name: 'Eyeliner bunt',
    kind: 'liner',
    category: 'augen',
    price: 25,
    drawing: 'pencil',
    shades: [s('l2', 'Blau', '#2D5DB0', 'blau'), s('l3', 'Weiß', '#F2EFEA', 'weiss'), s('l4', 'Gold', '#D6AE4E', 'gold')],
  },
  {
    id: 'mascara',
    name: 'Wimperntusche',
    kind: 'mascara',
    category: 'augen',
    price: 0,
    drawing: 'wand',
    shades: [s('m1', 'Schwarz', '#141012', 'schwarz')],
  },
  {
    id: 'mascara-bunt',
    name: 'Wimperntusche bunt',
    kind: 'mascara',
    category: 'augen',
    price: 20,
    drawing: 'wand',
    shades: [s('m2', 'Braun', '#4A2E20', 'braun'), s('m3', 'Blau', '#24479A', 'blau')],
  },
  {
    id: 'wimpern',
    name: 'Falsche Wimpern',
    kind: 'lashes',
    category: 'augen',
    price: 40,
    drawing: 'lashes',
    shades: [s('e1', 'Schwarz', '#120C0E', 'schwarz')],
  },
  {
    id: 'brow',
    name: 'Brauenstift',
    kind: 'brow',
    category: 'augen',
    price: 0,
    drawing: 'pencil',
    shades: [s('w1', 'Dunkel', '#33211A', 'dunkel'), s('w2', 'Hell', '#8A6A4A', 'braun')],
  },
  {
    // gives the brows another shape: here the "family" is the brow type
    id: 'brauen-schablone',
    name: 'Brauen-Schablone',
    kind: 'stencil',
    category: 'augen',
    price: 0,
    drawing: 'stencil',
    shades: BROW_TYPES.map((b) => s(`sch-${b.id}`, b.name, '#4A2E20', b.id)),
  },
  // Wangen
  {
    id: 'rouge',
    name: 'Rouge',
    kind: 'blush',
    category: 'wangen',
    price: 0,
    drawing: 'compact',
    shades: [s('r1', 'Rosa', '#E5899A', 'rosa'), s('r2', 'Pfirsich', '#EF9670', 'pfirsich')],
  },
  {
    id: 'rouge-trio',
    name: 'Rouge-Trio',
    kind: 'blush',
    category: 'wangen',
    price: 25,
    drawing: 'compact',
    shades: [s('r3', 'Beere', '#B0425F', 'beere'), s('r4', 'Koralle', '#E8644F', 'koralle'), s('r5', 'Bronzer', '#B5774A', 'bronze')],
  },
  // Lippen
  {
    id: 'lippen-basis',
    name: 'Lippenstifte',
    kind: 'lipstick',
    category: 'lippen',
    price: 0,
    drawing: 'tube',
    shades: [s('p1', 'Kirschrot', '#C0182B', 'rot'), s('p2', 'Nude', '#B47E6C', 'nude'), s('p3', 'Rosa', '#DB8A9B', 'rosa')],
  },
  {
    id: 'lippen-party',
    name: 'Lippenstifte Party',
    kind: 'lipstick',
    category: 'lippen',
    price: 30,
    drawing: 'tube',
    shades: [s('p4', 'Pink', '#E0407A', 'pink'), s('p5', 'Orange', '#E2572B', 'orange'), s('p6', 'Beere', '#7C1E45', 'beere')],
  },
  {
    id: 'lippen-dunkel',
    name: 'Lippenstift Schwarz',
    kind: 'lipstick',
    category: 'lippen',
    price: 35,
    drawing: 'tube',
    shades: [s('p7', 'Schwarz', '#1E1517', 'schwarz')],
  },
  {
    id: 'lippen-luxus',
    name: 'Lippenstift Luxus',
    kind: 'lipstick',
    category: 'lippen',
    price: 60,
    drawing: 'tube',
    shades: [s('p8', 'Rubin', '#9B1030', 'rot'), s('p9', 'Pflaume', '#5E1A3C', 'beere'), s('p10', 'Gold', '#C99A3E', 'gold'), s('p11', 'Lila', '#7A3B8F', 'lila')],
  },
  {
    id: 'gloss',
    name: 'Lipgloss',
    kind: 'gloss',
    category: 'lippen',
    price: 0,
    drawing: 'gloss',
    shades: [s('g1', 'Klar', '#FFF1EC', 'klar')],
  },
  // Extras
  {
    id: 'glitzer',
    name: 'Glitzer',
    kind: 'glitter',
    category: 'extras',
    price: 35,
    drawing: 'jar',
    shades: [s('x1', 'Gold', '#E9C25A', 'gold'), s('x2', 'Silber', '#E6E8EE', 'silber')],
  },
  {
    id: 'strass',
    name: 'Strass-Steine',
    kind: 'gems',
    category: 'extras',
    price: 40,
    drawing: 'pot',
    shades: [s('y1', 'Kristall', '#E8F3F7', 'kristall'), s('y2', 'Rosa', '#F2A7C3', 'rosa')],
  },
  {
    id: 'sommersprossen',
    name: 'Sommersprossen',
    kind: 'freckles',
    category: 'extras',
    price: 15,
    drawing: 'pencil',
    shades: [s('z1', 'Braun', '#8A5232', 'braun')],
  },
  // Rare: only as a reward for doing all daily tasks
  {
    id: 'einhorn-glitzer',
    name: 'Einhorn-Glitzer',
    kind: 'glitter',
    category: 'extras',
    price: -1,
    drawing: 'jar',
    shades: [s('x3', 'Regenbogen', '#E58AD4', 'regenbogen')],
  },
  {
    id: 'diamant-strass',
    name: 'Diamant-Strass',
    kind: 'gems',
    category: 'extras',
    price: -1,
    drawing: 'pot',
    shades: [s('y3', 'Diamant', '#F4FBFF', 'kristall'), s('y4', 'Rubin', '#D0103A', 'rot'), s('y5', 'Smaragd', '#1E9A6A', 'gruen')],
  },
  {
    id: 'regenbogen-liner',
    name: 'Regenbogen-Eyeliner',
    kind: 'liner',
    category: 'augen',
    price: -1,
    drawing: 'pencil',
    shades: [s('l5', 'Pink', '#E0407A', 'pink'), s('l6', 'Türkis', '#249A9A', 'blau'), s('l7', 'Lila', '#7A3B8F', 'lila')],
  },
  {
    id: 'glanz-gloss',
    name: 'Goldglanz-Gloss',
    kind: 'gloss',
    category: 'lippen',
    price: -1,
    drawing: 'gloss',
    shades: [s('g2', 'Goldglanz', '#F3D58A', 'klar')],
  },
  // From the advent calendar
  {
    id: 'zimt-gloss',
    name: 'Zimt-Gloss',
    kind: 'gloss',
    category: 'lippen',
    price: -1,
    advent: true,
    drawing: 'gloss',
    shades: [s('g3', 'Zimt', '#D08A5E', 'klar')],
  },
  {
    id: 'lippen-gluehwein',
    name: 'Lippenstift Glühwein',
    kind: 'lipstick',
    category: 'lippen',
    price: -1,
    advent: true,
    drawing: 'tube',
    shades: [s('p12', 'Glühwein', '#7D1433', 'beere'), s('p13', 'Zuckerstange', '#DB2B3F', 'rot')],
  },
  {
    id: 'eis-glitzer',
    name: 'Eis-Glitzer',
    kind: 'glitter',
    category: 'extras',
    price: -1,
    advent: true,
    drawing: 'jar',
    shades: [s('x4', 'Eis', '#BFE4FF', 'silber')],
  },
  {
    id: 'stern-strass',
    name: 'Stern-Strass',
    kind: 'gems',
    category: 'extras',
    price: -1,
    advent: true,
    drawing: 'pot',
    // "stern": small stars instead of round stones
    shades: [s('y6', 'Goldstern', '#F3C94B', 'stern'), s('y7', 'Silberstern', '#E4ECF6', 'stern')],
  },
  {
    id: 'palette-winter',
    name: 'Lidschatten Winter',
    kind: 'shadow',
    category: 'augen',
    price: -1,
    advent: true,
    drawing: 'palette',
    shades: [
      s('h1', 'Schneeflocke', '#E4EAF4', 'silber'),
      s('h2', 'Eisblau', '#7FAEDB', 'blau'),
      s('h3', 'Tanne', '#1F5A43', 'gruen'),
      s('h4', 'Zimtstern', '#B56A35', 'kupfer'),
    ],
  },
];

/** Presents for doing all daily tasks. */
export const RARE_PRODUCTS = PRODUCTS.filter((p) => p.price < 0 && !p.advent);
export const ADVENT_PRODUCTS = PRODUCTS.filter((p) => p.advent);

/** Shop tiers, shown as a small label on each product. */
export function tierOf(p: Product): 'Basis' | 'Profi' | 'Luxus' | 'Selten' {
  if (p.price < 0) return 'Selten';
  if (p.price === 0) return 'Basis';
  return p.price >= 60 ? 'Luxus' : 'Profi';
}

export const STARTER_PRODUCTS = PRODUCTS.filter((p) => p.price === 0).map((p) => p.id);

export function productById(id: string): Product {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) throw new Error(`Unknown product ${id}`);
  return p;
}

export interface Brush {
  layer: LayerId;
  radius: number; // face units
  alpha: number; // per stamp
  soft: number; // 0 hard edge .. 1 very soft
  spacing: number; // fraction of radius
}

export const BRUSHES: Record<Kind, Brush> = {
  foundation: { layer: 'foundation', radius: 26, alpha: 0.16, soft: 0.7, spacing: 0.3 },
  concealer: { layer: 'concealer', radius: 7, alpha: 0.5, soft: 0.55, spacing: 0.25 },
  contour: { layer: 'contour', radius: 13, alpha: 0.34, soft: 0.95, spacing: 0.3 },
  blush: { layer: 'blush', radius: 21, alpha: 0.36, soft: 1, spacing: 0.3 },
  highlight: { layer: 'highlight', radius: 14, alpha: 0.17, soft: 1, spacing: 0.3 },
  shadow: { layer: 'shadow', radius: 9, alpha: 0.2, soft: 0.8, spacing: 0.25 },
  liner: { layer: 'liner', radius: 2.1, alpha: 0.95, soft: 0.15, spacing: 0.3 },
  mascara: { layer: 'liner', radius: 6, alpha: 0, soft: 0, spacing: 0.5 },
  brow: { layer: 'brow', radius: 3.2, alpha: 0.3, soft: 0.4, spacing: 0.3 },
  stencil: { layer: 'brow', radius: 14, alpha: 1, soft: 0, spacing: 99 },
  lipstick: { layer: 'lips', radius: 6.5, alpha: 0.45, soft: 0.35, spacing: 0.25 },
  gloss: { layer: 'gloss', radius: 5.5, alpha: 0.3, soft: 0.8, spacing: 0.3 },
  glitter: { layer: 'deco', radius: 9, alpha: 1, soft: 0, spacing: 1.2 },
  gems: { layer: 'deco', radius: 4, alpha: 1, soft: 0, spacing: 99 },
  freckles: { layer: 'deco', radius: 10, alpha: 1, soft: 0, spacing: 1.4 },
  lashes: { layer: 'deco', radius: 8, alpha: 1, soft: 0, spacing: 99 },
};

/** Paint order of the layers, bottom first. */
export const LAYER_ORDER: LayerId[] = ['foundation', 'concealer', 'contour', 'blush', 'highlight', 'shadow', 'brow', 'liner', 'lips', 'gloss', 'deco'];

export const LAYER_BLEND: Record<LayerId, GlobalCompositeOperation> = {
  foundation: 'source-over',
  concealer: 'source-over',
  contour: 'multiply',
  blush: 'source-over',
  highlight: 'screen',
  shadow: 'source-over',
  brow: 'source-over',
  liner: 'source-over',
  lips: 'source-over',
  gloss: 'screen',
  deco: 'source-over',
};

/** These never cover the skin completely, however often you paint. */
export const LAYER_ALPHA: Partial<Record<LayerId, number>> = { foundation: 0.92, blush: 0.8 };
