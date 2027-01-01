// A bare belly from the rolled up shirt down to the jeans, in a space of about 400 x 520 units.
// What is stuck in the belly button lies in navel.ts, here are only the clean one and the gunk.

import { ellipse, smoothClosed, smoothOpen, type Pt } from './geom';
import { px, ribbon, type Look } from './face';
import { blob, crease, lazy, rim } from './foot-art';
import type { Box } from './closeup';
import { darken, lighten, mix, rgba } from '../game/color';
import { makeRng, pick, range, type Rng } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

/** The middle of everything. */
export const NAVEL: Pt = [200, 252];
const [NX, NY] = NAVEL;

export const GUNK_BOX = { x: 116, y: 174, w: 168, h: 164, q: 2.5 } as const satisfies Box & { q: number };
/** Here the lid is. */
export const HOOD_BOX: Box = { x: 138, y: 188, w: 124, h: 92 };
/** rings of gunk: how far away from the middle, and how many places the swab has to reach there */
const RINGS: readonly Pt[] = [[10, 5], [27, 10], [44, 14], [57, 14]];
/** A belly button is a bit lower than it is wide. */
const FLAT = 0.9;
export const GUNK: Pt[] = RINGS.flatMap(([r, n]) => Array.from({ length: n }, (_, i): Pt => [NX + Math.cos((i / n) * 2 * Math.PI) * r, NY + 2 + Math.sin((i / n) * 2 * Math.PI) * r * FLAT]));

const around = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [NX + x, NY + y]);
export const HOLE = lazy(() => smoothClosed(around([[0, -37], [26, -33], [43, -15], [45, 7], [34, 27], [15, 38], [0, 41], [-15, 38], [-34, 27], [-45, 7], [-43, -15], [-26, -33]])));
/** A roll of skin hangs over the upper edge. In the middle it hangs lowest. */
const LIP: Pt[] = [[-56, -25], [-40, -24], [-24, -19], [-6, -13], [8, -12], [24, -18], [40, -24], [56, -25]];
const HOOD = lazy(() => smoothClosed(around([[-56, -36], [-34, -50], [0, -56], [34, -50], [56, -36], ...[...LIP].reverse()])));

// ------------------------------------------------------------------ the belly

const JEANS = ['#3F5F8C', '#2B2F3A', '#8A7A5C', '#5B6E52', '#6E7F96'];
/** down to here hangs the shirt, and from here on there are jeans */
const [SHIRT, WAIST] = [98, 436];

