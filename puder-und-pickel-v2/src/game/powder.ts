// Which tone a powder takes on a skin. The colour in the pan can be nearly the colour of the skin,
// then nobody would see it: blush gets more vivid, bronzer and contour get darker.

import type { Kind, Shade } from '../data/catalog';
import { darken, deltaEHex, hexToRgb, mix, rgbToHex, type RGB } from './color';

export type Powder = 'blush' | 'contour';
export const isPowder = (kind: Kind): kind is Powder => kind === 'blush' || kind === 'contour';

/** So far from the bare skin a powder has to be. */
const SHOWS = 36;
const STEPS = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];

/** Thin colour over the skin: both darken. */
export function soak(skin: string, color: string): string {
  const under = hexToRgb(skin);
  return rgbToHex(hexToRgb(color).map((v, i) => (v * under[i]) / 255) as RGB);
}

/** The same colour, further away from grey. */
function vivid(color: string, more: number): string {
  const rgb = hexToRgb(color);
  const grey = rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11;
  return rgbToHex(rgb.map((v) => grey + (v - grey) * (1 + more)) as RGB);
}

/** The first of these colours that shows on the skin, or the one that shows most. */
function clearest(colors: string[], distance: (color: string) => number): string {
  const seen = colors.map(distance);
  const first = seen.findIndex((d) => d >= SHOWS);
  return colors[first < 0 ? seen.indexOf(Math.max(...seen)) : first];
}

export function powderTone(skin: string, kind: Powder, shade: Shade): string {
  // contour is multiplied onto the skin, so it counts what comes out of that
  if (kind === 'contour') return clearest(STEPS.map((t) => darken(shade.hex, t * 0.8)), (c) => deltaEHex(soak(skin, c), skin));
  const deep = darken(soak(skin, shade.hex), 0.4);
  const colors = STEPS.map((t) => (shade.family === 'bronze' ? mix(shade.hex, deep, t) : vivid(shade.hex, t)));
  return clearest(colors, (c) => deltaEHex(c, skin));
}
