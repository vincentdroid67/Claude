// A foot, twice: from below with the toes up, and from above with the toes towards you.
// Both have their own space of about 400 x 520 units. What is on the foot lies in foot.ts, here is only the clean foot.

import { circle, clamp, ellipse, lerp, smoothClosed, smoothOpen, type Pt } from './geom';
import { px, ribbon, type Look, type SkinTone } from './face';
import { darken, lighten, luminance, mix, rgba } from '../game/color';

type Ctx = CanvasRenderingContext2D;

/** Path2D exists only in the browser, the tests load the game too. */
export const lazy = <T>(make: () => T): (() => T) => {
  let made: T | null = null;
  return () => (made ??= make());
};

interface Tones {
  base: string;
  shade: string;
  light: string;
  blush: string;
}

/** Soles are lighter and pinker than the rest, most of all on dark skin. */
function soleTones(s: SkinTone): Tones {
  const k = clamp((0.5 - luminance(s.base)) * 1.15, 0, 0.5);
  const base = mix(mix(s.base, '#E4AE8C', k), '#F0A994', 0.16);
  return { base, shade: mix(base, darken(s.shade, 0.25), 0.62), light: lighten(base, 0.38), blush: mix(s.blush, '#E8766E', 0.35) };
}

export const soleColor = (s: SkinTone): string => soleTones(s).base;

/** Soft from the edge to the middle, inside `path`. */
export function rim(ctx: Ctx, path: Path2D, color: string, w: number, strength: number): void {
  ctx.save();
  ctx.clip(path);
  // so many that no steps show, however near you look
  const steps = 24;
  ctx.strokeStyle = rgba(color, strength / steps);
  for (let i = 1; i <= steps; i++) {
    ctx.lineWidth = (w * 2 * i) / steps;
    ctx.stroke(path);
  }
  ctx.restore();
}

/** Soft light or shade. */
export function blob(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, strength: number, turn = 0): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(color, strength));
  g.addColorStop(0.45, rgba(color, strength * 0.62));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

/** A line in the skin, thin at both ends. */
export function crease(ctx: Ctx, pts: Pt[], w: number, color: string, strength: number): void {
  ctx.fillStyle = rgba(color, strength);
  ctx.fill(ribbon(pts, pts.map((_, i) => (i && i < pts.length - 1 ? w : 0.4))));
}

// ------------------------------------------------------------------ from below

/** The corn sits under the third toe. */
export const CORN: Pt = [226, 172];

const SOLE = lazy(() =>
  smoothClosed([
    [104, 158], [98, 198], [106, 238], [126, 282], [139, 326], [139, 372], [133, 418], [139, 460], [164, 492], [203, 503], [243, 493],
    [267, 462], [272, 418], [270, 368], [275, 316], [289, 264], [303, 212], [306, 164], [294, 134], [262, 121], [224, 112], [180, 107], [134, 116], [112, 134],
  ]),
);

/** centre, half the width, half the height, tilt: the pads of the toes */
const PADS: [number, number, number, number, number][] = [
  [146, 72, 35, 39, -0.08],
  [198, 58, 19, 25, 0.02],
  [234, 65, 17.5, 23, 0.1],
  [267, 81, 16.5, 21, 0.2],
  [297, 107, 15.5, 19, 0.34],
];

/** Heel and ball: here the hard skin grows. */
export const HEEL = lazy(() => smoothClosed([[146, 394], [166, 384], [203, 381], [240, 384], [260, 394], [266, 420], [261, 456], [240, 484], [203, 495], [167, 484], [145, 456], [140, 420]]));
export const BALL = lazy(() => smoothClosed([[112, 158], [140, 146], [178, 152], [214, 146], [254, 150], [290, 156], [299, 184], [291, 216], [262, 226], [228, 214], [192, 218], [158, 234], [124, 228], [107, 196]]));

