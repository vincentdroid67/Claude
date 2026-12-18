// Which points of a face the front hair covers: drawn once per look into a small hidden canvas.

import { buildFace, drawHairFront, type Look } from './face';

const W = 200;
const H = 280;
const S = W / 400;
const cache = new Map<string, Uint8ClampedArray>();

function coverage(look: Look): Uint8ClampedArray {
  const key = JSON.stringify(look);
  let alpha = cache.get(key);
  if (alpha) return alpha;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.scale(S, S);
  drawHairFront(ctx, buildFace(look));
  const data = ctx.getImageData(0, 0, W, H).data;
  alpha = new Uint8ClampedArray(W * H);
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];
  if (cache.size >= 8) cache.delete(cache.keys().next().value!);
  cache.set(key, alpha);
  return alpha;
}

export function hairHides(look: Look, x: number, y: number): boolean {
  const ix = Math.round(x * S);
  const iy = Math.round(y * S);
  if (ix < 0 || iy < 0 || ix >= W || iy >= H) return false;
  return coverage(look)[iy * W + ix] > 100;
}
