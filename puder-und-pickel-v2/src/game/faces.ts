// Faces you build yourself: a few choices that together become a look.

import { SKIN_TONES, type Look } from '../render/face';
import { HAIR, HAIR_STYLES } from '../render/hair';
import { BANDS, BAND_IDS } from '../render/headband';
import { BROW_TYPES } from '../data/brows';
import { EYE_COLORS, HAIR_COLORS, SCARF_COLORS, TOP_COLORS, browColorFor } from './look';
import { chance, hashString, makeRng, pick, type Rng } from './rng';
import type { Customer } from './customer';
import type { Text } from '../i18n';

export interface FaceOption {
  id: string;
  name: Text;
  /** shown as a dot of colour instead of a word */
  color?: string;
  look: Partial<Look>;
}

export interface FacePart {
  id: string;
  name: Text;
  options: FaceOption[];
  /** some rows only make sense with another choice */
  when?: (parts: Record<string, string>) => boolean;
}

export interface FaceGroup {
  id: string;
  name: Text;
  parts: FacePart[];
}

export interface FaceDesign {
  id: string;
  name: string;
  /** which option is chosen in every part */
  parts: Record<string, string>;
}

const colors = (names: Text[], hexes: readonly string[], look: (hex: string, i: number) => Partial<Look>): FaceOption[] =>
  names.map((name, i) => ({ id: name.toLowerCase(), name, color: hexes[i], look: look(hexes[i], i) }));

const scarf = (parts: Record<string, string>) => parts.frisur === 'kopftuch';