export function drawSole(ctx: Ctx, look: Look): void {
  const t = soleTones(look.skin);
  const deep = darken(t.shade, 0.35);
  const sole = SOLE();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // the toes stand a little behind the ball
  for (const [i, [x, y, rx, ry, turn]] of PADS.entries()) {
    const big = i === 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    const toe = smoothClosed(
      big
        ? [[0, -ry], [rx * 0.72, -ry * 0.72], [rx, 0], [rx * 0.86, ry * 0.7], [rx * 0.74, ry * 1.5], [-rx * 0.7, ry * 1.5], [-rx * 0.84, ry * 0.7], [-rx, 0], [-rx * 0.72, -ry * 0.72]]
        : [[0, -ry], [rx * 0.74, -ry * 0.7], [rx, 0], [rx * 0.8, ry * 0.72], [rx * 0.66, ry * 1.3], [rx * 0.7, ry * 2.5], [-rx * 0.7, ry * 2.5], [-rx * 0.66, ry * 1.3], [-rx * 0.8, ry * 0.72], [-rx, 0], [-rx * 0.74, -ry * 0.7]],
    );
    ctx.save();
    ctx.shadowColor = 'rgba(30,8,8,0.45)';
    ctx.shadowBlur = px(6);
    ctx.shadowOffsetX = px(2);
    ctx.shadowOffsetY = px(3);
    ctx.fillStyle = mix(t.base, t.shade, 0.22);
    ctx.fill(toe);
    ctx.restore();
    rim(ctx, toe, deep, rx * 0.5, 0.75);
    ctx.save();
    ctx.clip(toe);
    // the neck of the toe lies in the shade, the pad comes forward
    const neck = ctx.createLinearGradient(0, ry * 0.55, 0, ry * 1.5);
    neck.addColorStop(0, rgba(deep, 0));
    neck.addColorStop(1, rgba(deep, 0.5));
    ctx.fillStyle = neck;
    ctx.fillRect(-rx * 1.3, ry * 0.4, rx * 2.6, ry * 3);
    blob(ctx, 0, ry * 0.02, rx * 0.98, ry * 0.98, t.blush, 0.55);
    blob(ctx, -rx * 0.24, -ry * 0.3, rx * 0.66, ry * 0.6, t.light, 0.85);
    ctx.restore();
    ctx.restore();
  }

  ctx.save();
  ctx.shadowColor = 'rgba(30,8,8,0.5)';
  ctx.shadowBlur = px(18);
  ctx.shadowOffsetY = px(9);
  ctx.fillStyle = t.base;
  ctx.fill(sole);
  ctx.restore();
  ctx.save();
  ctx.clip(sole);
  // the arch bends away from you, ball and heel come forward
  blob(ctx, 118, 326, 78, 118, t.shade, 0.95, -0.12);
  blob(ctx, 172, 306, 92, 96, t.shade, 0.35);
  blob(ctx, 296, 330, 50, 150, t.shade, 0.45);
  blob(ctx, 164, 186, 78, 70, t.blush, 0.6);
  blob(ctx, 254, 184, 62, 62, t.blush, 0.55);
  blob(ctx, 204, 440, 78, 76, t.blush, 0.6);
  blob(ctx, 262, 326, 34, 96, t.blush, 0.28);
  blob(ctx, 150, 168, 56, 42, t.light, 0.62);
  blob(ctx, 246, 162, 52, 32, t.light, 0.5);
  blob(ctx, 192, 424, 54, 46, t.light, 0.6);
  ctx.restore();
  rim(ctx, sole, deep, 17, 0.7);
  // the ball throws a small shadow under the toes
  ctx.save();
  ctx.clip(sole);
  ctx.strokeStyle = rgba(deep, 0.034);
  for (let w = 2; w <= 30; w += 2) {
    ctx.lineWidth = w;
    ctx.stroke(smoothOpen([[104, 142], [134, 116], [180, 107], [224, 112], [262, 121], [296, 136]]));
  }
  // lines in the skin, like in a palm
  crease(ctx, [[176, 112], [190, 146], [196, 186], [186, 232], [170, 262]], 3, deep, 0.34);
  crease(ctx, [[262, 132], [252, 176], [256, 220], [248, 262]], 2.4, deep, 0.26);
  crease(ctx, [[120, 232], [150, 250], [186, 252]], 2.6, deep, 0.3);
  for (const [y, a, b] of [[282, 158, 232], [302, 150, 214], [324, 158, 238], [348, 152, 212]]) crease(ctx, [[a, y], [lerp(a, b, 0.5), y + 5], [b, y - 3]], 2, deep, 0.2);
  crease(ctx, [[150, 376], [200, 370], [254, 378]], 2.6, deep, 0.24);
  ctx.restore();
}

