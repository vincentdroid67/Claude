import { buildFace, drawBack, drawHead, drawFront, setPixelScale, NEUTRAL, FACE_W, FACE_H } from '../src/render/face';
import { HAIR_STYLES } from '../src/render/hair';
import { randomLook } from '../src/game/look';
import { makeRng } from '../src/game/rng';

const params = new URLSearchParams(location.search);
const base = Number(params.get('seed') ?? 1);
HAIR_STYLES.forEach((style, i) => {
  const seed = base * 100 + i;
  const r = makeRng(seed);
  const age = [22, 34, 19, 27, 45, 61, 25, 68][i];
  const look = randomLook(r, seed, age);
  look.hair = style;
  const c = document.createElement('canvas');
  const scale = 2;
  c.width = 300 * scale;
  c.height = 390 * scale;
  document.body.appendChild(c);
  const ctx = c.getContext('2d')!;
  const s = (300 / FACE_W) * scale;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  setPixelScale(s);
  const g = buildFace(look);
  drawBack(ctx, g);
  drawHead(ctx, g, NEUTRAL);
  drawFront(ctx, g, NEUTRAL, [i % 2 ? 1 : 0, i % 2 ? 1 : 0]);
  void FACE_H;
});
