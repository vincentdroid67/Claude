// What a customer asks for, and which products can deliver it.

import { FAMILY_NAMES, PRODUCTS, type Kind } from '../data/catalog';
import { TOOLS, type ToolId } from '../data/tools';
import { browInfo, type BrowType } from '../data/brows';

export type Req =
  | { kind: 'clean' }
  | { kind: 'even' }
  | { kind: 'lips'; family: string }
  | { kind: 'gloss' }
  | { kind: 'eyes'; family: string }
  | { kind: 'liner'; wing: boolean }
  | { kind: 'mascara' }
  | { kind: 'lashes' }
  | { kind: 'cheeks'; family: string }
  | { kind: 'contour' }
  | { kind: 'highlight' }
  | { kind: 'glitter' }
  | { kind: 'gems' }
  | { kind: 'freckles' }
  | { kind: 'brows' }
  | { kind: 'browshape'; shape: BrowType }
  | { kind: 'mask' }
  | { kind: 'strip' }
  | { kind: 'pluck' }
  | { kind: 'teeth' }
  | { kind: 'subtle' };

/** Wishes for the skin, before the make-up: what tool each of them needs. */
export const TREATMENTS = { mask: 'maske', strip: 'streifen', pluck: 'pinzette' } as const satisfies Record<string, ToolId>;
export type Treatment = keyof typeof TREATMENTS;
export const isTreatment = (r: Req): r is { kind: Treatment } => r.kind in TREATMENTS;

const fam = (f: string) => FAMILY_NAMES[f] ?? f;

export function reqLabel(r: Req): string {
  switch (r.kind) {
    case 'clean':
      return 'Haut ohne Pickel';
    case 'even':
      return 'Ebenmäßige Haut';
    case 'lips':
      return `Lippen: ${fam(r.family)}`;
    case 'gloss':
      return 'Glänzende Lippen';
    case 'eyes':
      return `Lidschatten: ${fam(r.family)}`;
    case 'liner':
      return r.wing ? 'Eyeliner mit Schwung' : 'Eyeliner';
    case 'mascara':
      return 'Wimpern getuscht';
    case 'lashes':
      return 'Falsche Wimpern';
    case 'cheeks':
      return `Rouge: ${fam(r.family)}`;
    case 'contour':
      return 'Konturen';
    case 'highlight':
      return 'Highlighter';
    case 'glitter':
      return 'Glitzer';
    case 'gems':
      return 'Strass-Steine';
    case 'freckles':
      return 'Sommersprossen';
    case 'brows':
      return 'Kräftige Augenbrauen';
    case 'browshape':
      return `Brauen: ${browInfo(r.shape).order}`;
    case 'mask':
      return 'Gesichtsmaske';
    case 'strip':
      return 'Mitesser-Streifen';
    case 'pluck':
      return 'Brauen zupfen';
    case 'teeth':
      return 'Weiße Zähne';
    case 'subtle':
      return 'Nicht zu viel';
  }
}

/** Products and tools that can fulfil the requirement. Empty list = needs nothing special. */
export function productsFor(r: Req): string[] {
  const byKind = (kind: Kind, family?: string) =>
    PRODUCTS.filter((p) => p.kind === kind && (!family || p.shades.some((s) => s.family === family))).map((p) => p.id);
  switch (r.kind) {
    case 'clean':
      return byKind('concealer');
    case 'even':
      return byKind('foundation');
    case 'lips':
      return byKind('lipstick', r.family);
    case 'gloss':
      return byKind('gloss');
    case 'eyes':
      return byKind('shadow', r.family);
    case 'liner':
      return byKind('liner');
    case 'mascara':
      return byKind('mascara');
    case 'lashes':
      return byKind('lashes');
    case 'cheeks':
      return byKind('blush', r.family);
    case 'contour':
      return byKind('contour');
    case 'highlight':
      return byKind('highlight');
    case 'glitter':
      return byKind('glitter');
    case 'gems':
      return byKind('gems');
    case 'freckles':
      return byKind('freckles');
    case 'brows':
      return byKind('brow');
    case 'browshape':
      return byKind('stencil', r.shape);
    case 'mask':
    case 'strip':
    case 'pluck':
      return [TREATMENTS[r.kind]];
    case 'teeth': // everything for it comes with the salon
    case 'subtle':
      return [];
  }
}

/** Requirements the player cannot fulfil yet with what they own. */
export function missingFor(reqs: Req[], owned: readonly string[]): Req[] {
  return reqs.filter((r) => {
    const options = productsFor(r);
    return options.length > 0 && !options.some((id) => owned.includes(id));
  });
}

/** Cheapest product in the shop that would unlock a requirement. */
export function cheapestFor(r: Req): string | null {
  const options = productsFor(r)
    .map((id) => [...PRODUCTS, ...TOOLS].find((p) => p.id === id)!)
    .filter((p) => p.price >= 0)
    .sort((a, b) => a.price - b.price);
  return options[0]?.id ?? null;
}
