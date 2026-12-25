// Blush, bronzer and contour have to be seen, on every skin, after one stroke.

import { describe, expect, it } from 'vitest';
import { BRUSHES, LAYER_ALPHA, LAYER_BLEND, PRODUCTS, type Shade } from '../src/data/catalog';
import { deltaEHex, hexToRgb, mix, rgbToHex, type RGB } from '../src/game/color';
import { powderTone, soak, type Powder } from '../src/game/powder';
import { SKIN_TONES } from '../src/render/face';

const shadesOf = (kind: Powder): Shade[] => PRODUCTS.filter((p) => p.kind === kind).flatMap((p) => p.shades);

/** How much powder lies in the middle of one stroke. */
const cover = (kind: Powder): number => {
  const b = BRUSHES[kind];
  let bare = 1;
  for (let d = -b.radius; d <= b.radius; d += b.radius * b.spacing) bare *= 1 - b.alpha * (1 - Math.abs(d) / b.radius);
  return (1 - bare) * (LAYER_ALPHA[b.layer] ?? 1);
};

/** The skin after one stroke, blended like the mirror does it. */
const stroke = (kind: Powder, skin: string, shade: Shade): string => {
  const tone = powderTone(skin, kind, shade);
  return mix(skin, LAYER_BLEND[kind] === 'multiply' ? soak(skin, tone) : tone, cover(kind));
};

describe('powder on the skin', () => {
  it('shows after one stroke, every shade on every skin', () => {
    for (const kind of ['blush', 'contour'] as const)
      for (const skin of SKIN_TONES)
        for (const s of shadesOf(kind)) expect(deltaEHex(skin.base, stroke(kind, skin.base, s)), `${s.name} on ${skin.id}`).toBeGreaterThan(14);
  });

  it('keeps the colour of the pan where that already shows', () => {
    const [light, dark] = [SKIN_TONES[0].base, SKIN_TONES[7].base];
    const berry = shadesOf('blush').find((s) => s.family === 'beere')!;
    expect(powderTone(light, 'blush', berry)).toBe(berry.hex.toLowerCase());
    expect(powderTone(dark, 'blush', berry)).toBe(berry.hex.toLowerCase());
  });

  it('makes bronzer darker than the skin, not lighter, unless the skin is already very dark', () => {
    const bronze = shadesOf('blush').find((s) => s.family === 'bronze')!;
    const sum = (hex: string) => hexToRgb(hex).reduce((a, v) => a + v, 0);
    for (const skin of SKIN_TONES.slice(0, 7)) expect(sum(powderTone(skin.base, 'blush', bronze)), skin.id).toBeLessThan(sum(skin.base) - 60);
  });

  it('keeps the blush shades apart', () => {
    for (const skin of SKIN_TONES) {
      const tones = shadesOf('blush').map((s) => powderTone(skin.base, 'blush', s));
      tones.forEach((a, i) => tones.slice(i + 1).forEach((b) => expect(deltaEHex(a, b), `${a} and ${b} on ${skin.id}`).toBeGreaterThan(9)));
    }
  });

  it('soaks into the skin like thin colour', () => {
    expect(soak('#ffffff', '#336699')).toBe('#336699');
    expect(soak('#808080', '#000000')).toBe(rgbToHex([0, 0, 0] as RGB));
  });
});
