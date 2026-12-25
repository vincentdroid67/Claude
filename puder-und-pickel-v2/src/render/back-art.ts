// A bare back from the nape down to the towel around the hips, in a space of about 400 x 520 units.
// What is on the back lies in back.ts, here is only the clean one.

import { circle, ellipse, smoothClosed, type Pt } from './geom';
import { px, ribbon, type Look } from './face';
import { blob, crease, lazy, rim } from './foot-art';
import { darken, lighten, mix, rgba } from '../game/color';
import { makeRng, range } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

/** Where the spine is. Everything is mirrored here. */
export const SPINE = 200;

/** One side, from the nape over the shoulder and the arm to the hip. x is measured from the spine. */
const SIDE: Pt[] = [
  [36, -70], [37, -10], [42, 34], [58, 62], [94, 80], [132, 96], [160, 122], [174, 164], [178, 220], [180, 300], [184, 400], [190, 560],
  [150, 560], [146, 440], [143, 340], [138, 262], [133, 222], [128, 246], [120, 300], [111, 352], [108, 392], [116, 434], [128, 482], [134, 560],
];

/** Everything that is skin. */
export const BODY = lazy(() => smoothClosed([...SIDE.map(([x, y]): Pt => [SPINE + x, y]), ...[...SIDE].reverse().map(([x, y]): Pt => [SPINE - x, y])]));

/** The hair is pinned up, only its lower edge hangs into the picture. */
const NAPE = lazy(() => smoothClosed([[-60, -90], [-56, -40], [-46, -6], [-32, 12], [-17, 20], [-6, 17], [0, 23], [7, 17], [18, 20], [32, 12], [46, -6], [56, -40], [60, -90]].map(([x, y]): Pt => [SPINE + x, y])));

/** The upper edge of the towel around her hips. */
const HEM: Pt[] = [[58, 470], [92, 462], [140, 466], [200, 471], [262, 466], [310, 461], [342, 470]];

export function drawBody(ctx: Ctx, look: Look): void {
  const { base, shade, light, blush } = look.skin;
  const deep = darken(shade, 0.3);
  const body = BODY();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.save();
  ctx.shadowColor = 'rgba(20,8,10,0.5)';
  ctx.shadowBlur = px(20);
  ctx.shadowOffsetY = px(6);
  ctx.fillStyle = base;
  ctx.fill(body);
  ctx.restore();

  ctx.save();
  ctx.clip(body);
  const down = ctx.createLinearGradient(0, 40, 0, 500);
  down.addColorStop(0, rgba(light, 0.4));
  down.addColorStop(0.35, rgba(light, 0));
  down.addColorStop(1, rgba(shade, 0.45));
  ctx.fillStyle = down;
  ctx.fillRect(0, -80, 400, 640);
  for (const side of [-1, 1]) {
    const at = (x: number) => SPINE + side * x;
    // the arm hangs behind the back, the shoulder is round
    blob(ctx, at(146), 214, 26, 74, deep, 0.5, side * 0.06);
    blob(ctx, at(152), 128, 40, 34, light, 0.55);
    blob(ctx, at(158), 158, 30, 44, blush, 0.3);
    blob(ctx, at(166), 330, 16, 120, light, 0.4);
    // the shoulder blade stands out, beside it is a hollow
    blob(ctx, at(56), 198, 22, 74, shade, 0.8, side * -0.16);
    blob(ctx, at(94), 172, 44, 58, light, 0.75, side * 0.2);
    blob(ctx, at(100), 254, 40, 20, shade, 0.6, side * -0.3);
    // from the neck to the shoulder
    blob(ctx, at(70), 98, 58, 16, light, 0.45, side * 0.3);
    // the long muscles beside the spine, then the small of the back
    blob(ctx, at(27), 330, 15, 92, light, 0.62);
    blob(ctx, at(76), 344, 32, 82, shade, 0.34);
    blob(ctx, at(30), 446, 11, 9, deep, 0.4);
    blob(ctx, at(64), 444, 44, 28, light, 0.35);
    blob(ctx, at(24), 40, 9, 40, shade, 0.5);
  }
  // the spine
  blob(ctx, SPINE, 300, 13, 172, shade, 0.9);
  blob(ctx, SPINE, 150, 9, 70, shade, 0.55);
  crease(ctx, [[200, 118], [199.4, 190], [200.4, 270], [200, 360], [200, 452]], 1.8, deep, 0.32);
  for (const [y, r] of [[58, 9], [78, 12], [100, 10]]) {
    blob(ctx, SPINE, y + r * 0.6, r * 1.1, r * 0.7, shade, 0.55);
    blob(ctx, SPINE - 1, y - 1, r, r * 0.8, light, 0.5);
  }
  // under the hair
  blob(ctx, SPINE, 6, 60, 36, deep, 0.6);
  ctx.restore();
  rim(ctx, body, deep, 20, 0.62);
  for (const side of [-1, 1]) {
    crease(ctx, [[SPINE + side * 134, 226], [SPINE + side * 131, 204], [SPINE + side * 123, 184]], 2.2, deep, 0.5);
    crease(ctx, [[SPINE + side * 64, 238], [SPINE + side * 80, 251], [SPINE + side * 104, 250]], 2, deep, 0.22);
  }
  drawMoles(ctx, look);
  drawNape(ctx, look);
  drawWrap(ctx);
}