export const FACE_GROUPS: FaceGroup[] = [
  {
    id: 'gesicht',
    name: 'Gesicht',
    parts: [
      {
        id: 'haut',
        name: 'Haut',
        options: colors(['Porzellan', 'Hell', 'Hell-Oliv', 'Mittel', 'Oliv', 'Karamell', 'Braun', 'Tiefbraun'], SKIN_TONES.map((s) => s.base), (_, i) => ({ skin: SKIN_TONES[i] })),
      },
      {
        id: 'form',
        name: 'Form',
        options: [
          { id: 'oval', name: 'Oval', look: { faceW: 1, jaw: 0.97, chin: 1, cheek: 1 } },
          { id: 'rund', name: 'Rund', look: { faceW: 1.06, jaw: 1.07, chin: 0.965, cheek: 1.04 } },
          { id: 'schmal', name: 'Schmal', look: { faceW: 0.94, jaw: 0.93, chin: 1.04, cheek: 0.98 } },
          { id: 'eckig', name: 'Eckig', look: { faceW: 1.02, jaw: 1.12, chin: 1, cheek: 0.97 } },
          { id: 'herz', name: 'Herz', look: { faceW: 1.03, jaw: 0.88, chin: 1.01, cheek: 1.03 } },
        ],
      },
      {
        id: 'falten',
        name: 'Falten',
        options: [
          { id: 'keine', name: 'Keine', look: { age: 25 } },
          { id: 'paar', name: 'Ein paar', look: { age: 48 } },
          { id: 'viele', name: 'Viele', look: { age: 72 } },
        ],
      },
    ],
  },
  {
    id: 'haare',
    name: 'Haare',
    parts: [
      { id: 'frisur', name: 'Frisur', options: HAIR_STYLES.map((hair) => ({ id: hair, name: HAIR[hair].name, look: { hair } })) },
      {
        id: 'haarfarbe',
        name: 'Farbe',
        when: (p) => !scarf(p),
        options: colors(['Schwarz', 'Dunkelbraun', 'Braun', 'Kupfer', 'Blond', 'Platin', 'Grau', 'Rosa', 'Petrol'], Object.values(HAIR_COLORS), (hairColor) => ({ hairColor })),
      },
      { id: 'tuch', name: 'Farbe', when: scarf, options: colors(['Beere', 'Petrolblau', 'Terrakotta', 'Rosé', 'Blau', 'Olive', 'Nachtblau'], SCARF_COLORS, () => ({})) },
      {
        id: 'bart',
        name: 'Bart',
        options: [
          { id: 'keiner', name: 'Keiner', look: { beard: 'keiner' } },
          { id: 'stoppeln', name: 'Stoppeln', look: { beard: 'stoppeln' } },
          { id: 'schnurrbart', name: 'Schnurrbart', look: { beard: 'schnurrbart' } },
          { id: 'kinnbart', name: 'Kinnbart', look: { beard: 'kinnbart' } },
          { id: 'vollbart', name: 'Vollbart', look: { beard: 'vollbart' } },
        ],
      },
    ],
  },
  {
    id: 'augen',
    name: 'Augen',
    parts: [
      {
        id: 'augenform',
        name: 'Form',
        options: [
          { id: 'mandel', name: 'Mandel', look: { eyeSize: 1, eyeTilt: 2, lid: 0.15 } },
          { id: 'gross', name: 'Groß', look: { eyeSize: 1.12, eyeTilt: 0.5, lid: 0 } },
          { id: 'katze', name: 'Katze', look: { eyeSize: 1.02, eyeTilt: 5, lid: 0.2 } },
          { id: 'schmal', name: 'Schmal', look: { eyeSize: 0.94, eyeTilt: 2.5, lid: 1 } },
          { id: 'sanft', name: 'Sanft', look: { eyeSize: 1.02, eyeTilt: -2, lid: 0.3 } },
        ],
      },
      { id: 'augenfarbe', name: 'Farbe', options: colors(['Braun', 'Dunkelbraun', 'Bernstein', 'Grün', 'Blau', 'Grau'], EYE_COLORS, (eyeColor) => ({ eyeColor })) },
      { id: 'brauen', name: 'Brauen', options: BROW_TYPES.map((b) => ({ id: b.id, name: b.name, look: { brow: b.id } })) },
    ],
  },
  {
    id: 'mund',
    name: 'Nase & Mund',
    parts: [
      {
        id: 'nase',
        name: 'Nase',
        options: [
          { id: 'normal', name: 'Normal', look: { noseW: 1, noseLen: 1 } },
          { id: 'klein', name: 'Klein', look: { noseW: 0.84, noseLen: 0.88 } },
          { id: 'breit', name: 'Breit', look: { noseW: 1.3, noseLen: 1 } },
          { id: 'lang', name: 'Lang', look: { noseW: 1, noseLen: 1.35 } },
        ],
      },
      {
        id: 'lippen',
        name: 'Lippen',
        options: [
          { id: 'normal', name: 'Normal', look: { lipW: 1, lipTop: 1, lipBottom: 1 } },
          { id: 'schmal', name: 'Schmal', look: { lipW: 1.02, lipTop: 0.72, lipBottom: 0.72 } },
          { id: 'voll', name: 'Voll', look: { lipW: 1.07, lipTop: 1.35, lipBottom: 1.4 } },
          { id: 'breit', name: 'Breit', look: { lipW: 1.24, lipTop: 1, lipBottom: 1.05 } },
          { id: 'herz', name: 'Herz', look: { lipW: 0.86, lipTop: 1.35, lipBottom: 1.1 } },
        ],
      },
      {
        id: 'sprossen',
        name: 'Punkte',
        options: [
          { id: 'keine', name: 'Keine', look: { freckles: 0, mole: null } },
          { id: 'paar', name: 'Sommersprossen', look: { freckles: 0.5, mole: null } },
          { id: 'viele', name: 'Ganz viele', look: { freckles: 1, mole: null } },
          { id: 'fleck', name: 'Schönheitsfleck', look: { freckles: 0, mole: [241, 330] } },
        ],
      },
    ],
  },
  {
    id: 'outfit',
    name: 'Outfit',
    parts: [
      {
        id: 'oberteil',
        name: 'Oberteil',
        options: [
          { id: 'rund', name: 'T-Shirt', look: { neckline: 'rund' } },
          { id: 'v', name: 'V-Ausschnitt', look: { neckline: 'v' } },
          { id: 'schulterfrei', name: 'Schulterfrei', look: { neckline: 'schulterfrei' } },
          { id: 'rollkragen', name: 'Rollkragen', look: { neckline: 'rollkragen' } },
        ],
      },
      { id: 'oberteilfarbe', name: 'Farbe', options: colors(['Senf', 'Blau', 'Pflaume', 'Grün', 'Koralle', 'Schwarz', 'Creme', 'Hellblau', 'Rot'], TOP_COLORS, (top) => ({ top })) },
      {
        id: 'ohrringe',
        name: 'Ohrringe',
        options: [
          { id: 'keine', name: 'Keine', look: { earrings: 'keine' } },
          { id: 'creolen', name: 'Creolen', look: { earrings: 'creolen' } },
          { id: 'stecker', name: 'Stecker', look: { earrings: 'stecker' } },
          { id: 'tropfen', name: 'Tropfen', look: { earrings: 'tropfen' } },
        ],
      },
      { id: 'haarreif', name: 'Haarreif', options: [{ id: 'keiner', name: 'Keiner', look: {} }, ...BAND_IDS.map((band) => ({ id: band, name: BANDS[band].name, look: { band } }))] },
    ],
  },
];

