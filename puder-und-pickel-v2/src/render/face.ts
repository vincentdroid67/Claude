// Parametric face: geometry (paths and zones) and drawing in "face space".
// Face space is 400 x 520 units. The renderer maps it into the mirror glass.

import { type Pt, smoothClosed, sampleBez, ellipse, circle, smoothOpen, lerp, clamp } from './geom';
import { mix, darken, lighten, rgba } from '../game/color';
import { makeRng } from '../game/rng';
import { HAIR, type HairStyle } from './hair';
import { drawBeard, drawStubble, type BeardType } from './beard';
import { drawHeadband, type BandId } from './headband';
import { edgeOfGap, paintLips, smileLips, type Lips } from './mouth';
import { SLIT, browParts, browShape, isBushy, type BrowType } from '../data/brows';
import { MONSTER_ART, type Art } from './monsters';
import type { MonsterId } from '../data/monsters';

export const FACE_W = 400;
export const FACE_H = 520;
export const CX = 200;

export interface SkinTone {
  id: string;
  base: string;
  shade: string;
  light: string;
  lip: string;
  blush: string;
}

export const SKIN_TONES: SkinTone[] = [
  { id: 'porzellan', base: '#F2D3C0', shade: '#D9A895', light: '#FBE8DC', lip: '#D58787', blush: '#EC9696' },
  { id: 'hell', base: '#EABF9F', shade: '#CD967A', light: '#F6D9C2', lip: '#C67576', blush: '#E68A80' },
  { id: 'hell-oliv', base: '#DBAE86', shade: '#BC8862', light: '#ECCAA6', lip: '#BA7062', blush: '#D9806C' },
  { id: 'mittel', base: '#C68D63', shade: '#A46A47', light: '#DCAB84', lip: '#A45B4F', blush: '#C66C57' },
  { id: 'oliv', base: '#B58152', shade: '#92603E', light: '#CC9D6F', lip: '#965245', blush: '#B8624C' },
  { id: 'karamell', base: '#A0663F', shade: '#7F4B2E', light: '#BB8256', lip: '#834236', blush: '#A2523D' },
  { id: 'braun', base: '#84502F', shade: '#653A22', light: '#A26A45', lip: '#6B3428', blush: '#8C4330' },
  { id: 'tiefbraun', base: '#603923', shade: '#472818', light: '#7E5034', lip: '#53291F', blush: '#723525' },
];

export type Neckline = 'rund' | 'v' | 'schulterfrei' | 'rollkragen';
export type Earrings = 'keine' | 'creolen' | 'stecker' | 'tropfen';

export interface Look {
  seed: number;
  skin: SkinTone;
  faceW: number; // 0.94 - 1.06
  jaw: number; // 0.9 - 1.1
  chin: number; // 0.96 - 1.04
  cheek: number; // 0.97 - 1.04
  eyeColor: string;
  eyeSize: number; // 0.92 - 1.08
  eyeTilt: number; // -1 .. 4 (outer corner up)
  eyeGap: number; // 0.96 - 1.04
  lid: number; // 0 visible crease .. 1 hooded / monolid
  brow: BrowType;
  browColor: string;
  browThick: number; // 0.7 - 1.3
  browArch: number; // 0 - 1.5
  noseW: number; // 0.85 - 1.25
  noseLen: number; // 0.9 - 1.1
  lipW: number; // 0.9 - 1.15
  lipTop: number; // 0.8 - 1.25
  lipBottom: number; // 0.85 - 1.3
  hair: HairStyle;
  hairColor: string;
  top: string;
  neckline: Neckline;
  earrings: Earrings;
  earringColor: string;
  freckles: number; // 0 - 1
  mole: Pt | null;
  beard?: BeardType;
  band?: BandId;
  /** smiles and shows her teeth */
  smile?: boolean;
  /** comes at night */
  monster?: MonsterId;
  age: number;
}

export const artOf = (look: Look): Art | undefined => look.monster && MONSTER_ART[look.monster];

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface EyeGeo {
  side: 1 | -1;
  cx: number;
  cy: number;
  w: number;
  h: number;
  inner: Pt;
  outer: Pt;
  opening: Path2D;
  upper: Pt[];
  lower: Pt[];
  lid: Path2D;
  liner: Path2D;
  lineBand: Path2D;
  wing: Path2D;
  crease: Pt[];
  brow: BrowGeo;
  iris: Circle;
}

export interface BrowGeo {
  type: BrowType;
  shape: Path2D;
  /** the shape and a little around it: here the pencil paints */
  zone: Path2D;
  line: Pt[];
  hairs: Path2D;
}

export interface FaceGeo {
  look: Look;
  T: number;
  chinY: number;
  hwT: number;
  hwC: number;
  hwJ: number;
  hwChin: number;
  neckW: number;
  head: Path2D;
  skin: Path2D; // head with holes (eyes, lips): clip with 'evenodd'
  body: Path2D;
  top: Path2D;
  neckline: Pt[];
  ears: [Path2D, Path2D];
  earLobes: [Pt, Pt];
  eyes: [EyeGeo, EyeGeo];
  nose: { tipY: number; w: number; bridgeY: number };
  lips: Lips;
  cheeks: [Circle, Circle];
  freckles: Circle[];
}

export interface Expression {
  eyes: 'open' | 'closed' | 'squeeze' | 'happy';
  browLift: number; // 0 .. 1
  /** Gaze offset in units, small. */
  look: Pt;
  /** this eye stays closed, whatever the other one does (0 = the left one) */
  shut?: 0 | 1;
}

export const NEUTRAL: Expression = { eyes: 'open', browLift: 0, look: [0, 0] };

