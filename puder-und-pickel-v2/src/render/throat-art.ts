// A mouth, wide open and very near: lips, teeth, tongue, and everything behind them.
// About 400 x 520 units, the throat in the middle. What sits in the throat lies in throat.ts, here is only the clean one and the coat.

import { clamp, ellipse, lerp, smoothClosed, smoothOpen, type Pt } from './geom';
import { px, ribbon, type Look } from './face';
import { blob, crease, lazy, rim } from './foot-art';
import type { Box } from './closeup';
import { darken, lighten, mix, rgba } from '../game/color';
import { makeRng, range, type Rng } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

const CX = 200;
const INK = '#2A0409';
const TONSILS = 0x7057;

/** The right half from top to bottom, and the same on the left. */
const both = (half: Pt[]): Pt[] => [...half, ...half.slice(1, -1).reverse().map(([x, y]): Pt => [CX * 2 - x, y])];

const gap = lazy(() => smoothClosed(both([[200, 73], [252, 80], [302, 112], [331, 172], [337, 250], [322, 330], [284, 392], [238, 421], [200, 427]])));
const lips = lazy(() => smoothClosed(both([[200, 51], [219, 38], [254, 36], [306, 58], [351, 108], [375, 184], [379, 262], [360, 348], [316, 426], [256, 473], [200, 483]])));
/** behind this edge it goes down */
const arch = lazy(() => smoothClosed(both([[200, 170], [228, 157], [262, 158], [298, 184], [314, 236], [310, 296], [292, 350], [248, 372], [200, 376]])));
const tongue = lazy(() => smoothClosed(both([[200, 300], [236, 300], [267, 312], [286, 338], [280, 372], [254, 402], [226, 417], [200, 420]])));

export const TONGUE_BOX = { x: 104, y: 290, w: 192, h: 136, q: 2.5 } as const satisfies Box & { q: number };
/** Everything behind the lips, and a bit more: it moves when she gags, and nothing else may shine through. */
export const DEEP_BOX: Box = { x: -10, y: 30, w: 420, h: 460 };
/** Here the coat has to go. What is behind the lower teeth nobody can reach. */
export const COAT: Pt[] = Array.from({ length: 11 * 6 }, (_, i): Pt => [120 + (i % 11) * 16, 309 + Math.floor(i / 11) * 15]).filter(([x, y]) => ((x - CX) / 85) ** 2 + ((y - 356) / 56) ** 2 < 0.88);

// ------------------------------------------------------------------ behind the teeth

/** Roof, tonsils and the way down. */
export function drawDeep(ctx: Ctx): void {
  const r = makeRng(TONSILS);
  const wet = ctx.createRadialGradient(CX, 262, 70, CX, 250, 205);
  wet.addColorStop(0, '#7A1826');
  wet.addColorStop(0.5, '#A83A48');
  wet.addColorStop(1, '#D0707A');
  ctx.fillStyle = wet;
  ctx.fillRect(-900, -900, 2200, 2400);
  drawRoof(ctx);
  drawWay(ctx, r);
  for (const side of [-1, 1]) drawTonsil(ctx, side);
  // the edge in front of them
  rim(ctx, arch(), INK, 15, 0.85);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#8E2735';
  ctx.lineWidth = 9;
  ctx.stroke(arch());
  ctx.strokeStyle = '#DB7480';
  ctx.lineWidth = 5.5;
  ctx.stroke(arch());
  ctx.strokeStyle = 'rgba(255,214,216,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke(smoothOpen([[92, 262], [90, 214], [108, 178], [140, 157], [172, 158]]));
  ctx.stroke(smoothOpen([[230, 156], [262, 156], [294, 178], [306, 204]]));
}

