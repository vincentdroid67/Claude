// Random but believable looks for customers.

import { type Rng, makeRng, pick, range, int, chance, pickWeighted } from './rng';
import { SKIN_TONES, type Look, type Neckline, type Earrings } from '../render/face';
import type { HairStyle } from '../render/hair';
import { darken, mix } from './color';
import type { BrowType } from '../data/brows';

export const EYE_COLORS = ['#5B3A21', '#3A2414', '#7A5E2E', '#4C7246', '#4A77A6', '#6F838F'];

export const HAIR_COLORS = {
  schwarz: '#1E1714',
  dunkelbraun: '#3B2417',
  braun: '#5E3A22',
  kupfer: '#9A4320',
  blond: '#C9A055',
  platin: '#E2D4B4',
  grau: '#A9A39B',
  rosa: '#D46F98',
  petrol: '#2F6E73',
} as const;

export const TOP_COLORS = ['#C7922E', '#2E4E9A', '#6B2C5A', '#2F5D46', '#D8674E', '#1C1A1F', '#E8E2D6', '#7FA3C9', '#9C2F3A'];
export const SCARF_COLORS = ['#6E3B5C', '#2F5D6B', '#B85C3C', '#C9A79C', '#3D4F7A', '#7D8C53', '#1F2A3A'];
const METALS = ['#D4A53A', '#C9C9CF', '#B87333'];

/** Has its own dice, so nobody's face changes because of the brows. */
export function randomBrow(seed: number, age: number): BrowType {
  const r = makeRng((seed ^ 0xb20a77) >>> 0);
  const weights: Record<BrowType, number> = {
    natur: 4,
    gerade: 2,
    rund: 2,
    bogen: 2,
    eckig: 2,
    schmal: age > 50 ? 3 : 1,
    buschig: 2,
    schlitz: age < 32 ? 1 : 0,
    zusammen: 0.7,
  };
  return pickWeighted(r, Object.keys(weights) as BrowType[], (b) => weights[b]);
}

/** Brows are a bit darker than the hair. Dyed hair and scarves show the natural colour. */
export function browColorFor(hairColor: string, toneIndex: number, scarf = false): string {
  const natural = scarf || hairColor === HAIR_COLORS.rosa || hairColor === HAIR_COLORS.petrol ? (toneIndex >= 3 ? HAIR_COLORS.schwarz : HAIR_COLORS.dunkelbraun) : hairColor;
  if (hairColor === HAIR_COLORS.grau) return '#6E655C';
  if (hairColor === HAIR_COLORS.platin || hairColor === HAIR_COLORS.blond) return mix(HAIR_COLORS.blond, '#5E3A22', 0.55);
  return darken(natural, 0.08);
}

export function randomLook(r: Rng, seed: number, age: number): Look {
  const toneIndex = int(r, 0, SKIN_TONES.length - 1);
  const skin = SKIN_TONES[toneIndex];
  const dark = toneIndex >= 5;

  const hair = pickWeighted<HairStyle>(r, ['dutt', 'afro', 'bob', 'lang', 'zoepfe', 'kopftuch', 'pixie', 'wellen'], (h) => {
    switch (h) {
      case 'afro':
        return dark ? 3 : toneIndex >= 3 ? 0.8 : 0.2;
      case 'zoepfe':
        return dark ? 2.5 : toneIndex >= 3 ? 0.6 : 0.15;
      case 'kopftuch':
        return 1;
      case 'pixie':
        return age > 50 ? 2.4 : 1;
      default:
        return 1.6;
    }
  });

  let hairColor: string;
  if (hair === 'kopftuch') hairColor = pick(r, SCARF_COLORS);
  else if (age > 58 && chance(r, 0.7)) hairColor = HAIR_COLORS.grau;
  else if (chance(r, 0.1)) hairColor = pick(r, [HAIR_COLORS.rosa, HAIR_COLORS.petrol, HAIR_COLORS.platin]);
  else if (dark || toneIndex >= 4) hairColor = pick(r, [HAIR_COLORS.schwarz, HAIR_COLORS.schwarz, HAIR_COLORS.dunkelbraun]);
  else hairColor = pick(r, [HAIR_COLORS.schwarz, HAIR_COLORS.dunkelbraun, HAIR_COLORS.braun, HAIR_COLORS.braun, HAIR_COLORS.kupfer, HAIR_COLORS.blond]);

  const browColor = browColorFor(hairColor, toneIndex, hair === 'kopftuch');

  const neckline = pick<Neckline>(r, ['rund', 'v', 'schulterfrei', 'rollkragen', 'rund', 'v']);
  const earrings = pick<Earrings>(r, ['keine', 'creolen', 'stecker', 'tropfen', 'creolen']);

  return {
    seed,
    skin,
    faceW: range(r, 0.95, 1.05),
    jaw: range(r, 0.9, 1.08),
    chin: range(r, 0.97, 1.03),
    cheek: range(r, 0.98, 1.03),
    eyeColor: dark ? pick(r, EYE_COLORS.slice(0, 3)) : pick(r, EYE_COLORS),
    eyeSize: range(r, 0.94, 1.07),
    eyeTilt: range(r, -0.5, 3.5),
    eyeGap: range(r, 0.97, 1.03),
    lid: chance(r, 0.25) ? range(r, 0.6, 1) : range(r, 0, 0.4),
    brow: randomBrow(seed, age),
    browColor,
    browThick: range(r, 0.75, 1.25),
    browArch: range(r, 0, 1.4),
    noseW: range(r, 0.9, dark ? 1.3 : 1.15),
    noseLen: range(r, 0.92, 1.08),
    lipW: range(r, 0.92, 1.12),
    lipTop: range(r, 0.85, dark ? 1.3 : 1.15),
    lipBottom: range(r, 0.9, dark ? 1.35 : 1.2),
    hair,
    hairColor,
    top: pick(r, TOP_COLORS),
    neckline: hair === 'kopftuch' ? 'rund' : neckline,
    earrings,
    earringColor: pick(r, METALS),
    freckles: toneIndex <= 2 && chance(r, 0.35) ? range(r, 0.4, 1) : 0,
    mole: chance(r, 0.25) ? [200 + pick(r, [-1, 1]) * range(r, 30, 70), range(r, 300, 360)] : null,
    age,
  };
}