/** Pixel scale (device pixels per face unit). Shadows ignore the canvas transform, so we scale them by hand. */
let PX = 1;
export function setPixelScale(px: number): void {
  PX = px;
}
export const px = (v: number): number => v * PX;

// ---------------------------------------------------------------------------
// Geometry

function headPath(g: { T: number; chinY: number; hwT: number; hwC: number; hwJ: number; hwChin: number }, dx = 0, dy = 0, into?: Path2D): Path2D {
  const p = into ?? new Path2D();
  const { T, chinY, hwT, hwC, hwJ, hwChin } = g;
  const x = (v: number) => CX + v + dx;
  const y = (v: number) => v + dy;
  p.moveTo(x(0), y(T));
  p.bezierCurveTo(x(hwT * 0.6), y(T), x(hwT), y(T + 30), x(hwT), y(166));
  p.bezierCurveTo(x(hwT), y(200), x(hwC), y(212), x(hwC), y(250));
  p.bezierCurveTo(x(hwC), y(290), x(hwJ + 9), y(312), x(hwJ), y(338));
  p.bezierCurveTo(x(hwJ - 9), y(366), x(hwChin + 28), y(chinY - 8), x(hwChin * 0.45), y(chinY - 1));
  p.quadraticCurveTo(x(0), y(chinY + 2), x(-hwChin * 0.45), y(chinY - 1));
  p.bezierCurveTo(x(-hwChin - 28), y(chinY - 8), x(-hwJ + 9), y(366), x(-hwJ), y(338));
  p.bezierCurveTo(x(-hwJ - 9), y(312), x(-hwC), y(290), x(-hwC), y(250));
  p.bezierCurveTo(x(-hwC), y(212), x(-hwT), y(200), x(-hwT), y(166));
  p.bezierCurveTo(x(-hwT), y(T + 30), x(-hwT * 0.6), y(T), x(0), y(T));
  p.closePath();
  return p;
}

/** Closed band of varying width along a centre line. */
export function ribbon(points: Pt[], widths: number[]): Path2D {
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let i = 0; i < points.length; i++) {
    const a = points[Math.max(0, i - 1)];
    const b = points[Math.min(points.length - 1, i + 1)];
    let nx = -(b[1] - a[1]);
    let ny = b[0] - a[0];
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    const w = widths[i] / 2;
    left.push([points[i][0] + nx * w, points[i][1] + ny * w]);
    right.push([points[i][0] - nx * w, points[i][1] - ny * w]);
  }
  return smoothClosed([...left, ...right.reverse()], 0.9);
}

function buildEye(look: Look, side: 1 | -1, ey: number): EyeGeo {
  const ex = 49 * look.eyeGap;
  const w = 52 * look.eyeSize;
  const h = 20 * look.eyeSize * (1 - look.lid * 0.12);
  const cx = CX + side * ex;
  const cy = ey;
  const X = (dx: number) => cx + side * dx;
  const tilt = look.eyeTilt;
  const inner: Pt = [X(-w / 2), cy + 2];
  const outer: Pt = [X(w / 2), cy - tilt];
  const up1: Pt = [X(-w / 2 + w * 0.22), cy - h * 1.05];
  const up2: Pt = [X(w / 2 - w * 0.28), cy - h * 1.0 - tilt * 0.4];
  const lo1: Pt = [X(w / 2 - w * 0.22), cy + h * 0.62];
  const lo2: Pt = [X(-w / 2 + w * 0.3), cy + h * 0.6];

  const opening = new Path2D();
  opening.moveTo(...inner);
  opening.bezierCurveTo(...up1, ...up2, ...outer);
  opening.bezierCurveTo(...lo1, ...lo2, ...inner);
  opening.closePath();

  const upper = sampleBez(inner, up1, up2, outer, 18);
  const lower = sampleBez(outer, lo1, lo2, inner, 14);

  // Eyeshadow zone: from the lash line up to just under the brow.
  const lid = new Path2D();
  lid.moveTo(...inner);
  lid.bezierCurveTo(...up1, ...up2, ...outer);
  lid.bezierCurveTo(X(w / 2 + 9), cy - tilt - 4, X(w / 2 + 13), cy - 19, X(w / 2 + 6), cy - 29);
  lid.bezierCurveTo(X(w / 4), cy - 39, X(-w / 4), cy - 39, X(-w / 2 + 1), cy - 31);
  lid.bezierCurveTo(X(-w / 2 - 7), cy - 22, X(-w / 2 - 6), cy - 6, ...inner);
  lid.closePath();

  // Eyeliner band along the upper lash line, with a wing at the outer corner.
  const thick = (t: number) => lerp(2.5, 8, t ** 1.4);
  const offsetUp: Pt[] = upper.map((p, i) => {
    const a = upper[Math.max(0, i - 1)];
    const b = upper[Math.min(upper.length - 1, i + 1)];
    let nx = b[1] - a[1];
    let ny = -(b[0] - a[0]);
    const len = Math.hypot(nx, ny) || 1;
    nx = (nx / len) * side;
    ny = (ny / len) * side;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const d = thick(i / (upper.length - 1));
    return [p[0] + nx * d, p[1] + ny * d];
  });
  const wingTip: Pt = [X(w / 2 + 18), cy - tilt - 12];
  const lineBand = new Path2D();
  lineBand.moveTo(...inner);
  upper.forEach((p) => lineBand.lineTo(...p));
  [...offsetUp].reverse().forEach((p) => lineBand.lineTo(...p));
  lineBand.closePath();

  const liner = new Path2D();
  liner.moveTo(...inner);
  upper.forEach((p) => liner.lineTo(...p));
  liner.lineTo(X(w / 2 + 3), cy - tilt + 1);
  liner.lineTo(...wingTip);
  liner.lineTo(X(w / 2 - 8), cy - tilt - 9);
  [...offsetUp].reverse().forEach((p) => liner.lineTo(...p));
  liner.closePath();

  const wing = new Path2D();
  wing.moveTo(X(w / 2 - 2), cy - tilt);
  wing.lineTo(X(w / 2 + 3), cy - tilt + 1);
  wing.lineTo(...wingTip);
  wing.lineTo(X(w / 2 - 6), cy - tilt - 8);
  wing.closePath();

  const crease = upper.map(([x, y], i) => {
    const t = i / (upper.length - 1);
    const lift = (look.lid > 0.6 ? 4 : 9 + (1 - look.lid) * 3) * Math.sin(Math.PI * clamp(t * 1.05, 0, 1));
    return [x + side * 2, y - lift - 2] as Pt;
  });

  const brow = buildBrow(look, look.brow, side, cx, cy, w);

  const iris: Circle = { x: cx + side * 1.5, y: cy + 1, r: h * 0.66 };

  return { side, cx, cy, w, h, inner, outer, opening, upper, lower, lid, liner, lineBand, wing, crease, brow, iris };
}