/** What lies on top of all that as long as there are stones in it: sore and red, with snot and white spots. */
export function drawSick(ctx: Ctx): void {
  const r = makeRng(0x51c);
  ctx.save();
  ctx.clip(arch());
  blob(ctx, CX, 236, 120, 110, '#8A0016', 0.3);
  for (const side of [-1, 1]) {
    const [x, y] = [CX + side * 79, 238];
    blob(ctx, x, y, 36, 58, '#B0001E', 0.55);
    // pus under the skin
    for (let i = 0; i < 12; i++) {
      const [bx, by] = [x + range(r, -23, 23), y + range(r, -42, 42)];
      blob(ctx, bx, by, 4.4, 3.8, '#8A1020', 0.5);
      ctx.fillStyle = '#F2E6A6';
      ctx.fill(ellipse(bx, by, range(r, 0.9, 2), range(r, 0.8, 1.5)));
    }
  }
  // snot from above
  for (const [x, w, end] of [[176, 9, 312], [226, 6.5, 266]]) {
    const way: Pt[] = [[x, 166], [x + 2, 198], [x - 3, 232], [x + 2, end - 14], [x, end]];
    const wide = [w * 0.6, w * 0.75, w * 0.6, w * 1.3, w * 0.9];
    ctx.fillStyle = 'rgba(50,40,6,0.45)';
    ctx.fill(ribbon(way.map(([a, b]): Pt => [a + 1.8, b + 2.4]), wide));
    ctx.fillStyle = 'rgba(184,180,80,0.9)';
    ctx.fill(ribbon(way, wide));
    ctx.fillStyle = 'rgba(250,248,196,0.75)';
    ctx.fill(ribbon(way.map(([a, b]): Pt => [a - w * 0.2, b - 2]), [0.5, 1.5, 1.1, 2.4, 0.6]));
  }
  ctx.restore();
}

/** Ridges, like in the sand. */
function drawRoof(ctx: Ctx): void {
  blob(ctx, CX, 118, 110, 44, '#F0A0A6', 0.75);
  for (let i = 0; i < 5; i++) {
    const [y, w] = [99 + i * 12, 40 + i * 9];
    for (const side of [-1, 1]) {
      const way: Pt[] = [[CX + side * 5, y + 4], [CX + side * w * 0.45, y - 3], [CX + side * w, y + 7]];
      crease(ctx, way, 4.4, '#8E3340', 0.5);
      crease(ctx, way.map(([x, v]): Pt => [x, v - 3]), 2.4, '#FFD3D3', 0.6);
    }
  }
  crease(ctx, [[CX, 92], [CX + 1, 125], [CX, 156]], 3, '#8E3340', 0.5);
  for (const side of [-1, 1]) blob(ctx, CX + side * 84, 176, 34, 22, '#F2A3A9', 0.55, side * 0.8);
}

/** The wall at the back: red and bumpy. */
function drawWay(ctx: Ctx, r: Rng): void {
  ctx.save();
  ctx.clip(arch());
  const g = ctx.createRadialGradient(CX, 232, 12, CX, 246, 118);
  g.addColorStop(0, '#A02C3B');
  g.addColorStop(0.42, '#7C1625');
  g.addColorStop(1, '#3A040D');
  ctx.fillStyle = g;
  ctx.fillRect(60, 130, 280, 270);
  for (let i = 0; i < 34; i++) {
    const [x, y, size] = [CX + range(r, -44, 44), range(r, 176, 300), range(r, 4, 9)];
    blob(ctx, x, y, size, size * 0.8, '#E0717B', 0.5);
    ctx.fillStyle = 'rgba(255,226,222,0.5)';
    ctx.fill(ellipse(x - size * 0.25, y - size * 0.3, size * 0.16, size * 0.09, -0.4));
  }
  ctx.strokeStyle = 'rgba(90,6,18,0.6)';
  ctx.lineWidth = 1.2;
  for (const pts of [[[172, 190], [180, 214], [174, 242], [184, 268]], [[230, 186], [222, 210], [230, 236], [220, 262]], [[180, 214], [190, 224], [188, 240]]] as Pt[][]) ctx.stroke(smoothOpen(pts));
  ctx.restore();
}

function drawTonsil(ctx: Ctx, side: number): void {
  const r = makeRng(TONSILS + side);
  const [x, y] = [CX + side * 79, 238];
  const edge: Pt[] = Array.from({ length: 14 }, (_, i): Pt => {
    const a = (i / 14) * Math.PI * 2;
    const k = range(r, 0.93, 1.07);
    return [x + Math.cos(a) * 34 * k, y + Math.sin(a) * 55 * k];
  });
  const path = smoothClosed(edge);
  ctx.save();
  ctx.shadowColor = rgba(INK, 0.9);
  ctx.shadowBlur = px(12);
  ctx.shadowOffsetX = px(-side * 4);
  ctx.shadowOffsetY = px(5);
  const g = ctx.createRadialGradient(x - 9, y - 22, 4, x, y, 60);
  g.addColorStop(0, '#F0929A');
  g.addColorStop(0.4, '#CE4D5B');
  g.addColorStop(1, '#84172A');
  ctx.fillStyle = g;
  ctx.fill(path);
  ctx.restore();
  ctx.save();
  ctx.clip(path);
  for (let i = 0; i < 26; i++) {
    const [bx, by, size] = [x + range(r, -30, 30), y + range(r, -50, 50), range(r, 5, 11)];
    blob(ctx, bx + 1.5, by + 2.5, size, size, '#6E0E20', 0.35);
    blob(ctx, bx, by, size * 0.9, size * 0.8, '#F49AA0', 0.5);
    ctx.fillStyle = 'rgba(255,236,232,0.65)';
    ctx.fill(ellipse(bx - size * 0.3, by - size * 0.35, size * 0.18, size * 0.1, -0.5));
  }
  ctx.restore();
}