/** Fills all of `box`, however wide the mirror is. */
export function drawBelly(ctx: Ctx, look: Look, box: Box): void {
  const r = makeRng((look.seed ^ 0xbe11) >>> 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  drawSkin(ctx, look, box);
  drawHole(ctx, look);
  drawHair(ctx, look, r);
  drawJeans(ctx, pick(r, JEANS), box);
  drawShirt(ctx, look.top, box);
}

function drawSkin(ctx: Ctx, look: Look, box: Box): void {
  const { base, shade, light, blush } = look.skin;
  const deep = darken(shade, 0.35);
  ctx.fillStyle = base;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  // round: to both sides it gets darker
  const across = ctx.createLinearGradient(-30, 0, 430, 0);
  for (const [at, color, a] of [[0, deep, 0.8], [0.17, shade, 0.55], [0.4, shade, 0], [0.62, shade, 0], [0.84, shade, 0.6], [1, deep, 0.85]] as const) across.addColorStop(at, rgba(color, a));
  ctx.fillStyle = across;
  ctx.fillRect(box.x, box.y, box.w, box.h);
  blob(ctx, 158, 212, 150, 96, light, 0.62);
  blob(ctx, 150, 336, 112, 62, light, 0.5);
  blob(ctx, 270, 330, 90, 54, light, 0.3);
  blob(ctx, NX, 268, 128, 104, blush, 0.3);
  // one roll lies on the next
  for (const [y, bend, k] of [[150, 20, 1], [386, 26, 0.9]]) {
    const at = (x: number): Pt => [x, y + bend * (1 - ((x - NX) / 190) ** 2) - bend];
    blob(ctx, NX, y + 13, 190, 17, shade, 0.75 * k);
    blob(ctx, NX, y - 20, 168, 18, light, 0.5 * k);
    crease(ctx, [14, 70, 130, 200, 270, 330, 386].map(at), 4.6, deep, 0.42 * k);
  }
  blob(ctx, NX, 420, 190, 20, light, 0.4);
  // pores and moles
  const r = makeRng((look.seed ^ 0x70e5) >>> 0);
  for (let i = 0; i < 260; i++) {
    ctx.fillStyle = rgba(i % 2 ? deep : light, 0.16);
    ctx.fill(ellipse(range(r, 20, 380), range(r, 112, 432), 0.9, 0.7));
  }
  for (let i = 0; i < 5; i++) {
    const s = range(r, 1, 2.2);
    ctx.fillStyle = rgba(mix(shade, '#3A1C12', 0.65), 0.8);
    ctx.fill(ellipse(NX + (i % 2 ? -1 : 1) * range(r, 74, 150), range(r, 124, 410), s, s * 0.86, r() * 3));
  }
}

/** Folds run down from the edge to a small knot. */
function drawHole(ctx: Ctx, look: Look): void {
  const { shade, light, blush } = look.skin;
  const deep = darken(shade, 0.35);
  const sore = mix(shade, '#B04040', 0.35);
  blob(ctx, NX, NY + 4, 100, 88, deep, 0.5);
  // sore all around, and the lower lip catches the light
  blob(ctx, NX, NY + 2, 80, 70, '#A3202C', 0.36);
  blob(ctx, NX - 4, NY + 55, 58, 15, light, 0.85);
  blob(ctx, NX, NY + 46, 44, 8, blush, 0.6);
  const hole = HOLE();
  const g = ctx.createRadialGradient(NX + 2, NY + 11, 3, NX, NY + 4, 48);
  g.addColorStop(0, '#3A0F12');
  g.addColorStop(0.34, mix(darken(shade, 0.5), '#6E1A20', 0.5));
  g.addColorStop(0.72, darken(sore, 0.2));
  g.addColorStop(1, mix(sore, light, 0.2));
  ctx.fillStyle = g;
  ctx.fill(hole);
  ctx.save();
  ctx.clip(hole);
  const r = makeRng((look.seed ^ 0xf01d) >>> 0);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + range(r, -0.2, 0.2);
    const [from, to, bend] = [range(r, 40, 47), range(r, 9, 17), range(r, -5, 5)];
    const fold = (side: number): Pt[] => [from, (from + to) / 2, to].map((d, k): Pt => [NX + 1 + Math.cos(a) * d - Math.sin(a) * ((k === 1 ? bend : 0) + side), NY + 7 + (Math.sin(a) * d + Math.cos(a) * ((k === 1 ? bend : 0) + side)) * FLAT]);
    crease(ctx, fold(0), 6.5, '#2A0A0C', 0.55);
    crease(ctx, fold(4.6), 4.4, mix(light, '#F0A090', 0.4), 0.42);
  }
  // the knot where she was once tied up
  for (const [x, y, w] of [[-5, 9, 8], [6, 7, 7], [1, 15, 7.5]]) {
    blob(ctx, NX + x, NY + y + 2, w * 1.25, w, '#22070A', 0.7);
    blob(ctx, NX + x - 1, NY + y, w, w * 0.8, mix(sore, blush, 0.4), 0.95);
    blob(ctx, NX + x - 2, NY + y - 2, w * 0.5, w * 0.34, light, 0.7);
  }
  // the lid throws a shadow
  blob(ctx, NX, NY - 32, 58, 30, '#140305', 0.85);
  ctx.restore();
  rim(ctx, hole, '#3A0D10', 7, 0.5);
}