function buildBrow(look: Look, type: BrowType, side: 1 | -1, cx: number, cy: number, w: number): BrowGeo {
  const s = browShape(type, w, look.browThick, look.browArch);
  s.line = s.line.map(([dx, dy]) => [cx + side * dx, cy + dy]);
  const shape = new Path2D();
  for (const part of browParts(type, s)) shape.addPath(ribbon(part.line, part.widths));
  return { type, shape, zone: ribbon(s.line, s.widths.map((v) => v + 7)), line: s.line, hairs: browHairs(s.line, s.widths, type, look.seed + side) };
}

/** Gives an eye another brow (stencil). */
export function setBrow(g: FaceGeo, eye: 0 | 1, type: BrowType): void {
  const e = g.eyes[eye];
  e.brow = buildBrow(g.look, type, e.side, e.cx, e.cy, e.w);
}

/** Single hairs: they stand up at the nose and lie flat towards the temple. */
function browHairs(line: Pt[], widths: number[], type: BrowType, seed: number): Path2D {
  const r = makeRng(seed ^ 0x6b726f);
  const bushy = isBushy(type);
  const n = bushy ? 54 : type === 'schmal' ? 14 : 30;
  const p = new Path2D();
  for (let i = 0; i < n; i++) {
    const t = (i + r()) / n;
    if (type === 'schlitz' && t > SLIT[0] - 0.02 && t < SLIT[1] + 0.02) continue;
    const at = t * (line.length - 1);
    const k = Math.min(line.length - 2, Math.floor(at));
    const [ax, ay] = line[k];
    const [bx, by] = line[k + 1];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const tx = (bx - ax) / len;
    const ty = (by - ay) / len;
    // across the brow, pointing up
    const up = tx > 0 ? 1 : -1;
    const nx = ty * up;
    const ny = -tx * up;
    const w = lerp(widths[k], widths[k + 1], at - k);
    const angle = lerp(1.25, 0.3, t) + (r() - 0.5) * 0.5;
    const dx = tx * Math.cos(angle) + nx * Math.sin(angle);
    const dy = ty * Math.cos(angle) + ny * Math.sin(angle);
    const l = (w * (bushy ? 0.95 : 0.75) + 2) * (0.75 + r() * 0.5);
    const off = (r() - 0.5) * w * 0.55;
    const x = lerp(ax, bx, at - k) + nx * off - dx * l * 0.5;
    const y = lerp(ay, by, at - k) + ny * off - dy * l * 0.5;
    p.moveTo(x, y);
    p.quadraticCurveTo(x + dx * l * 0.5 + nx * 0.6, y + dy * l * 0.5 + ny * 0.6, x + dx * l + tx, y + dy * l + ty);
  }
  return p;
}

function buildLips(look: Look, y: number): Lips {
  const w = 31 * look.lipW;
  const top = 9.5 * look.lipTop;
  const bottom = 12.5 * look.lipBottom;
  const L: Pt = [CX - w, y];
  const R: Pt = [CX + w, y];
  const line: Pt[] = [L, [CX - w * 0.55, y + 1.6], [CX, y + 2.6], [CX + w * 0.55, y + 1.6], R];

  const upperTop = (p: Path2D) => {
    p.moveTo(...L);
    p.bezierCurveTo(CX - w * 0.62, y - top * 0.5, CX - w * 0.36, y - top, CX - w * 0.17, y - top);
    p.quadraticCurveTo(CX - w * 0.05, y - top * 1.02, CX, y - top * 0.7);
    p.quadraticCurveTo(CX + w * 0.05, y - top * 1.02, CX + w * 0.17, y - top);
    p.bezierCurveTo(CX + w * 0.36, y - top, CX + w * 0.62, y - top * 0.5, ...R);
  };
  const lowerBottom = (p: Path2D) => {
    p.bezierCurveTo(CX + w * 0.78, y + bottom * 0.72, CX + w * 0.42, y + bottom * 1.08, CX, y + bottom * 1.08);
    p.bezierCurveTo(CX - w * 0.42, y + bottom * 1.08, CX - w * 0.78, y + bottom * 0.72, ...L);
  };

  const upper = new Path2D();
  upperTop(upper);
  upper.bezierCurveTo(CX + w * 0.55, y + 1.6, CX + w * 0.2, y + 2.6, CX, y + 2.6);
  upper.bezierCurveTo(CX - w * 0.2, y + 2.6, CX - w * 0.55, y + 1.6, ...L);
  upper.closePath();

  const lower = new Path2D();
  lower.moveTo(...L);
  lower.bezierCurveTo(CX - w * 0.55, y + 1.6, CX - w * 0.2, y + 2.6, CX, y + 2.6);
  lower.bezierCurveTo(CX + w * 0.2, y + 2.6, CX + w * 0.55, y + 1.6, ...R);
  lowerBottom(lower);
  lower.closePath();

  const all = new Path2D();
  upperTop(all);
  lowerBottom(all);
  all.closePath();

  return { upper, lower, all, outer: all, gap: null, line, y, w, top, bottom, lit: bottom * 0.55 };
}