// ------------------------------------------------------------------ from above

export interface Toe {
  /** where it comes out of the foot, and its tip */
  from: Pt;
  to: Pt;
  /** half its width */
  r: number;
  /** half the width and half the length of the nail */
  nail: Pt;
}

export const TOES: readonly Toe[] = [
  { from: [106, 288], to: [92, 390], r: 37, nail: [23, 23] },
  { from: [172, 300], to: [172, 408], r: 25, nail: [14.5, 14.5] },
  { from: [229, 294], to: [237, 394], r: 23, nail: [13, 13] },
  { from: [280, 279], to: [297, 368], r: 21.5, nail: [12, 12] },
  { from: [325, 256], to: [353, 330], r: 20, nail: [11, 10.5] },
];

/** Down between two toes. */
export const GAPS: readonly Pt[] = [0, 1, 2, 3].map((i): Pt => {
  const [a, b] = [TOES[i], TOES[i + 1]];
  // halfway between the two edges, two thirds of the way down
  const at = (t: Toe, k: number): Pt => [lerp(t.from[0], t.to[0], k), lerp(t.from[1], t.to[1], k)];
  const [p, q] = [at(a, 0.52), at(b, 0.52)];
  const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const k = (a.r + (d - a.r - b.r) / 2) / d;
  return [lerp(p[0], q[0], k), lerp(p[1], q[1], k)];
});

/** Runs `draw` with (0, 0) in the middle of the nail and y towards the tip of the toe. */
export function onNail(ctx: Ctx, i: number, draw: () => void): void {
  const { from, to, nail } = TOES[i];
  const turn = Math.atan2(to[0] - from[0], to[1] - from[1]);
  ctx.save();
  ctx.translate(to[0], to[1]);
  ctx.rotate(-turn);
  ctx.translate(0, -nail[1] * 0.62);
  draw();
  ctx.restore();
}

/** A point of the foot, seen from the nail. */
export function toNail(i: number, x: number, y: number): Pt {
  const { from, to, nail } = TOES[i];
  const turn = Math.atan2(to[0] - from[0], to[1] - from[1]);
  const [dx, dy] = [x - to[0], y - to[1]];
  return [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn) + nail[1] * 0.62];
}

/** A nail around (0, 0), its free edge is at the bottom. */
export function nailPath([w, l]: Pt, grow = 0): Path2D {
  const [a, b] = [w + grow, l + grow];
  return smoothClosed([[-a * 0.94, -b * 0.62], [-a * 0.5, -b], [a * 0.5, -b], [a * 0.94, -b * 0.62], [a, b * 0.35], [a * 0.72, b * 0.94], [0, b * 1.1], [-a * 0.72, b * 0.94], [-a, b * 0.35]], 0.9);
}

const TOP = lazy(() =>
  smoothClosed([
    [122, -900], [112, -140], [100, -20], [82, 90], [62, 190], [58, 262], [76, 312], [146, 333], [214, 330], [270, 318], [318, 298], [350, 270], [347, 226], [328, 154], [300, 60], [286, -20], [282, -140], [280, -900],
  ]),
);