/** The upper edge. It lies over whatever is in there. Needs a canvas of its own. */
export function drawHood(ctx: Ctx, look: Look): void {
  const { base, shade, light, blush } = look.skin;
  const hood = HOOD();
  ctx.save();
  ctx.clip(HOLE());
  for (const [dy, a] of [[12, 0.28], [6, 0.5]]) {
    ctx.save();
    ctx.translate(0, dy);
    ctx.fillStyle = `rgba(16,3,4,${a})`;
    ctx.fill(hood);
    ctx.restore();
  }
  ctx.restore();
  const g = ctx.createLinearGradient(0, NY - 56, 0, NY - 12);
  g.addColorStop(0, rgba(base, 0));
  g.addColorStop(0.3, rgba(mix(base, blush, 0.2), 0.9));
  g.addColorStop(0.72, mix(base, blush, 0.35));
  g.addColorStop(1, darken(shade, 0.1));
  ctx.fillStyle = g;
  ctx.fill(hood);
  ctx.save();
  ctx.clip(hood);
  blob(ctx, NX - 6, NY - 33, 34, 10, light, 0.8);
  ctx.restore();
  crease(ctx, around(LIP), 2.4, darken(shade, 0.5), 0.6);
  // at both ends it melts into the belly
  ctx.globalCompositeOperation = 'destination-in';
  const fade = ctx.createLinearGradient(NX - 54, 0, NX + 54, 0);
  for (const [at, a] of [[0, 0], [0.2, 1], [0.8, 1], [1, 0]]) fade.addColorStop(at, `rgba(0,0,0,${a})`);
  ctx.fillStyle = fade;
  ctx.fillRect(HOOD_BOX.x, HOOD_BOX.y, HOOD_BOX.w, HOOD_BOX.h);
  ctx.globalCompositeOperation = 'source-over';
}

/** Fluffy all over, and a thick row runs down. */
function drawHair(ctx: Ctx, look: Look, r: Rng): void {
  const color = mix(look.browColor ?? '#3A2418', '#2A1810', 0.3);
  const hair = (x: number, y: number, a: number, long: number, bend: number, w: number, alpha: number) => {
    const [dx, dy] = [Math.cos(a), Math.sin(a)];
    crease(ctx, [[x, y], [x + dx * long * 0.5 - dy * bend, y + dy * long * 0.5 + dx * bend], [x + dx * long, y + dy * long]], w, color, alpha);
  };
  for (let i = 0; i < 190; i++) {
    const a = r() * Math.PI * 2;
    const d = 56 + 92 * r() ** 1.6;
    hair(NX + Math.cos(a) * d, NY + Math.sin(a) * d * 0.94, a + range(r, 0, 0.9) * Math.cos(a), range(r, 6, 13), range(r, -2, 2), 0.8, range(r, 0.2, 0.5));
  }
  for (let i = 0; i < 46; i++) {
    const down = r();
    const side = range(r, -1, 1);
    hair(NX + side * (9 + 12 * down), NY + 60 + down * 116, Math.PI / 2 - side * range(r, 0.1, 0.8), range(r, 9, 19), range(r, -4, 4), 1.05, 0.6);
  }
}

// ------------------------------------------------------------------ what she wears