export function buildFace(look: Look): FaceGeo {
  const T = 94;
  const chinY = 300 + 104 * look.chin;
  const hwT = 108 * look.faceW;
  const hwC = 117 * look.faceW * look.cheek;
  const hwJ = 95 * look.faceW * look.jaw;
  const hwChin = 28 + 8 * look.jaw;
  const neckW = 39 + 4 * look.faceW;
  const dims = { T, chinY, hwT, hwC, hwJ, hwChin };

  const head = headPath(dims);
  const ey = 252;
  const eyes: [EyeGeo, EyeGeo] = [buildEye(look, -1, ey), buildEye(look, 1, ey)];
  const tipY = 304 + 9 * look.noseLen;
  const lipY = 350 + (look.chin - 1) * 24;
  const lips = look.smile ? smileLips(look, lipY, 0) : buildLips(look, lipY);

  const skin = headPath(dims);
  skin.addPath(eyes[0].opening);
  skin.addPath(eyes[1].opening);
  skin.addPath(lips.outer);

  // Neck and shoulders.
  const body = new Path2D();
  const nw = neckW;
  body.moveTo(CX - nw, 318);
  body.bezierCurveTo(CX - nw, 380, CX - nw - 3, 428, CX - nw - 16, 452);
  body.bezierCurveTo(CX - 92, 468, CX - 168, 472, CX - 192, 500);
  body.lineTo(CX - 212, 560);
  body.lineTo(CX + 212, 560);
  body.lineTo(CX + 192, 500);
  body.bezierCurveTo(CX + 168, 472, CX + 92, 468, CX + nw + 16, 452);
  body.bezierCurveTo(CX + nw + 3, 428, CX + nw, 380, CX + nw, 318);
  body.closePath();

  // Clothing.
  const top = new Path2D();
  let neckline: Pt[] = [];
  const shoulderL = () => {
    top.moveTo(CX - 216, 560);
    top.lineTo(CX - 206, 500);
  };
  switch (look.neckline) {
    case 'v':
      neckline = [[CX - 64, 466], [CX, 516], [CX + 64, 466]];
      shoulderL();
      top.bezierCurveTo(CX - 186, 478, CX - 112, 466, CX - 64, 466);
      top.lineTo(CX, 516);
      top.lineTo(CX + 64, 466);
      top.bezierCurveTo(CX + 112, 466, CX + 186, 478, CX + 206, 500);
      top.lineTo(CX + 216, 560);
      top.closePath();
      break;
    case 'schulterfrei':
      neckline = [[CX - 196, 508], [CX, 500], [CX + 196, 508]];
      top.moveTo(CX - 216, 560);
      top.lineTo(CX - 200, 512);
      top.quadraticCurveTo(CX, 494, CX + 200, 512);
      top.lineTo(CX + 216, 560);
      top.closePath();
      break;
    case 'rollkragen':
      neckline = [[CX - nw - 6, 372], [CX, 380], [CX + nw + 6, 372]];
      shoulderL();
      top.bezierCurveTo(CX - 180, 474, CX - 110, 462, CX - nw - 12, 452);
      top.bezierCurveTo(CX - nw - 6, 430, CX - nw - 8, 400, CX - nw - 6, 372);
      top.quadraticCurveTo(CX, 384, CX + nw + 6, 372);
      top.bezierCurveTo(CX + nw + 8, 400, CX + nw + 6, 430, CX + nw + 12, 452);
      top.bezierCurveTo(CX + 110, 462, CX + 180, 474, CX + 206, 500);
      top.lineTo(CX + 216, 560);
      top.closePath();
      break;
    default:
      neckline = [[CX - 74, 466], [CX, 500], [CX + 74, 466]];
      shoulderL();
      top.bezierCurveTo(CX - 186, 478, CX - 120, 466, CX - 74, 466);
      top.quadraticCurveTo(CX, 506, CX + 74, 466);
      top.bezierCurveTo(CX + 120, 466, CX + 186, 478, CX + 206, 500);
      top.lineTo(CX + 216, 560);
      top.closePath();
  }

  const earX = hwC - 5;
  const pointed = artOf(look)?.ears === 'spitz';
  const ear = (side: 1 | -1) => {
    const X = (dx: number) => CX + side * dx;
    const p = new Path2D();
    if (pointed) {
      p.moveTo(X(earX - 2), 234);
      p.bezierCurveTo(X(earX + 14), 226, X(earX + 30), 214, X(earX + 46), 192);
      p.bezierCurveTo(X(earX + 46), 232, X(earX + 34), 272, X(earX + 10), 292);
      p.bezierCurveTo(X(earX + 5), 300, X(earX - 2), 300, X(earX - 4), 290);
      p.closePath();
      return p;
    }
    p.moveTo(X(earX - 2), 238);
    p.bezierCurveTo(X(earX + 16), 220, X(earX + 25), 262, X(earX + 14), 286);
    p.bezierCurveTo(X(earX + 9), 302, X(earX - 1), 304, X(earX - 4), 292);
    p.closePath();
    return p;
  };
  const earLobes: [Pt, Pt] = [[CX - earX - 4, 298], [CX + earX + 4, 298]];

  const cheeks: [Circle, Circle] = [
    { x: CX - 70 * look.faceW, y: 302, r: 30 },
    { x: CX + 70 * look.faceW, y: 302, r: 30 },
  ];

  const rng = makeRng(look.seed ^ 0x51f15e);
  const freckles: Circle[] = [];
  const nf = Math.round(look.freckles * 46);
  for (let i = 0; i < nf; i++) {
    const side = rng() < 0.5 ? -1 : 1;
    const t = rng();
    // band across nose and upper cheeks
    const x = CX + side * lerp(6, 92, t) + (rng() - 0.5) * 10;
    const y = 282 + Math.sin(t * Math.PI) * 10 + (rng() - 0.5) * 34;
    freckles.push({ x, y, r: 0.9 + rng() * 1.4 });
  }

  return {
    look,
    T,
    chinY,
    hwT,
    hwC,
    hwJ,
    hwChin,
    neckW,
    head,
    skin,
    body,
    top,
    neckline,
    ears: [ear(-1), ear(1)],
    earLobes,
    eyes,
    nose: { tipY, w: 15 * look.noseW, bridgeY: ey - 14 },
    lips,
    cheeks,
    freckles,
  };
}