/** The big one is wide, the others get thick at the tip. */
function toeShape(t: Toe, big: boolean): { p: (along: number, across: number) => Pt; d: number; path: Path2D } {
  const [dx, dy] = [t.to[0] - t.from[0], t.to[1] - t.from[1]];
  const d = Math.hypot(dx, dy);
  const [ux, uy] = [dx / d, dy / d];
  /** along the toe, across it */
  const p = (along: number, across: number): Pt => [t.from[0] + ux * along - uy * across, t.from[1] + uy * along + ux * across];
  const { r } = t;
  const [neck, bulb] = big ? [0.94, 1.04] : [0.84, 1.05];
  const side = (k: 1 | -1): Pt[] => [p(-46, k * r * 0.9), p(d * 0.24, k * r * 0.9), p(d * 0.5, k * r * neck), p(d * 0.78, k * r * bulb), p(d + r * 0.18, k * r * bulb * 0.93), p(d + r * 0.72, k * r * 0.56)];
  return { p, d, path: smoothClosed([...side(1), p(d + r * 0.92, 0), ...side(-1).reverse()]) };
}

/** Paints `draw` on `sheet` and fades it in between `a` and `b`. */
function faded(ctx: Ctx, sheet: HTMLCanvasElement, a: Pt, b: Pt, draw: (c: Ctx) => void): void {
  const c = sheet.getContext('2d')!;
  c.save();
  c.clearRect(0, 0, sheet.width, sheet.height);
  c.setTransform(ctx.getTransform());
  c.save();
  draw(c);
  c.restore();
  const g = c.createLinearGradient(a[0], a[1], b[0], b[1]);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, 'rgba(0,0,0,1)');
  c.globalCompositeOperation = 'destination-in';
  c.fillStyle = g;
  c.fillRect(-1000, -1000, 3000, 3000);
  c.restore();
  ctx.save();
  ctx.resetTransform();
  ctx.drawImage(sheet, 0, 0);
  ctx.restore();
}