// ------------------------------------------------------------------ tongue

/** The clean one. */
export function drawTongue(ctx: Ctx): void {
  const r = makeRng(0x70);
  ctx.save();
  ctx.shadowColor = rgba(INK, 0.8);
  ctx.shadowBlur = px(12);
  ctx.shadowOffsetY = px(-3);
  const g = ctx.createLinearGradient(0, 296, 0, 440);
  g.addColorStop(0, '#9E3444');
  g.addColorStop(0.4, '#D8687A');
  g.addColorStop(1, '#F0949C');
  ctx.fillStyle = g;
  ctx.fill(tongue());
  ctx.restore();
  ctx.save();
  ctx.clip(tongue());
  blob(ctx, 158, 362, 40, 46, '#FBB4B8', 0.5);
  blob(ctx, 242, 362, 40, 46, '#FBB4B8', 0.42);
  crease(ctx, [[CX, 308], [CX - 2, 346], [CX + 1, 388], [CX, 416]], 7, '#8E2C3E', 0.55);
  for (let i = 0; i < 420; i++) {
    const [x, y] = [range(r, 110, 290), range(r, 304, 420)];
    ctx.fillStyle = i % 3 ? 'rgba(255,214,216,0.5)' : 'rgba(150,40,58,0.3)';
    ctx.fill(ellipse(x, y, 0.9, 1.3));
  }
  // the big ones at the back stand in a V
  for (const [x, y] of [[CX, 330], [CX - 20, 323], [CX + 20, 323], [CX - 39, 317], [CX + 39, 317], [CX - 57, 313], [CX + 57, 313]]) {
    ctx.fillStyle = 'rgba(120,24,42,0.7)';
    ctx.fill(ellipse(x, y + 1, 4.8, 3.9));
    ctx.fillStyle = '#E98793';
    ctx.fill(ellipse(x, y, 3.5, 2.7));
  }
  rim(ctx, tongue(), '#7E1C30', 13, 0.6);
  for (const [x, y, w] of [[146, 342, 12], [250, 338, 9], [170, 380, 11], [234, 382, 8]]) {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fill(ellipse(x, y, w, w * 0.22, -0.25));
  }
  ctx.restore();
}

/** Thick and yellow, brown at the back, with cracks. */
export function paintCoat(c: Ctx, r: Rng): void {
  c.save();
  c.clip(tongue());
  const g = c.createLinearGradient(0, 298, 0, 414);
  g.addColorStop(0, '#8C7A30');
  g.addColorStop(0.3, '#CDB763');
  g.addColorStop(0.7, '#EADB98');
  g.addColorStop(1, '#F3E8BE');
  c.fillStyle = g;
  c.fillRect(TONGUE_BOX.x, TONGUE_BOX.y, TONGUE_BOX.w, TONGUE_BOX.h);
  const some = (n: number, draw: (x: number, y: number, i: number) => void) => {
    for (let i = 0; i < n; i++) draw(range(r, 110, 290), range(r, 302, 418), i);
  };
  // curds, one on top of the other
  some(150, (x, y, i) => {
    const size = range(r, 2.4, 7.5);
    c.fillStyle = 'rgba(112,88,26,0.34)';
    c.fill(ellipse(x + 0.9, y + 1.6, size, size * 0.72));
    c.fillStyle = mix(y < 330 ? '#C2AC58' : '#F1E4A8', '#FFFBE0', (i % 4) / 5);
    c.fill(ellipse(x, y, size, size * 0.7));
  });
  some(26, (x, y) => blob(c, x, 300 + (y - 300) * 0.4, range(r, 6, 15), range(r, 4, 9), '#5E5A18', 0.5));
  // it cracks, and under it the tongue is raw
  for (const pts of [[[200, 306], [197, 340], [203, 372], [198, 420]], [[150, 318], [162, 342], [152, 366], [166, 392]], [[250, 316], [238, 344], [250, 362], [236, 396]], [[197, 340], [178, 350]], [[203, 372], [224, 380]], [[120, 346], [134, 362], [128, 384]], [[280, 350], [268, 366], [274, 386]]] as Pt[][]) {
    const way = pts.flatMap((p, i): Pt[] => (i ? [[lerp(pts[i - 1][0], p[0], 0.5) + range(r, -4, 4), lerp(pts[i - 1][1], p[1], 0.5)], p] : [p]));
    crease(c, way, 5.4, '#7A5A1E', 0.6);
    crease(c, way, 2.8, '#C24A5C', 0.9);
  }
  // hairy at the back
  c.lineCap = 'round';
  some(90, (x, y, i) => {
    c.strokeStyle = i % 3 ? 'rgba(72,58,16,0.55)' : 'rgba(238,226,160,0.8)';
    c.lineWidth = range(r, 0.5, 1.1);
    const top = 302 + (y - 302) * 0.34;
    c.beginPath();
    c.moveTo(x, top);
    c.quadraticCurveTo(x + range(r, -2, 2), top + 4, x + range(r, -3, 3), top + range(r, 5, 10));
    c.stroke();
  });
  // it shines
  some(40, (x, y) => {
    c.fillStyle = 'rgba(255,255,240,0.75)';
    c.fill(ellipse(x, y, range(r, 1, 4), range(r, 0.5, 1.2), range(r, -0.6, 0.2)));
  });
  c.restore();
}