/** Outline of the head moved by (dx, dy), for shading. */
export function headShifted(g: FaceGeo, dx: number, dy: number): Path2D {
  return headPath(g, dx, dy);
}

// ---------------------------------------------------------------------------
// Drawing

export function drawBack(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const style = HAIR[g.look.hair];
  const art = artOf(g.look);
  underHat(ctx, g, () => style.back?.(ctx, g));
  drawBody(ctx, g);
  art?.back?.(ctx, g);
  style.mid?.(ctx, g);
  if (!style.hidesEars && art?.ears !== 'keine') drawEars(ctx, g);
}

/** No hair above the brim of a hat. */
function underHat(ctx: CanvasRenderingContext2D, g: FaceGeo, draw: () => void): void {
  if (!artOf(g.look)?.hat) return draw();
  ctx.save();
  ctx.beginPath();
  ctx.rect(-200, g.T + 12, 800, 800);
  ctx.clip();
  draw();
  ctx.restore();
}

function drawBody(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const s = g.look.skin;
  ctx.fillStyle = mix(s.base, s.shade, 0.3);
  ctx.fill(g.body);
  ctx.save();
  ctx.clip(g.body);
  // shadow under the jaw
  ctx.fillStyle = rgba(darken(s.shade, 0.15), 0.8);
  ctx.fill(headShifted(g, 0, 16));
  // collarbones
  ctx.strokeStyle = rgba(s.shade, 0.55);
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(CX + side * 24, 476);
    ctx.quadraticCurveTo(CX + side * 70, 470, CX + side * 112, 482);
    ctx.stroke();
  }
  ctx.restore();

  // top / shirt
  const top = g.look.top;
  ctx.save();
  ctx.shadowColor = rgba('#2a1010', 0.25);
  ctx.shadowBlur = px(6);
  ctx.shadowOffsetY = px(-2);
  ctx.fillStyle = top;
  ctx.fill(g.top);
  ctx.restore();
  ctx.save();
  ctx.clip(g.top);
  ctx.strokeStyle = darken(top, 0.22);
  ctx.lineWidth = 4;
  ctx.stroke(smoothOpen(g.neckline));
  // soft fold shadow on one side
  ctx.fillStyle = rgba(darken(top, 0.35), 0.35);
  ctx.fill(ellipse(CX + 150, 540, 70, 40, -0.4));
  ctx.restore();
}

function drawEars(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const s = g.look.skin;
  g.ears.forEach((ear, i) => {
    if (i && artOf(g.look)?.ears === 'links') return;
    ctx.fillStyle = i === 1 ? mix(s.base, s.shade, 0.35) : s.base;
    ctx.fill(ear);
    const side = i === 0 ? -1 : 1;
    const x = CX + side * (g.hwC + 5);
    ctx.strokeStyle = rgba(darken(s.shade, 0.1), 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 244);
    ctx.quadraticCurveTo(x + side * 12, 252, x + side * 7, 276);
    ctx.stroke();
  });
}