/** Nobody has a back without a few of them. */
function drawMoles(ctx: Ctx, look: Look): void {
  const r = makeRng((look.seed ^ 0x30135) >>> 0);
  const color = mix(look.skin.shade, '#3A1C12', 0.62);
  for (let i = 0; i < 7; i++) {
    const [x, y, s] = [SPINE + range(r, -112, 112), range(r, 112, 440), range(r, 0.8, 1.9)];
    ctx.fillStyle = rgba(color, 0.75);
    ctx.fill(ellipse(x, y, s, s * 0.88, r() * 3));
  }
}

function drawNape(ctx: Ctx, look: Look): void {
  const color = look.hairColor;
  const scarf = look.hair === 'kopftuch';
  const nape = NAPE();
  if (!scarf) {
    // a few short ones never stay up
    for (let i = 0; i < 9; i++) {
      const x = SPINE - 30 + i * 7.5;
      const long = 7 + ((i * 37) % 11);
      crease(ctx, [[x, 10], [x + ((i * 5) % 7) - 3, 14 + long * 0.5], [x + ((i * 3) % 9) - 4, 16 + long]], 0.9, color, 0.75);
    }
  }
  ctx.save();
  ctx.shadowColor = 'rgba(30,10,12,0.45)';
  ctx.shadowBlur = px(7);
  ctx.shadowOffsetY = px(3);
  ctx.fillStyle = color;
  ctx.fill(nape);
  ctx.restore();
  ctx.save();
  ctx.clip(nape);
  for (let i = -8; i <= 8; i++) {
    const line: Pt[] = [[SPINE + i * 6.4, 26], [SPINE + i * 6.9, -14], [SPINE + i * 3.6, -90]];
    crease(ctx, line, 2.6, i % 2 ? lighten(color, 0.35) : darken(color, 0.45), scarf ? 0.22 : 0.5);
  }
  ctx.restore();
  rim(ctx, nape, darken(color, 0.6), 9, 0.5);
}

/** A mint towel, tucked in at the side. */
function drawWrap(ctx: Ctx): void {
  const towel = smoothClosed([...HEM, [352, 600], [48, 600]]);
  ctx.save();
  ctx.shadowColor = 'rgba(30,10,12,0.5)';
  ctx.shadowBlur = px(9);
  ctx.shadowOffsetY = px(-3);
  ctx.fillStyle = '#A5D4C8';
  ctx.fill(towel);
  ctx.restore();
  ctx.save();
  ctx.clip(towel);
  for (const [color, ox, oy] of [['rgba(52,112,102,0.2)', 1, 1.2], ['rgba(235,252,247,0.5)', 0, 0]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let j = 0; j < 26; j++)
      for (let i = 0; i < 54; i++) {
        const [x, y] = [46 + i * 6 + (j % 2 ? 3 : 0) + ox, 458 + j * 5 + oy];
        ctx.moveTo(x + 1.8, y);
        ctx.ellipse(x, y, 1.8, 1.2, 0, 0, Math.PI * 2);
      }
    ctx.fill();
  }
  // folds run to where it is tucked in
  for (const [x, w] of [[92, 9], [134, 6], [176, 8], [226, 6], [318, 8]]) crease(ctx, [[262, 470], [x + (262 - x) * 0.45, 484], [x, 540]], w, '#3E7F73', 0.26);
  const round = ctx.createLinearGradient(56, 0, 344, 0);
  round.addColorStop(0, 'rgba(20,60,54,0.5)');
  round.addColorStop(0.2, 'rgba(20,60,54,0)');
  round.addColorStop(0.8, 'rgba(20,60,54,0)');
  round.addColorStop(1, 'rgba(20,60,54,0.5)');
  ctx.fillStyle = round;
  ctx.fillRect(0, 440, 400, 200);
  ctx.restore();
  // the hem, and the corner that is tucked in
  ctx.fillStyle = '#F6F1E8';
  ctx.fill(ribbon(HEM.map(([x, y]): Pt => [x, y + 5]), HEM.map(() => 5)));
  ctx.save();
  ctx.shadowColor = 'rgba(20,50,46,0.5)';
  ctx.shadowBlur = px(5);
  ctx.shadowOffsetY = px(2);
  ctx.fillStyle = '#B6DFD5';
  ctx.fill(smoothClosed([[246, 463], [262, 456], [280, 462], [277, 476], [262, 486], [249, 477]]));
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.fill(circle(258, 465, 3));
}
