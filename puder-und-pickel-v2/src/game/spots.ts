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

/** Places on the face where pimples may sit, with a zone name. */
export function pimpleSpots(look: Look): { at: Spot; zone: 'stirn' | 'wange' | 'nase' | 'kinn' }[] {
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