/** Skin, natural colour, nose and lips: everything that does not move. */
export function drawSkin(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const look = g.look;
  const s = look.skin;

  // Paper-cut shading: shade colour, then the base shape shifted towards the light.
  ctx.fillStyle = s.shade;
  ctx.fill(g.head);
  ctx.save();
  ctx.clip(g.head);
  ctx.fillStyle = s.base;
  ctx.fill(headShifted(g, -8, -9));
  const glow = ctx.createRadialGradient(CX - 44, 168, 8, CX - 44, 168, 150);
  glow.addColorStop(0, rgba(s.light, 0.6));
  glow.addColorStop(1, rgba(s.light, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, FACE_W, FACE_H);

  // natural cheek colour
  for (const c of g.cheeks) {
    const gr = ctx.createRadialGradient(c.x, c.y, 2, c.x, c.y, c.r * 1.25);
    gr.addColorStop(0, rgba(s.blush, 0.2));
    gr.addColorStop(1, rgba(s.blush, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(c.x - 50, c.y - 50, 100, 100);
  }

  // freckles and mole
  ctx.fillStyle = rgba(mix(s.shade, '#5a2e14', 0.45), 0.55);
  for (const f of g.freckles) {
    ctx.beginPath();
    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (look.mole) {
    ctx.fillStyle = darken(s.shade, 0.45);
    ctx.fill(circle(look.mole[0], look.mole[1], 2.1));
  }
  drawAgeLines(ctx, g);
  const art = artOf(look);
  art?.skin?.(ctx, g);
  ctx.restore();
  drawStubble(ctx, g);

  drawNose(ctx, g);
  art?.nose?.(ctx, g);
  drawLips(ctx, g);
}

export function drawEyes(ctx: CanvasRenderingContext2D, g: FaceGeo, expr: Expression = NEUTRAL): void {
  g.eyes.forEach((eye, i) => drawEye(ctx, g, eye, expr.shut === i && expr.eyes === 'open' ? { ...expr, eyes: 'closed' } : expr));
}

export function drawBrows(ctx: CanvasRenderingContext2D, g: FaceGeo, expr: Expression = NEUTRAL): void {
  for (const eye of g.eyes) drawBrow(ctx, g, eye, expr);
  if (g.eyes.every((e) => e.brow.type === 'zusammen')) drawBrowBridge(ctx, g, expr);
}

export function drawHead(ctx: CanvasRenderingContext2D, g: FaceGeo, expr: Expression = NEUTRAL): void {
  drawSkin(ctx, g);
  drawEyes(ctx, g, expr);
  drawBrows(ctx, g, expr);
}

function drawAgeLines(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const look = g.look;
  if (look.age < 42) return;
  const s = look.skin;
  const k = clamp((look.age - 42) / 25, 0.2, 1);
  ctx.strokeStyle = rgba(darken(s.shade, 0.08), 0.45 * k + 0.2);
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    // smile lines
    ctx.beginPath();
    ctx.moveTo(CX + side * (g.nose.w + 6), g.nose.tipY - 2);
    ctx.quadraticCurveTo(CX + side * (g.lips.w + 12), g.lips.y - 12, CX + side * (g.lips.w + 7), g.lips.y + 10);
    ctx.stroke();
    // crow's feet
    const eye = g.eyes[side === -1 ? 0 : 1];
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(eye.outer[0] + side * 7, eye.outer[1] + i * 5);
      ctx.lineTo(eye.outer[0] + side * 14, eye.outer[1] + i * 8);
      ctx.stroke();
    }
  }
  if (look.age > 55) {
    ctx.lineWidth = 1.3;
    for (const dy of [0, 11]) {
      ctx.beginPath();
      ctx.moveTo(CX - 46, g.T + 52 + dy);
      ctx.quadraticCurveTo(CX, g.T + 46 + dy, CX + 46, g.T + 52 + dy);
      ctx.stroke();
    }
  }
}

function drawNose(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const s = g.look.skin;
  const { tipY, w, bridgeY } = g.nose;
  // shadow side of the nose (light comes from the upper left)
  ctx.fillStyle = rgba(s.shade, 0.75);
  ctx.fill(
    smoothClosed([
      [CX + 4, bridgeY + 18],
      [CX + 8, bridgeY + 34],
      [CX + w * 0.95, tipY - 13],
      [CX + w * 1.08, tipY - 2],
      [CX + w * 0.55, tipY + 4],
      [CX + 6, tipY - 9],
      [CX + 4, bridgeY + 36],
    ]),
  );
  // under the nose
  ctx.fillStyle = rgba(darken(s.shade, 0.1), 0.55);
  ctx.fill(ellipse(CX + 2, tipY + 9, w * 0.95, 3.6));
  // nostrils
  ctx.fillStyle = darken(s.shade, 0.42);
  ctx.fill(ellipse(CX - w * 0.45, tipY + 3, 3.4, 2, 0.35));
  ctx.fill(ellipse(CX + w * 0.45, tipY + 3, 3.4, 2, -0.35));
  // wings
  ctx.strokeStyle = darken(s.shade, 0.12);
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(CX + side * w * 1.02, tipY - 8);
    ctx.quadraticCurveTo(CX + side * w * 1.18, tipY + 2, CX + side * w * 0.66, tipY + 5);
    ctx.stroke();
  }
  // tip highlight
  ctx.fillStyle = rgba(s.light, 0.7);
  ctx.fill(ellipse(CX - 3, tipY - 7, 4.5, 3.2));
  ctx.fillStyle = rgba(s.light, 0.35);
  ctx.fill(ellipse(CX - 2, bridgeY + 30, 1.6, 6));
}

/** The gap between the lips once more, on top of the lipstick. The light edge below shows it even on black. */
export function drawMouthOnTop(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const { line, gap } = g.lips;
  if (gap) return edgeOfGap(ctx, gap, '#2A0B12');
  ctx.fillStyle = 'rgba(255,225,220,0.5)';
  ctx.fill(ribbon(line.slice(1, -1).map(([x, y]) => [x, y + 1.7]), [0.4, 1.6, 0.4]));
  ctx.fillStyle = '#2A0B12';
  ctx.fill(ribbon(line, [0.8, 1.9, 2.4, 1.9, 0.8]));
}

function drawLips(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const s = g.look.skin;
  const L = g.lips;
  // soft shadow under the lower lip
  ctx.fillStyle = rgba(s.shade, 0.5);
  ctx.fill(ellipse(CX, L.y + L.bottom * 1.08 + 5, L.w * 0.5, 3.4));
  paintLips(ctx, L, s);
  ctx.fillStyle = rgba(s.light, 0.5);
  ctx.fill(ellipse(CX, L.y - L.top - 2.5, 4, 1.4));
}

/** Draws one eye. Called per frame because of blinking and expressions. */
export function drawEye(ctx: CanvasRenderingContext2D, g: FaceGeo, e: EyeGeo, expr: Expression): void {
  const s = g.look.skin;
  const dark = '#2a1717';
  if (expr.eyes !== 'open') {
    // closed lid: skin over the opening, then a lash curve
    ctx.fillStyle = s.base;
    ctx.fill(e.opening);
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    const [ix, iy] = e.inner;
    const [ox, oy] = e.outer;
    const mx = (ix + ox) / 2;
    if (expr.eyes === 'happy') {
      ctx.moveTo(ix, iy + 2);
      ctx.quadraticCurveTo(mx, e.cy - e.h * 0.9, ox, oy + 2);
    } else {
      const sag = expr.eyes === 'squeeze' ? 1 : e.h * 0.45;
      ctx.moveTo(ix, iy);
      ctx.quadraticCurveTo(mx, e.cy + sag, ox, oy);
    }
    ctx.stroke();
    if (expr.eyes === 'squeeze') {
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = rgba(s.shade, 0.9);
      for (const k of [-1, 0, 1]) {
        ctx.beginPath();
        ctx.moveTo(ox + e.side * 4, oy + k * 5);
        ctx.lineTo(ox + e.side * 11, oy + k * 7);
        ctx.stroke();
      }
    }
    return;
  }

  ctx.save();
  ctx.clip(e.opening);
  const own = artOf(g.look)?.eye;
  ctx.fillStyle = own?.white ?? '#F6EFE8';
  ctx.fill(e.opening);
  const [lx, ly] = expr.look;
  const ir = e.iris;
  const irx = ir.x + lx;
  const iry = ir.y + ly;
  const grad = ctx.createRadialGradient(irx - 1, iry + 2, 1, irx, iry, ir.r);
  grad.addColorStop(0, lighten(g.look.eyeColor, 0.35));
  grad.addColorStop(0.7, g.look.eyeColor);
  grad.addColorStop(1, darken(g.look.eyeColor, 0.45));
  ctx.fillStyle = grad;
  ctx.fill(circle(irx, iry, ir.r));
  ctx.fillStyle = '#140c0d';
  ctx.fill(own?.slit ? ellipse(irx, iry, ir.r * 0.17, ir.r * 0.84) : circle(irx, iry, ir.r * 0.44));
  if (own?.veins) redVeins(ctx, e);
  // bulb reflections
  ctx.fillStyle = '#ffffff';
  ctx.fill(circle(irx - ir.r * 0.38, iry - ir.r * 0.38, ir.r * 0.2));
  ctx.fill(circle(irx + ir.r * 0.22, iry - ir.r * 0.5, ir.r * 0.09));
  // shadow of the upper lid on the eyeball
  const lidShadow = ctx.createLinearGradient(0, e.cy - e.h, 0, e.cy);
  lidShadow.addColorStop(0, 'rgba(70,30,30,0.45)');
  lidShadow.addColorStop(1, 'rgba(70,30,30,0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(e.cx - e.w, e.cy - e.h * 1.3, e.w * 2, e.h * 1.3);
  ctx.restore();

  // inner corner
  ctx.fillStyle = rgba(mix(s.lip, '#ff9a9a', 0.3), 0.8);
  ctx.fill(ellipse(e.inner[0] + e.side * 2.5, e.inner[1] - 0.5, 2.4, 1.8));

  // crease
  if (g.look.lid < 0.85) {
    ctx.strokeStyle = rgba(darken(s.shade, 0.12), 0.7);
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.stroke(smoothOpen(e.crease.slice(2)));
  }
  // lower lash line
  ctx.strokeStyle = rgba(darken(s.shade, 0.2), 0.55);
  ctx.lineWidth = 1.1;
  ctx.stroke(smoothOpen(e.lower.slice(1, -2)));
  // upper lash line
  ctx.strokeStyle = dark;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.stroke(smoothOpen(e.upper));
}

/** Not slept for a hundred years. */
function redVeins(ctx: CanvasRenderingContext2D, e: EyeGeo): void {
  ctx.strokeStyle = 'rgba(190,30,40,0.75)';
  ctx.lineWidth = 0.7;
  for (const [corner, dir] of [[e.inner, 1], [e.outer, -1]] as const)
    for (const dy of [-3.5, 0.5, 4]) ctx.stroke(smoothOpen([corner, [corner[0] + e.side * dir * 7, corner[1] + dy * 0.6], [corner[0] + e.side * dir * 13, corner[1] + dy * 1.3]]));
}

function drawBrow(ctx: CanvasRenderingContext2D, g: FaceGeo, e: EyeGeo, expr: Expression): void {
  const b = e.brow;
  ctx.save();
  ctx.translate(0, -expr.browLift * 6);
  ctx.lineCap = 'round';
  ctx.fillStyle = g.look.browColor;
  ctx.fill(b.shape);
  if (isBushy(b.type)) {
    // hairs that stick out of the shape
    ctx.strokeStyle = g.look.browColor;
    ctx.lineWidth = 1.5;
    ctx.stroke(b.hairs);
  }
  ctx.strokeStyle = rgba(darken(g.look.browColor, 0.35), 0.55);
  ctx.lineWidth = 0.8;
  ctx.stroke(b.hairs);
  ctx.restore();
}

/** The hairs over the nose of a monobrow. */
function drawBrowBridge(ctx: CanvasRenderingContext2D, g: FaceGeo, expr: Expression): void {
  const r = makeRng(g.look.seed ^ 0x3b1d);
  const [l, m] = g.eyes.map((e) => e.brow.line[0]);
  ctx.save();
  ctx.translate(0, -expr.browLift * 5);
  ctx.lineCap = 'round';
  const n = 38;
  for (let i = 0; i < n; i++) {
    const t = (i + r()) / n;
    const x = lerp(l[0] - 4, m[0] + 4, t);
    // thinner in the middle, and the hairs part to both sides
    const thin = 1 - Math.sin(Math.PI * t) * 0.4;
    const y = l[1] + (r() - 0.5) * 5 * thin;
    const lean = (t - 0.5) * 7 + (r() - 0.5) * 2;
    const len = 5.2 * thin * (0.8 + r() * 0.4);
    ctx.strokeStyle = i % 3 ? g.look.browColor : rgba(darken(g.look.browColor, 0.35), 0.8);
    ctx.lineWidth = i % 3 ? 1.6 : 0.9;
    ctx.beginPath();
    ctx.moveTo(x - lean * 0.2, y + len);
    ctx.quadraticCurveTo(x + lean * 0.2, y, x + lean, y - len);
    ctx.stroke();
  }
  ctx.restore();
}

/** Lashes, hair in front of the face and jewellery. mascara: 0..1 per eye (index 0 = left). */
export function drawFront(
  ctx: CanvasRenderingContext2D,
  g: FaceGeo,
  expr: Expression,
  mascara: [number, number] = [0, 0],
  mascaraColor = '#151011',
): void {
  drawAllLashes(ctx, g, expr, mascara, mascaraColor);
  drawHairFront(ctx, g);
}

export function drawAllLashes(
  ctx: CanvasRenderingContext2D,
  g: FaceGeo,
  expr: Expression,
  mascara: [number, number],
  mascaraColor: string,
  falseLashes: [boolean, boolean] = [false, false],
): void {
  if (expr.eyes !== 'open') return;
  g.eyes.forEach((e, i) => {
    if (expr.shut === i) return;
    drawLashes(ctx, e, mascara[i], mascaraColor);
    if (falseLashes[i]) drawFalseLashes(ctx, e);
  });
}

/** A strip of long, dense false lashes along the upper lid. */
function drawFalseLashes(ctx: CanvasRenderingContext2D, e: EyeGeo): void {
  const up = e.upper;
  const n = 24;
  ctx.strokeStyle = '#120C0E';
  ctx.lineCap = 'round';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  const from = Math.round(0.12 * (up.length - 1));
  for (let i = from; i < up.length; i++) (i === from ? ctx.moveTo : ctx.lineTo).call(ctx, up[i][0], up[i][1] - 0.3);
  ctx.stroke();
  ctx.lineWidth = 0.75;
  for (let i = 0; i < n; i++) {
    const t = 0.12 + (0.88 * i) / (n - 1);
    const idx = Math.min(up.length - 1, Math.round(t * (up.length - 1)));
    const [x, y] = up[idx];
    const a = up[Math.max(0, idx - 1)];
    const b = up[Math.min(up.length - 1, idx + 1)];
    let nx = b[1] - a[1];
    let ny = -(b[0] - a[0]);
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const L = 15 * (0.45 + 0.7 * Math.sin(Math.PI * Math.min(1, t * 1.05))) * (i % 2 ? 0.85 : 1);
    const sweep = e.side * (0.35 + t * 1.1);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + nx * L * 0.55, y + ny * L * 0.6, x + nx * L + sweep * L * 0.6, y + ny * L * 0.85);
    ctx.stroke();
  }
}

export function drawHairFront(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  drawBeard(ctx, g);
  underHat(ctx, g, () => HAIR[g.look.hair].front?.(ctx, g));
  drawEarrings(ctx, g);
  drawHeadband(ctx, g);
  artOf(g.look)?.front?.(ctx, g);
}

function drawLashes(ctx: CanvasRenderingContext2D, e: EyeGeo, m: number, color: string): void {
  const up = e.upper;
  const n = 11;
  ctx.strokeStyle = m > 0.05 ? color : '#2a1717';
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const t = 0.18 + (0.8 * i) / (n - 1);
    const idx = Math.min(up.length - 1, Math.round(t * (up.length - 1)));
    const [x, y] = up[idx];
    const a = up[Math.max(0, idx - 1)];
    const b = up[Math.min(up.length - 1, idx + 1)];
    let nx = b[1] - a[1];
    let ny = -(b[0] - a[0]);
    const len = Math.hypot(nx, ny) || 1;
    nx /= len;
    ny /= len;
    if (ny > 0) {
      nx = -nx;
      ny = -ny;
    }
    const L = (2.4 + m * 9.5) * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 1.1)));
    const sweep = e.side * (0.25 + t * 0.9);
    ctx.lineWidth = 1.1 + m * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + nx * L * 0.6, y + ny * L * 0.6, x + nx * L + sweep * L * 0.55, y + ny * L * 0.9);
    ctx.stroke();
  }
  if (m > 0.3) {
    // a few lower lashes once mascara is on
    ctx.lineWidth = 0.9 + m * 0.6;
    for (let i = 2; i < e.lower.length - 3; i += 2) {
      const [x, y] = e.lower[i];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + e.side * 1.2, y + 2 + m * 2.5);
      ctx.stroke();
    }
  }
}

function drawEarrings(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
  const kind = g.look.earrings;
  if (kind === 'keine' || HAIR[g.look.hair].hidesEars) return;
  const c = g.look.earringColor;
  for (const [x, y] of g.earLobes) {
    ctx.save();
    ctx.shadowColor = 'rgba(30,10,10,0.35)';
    ctx.shadowBlur = px(3);
    ctx.shadowOffsetY = px(2);
    if (kind === 'creolen') {
      ctx.strokeStyle = c;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(x, y + 10, 10, 0, Math.PI * 2);
      ctx.stroke();
    } else if (kind === 'stecker') {
      ctx.fillStyle = c;
      ctx.fill(circle(x, y, 3.4));
    } else {
      ctx.strokeStyle = c;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + 9);
      ctx.stroke();
      ctx.fillStyle = c;
      ctx.fill(smoothClosed([[x, y + 9], [x + 5, y + 19], [x, y + 24], [x - 5, y + 19]]));
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill(circle(x - 1.2, y + (kind === 'tropfen' ? 16 : 0), 1.1));
  }
}
