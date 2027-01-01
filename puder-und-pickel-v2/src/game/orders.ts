// What a customer asks for, and which products can deliver it.

import { FAMILY_NAMES, PRODUCTS, type Kind } from '../data/catalog';
import { TOOLS, type ToolId } from '../data/tools';
import { browInfo, type BrowType } from '../data/brows';
import { coverById, type CoverId } from '../data/covers';
import { judgeById, type JudgeId } from '../data/contests';
import { tr, trAny } from '../i18n';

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
  | { kind: 'throat' }
  | { kind: 'ear' }
  | { kind: 'back' }
  | { kind: 'navel' }
  | { kind: 'feet' }
  | { kind: 'botch' }
  | { kind: 'cover'; cover: CoverId }
  /** at a contest: what one of the judges likes */
  | { kind: 'judge'; judge: JudgeId }
  | { kind: 'subtle' };

/** Wishes for the skin, before the make-up: what tool each of them needs. */
export const TREATMENTS = { mask: 'maske', strip: 'streifen', pluck: 'pinzette' } as const satisfies Record<string, ToolId>;
export type Treatment = keyof typeof TREATMENTS;
export const isTreatment = (r: Req): r is { kind: Treatment } => r.kind in TREATMENTS;

/** The long jobs before the make-up. They count more than a little colour. */
export const BIG_JOBS: readonly Req['kind'][] = ['teeth', 'throat', 'ear', 'back', 'navel', 'feet', 'cover'];

const fam = (f: string) => trAny(FAMILY_NAMES[f] ?? f);

export function reqLabel(r: Req): string {
  switch (r.kind) {
    case 'clean':
      return tr('Haut ohne Pickel');
    case 'even':
      return tr('Ebenmäßige Haut');
    case 'lips':
      return tr('Lippen: {color}', { color: fam(r.family) });
    case 'gloss':
      return tr('Glänzende Lippen');
    case 'eyes':
      return tr('Lidschatten: {color}', { color: fam(r.family) });
    case 'liner':
      return tr(r.wing ? 'Eyeliner mit Schwung' : 'Eyeliner');
    case 'mascara':
      return tr('Wimpern getuscht');
    case 'lashes':
      return tr('Falsche Wimpern');
    case 'cheeks':
      return tr('Rouge: {color}', { color: fam(r.family) });
    case 'contour':
      return tr('Konturen');
    case 'highlight':
      return tr('Highlighter');
    case 'glitter':
      return tr('Glitzer');
    case 'gems':
      return tr('Strass-Steine');
    case 'freckles':
      return tr('Sommersprossen');
    case 'brows':
      return tr('Kräftige Augenbrauen');
    case 'browshape':
      return tr('Brauen: {shape}', { shape: tr(browInfo(r.shape).order) });
    case 'mask':
      return tr('Gesichtsmaske');
    case 'strip':
      return tr('Mitesser-Streifen');
    case 'pluck':
      return tr('Brauen zupfen');
    case 'teeth':
      return tr('Weiße Zähne');
    case 'throat':
      return tr('Frischer Atem');
    case 'ear':
      return tr('Sauberes Ohr');
    case 'back':
      return tr('Schöner Rücken');
    case 'navel':
      return tr('Sauberer Bauchnabel');
    case 'feet':
      return tr('Schöne Füße');
    case 'botch':
      return tr('Pfusch abwischen');
    case 'cover':
      return tr(coverById(r.cover).wish);
    case 'judge':
      return tr(judgeById(r.judge).likes);
    case 'subtle':
      return tr('Nicht zu viel');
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
    case 'judge': // everybody else is happy with what every salon has
      return r.judge === 'gitti' ? byKind('glitter') : r.judge === 'gudrun' ? byKind('contour') : [];
    case 'teeth': // everything for it comes with the salon
    case 'throat':
    case 'ear':
    case 'back':
    case 'navel':
    case 'feet':
    case 'botch':
    case 'cover':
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