/** Rolled up, and two clothes pegs hold it there. */
function drawShirt(ctx: Ctx, color: string, box: Box): void {
  const [dark, bright] = [darken(color, 0.42), lighten(color, 0.24)];
  const [left, right] = [box.x - 12, box.x + box.w + 12];
  const shadow = ctx.createLinearGradient(0, SHIRT - 2, 0, SHIRT + 28);
  shadow.addColorStop(0, 'rgba(36,10,8,0.5)');
  shadow.addColorStop(1, 'rgba(36,10,8,0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(box.x, SHIRT - 2, box.w, 30);
  ctx.fillStyle = color;
  ctx.fillRect(box.x, Math.min(box.y, 0), box.w, 76 - Math.min(box.y, 0));
  for (let x = left; x < right; x += 27) {
    const sway = ((x * 7) % 13) - 6;
    crease(ctx, [[x, box.y - 20], [x + sway, 20], [x + sway * 2, 72]], 9, dark, 0.34);
    crease(ctx, [[x + 9, box.y - 20], [x + 9 + sway, 20], [x + 9 + sway * 2, 72]], 5, bright, 0.3);
  }
  const wave = (y: number, high: number, phase: number): Pt[] => Array.from({ length: Math.ceil((right - left) / 24) + 1 }, (_, i) => [left + i * 24, y + Math.sin(i * 1.15 + phase) * high]);
  const roll = smoothClosed([...wave(60, 2.4, 0), ...wave(SHIRT, 2.8, 1.4).reverse()]);
  const g = ctx.createLinearGradient(0, 57, 0, SHIRT + 2);
  for (const [at, c] of [[0, darken(color, 0.3)], [0.14, color], [0.36, bright], [0.66, color], [1, dark]] as const) g.addColorStop(at, c);
  ctx.save();
  ctx.shadowColor = 'rgba(30,8,8,0.5)';
  ctx.shadowBlur = px(6);
  ctx.shadowOffsetY = px(3);
  ctx.fillStyle = g;
  ctx.fill(roll);
  ctx.restore();
  for (let x = left + 8; x < right; x += 21) {
    const lean = ((x * 5) % 11) - 2;
    crease(ctx, [[x, 64], [x + lean, 78], [x + lean * 1.6, 95]], 3.6, dark, 0.42);
    crease(ctx, [[x + 4, 66], [x + 4 + lean, 78], [x + 4 + lean * 1.6, 92]], 2, bright, 0.5);
  }
  drawPeg(ctx, 104, -0.09);
  drawPeg(ctx, 297, 0.12);
}

function drawPeg(ctx: Ctx, x: number, turn: number): void {
  ctx.save();
  ctx.translate(x, 78);
  ctx.rotate(turn);
  const half = (side: number, fill: string) => {
    const p = smoothClosed([[side * 0.6, -35], [side * 7, -37], [side * 9, -30], [side * 6.5, -8], [side * 8, 12], [side * 6.4, 34], [side * 1, 35], [side * 0.6, 10]], 0.7);
    ctx.fillStyle = fill;
    ctx.fill(p);
  };
  ctx.save();
  ctx.shadowColor = 'rgba(20,8,6,0.5)';
  ctx.shadowBlur = px(5);
  ctx.shadowOffsetX = px(2);
  ctx.shadowOffsetY = px(3);
  half(1, '#B98748');
  ctx.restore();
  half(1, '#C99656');
  half(-1, '#E6BC7E');
  ctx.strokeStyle = 'rgba(110,68,26,0.45)';
  ctx.lineWidth = 0.7;
  for (const dx of [-5.6, -3.4, 3.2, 5.4]) ctx.stroke(smoothOpen([[dx, -32], [dx * 0.86, -6], [dx, 30]]));
  ctx.strokeStyle = '#737C86';
  ctx.lineWidth = 3.4;
  ctx.stroke(ellipse(0, -5, 6.4, 4.4));
  ctx.strokeStyle = '#E3E8EC';
  ctx.lineWidth = 1.3;
  ctx.stroke(ellipse(-0.5, -5.8, 6.2, 4));
  ctx.restore();
}

/** They are a bit too tight. */
function drawJeans(ctx: Ctx, color: string, box: Box): void {
  const [dark, bright] = [darken(color, 0.4), lighten(color, 0.3)];
  const [left, right, low] = [box.x - 12, box.x + box.w + 12, Math.max(box.y + box.h, 560)];
  const over = ctx.createLinearGradient(0, WAIST - 16, 0, WAIST + 2);
  over.addColorStop(0, 'rgba(40,12,10,0)');
  over.addColorStop(1, 'rgba(40,12,10,0.5)');
  ctx.fillStyle = over;
  ctx.fillRect(box.x, WAIST - 16, box.w, 20);
  const edge = (y: number): Pt[] => [left, 40, NX, 360, right].map((x) => [x, y + 5 - 9 * Math.min(1, ((x - NX) / 190) ** 2)]);
  const line = edge(WAIST);
  const cloth = new Path2D();
  cloth.addPath(smoothOpen(line));
  cloth.lineTo(right, low);
  cloth.lineTo(left, low);
  cloth.closePath();
  ctx.fillStyle = color;
  ctx.fill(cloth);
  const seam = (y: number, w: number, c: string, dash: number[] = []) => {
    ctx.strokeStyle = c;
    ctx.lineWidth = w;
    ctx.setLineDash(dash);
    ctx.stroke(smoothOpen(edge(y)));
    ctx.setLineDash([]);
  };
  seam(WAIST + 1, 2.6, bright);
  seam(WAIST + 46, 5, dark);
  seam(WAIST + 43, 1.6, bright);
  for (const y of [7, 37, 53]) seam(WAIST + y, 1.5, '#E0A84E', [5, 3.4]);
  for (const x of [92, 308]) {
    ctx.fillStyle = dark;
    ctx.fillRect(x - 9, WAIST - 2, 20, 56);
    ctx.fillStyle = mix(color, bright, 0.35);
    ctx.fillRect(x - 10, WAIST - 4, 18, 55);
  }
  ctx.fillStyle = '#6E4A14';
  ctx.fill(ellipse(NX + 0.8, WAIST + 27, 12.6, 12.4));
  ctx.fillStyle = '#D2A24A';
  ctx.fill(ellipse(NX, WAIST + 26, 12, 11.8));
  ctx.fillStyle = '#F4D58C';
  ctx.fill(ellipse(NX - 2.4, WAIST + 23.4, 6.4, 5.4));
}

// ------------------------------------------------------------------ the gunk

const BROWN = ['#6B3D14', '#7E4E1A', '#99651F', '#70430F', '#8A5A2A'];

/** It sits in every fold, it runs over the edge, and it is as old as she is. */
export function paintGunk(ctx: Ctx, r: Rng): void {
  const spots = Array.from({ length: 150 }, (_, i) => {
    const a = r() * Math.PI * 2;
    // most of it at the edge, and here and there it got out
    const d = i % 5 ? range(r, 24, 54) : range(r, 2, 30);
    const far = d + (Math.sin(a * 5 + 1) + 1) * 4;
    return { x: NX + Math.cos(a) * far, y: NY + 3 + Math.sin(a) * far * FLAT, rx: range(r, 5, 12), ry: range(r, 3.4, 7.4), a: a + Math.PI / 2, color: pick(r, BROWN) };
  });
  // it ran down and dried
  const runs: [number, number, number][] = [[-22, 62, 7], [6, 76, 9], [27, 58, 6]];
  const coat = (dx: number, dy: number, grow: number, tint: (c: string) => string) => {
    for (const s of spots) {
      ctx.fillStyle = tint(s.color);
      ctx.fill(ellipse(s.x + dx, s.y + dy, Math.max(0.6, s.rx + grow), Math.max(0.5, s.ry + grow), s.a));
    }
    for (const [x, end, w] of runs) {
      ctx.fillStyle = tint(BROWN[1]);
      ctx.fill(ribbon([[NX + x + dx, NY + 34 + dy], [NX + x + 1.5 + dx, NY + (34 + end) / 2 + dy], [NX + x + 1 + dx, NY + end + dy]], [w + 5 + grow, w * 0.7 + grow, w + grow]));
    }
  };
  coat(1.4, 2.2, 1.2, () => '#2E1606');
  coat(0, 0, 0, (c) => c);
  coat(-1.4, -1.8, -2.8, (c) => mix(c, '#D89A3C', 0.55));
  // like old cheese
  for (let i = 0; i < 46; i++) {
    const s = spots[i * 3];
    const [x, y, w] = [s.x + range(r, -4, 4), s.y + range(r, -3, 3), range(r, 1.2, 4)];
    ctx.fillStyle = 'rgba(70,36,10,0.55)';
    ctx.fill(ellipse(x + 0.8, y + 1, w, w * 0.7, s.a));
    ctx.fillStyle = pick(r, ['#F0E2A8', '#DDBE6C', '#F7EFCB']);
    ctx.fill(ellipse(x, y, w, w * 0.66, s.a));
  }
  // wet
  for (let i = 0; i < 40; i++) {
    const s = spots[i * 3 + 1];
    ctx.fillStyle = `rgba(255,246,220,${range(r, 0.5, 0.95)})`;
    ctx.fill(ellipse(s.x - 2, s.y - 2.4, range(r, 1.4, 4.2), range(r, 0.6, 1.3), s.a));
  }
  for (const [x, end] of runs) {
    ctx.fillStyle = 'rgba(255,246,220,0.85)';
    ctx.fill(ellipse(NX + x - 1, NY + end - 5, 1.2, 3.2, 0.1));
  }
  // hairs are glued into it
  for (let i = 0; i < 9; i++) {
    const s = spots[i * 11];
    crease(ctx, [[s.x - 9, s.y + 2], [s.x, s.y - 5], [s.x + 6, s.y + 2], [s.x + 12, s.y - 3]], 1, '#1C0E08', 0.8);
  }
}