// ------------------------------------------------------------------ teeth, lips and skin

/** From the middle outwards: width and length. */
const UPPER: Pt[] = [[28, 33], [22, 29], [23, 32], [20, 25], [21, 22], [23, 20]];
const LOWER: Pt[] = [[18, 25], [19, 26], [21, 29], [20, 23], [21, 20], [23, 18]];
/** Where the gum ends, for an angle from the middle. */
const ARC = { up: (a: number): Pt => [CX + 116 * Math.sin(a), 264 - 172 * Math.cos(a)], low: (a: number): Pt => [CX + 113 * Math.sin(a), 234 + 180 * Math.cos(a)] };

function drawTeeth(ctx: Ctx, up: boolean): void {
  const at = up ? ARC.up : ARC.low;
  const down = up ? 1 : -1;
  // the gum first, thin where it goes back into the cheek
  const turns = Array.from({ length: 31 }, (_, i) => lerp(-1.62, 1.62, i / 30));
  for (const [color, w, dy] of [['#8E2C3A', 25, 1.5], ['#DE7E88', 21, 0], ['#F4AEB2', 6, -3]] as const) {
    ctx.fillStyle = color;
    ctx.fill(
      ribbon(
        turns.map((a): Pt => [at(a)[0], at(a)[1] - down * 9 + down * dy]),
        turns.map((a) => Math.max(0.5, w * (1 - clamp((Math.abs(a) - 0.95) / 0.62, 0, 1) ** 1.4))),
      ),
    );
  }
  for (const side of [-1, 1]) {
    let a = 0;
    const row = (up ? UPPER : LOWER).map(([w, len], i) => {
      const slope = (k: number) => Math.hypot(at(k + 0.01)[0] - at(k)[0], at(k + 0.01)[1] - at(k)[1]) / 0.01;
      const mid = a + w / 2 / slope(a);
      a = mid + w / 2 / slope(mid);
      return { at: at(side * mid), turn: side * mid * (up ? 0.42 : -0.42), w, len, i };
    });
    // the front teeth lie in front
    for (const t of row.reverse()) {
      ctx.save();
      ctx.translate(...t.at);
      ctx.rotate(t.turn);
      ctx.scale(1, down);
      drawTooth(ctx, t.w, t.len, t.i, side);
      ctx.restore();
    }
  }
}

/** Hangs down from (0, 0). */
function drawTooth(ctx: Ctx, w: number, len: number, i: number, side: number): void {
  const h = w / 2 - 0.5;
  const path = smoothClosed(i === 2 ? [[-h * 0.7, -5], [h * 0.7, -5], [h, len * 0.45], [h * 0.8, len - 7], [0, len], [-h * 0.8, len - 7], [-h, len * 0.45]] : [[-h * 0.74, -5], [h * 0.74, -5], [h, len * 0.45], [h * 0.95, len - 4], [h * 0.6, len], [-h * 0.6, len], [-h * 0.95, len - 4], [-h, len * 0.45]], 0.8);
  ctx.strokeStyle = '#7A4A44';
  ctx.lineWidth = 1.4;
  ctx.stroke(path);
  const g = ctx.createLinearGradient(0, -2, 0, len);
  g.addColorStop(0, '#D9C48C');
  g.addColorStop(0.35, '#F6EFDC');
  g.addColorStop(1, '#FFFDF6');
  ctx.fillStyle = g;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  // further back it gets darker
  ctx.fillStyle = rgba('#5A2026', i * 0.065);
  ctx.fillRect(-w, -8, w * 2, len + 12);
  blob(ctx, side * h, len * 0.5, w * 0.34, len * 0.7, '#8A6A58', 0.5);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill(ellipse(-h * 0.4, len * 0.5, w * 0.07, len * 0.2));
  // somebody has a filling
  if (i === 4 && side > 0) {
    ctx.fillStyle = '#6F7580';
    ctx.fill(ellipse(0, len * 0.72, 4.6, 3.6, 0.3));
    ctx.fillStyle = '#C9CFD6';
    ctx.fill(ellipse(-1, len * 0.68, 2.4, 1.4, 0.3));
  }
  ctx.restore();
}