const PARTS = FACE_GROUPS.flatMap((g) => g.parts);
/** What a new face starts with, where that is not the first option. */
const START: Record<string, string> = { haut: 'hell', frisur: 'lang', haarfarbe: 'braun' };

export const MAX_FACES = 12;
export const MAX_NAME = 14;

const startOf = (p: FacePart) => START[p.id] ?? p.options[0].id;

export function newFace(id: string): FaceDesign {
  return { id, name: '', parts: Object.fromEntries(PARTS.map((p) => [p.id, startOf(p)])) };
}

const FREE_NAMES = ['Alex', 'Charlie', 'Jona', 'Kim', 'Luca', 'Mika', 'Nico', 'Noa', 'Robin', 'Sam', 'Sascha', 'Toni'];

/** Any face at all. Beards, wrinkles and headbands are not that common. */
const SELDOM = ['bart', 'falten', 'haarreif'];
export function randomParts(r: Rng): Record<string, string> {
  return Object.fromEntries(PARTS.map((p) => [p.id, SELDOM.includes(p.id) && chance(r, 0.7) ? p.options[0].id : pick(r, p.options).id]));
}

export function surpriseFace(seed: number): FaceDesign {
  const r = makeRng(seed);
  return { id: `zufall-${seed}`, name: pick(r, FREE_NAMES), parts: randomParts(r) };
}

export function designLook(d: FaceDesign): Look {
  const base = { seed: hashString(d.id), eyeGap: 1, browThick: 1, browArch: 0.7, earringColor: '#D4A53A', browColor: '' };
  const chosen = PARTS.map((p) => p.options.find((o) => o.id === d.parts[p.id]) ?? p.options[0]);
  const look = Object.assign({}, base, ...chosen.map((o) => o.look)) as Look;
  look.browColor = browColorFor(look.hairColor, SKIN_TONES.indexOf(look.skin));
  if (look.hair === 'kopftuch') look.hairColor = chosen[PARTS.findIndex((p) => p.id === 'tuch')].color!;
  return look;
}

/** Somebody who just sits there: no order, no pimples. */
export function faceCustomer(d: FaceDesign): Customer {
  const look = designLook(d);
  return { id: d.id, seed: look.seed, name: d.name, age: look.age, look, occasion: '', title: '', wish: '', reqs: [], pay: 0, skinType: 'rein', pimples: [], scars: [] };
}

/** From a save file: unknown choices fall back to the start. */
export function faceList(raw: unknown): FaceDesign[] {
  if (!Array.isArray(raw)) return [];
  const out: FaceDesign[] = [];
  for (const x of raw) {
    if (!x || typeof x !== 'object') continue;
    const { id, name, parts } = x as Record<string, unknown>;
    if (typeof id !== 'string' || out.some((f) => f.id === id)) continue;
    const p = (parts && typeof parts === 'object' ? parts : {}) as Record<string, unknown>;
    out.push({
      id,
      name: typeof name === 'string' ? name.slice(0, MAX_NAME) : '',
      parts: Object.fromEntries(PARTS.map((part) => [part.id, part.options.find((o) => o.id === p[part.id])?.id ?? startOf(part)])),
    });
  }
  return out.slice(0, MAX_FACES);
}