/** The foot from above, with the toes a bit apart. */
export function drawTop(ctx: Ctx, look: Look): void {
  const s = look.skin;
  const deep = darken(s.shade, 0.3);
  const top = TOP();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const toes = TOES.map((t, i) => ({ t, ...toeShape(t, !i) }));
  const sheet = document.createElement('canvas');
  sheet.width = ctx.canvas.width;
  sheet.height = ctx.canvas.height;
  // one shadow on the towel under everything
  ctx.save();
  ctx.shadowColor = 'rgba(20,20,30,0.5)';
  ctx.shadowBlur = px(20);
  ctx.shadowOffsetY = px(11);
  ctx.fillStyle = s.base;
  for (const path of [top, ...toes.map((x) => x.path)]) ctx.fill(path);
  ctx.restore();

  ctx.fillStyle = s.base;
  ctx.fill(top);
  ctx.save();
  ctx.clip(top);
  // the back of the foot is round: light in the middle, dark at the sides
  blob(ctx, 54, 110, 92, 260, s.shade, 0.9);
  blob(ctx, 346, 100, 96, 240, s.shade, 0.95);
  blob(ctx, 184, 60, 84, 200, s.light, 0.9);
  blob(ctx, 128, 250, 74, 52, s.light, 0.5);
  blob(ctx, 246, 268, 90, 36, s.light, 0.3);
  // sinews run to the toes
  for (const [a, b] of [[[166, 40], [172, 296]], [[194, 40], [226, 288]], [[218, 46], [276, 272]], [[238, 60], [318, 250]]] as [Pt, Pt][]) {
    const line: Pt[] = [a, [lerp(a[0], b[0], 0.42) - 3, lerp(a[1], b[1], 0.5)], b];
    crease(ctx, line.map(([x, y]): Pt => [x + 7, y + 2]), 13, s.shade, 0.24);
    crease(ctx, line, 9, s.light, 0.34);
  }
  // two veins
  crease(ctx, [[120, 20], [132, 80], [122, 130], [140, 176], [134, 214]], 4.5, mix(s.shade, '#5B7C9A', 0.5), 0.3);
  crease(ctx, [[132, 80], [160, 118], [168, 150]], 3.5, mix(s.shade, '#5B7C9A', 0.5), 0.26);
  ctx.restore();
  rim(ctx, top, deep, 20, 0.5);
  // deep and dark between the toes
  for (let i = 0; i < 4; i++) {
    const [a, b] = [toes[i], toes[i + 1]];
    const [pa, pb] = [a.p(a.d * 0.16, -a.t.r * 0.9), b.p(b.d * 0.16, b.t.r * 0.9)];
    blob(ctx, (pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2 + 4, 15, 30, darken(deep, 0.3), 0.9, -0.06 - i * 0.09);
  }

  for (const { t, p, d, path } of [...toes].reverse()) {
    const { r } = t;
    faded(ctx, sheet, p(-34, 0), p(2, 0), (c) => {
      c.fillStyle = s.base;
      c.fill(path);
    });
    faded(ctx, sheet, p(0, 0), p(d * 0.46, 0), (c) => {
      c.clip(path);
      // round like a sausage, the light comes from above
      const [a, b] = [p(d * 0.5, r * 1.08), p(d * 0.5, -r * 1.08)];
      const g = c.createLinearGradient(a[0], a[1], b[0], b[1]);
      g.addColorStop(0, rgba(deep, 0.72));
      g.addColorStop(0.2, rgba(s.shade, 0.42));
      g.addColorStop(0.4, rgba(s.light, 0.42));
      g.addColorStop(0.62, rgba(s.light, 0.3));
      g.addColorStop(0.84, rgba(s.shade, 0.5));
      g.addColorStop(1, rgba(deep, 0.78));
      c.fillStyle = g;
      c.fillRect(-200, -200, 900, 900);
      rim(c, path, deep, 4, 0.25);
    });
    ctx.save();
    ctx.clip(path);
    // red tip, bright knuckle
    const tip = p(d + r * 0.5, 0);
    blob(ctx, tip[0], tip[1], r * 1.2, r * 0.9, s.blush, 0.66);
    const joint = p(d * 0.4, r * 0.08);
    blob(ctx, joint[0], joint[1], r * 0.8, r * 0.46, s.light, 0.7);
    for (const [k, w] of [[0.33, 0.44], [0.4, 0.58], [0.47, 0.46]]) crease(ctx, [p(d * k, r * w), p(d * k + 3.2, 0), p(d * k, -r * w)], r * 0.08, deep, 0.4);
    ctx.restore();
    onNail(ctx, TOES.indexOf(t), () => {
      // the nail lies in a small bed of skin
      ctx.fillStyle = rgba(deep, 0.5);
      ctx.fill(nailPath(t.nail, r * 0.07));
      ctx.fillStyle = rgba(s.light, 0.75);
      ctx.fill(nailPath([t.nail[0] * 1.02, t.nail[1] * 1.03]));
    });
  }
}

/** What grew there for years: thick, yellow, with ridges and black rims. */
export function drawOldNail(ctx: Ctx, i: number): void {
  const { nail } = TOES[i];
  const [w, l] = nail;
  onNail(ctx, i, () => {
    const path = nailPath(nail);
    const horn = ctx.createLinearGradient(-w, -l, w * 0.7, l);
    horn.addColorStop(0, '#E9D9A6');
    horn.addColorStop(0.5, '#CFAE62');
    horn.addColorStop(1, '#A47F38');
    ctx.fillStyle = horn;
    ctx.fill(path);
    ctx.save();
    ctx.clip(path);
    blob(ctx, w * 0.42, -l * 0.1, w * 0.75, l * 0.8, '#7C6A22', 0.75);
    blob(ctx, -w * 0.6, l * 0.55, w * 0.55, l * 0.6, '#8E5F2A', 0.6);
    // ridges
    for (let k = -3; k <= 3; k++) {
      const x = (k / 3.6) * w;
      crease(ctx, [[x * 0.86, -l], [x + (k % 2 ? 0.05 : -0.05) * w, 0], [x * 0.96, l * 1.1]], w * 0.09, k % 2 ? '#7A5B22' : '#F6EBC4', 0.5);
    }
    // black dirt under the edge, never the same height
    ctx.fillStyle = '#21160F';
    ctx.fill(smoothClosed([[-w * 1.1, l * 0.62], [-w * 0.62, l * 0.76], [-w * 0.2, l * 0.98], [w * 0.16, l * 0.84], [w * 0.55, l * 0.86], [w * 1.1, l * 0.5], [w * 1.1, l * 1.5], [-w * 1.1, l * 1.5]]));
    ctx.fillStyle = 'rgba(120,96,60,0.9)';
    for (const [x, y, r] of [[-0.4, 0.98, 0.07], [0.1, 0.99, 0.09], [0.5, 0.94, 0.06]]) ctx.fill(circle(x * w, y * l, r * w));
    ctx.restore();
    ctx.strokeStyle = 'rgba(82,54,18,0.75)';
    ctx.lineWidth = Math.max(0.7, w * 0.055);
    ctx.stroke(path);
    crease(ctx, [[-w * 0.55, -l * 0.62], [-w * 0.62, -l * 0.1], [-w * 0.6, l * 0.3]], w * 0.13, '#FFF9DD', 0.65);
  });
}

/** Light on fresh polish. */
export function drawGloss(ctx: Ctx, i: number, strength: number): void {
  const { nail } = TOES[i];
  const [w, l] = nail;
  onNail(ctx, i, () => {
    ctx.save();
    ctx.globalAlpha *= strength;
    const path = nailPath(nail);
    ctx.clip(path);
    const round = ctx.createLinearGradient(-w, 0, w, 0);
    round.addColorStop(0, 'rgba(0,0,0,0.28)');
    round.addColorStop(0.3, 'rgba(255,255,255,0.12)');
    round.addColorStop(0.7, 'rgba(0,0,0,0)');
    round.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = round;
    ctx.fillRect(-w * 1.2, -l * 1.2, w * 2.4, l * 2.6);
    ctx.fillStyle = 'rgba(255,255,255,0.86)';
    ctx.fill(ribbon([[-w * 0.5, -l * 0.62], [-w * 0.6, -l * 0.15], [-w * 0.56, l * 0.34]], [w * 0.12, w * 0.24, w * 0.08]));
    ctx.fill(ellipse(-w * 0.4, l * 0.62, w * 0.1, w * 0.08));
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fill(ellipse(w * 0.34, l * 0.72, w * 0.42, l * 0.14, -0.35));
    ctx.restore();
  });
}

/** A fluffy towel, it fills the whole mirror. */
export function drawTowel(ctx: Ctx, x0: number, y0: number, w: number, h: number): void {
  ctx.fillStyle = '#A5D4C8';
  ctx.fillRect(x0, y0, w, h);
  // little loops, row by row
  const [dx, dy] = [7, 6];
  for (const [color, ox, oy] of [['rgba(52,112,102,0.2)', 1.2, 1.4], ['rgba(235,252,247,0.5)', 0, 0]] as const) {
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let j = Math.floor(y0 / dy); j * dy < y0 + h + dy; j++)
      for (let i = Math.floor(x0 / dx); i * dx < x0 + w + dx; i++) {
        const [x, y] = [i * dx + (j % 2 ? dx / 2 : 0) + ox, j * dy + oy];
        ctx.moveTo(x + 2.2, y);
        ctx.ellipse(x, y, 2.2, 1.5, 0, 0, Math.PI * 2);
      }
    ctx.fill();
  }
  // two woven stripes
  for (const [y, t] of [[424, 17], [452, 6]]) {
    ctx.fillStyle = '#F6F1E8';
    ctx.fillRect(x0, y, w, t);
    ctx.fillStyle = 'rgba(80,120,112,0.28)';
    ctx.fillRect(x0, y, w, 1);
    ctx.fillRect(x0, y + t, w, 1.4);
    for (let x = Math.floor(x0 / 4) * 4; x < x0 + w; x += 4) ctx.fillRect(x, y, 0.7, t);
  }
}