/** Everything around the hole. */
export function drawFront(ctx: Ctx, look: Look): void {
  const s = look.skin;
  ctx.save();
  ctx.clip(gap());
  drawTeeth(ctx, false);
  drawTeeth(ctx, true);
  rim(ctx, gap(), INK, 12, 0.6);
  ctx.restore();
  const around = (inner: Path2D) => {
    const p = new Path2D();
    p.rect(-900, -900, 2200, 2400);
    p.addPath(inner);
    return p;
  };
  ctx.fillStyle = s.base;
  ctx.fill(around(lips()), 'evenodd');
  ctx.save();
  ctx.clip(around(lips()), 'evenodd');
  drawSkin(ctx, look);
  ctx.restore();
  drawLips(ctx, s.lip);
}

function drawSkin(ctx: Ctx, look: Look): void {
  const s = look.skin;
  const r = makeRng(look.seed);
  blob(ctx, 120, 20, 260, 190, s.light, 0.35);
  // under the lower lip it is dark, and beside the mouth it folds
  blob(ctx, CX, 492, 150, 30, darken(s.shade, 0.2), 0.75);
  for (const side of [-1, 1]) {
    const fold: Pt[] = [[CX + side * 96, -34], [CX + side * 162, 40], [CX + side * 204, 150], [CX + side * 216, 290], [CX + side * 196, 400]];
    crease(ctx, fold, 15, s.shade, 0.5);
    crease(ctx, fold.map(([x, y]): Pt => [x + side * 9, y]), 6, s.light, 0.45);
    // the groove under the nose, and the nose
    crease(ctx, [[CX + side * 13, -16], [CX + side * 16, 12], [CX + side * 20, 34]], 7, s.light, 0.7);
    blob(ctx, CX + side * 30, -34, 20, 12, darken(s.shade, 0.55), 0.95, side * 0.3);
  }
  blob(ctx, CX, 10, 13, 34, s.shade, 0.55);
  ctx.fillStyle = rgba(s.shade, 0.35);
  for (let i = 0; i < 190; i++) ctx.fill(ellipse(range(r, -60, 460), range(r, -60, 580), 0.9, 0.7));
  ctx.strokeStyle = rgba(darken(s.shade, 0.25), 0.55);
  ctx.lineWidth = 3;
  ctx.stroke(lips());
}

/** Stretched and wet. */
function drawLips(ctx: Ctx, color: string): void {
  const ring = new Path2D();
  ring.addPath(lips());
  ring.addPath(gap());
  const g = ctx.createLinearGradient(0, 36, 0, 482);
  g.addColorStop(0, darken(color, 0.12));
  g.addColorStop(0.5, darken(color, 0.04));
  g.addColorStop(1, lighten(color, 0.08));
  ctx.fillStyle = g;
  ctx.fill(ring, 'evenodd');
  ctx.save();
  ctx.clip(ring, 'evenodd');
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2 + Math.sin(i * 2.7) * 0.03;
    const [c, v] = [Math.cos(a), Math.sin(a)];
    crease(ctx, [[CX + c * 142, 256 + v * 182], [CX + c * 158, 256 + v * 200], [CX + c * 174, 256 + v * 220]], 1.8, darken(color, 0.4), 0.35);
  }
  ctx.strokeStyle = rgba(darken(color, 0.55), 0.8);
  ctx.lineWidth = 7;
  ctx.stroke(gap());
  blob(ctx, 172, 456, 74, 13, '#FFFFFF', 0.55, 0.1);
  blob(ctx, 262, 444, 34, 9, '#FFFFFF', 0.4, -0.4);
  blob(ctx, 152, 52, 46, 7, '#FFFFFF', 0.4, -0.22);
  blob(ctx, 252, 50, 38, 6, '#FFFFFF', 0.3, 0.2);
  ctx.restore();
}
