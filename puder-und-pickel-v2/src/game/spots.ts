// Face measurements that do not need the canvas (usable in tests).

import type { Look } from '../render/face';

export type Spot = [number, number];

export function faceMetrics(look: Look) {
  const T = 94;
  const chinY = 300 + 104 * look.chin;
  const tipY = 304 + 9 * look.noseLen;
  const lipY = 350 + (look.chin - 1) * 24;
  return { T, chinY, tipY, lipY, cx: 200 };
}

/** Tells whether the front hair (a fringe) hides a point. Needs a canvas, so the game sets it; tests run without. */
type HairTest = (look: Look, x: number, y: number) => boolean;
let hairHides: HairTest | null = null;

export function setHairTest(test: HairTest | null): void {
  hairHides = test;
}

/** Is this point under the front hair? Always false in tests. */
export const underHair: HairTest = (look, x, y) => hairHides?.(look, x, y) ?? false;

/** Places on the face where pimples may sit, with a zone name. Never under a fringe. */
export function pimpleSpots(look: Look): { at: Spot; zone: 'stirn' | 'wange' | 'nase' | 'kinn' }[] {
  const all = allSpots(look);
  const test = hairHides;
  // keep a little room under the hair edge, so a big pimple is not half hidden
  return test ? all.filter((s) => !test(look, s.at[0], s.at[1]) && !test(look, s.at[0], s.at[1] - 9)) : all;
}

function allSpots(look: Look): { at: Spot; zone: 'stirn' | 'wange' | 'nase' | 'kinn' }[] {
  const { T, chinY, tipY, lipY, cx } = faceMetrics(look);
  const out: { at: Spot; zone: 'stirn' | 'wange' | 'nase' | 'kinn' }[] = [];
  for (let x = -66; x <= 66; x += 12) for (let y = T + 44; y <= 192; y += 12) out.push({ at: [cx + x, y], zone: 'stirn' });
  for (const side of [-1, 1]) {
    for (let x = 56; x <= 94; x += 10) for (let y = 288; y <= 334; y += 11) out.push({ at: [cx + side * x * look.faceW, y], zone: 'wange' });
    out.push({ at: [cx + side * 17, tipY - 13], zone: 'nase' });
    out.push({ at: [cx + side * 13, tipY - 30], zone: 'nase' });
  }
  for (let x = -26; x <= 26; x += 13) out.push({ at: [cx + x, chinY - 20], zone: 'kinn' });
  out.push({ at: [cx - 24, lipY + 28], zone: 'kinn' }, { at: [cx + 24, lipY + 28], zone: 'kinn' });
  return out;
}
