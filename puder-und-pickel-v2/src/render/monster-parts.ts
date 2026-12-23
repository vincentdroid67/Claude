// What monsters are made of: hats, collars, teeth, fur, stitches, ice. Face space, light from the upper left.

import { darken, lighten, mix, rgba } from '../game/color';
import { chance, makeRng, pick, range } from '../game/rng';
import { CX, px, ribbon, type FaceGeo } from './face';
import { circle, ellipse, lerp, polygonPath, smoothClosed, smoothOpen, type Pt } from './geom';
import { paperFill, withShadow } from './hair';

export type Ctx = CanvasRenderingContext2D;
export type Side = -1 | 1;

export const both = (draw: (side: Side) => void): void => {
  draw(-1);
  draw(1);
};

export function fill(ctx: Ctx, p: Path2D, color: string | CanvasGradient): void {
  ctx.fillStyle = color;
  ctx.fill(p);
}

export function line(ctx: Ctx, p: Path2D, color: string, width: number): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(p);
}

/** Paper cut: a dark shape, and the same one moved towards the light. */
export function cut(ctx: Ctx, p: Path2D, base: string, dx = -4, dy = -5, dark = darken(base, 0.36)): void {
  paperFill(ctx, p, base, dark, dx, dy);
}

/** The same, and it throws a shadow on the face. */
export function cutOver(ctx: Ctx, p: Path2D, base: string, dx = -4, dy = -5, dark = darken(base, 0.36)): void {
  withShadow(ctx, () => fill(ctx, p, dark));
  cut(ctx, p, base, dx, dy, dark);
}

export function inside(ctx: Ctx, p: Path2D, draw: () => void): void {
  ctx.save();
  ctx.clip(p);
  draw();
  ctx.restore();
}

/** Draws something around its own spot. */
export function at(ctx: Ctx, x: number, y: number, turn: number, size: number, draw: () => void): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);
  draw();
  ctx.restore();
}

/** Points along a smooth closed line, all the same way apart. */
function along(points: Pt[], step: number): Pt[] {
  const n = points.length;
  const fine: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    for (let j = 0; j < 14; j++) {
      const t = j / 14;
      const f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3);
      fine.push([f(0), f(1)]);
    }
  }
  const out: Pt[] = [fine[0]];
  let left = step;
  for (let i = 1; i < fine.length; i++) {
    left -= Math.hypot(fine[i][0] - fine[i - 1][0], fine[i][1] - fine[i - 1][1]);
    if (left > 0) continue;
    out.push(fine[i]);
    left = step;
  }
  return out;
}

// ---------------------------------------------------------------- fur

/** A shaggy edge: one tuft next to the other, all hang down a little. `len` below 0: they point inwards. */
export function shaggy(points: Pt[], len: number, step: number, seed: number, into = new Path2D()): Path2D {
  const r = makeRng(seed);
  const line = along(points, step);
  const cx = line.reduce((s, p) => s + p[0], 0) / line.length;
  const cy = line.reduce((s, p) => s + p[1], 0) / line.length;
  into.moveTo(...line[0]);
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length];
    const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let nx = b[1] - a[1];
    let ny = a[0] - b[0];
    const d = Math.hypot(nx, ny) || 1;
    const out = nx * (m[0] - cx) + ny * (m[1] - cy) > 0 ? 1 : -1;
    nx = (nx / d) * out;
    ny = (ny / d) * out;
    const l = len * range(r, 0.65, 1.3);
    const tip: Pt = [m[0] + nx * l + range(r, -2, 2), m[1] + ny * l + Math.abs(l) * 0.45];
    into.quadraticCurveTo(a[0] + nx * l * 0.55, a[1] + ny * l * 0.55, ...tip);
    into.quadraticCurveTo(b[0] + nx * l * 0.25, b[1] + ny * l * 0.25, ...b);
  });
  into.closePath();
  return into;
}

/** Fur all around the face. `edge` is its outline, `hole` where the face looks out. */
export function furRing(ctx: Ctx, edge: Pt[], hole: Pt[], color: string, len: number, seed: number, light = lighten(color, 0.3)): void {
  const dark = darken(color, 0.3);
  const ring = shaggy(edge, len, len * 0.62, seed);
  shaggy(hole, -len * 0.62, len * 0.48, seed + 1, ring);
  withShadow(ctx, () => {
    ctx.fillStyle = dark;
    ctx.fill(ring, 'evenodd');
  });
  ctx.save();
  ctx.clip(ring, 'evenodd');
  ctx.translate(-3, -4);
  ctx.fillStyle = color;
  ctx.fill(ring, 'evenodd');
  ctx.translate(3, 4);
  const [cx, cy] = [CX, 250];
  const r = makeRng(seed + 2);
  const xs = edge.map((p) => p[0]);
  const ys = edge.map((p) => p[1]);
  ctx.lineCap = 'round';
  for (let i = 0; i < 620; i++) {
    const x = range(r, Math.min(...xs) - len, Math.max(...xs) + len);
    const y = range(r, Math.min(...ys) - len, Math.max(...ys) + len);
    // hairs lie away from the middle of the face and hang down
    const a = Math.atan2(y - cy + 40, x - cx) + range(r, -0.3, 0.3);
    const l = len * range(r, 0.5, 1);
    const bright = x < cx + 30 && y < cy && chance(r, 0.6);
    ctx.strokeStyle = bright ? rgba(light, 0.75) : rgba(dark, 0.42);
    ctx.lineWidth = range(r, 0.8, 1.6);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l + l * 0.35);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- mouth

/** Two pointed teeth over the lower lip. `up`: they stand up from below, like tusks. */
export function fangs(ctx: Ctx, g: FaceGeo, o: { up?: boolean; wide?: number; len?: number; gold?: Side } = {}): void {
  const { wide = 14.5, len = 12.5, up = false } = o;
  const s = up ? -1 : 1;
  const y = g.lips.y + (up ? 4.5 : 1.2);
  both((side) => {
    const x = CX + side * wide;
    const tooth = (k: number) => {
      const p = new Path2D();
      p.moveTo(x - 4.3 * k, y);
      p.quadraticCurveTo(x - 4 * k, y + s * len * 0.55, x + side * (up ? 1.6 : -0.4), y + s * len * k);
      p.quadraticCurveTo(x + 4.4 * k, y + s * len * 0.5, x + 4.3 * k, y);
      p.quadraticCurveTo(x, y - s * 1.8, x - 4.3 * k, y);
      p.closePath();
      return p;
    };
    const base = o.gold === side ? '#F2C64B' : '#FBF7EC';
    fill(ctx, tooth(1.16), rgba('#2A0B12', 0.6));
    cut(ctx, tooth(1), base, -1.2, 0, darken(base, 0.24));
    fill(ctx, ellipse(x - 1.4, y + s * len * 0.34, 0.75, len * 0.2), 'rgba(255,255,255,0.95)');
  });
}

// ---------------------------------------------------------------- skin

/** A cut that somebody sewed up. */
export function seam(ctx: Ctx, points: Pt[], n: number, skin: string, thread = '#2A1A24'): void {
  const cutLine = smoothOpen(points);
  ctx.save();
  ctx.translate(0.6, 1.4);
  line(ctx, cutLine, rgba(lighten(skin, 0.35), 0.8), 4.4);
  ctx.restore();
  line(ctx, cutLine, darken(skin, 0.5), 2.2);
  const len = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
  const total = len.reduce((a, b) => a + b, 0);
  for (let k = 0; k < n; k++) {
    let d = ((k + 0.5) / n) * total;
    let i = 0;
    while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const t = d / len[i];
    const [ax, ay] = points[i];
    const [bx, by] = points[i + 1];
    const a = Math.atan2(by - ay, bx - ax) + Math.PI / 2 + (k % 2 ? 0.18 : -0.12);
    const [x, y] = [lerp(ax, bx, t), lerp(ay, by, t)];
    const s = smoothOpen([[x - Math.cos(a) * 6, y - Math.sin(a) * 6], [x + Math.cos(a) * 6, y + Math.sin(a) * 6]]);
    line(ctx, s, thread, 1.9);
    for (const e of [-1, 1]) fill(ctx, circle(x + Math.cos(a) * 6 * e, y + Math.sin(a) * 6 * e, 1.5), darken(skin, 0.55));
  }
}

/** Dark rings around the eyes. */
export function tired(ctx: Ctx, g: FaceGeo, color: string, alpha: number): void {
  for (const e of g.eyes) {
    const gr = ctx.createRadialGradient(e.cx, e.cy + 6, 6, e.cx, e.cy + 6, 40);
    gr.addColorStop(0, rgba(color, alpha));
    gr.addColorStop(0.55, rgba(color, alpha * 0.6));
    gr.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = gr;
    ctx.fillRect(e.cx - 42, e.cy - 36, 84, 84);
  }
}

/** A soft shadow in the skin. */
export function dent(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, alpha: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  fill(ctx, circle(0, 0, rx), g);
  ctx.restore();
}

/** A blotch with an uneven edge. */
export function blotch(ctx: Ctx, x: number, y: number, r: number, color: string, seed: number): void {
  const rng = makeRng(seed);
  const pts: Pt[] = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2;
    const d = r * range(rng, 0.72, 1.18);
    return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.82];
  });
  fill(ctx, smoothClosed(pts), color);
}

/** A wart with two hairs. */
export function wart(ctx: Ctx, x: number, y: number, r: number, skin: string): void {
  fill(ctx, circle(x + 1, y + 1.4, r * 1.12), darken(skin, 0.42));
  fill(ctx, circle(x, y, r), mix(skin, '#6B4A2A', 0.42));
  fill(ctx, ellipse(x - r * 0.3, y - r * 0.35, r * 0.42, r * 0.28, -0.5), rgba(lighten(skin, 0.5), 0.75));
  for (const [dx, dy] of [[-0.9, -2.6], [0.8, -2.9], [1.9, -1.9]]) line(ctx, smoothOpen([[x, y - r * 0.4], [x + dx * r * 0.5, y + dy * r * 0.6], [x + dx * r, y + dy * r]]), '#1E1714', 0.9);
}

/** Moss in soft cushions. */
export function moss(ctx: Ctx, spots: [number, number, number][], seed: number, color = '#6E9A3C'): void {
  const r = makeRng(seed);
  const balls: [number, number, number][] = [];
  for (const [x, y, size] of spots)
    for (let i = 0; i < 12; i++) {
      const a = r() * Math.PI * 2;
      const d = size * Math.sqrt(r());
      balls.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, size * range(r, 0.26, 0.46)]);
    }
  for (const [x, y, s] of balls) fill(ctx, circle(x + 1.2, y + 1.8, s * 1.08), darken(color, 0.4));
  for (const [x, y, s] of balls) fill(ctx, circle(x, y, s), chance(r, 0.5) ? color : lighten(color, 0.12));
  for (const [x, y, s] of balls) {
    for (let k = 0; k < 3; k++) fill(ctx, circle(x + range(r, -0.6, 0.3) * s, y + range(r, -0.7, 0.2) * s, s * 0.13), rgba(lighten(color, 0.45), 0.9));
  }
}

/** A strip of old bandage with threads at its ends. */
export function bandage(ctx: Ctx, points: Pt[], w: number, seed: number, color = '#E7DABB'): void {
  const r = makeRng(seed);
  const widths = points.map(() => w * range(r, 0.92, 1.08));
  const strip = ribbon(points, widths);
  ctx.save();
  ctx.shadowColor = 'rgba(40,20,10,0.4)';
  ctx.shadowBlur = px(4);
  ctx.shadowOffsetY = px(2.5);
  fill(ctx, strip, color);
  ctx.restore();
  inside(ctx, strip, () => {
    const at = (k: number): Path2D => {
      const side = points.map((p, i): Pt => {
        const a = points[Math.max(0, i - 1)];
        const b = points[Math.min(points.length - 1, i + 1)];
        const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [p[0] - ((b[1] - a[1]) / d) * w * k, p[1] + ((b[0] - a[0]) / d) * w * k];
      });
      return smoothOpen(side);
    };
    line(ctx, at(0.46), rgba(darken(color, 0.42), 0.75), w * 0.16);
    line(ctx, at(-0.44), rgba('#FFFDF2', 0.9), w * 0.14);
    for (const k of [-0.2, 0.05, 0.27]) line(ctx, at(k), rgba(darken(color, 0.3), 0.4), 0.9);
    // stains of a few thousand years
    for (let i = 0; i < 2; i++) {
      const [x, y] = pick(r, points);
      blotch(ctx, x + range(r, -8, 8), y, w * range(r, 0.3, 0.55), rgba('#A98645', 0.28), seed + i);
    }
  });
  for (const [e, n] of [[0, 1], [points.length - 1, points.length - 2]]) {
    const [x, y] = points[e];
    const a = Math.atan2(y - points[n][1], x - points[n][0]);
    for (let i = 0; i < 4; i++) {
      const o = range(r, -0.42, 0.42) * w;
      const [sx, sy] = [x - Math.sin(a) * o, y + Math.cos(a) * o];
      line(ctx, smoothOpen([[sx, sy], [sx + Math.cos(a) * 4, sy + Math.sin(a) * 4 + 2], [sx + Math.cos(a) * range(r, 5, 9), sy + Math.sin(a) * 6 + range(r, 3, 8)]]), darken(color, 0.12), 1);
    }
  }
}

// ---------------------------------------------------------------- ice

const ICE = { base: '#A9D8F0', light: '#F2FBFF', dark: '#5E9CC6' };

export function icicle(ctx: Ctx, x: number, y: number, len: number, w: number): void {
  const p = new Path2D();
  p.moveTo(x - w / 2, y - 1);
  p.quadraticCurveTo(x - w * 0.32, y + len * 0.5, x + w * 0.04, y + len);
  p.quadraticCurveTo(x + w * 0.36, y + len * 0.42, x + w / 2, y - 1);
  p.closePath();
  const g = ctx.createLinearGradient(x, y, x, y + len);
  g.addColorStop(0, ICE.light);
  g.addColorStop(1, rgba(ICE.base, 0.92));
  fill(ctx, p, g);
  inside(ctx, p, () => fill(ctx, ellipse(x + w * 0.42, y + len * 0.4, w * 0.3, len * 0.7), rgba(ICE.dark, 0.7)));
  line(ctx, smoothOpen([[x - w * 0.2, y + 2], [x - w * 0.1, y + len * 0.55]]), 'rgba(255,255,255,0.95)', Math.max(0.8, w * 0.13));
}

/** A snowflake: six arms with little branches. */
export function flake(ctx: Ctx, x: number, y: number, r: number, color = '#FFFFFF', width = r * 0.13): void {
  const p = new Path2D();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.2;
    p.moveTo(x, y);
    p.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    for (const [d, l] of [[0.5, 0.36], [0.78, 0.24]])
      for (const s of [-1, 1]) {
        p.moveTo(x + Math.cos(a) * r * d, y + Math.sin(a) * r * d);
        p.lineTo(x + Math.cos(a) * r * d + Math.cos(a + s * 0.95) * r * l, y + Math.sin(a) * r * d + Math.sin(a + s * 0.95) * r * l);
      }
  }
  line(ctx, p, color, width);
}

/** Frost that grows over the skin like a fern. */
export function fern(ctx: Ctx, x: number, y: number, angle: number, len: number, color: string, width = 1.5): void {
  const p = new Path2D();
  const n = Math.round(len / 5.5);
  p.moveTo(x, y);
  p.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const bx = x + Math.cos(angle) * len * t;
    const by = y + Math.sin(angle) * len * t;
    const l = len * 0.42 * (1 - t) + 2.4;
    for (const s of [-1, 1]) {
      p.moveTo(bx, by);
      p.lineTo(bx + Math.cos(angle + s * 0.85) * l, by + Math.sin(angle + s * 0.85) * l);
    }
  }
  line(ctx, p, color, width);
}

/** A lump of ice with sharp corners. You can see through it. */
export function iceBlock(ctx: Ctx, points: Pt[], cracks: Pt[][] = []): void {
  const p = polygonPath(points);
  ctx.save();
  ctx.shadowColor = 'rgba(20,40,70,0.4)';
  ctx.shadowBlur = px(6);
  ctx.shadowOffsetY = px(3);
  fill(ctx, p, rgba(ICE.base, 0.78));
  ctx.restore();
  const xs = points.map((q) => q[0]);
  const ys = points.map((q) => q[1]);
  const [x0, y0] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x0, Math.max(...ys) - y0];
  inside(ctx, p, () => {
    fill(ctx, polygonPath([[x0, y0], [x0 + w * 0.62, y0], [x0 + w * 0.28, y0 + h], [x0, y0 + h]]), rgba(ICE.light, 0.42));
    fill(ctx, polygonPath([[x0 + w * 0.2, y0], [x0 + w * 0.34, y0], [x0 + w * 0.08, y0 + h], [x0 - w * 0.06, y0 + h]]), 'rgba(255,255,255,0.6)');
    fill(ctx, polygonPath([[x0 + w, y0 + h * 0.2], [x0 + w, y0 + h], [x0 + w * 0.5, y0 + h]]), rgba(ICE.dark, 0.45));
    for (const c of cracks) line(ctx, smoothOpen(c, 0.2), 'rgba(255,255,255,0.85)', 1.2);
  });
  line(ctx, p, rgba('#FFFFFF', 0.85), 1.8);
}

/** Snow that lies on an edge, from left to right. */
export function snowOn(ctx: Ctx, edge: Pt[], thick: number, seed: number): void {
  const r = makeRng(seed);
  const n = edge.length - 1;
  const top = edge.map(([x, y], i): Pt => [x, y - thick * (i === 0 || i === n ? 0.15 : range(r, 0.65, 1.15))]);
  const low = edge.map(([x, y], i): Pt => [x, y + thick * (i === 0 || i === n ? 0.05 : range(r, 0.12, 0.5))]).reverse();
  cut(ctx, smoothClosed([...top, ...low], 0.9), '#FFFFFF', -1, -thick * 0.22, '#B7CCE6');
}

// ---------------------------------------------------------------- clothes

/** Anchors on a witch's hat, for whatever sits on it. */
export interface Hat {
  /** the front edge of the brim, from left to right */
  edge: Pt[];
  /** the top of the brim, left and right of the cone */
  brim: [Pt, Pt];
  band: Pt;
  tip: Pt;
}

/** A crumpled witch's hat. The tip hangs over to the right. */
export function witchHat(ctx: Ctx, g: FaceGeo, color: string, band: string, buckle: string | null): Hat {
  const k = g.hwT / 108;
  const X = (dx: number) => CX + dx * k;
  const y = g.T + 12;
  const dark = darken(color, 0.42);
  const edge: Pt[] = [[X(-182), y + 12], [X(-132), y + 29], [X(-66), y + 33], [X(0), y + 36], [X(66), y + 32], [X(134), y + 25], [X(184), y + 2]];
  const brim = new Path2D();
  brim.moveTo(...edge[0]);
  brim.bezierCurveTo(X(-150), y - 18, X(-96), y - 24, X(0), y - 22);
  brim.bezierCurveTo(X(96), y - 26, X(150), y - 28, X(184), y + 2);
  brim.bezierCurveTo(X(160), y + 22, X(110), y + 28, X(66), y + 32);
  brim.bezierCurveTo(X(24), y + 38, X(-24), y + 38, X(-66), y + 33);
  brim.bezierCurveTo(X(-112), y + 30, X(-160), y + 32, X(-182), y + 12);
  brim.closePath();
  withShadow(ctx, () => fill(ctx, brim, dark));
  cut(ctx, brim, color, -3, -6, dark);

  const cone = new Path2D();
  cone.moveTo(X(-92), y + 8);
  cone.bezierCurveTo(X(-80), y - 26, X(-62), y - 62, X(-26), y - 84);
  cone.bezierCurveTo(X(-2), y - 104, X(48), y - 106, X(78), y - 74);
  cone.bezierCurveTo(X(90), y - 60, X(98), y - 50, X(112), y - 40);
  cone.bezierCurveTo(X(92), y - 38, X(76), y - 46, X(62), y - 56);
  cone.bezierCurveTo(X(70), y - 36, X(84), y - 14, X(92), y + 8);
  cone.bezierCurveTo(X(46), y + 21, X(-46), y + 21, X(-92), y + 8);
  cone.closePath();
  ctx.save();
  ctx.shadowColor = 'rgba(10,5,20,0.45)';
  ctx.shadowBlur = px(7);
  ctx.shadowOffsetY = px(3);
  fill(ctx, cone, dark);
  ctx.restore();
  cut(ctx, cone, color, -9, -4, dark);
  inside(ctx, cone, () => {
    // creases, and light on the left side
    line(ctx, smoothOpen([[X(-70), y - 38], [X(-34), y - 30], [X(6), y - 42]]), rgba(dark, 0.8), 3);
    line(ctx, smoothOpen([[X(-48), y - 62], [X(-10), y - 58], [X(30), y - 72], [X(64), y - 66]]), rgba(dark, 0.8), 3);
    line(ctx, smoothOpen([[X(-66), y - 40], [X(-36), y - 33.5], [X(0), y - 44]]), rgba(lighten(color, 0.35), 0.5), 1.6);
    line(ctx, smoothOpen([[X(-82), y - 4], [X(-70), y - 34], [X(-44), y - 68]]), rgba(lighten(color, 0.45), 0.35), 5);
    // the ribbon
    line(ctx, smoothOpen([[X(-104), y - 12], [X(-50), y - 1], [X(0), y + 2], [X(50), y - 1], [X(104), y - 12]]), darken(band, 0.35), 19);
    line(ctx, smoothOpen([[X(-104), y - 13.5], [X(-50), y - 2.5], [X(0), y + 0.5], [X(50), y - 2.5], [X(104), y - 13.5]]), band, 15);
    line(ctx, smoothOpen([[X(-90), y - 16], [X(-50), y - 8], [X(-8), y - 5]]), rgba(lighten(band, 0.5), 0.6), 2);
  });
  if (buckle) {
    ctx.lineJoin = 'round';
    for (const [c, w, d] of [[darken(buckle, 0.45), 6.5, 1.2], [buckle, 4, 0]] as const) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.strokeRect(X(-15) + d, y - 11 + d, 30 * k, 22);
    }
  }
  return { edge, brim: [[X(-130), y - 6], [X(134), y - 12]], band: [X(0), y], tip: [X(112), y - 40] };
}

/** A cape with a collar that stands up behind the head. */
export function collar(ctx: Ctx, outside: string, lining: string): void {
  both((side) => {
    const X = (dx: number) => CX + side * dx;
    const wing = (k: number) => {
      const p = new Path2D();
      p.moveTo(X(20), 470);
      p.bezierCurveTo(X(58), 440, X(92 + k), 396, X(112 + k), 318 - k * 0.6);
      p.quadraticCurveTo(X(134 + k * 0.4), 282 - k, X(186 + k * 0.4), 262 - k * 1.3);
      p.bezierCurveTo(X(176 + k), 330, X(182 + k), 410, X(206 + k), 520);
      p.lineTo(X(206 + k), 566);
      p.lineTo(X(20), 566);
      p.closePath();
      return p;
    };
    cut(ctx, wing(7), outside, -2, -3);
    const red = wing(0);
    fill(ctx, red, lining);
    inside(ctx, red, () => {
      const deep = ctx.createRadialGradient(CX, 400, 60, CX, 400, 190);
      deep.addColorStop(0, rgba(darken(lining, 0.75), 0.9));
      deep.addColorStop(1, rgba(darken(lining, 0.6), 0));
      ctx.fillStyle = deep;
      ctx.fillRect(-20, 240, 440, 330);
      for (const [a, b] of [[126, 292], [150, 280]]) line(ctx, smoothOpen([[X(a), b], [X(a - 14), 380], [X(a - 40), 470]]), rgba(darken(lining, 0.5), 0.45), 2.4);
    });
  });
  // the cape itself, closed below the throat
  const cape = smoothClosed([[CX - 214, 566], [CX - 204, 500], [CX - 110, 470], [CX - 40, 474], [CX, 492], [CX + 40, 474], [CX + 110, 470], [CX + 204, 500], [CX + 214, 566]], 0.8);
  cutOver(ctx, cape, outside, -3, -5);
}

/** Hair that is combed back and comes to a point in the middle of the forehead. */
export function widowsPeak(ctx: Ctx, g: FaceGeo): void {
  const { T, hwT } = g;
  const c = g.look.hairColor;
  const p = smoothClosed([[CX - hwT + 20, T + 46], [CX - 52, T + 34], [CX - 22, T + 42], [CX, T + 68], [CX + 22, T + 42], [CX + 52, T + 34], [CX + hwT - 20, T + 46], [CX + 50, T + 12], [CX, T + 6], [CX - 50, T + 12]], 0.8);
  withShadow(ctx, () => fill(ctx, p, c));
  inside(ctx, p, () => {
    for (let i = -5; i <= 5; i++) line(ctx, smoothOpen([[CX + i * 3.4, T + 64 - Math.abs(i) * 3], [CX + i * 10, T + 34], [CX + i * 13, T + 4]]), rgba(darken(c, 0.4), 0.6), 1.4);
  });
}

// ---------------------------------------------------------------- what grows on them

export function mushroom(ctx: Ctx, x: number, y: number, s: number, turn = 0, cap = '#D8382E'): void {
  at(ctx, x, y, turn, s, () => {
    const stem = smoothClosed([[-3, 0], [-2.6, -8], [-3.2, -13], [3.2, -13], [2.6, -8], [3.4, 0]], 0.7);
    cut(ctx, stem, '#F5E9D2', -1, 0, '#C9B48E');
    const p = new Path2D();
    p.moveTo(-12, -11.5);
    p.bezierCurveTo(-12, -21, -6, -25, 0, -25);
    p.bezierCurveTo(6, -25, 12, -21, 12, -11.5);
    p.quadraticCurveTo(0, -8.5, -12, -11.5);
    p.closePath();
    cut(ctx, p, cap, -1.4, -1.6);
    for (const [dx, dy, r] of [[-5, -18, 2.1], [2, -21.4, 1.7], [6, -15.6, 2], [-1, -14, 1.5], [-9, -13.4, 1.2]]) fill(ctx, ellipse(dx, dy, r, r * 0.8), '#FFF6E8');
  });
}

export function flower(ctx: Ctx, x: number, y: number, r: number, color: string, center = '#F4C44F', petals = 6): void {
  for (const [k, c] of [[1.12, darken(color, 0.32)], [1, color]] as const)
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + x;
      fill(ctx, ellipse(x + Math.cos(a) * r * 0.58 + (k - 1) * 6, y + Math.sin(a) * r * 0.58 + (k - 1) * 9, r * 0.5 * k, r * 0.32 * k, a), i % 2 ? c : lighten(c, 0.1));
    }
  fill(ctx, circle(x + 0.4, y + 0.6, r * 0.32), darken(center, 0.35));
  fill(ctx, circle(x, y, r * 0.28), center);
  for (const [dx, dy] of [[-0.1, -0.1], [0.1, 0.02], [-0.02, 0.12]]) fill(ctx, circle(x + dx * r, y + dy * r, r * 0.045), darken(center, 0.4));
}

export function leaf(ctx: Ctx, x: number, y: number, len: number, turn: number, color: string): void {
  at(ctx, x, y, turn, len / 20, () => {
    const p = new Path2D();
    p.moveTo(0, 0);
    p.bezierCurveTo(5, -8, 14, -8, 20, 0);
    p.bezierCurveTo(14, 7, 5, 7, 0, 0);
    p.closePath();
    cut(ctx, p, color, -0.8, -1.4);
    line(ctx, smoothOpen([[1, 0], [18, 0]]), rgba(darken(color, 0.4), 0.7), 0.8);
  });
}

/** A spider on its thread. */
export function spider(ctx: Ctx, x: number, y0: number, y: number, s: number): void {
  line(ctx, smoothOpen([[x, y0], [x, y]]), 'rgba(235,235,245,0.75)', 0.9);
  const legs = new Path2D();
  for (const side of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const a = -0.75 + i * 0.5;
      legs.moveTo(x, y);
      legs.quadraticCurveTo(x + side * s * 1.5, y + (a - 0.55) * s * 1.5, x + side * s * 2.1, y + (a + 0.35) * s * 1.7);
    }
  line(ctx, legs, '#17101C', s * 0.2);
  fill(ctx, circle(x, y + s * 0.5, s), '#17101C');
  fill(ctx, circle(x, y - s * 0.55, s * 0.62), '#2A1E33');
  for (const dx of [-0.24, 0.24]) fill(ctx, circle(x + dx * s, y - s * 0.6, s * 0.17), '#FFE27A');
  fill(ctx, ellipse(x - s * 0.35, y + s * 0.2, s * 0.24, s * 0.13, -0.5), 'rgba(255,255,255,0.5)');
}

/** A four-pointed twinkle. */
export function twinkle(ctx: Ctx, x: number, y: number, r: number, color = '#FFFFFF'): void {
  const p = new Path2D();
  p.moveTo(x, y - r);
  for (const [a, b] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) p.quadraticCurveTo(x, y, x + a * r, y + b * r);
  p.closePath();
  fill(ctx, p, color);
}

export function star(ctx: Ctx, x: number, y: number, r: number, color: string, turn = 0): void {
  const p = polygonPath(
    Array.from({ length: 10 }, (_, i): Pt => {
      const a = -Math.PI / 2 + turn + (i * Math.PI) / 5;
      const d = i % 2 ? r * 0.46 : r;
      return [x + Math.cos(a) * d, y + Math.sin(a) * d];
    }),
  );
  cut(ctx, p, color, -r * 0.1, -r * 0.13, darken(color, 0.3));
}

/** Bits of coloured paper that stick to everything. */
export function confetti(ctx: Ctx, spots: Pt[], seed: number): void {
  const r = makeRng(seed);
  for (const [x, y] of spots)
    at(ctx, x, y, r() * Math.PI, range(r, 0.8, 1.25), () => {
      ctx.fillStyle = 'rgba(40,10,30,0.28)';
      ctx.fillRect(-2.4, -1.4, 6, 4);
      ctx.fillStyle = pick(r, ['#FFD23F', '#FF5C8A', '#4CC3F0', '#8EE37A', '#FFFFFF', '#B07CF0']);
      ctx.fillRect(-3, -2.2, 6, 4);
    });
}

/** A rocket on its stick, pointing up. (x, y) is where the stick is stuck in. */
export function rocket(ctx: Ctx, x: number, y: number, turn: number, s: number, color: string): void {
  at(ctx, x, y, turn, s, () => {
    line(ctx, smoothOpen([[2.4, 6], [2.4, -30]]), '#C79A5E', 2.2);
    const body = polygonPath([[-6, -18], [6, -18], [6, -46], [-6, -46]]);
    cut(ctx, body, color, -2.2, 0);
    inside(ctx, body, () => {
      for (const yy of [-24, -34, -44]) line(ctx, smoothOpen([[-9, yy + 4], [9, yy - 3]]), 'rgba(255,255,255,0.85)', 3);
    });
    cut(ctx, polygonPath([[-9, -45], [9, -45], [0, -62]]), '#FFD23F', -1.6, 0, '#C9821E');
    line(ctx, smoothOpen([[-2, -18], [-3, -12], [-1, -8]]), '#3A2A24', 1.2);
  });
}

/** Sparks that fly away from one point. */
export function sparks(ctx: Ctx, x: number, y: number, r: number, seed: number): void {
  const rng = makeRng(seed);
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, 'rgba(255,240,170,0.95)');
  glow.addColorStop(0.35, 'rgba(255,190,70,0.5)');
  glow.addColorStop(1, 'rgba(255,150,40,0)');
  fill(ctx, circle(x, y, r), glow);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + range(rng, -0.15, 0.15);
    const d = r * range(rng, 0.6, 1.15);
    line(ctx, smoothOpen([[x + Math.cos(a) * d * 0.3, y + Math.sin(a) * d * 0.3], [x + Math.cos(a) * d, y + Math.sin(a) * d]]), pick(rng, ['#FFE27A', '#FFF6D0', '#FFB03A']), range(rng, 0.9, 1.8));
    if (i % 3 === 0) twinkle(ctx, x + Math.cos(a) * d * 1.18, y + Math.sin(a) * d * 1.18, range(rng, 2.6, 4.6), '#FFF6D0');
  }
}

/** A tulip on a bent stem. (x, y) is where it grows out. */
export function tulip(ctx: Ctx, x: number, y: number, tall: number, lean: number, color: string): void {
  const tip: Pt = [x + lean, y - tall];
  const stem: Pt[] = [[x, y + 4], [x + lean * 0.2, y - tall * 0.5], tip];
  line(ctx, smoothOpen(stem), '#3E6B2E', 5);
  line(ctx, smoothOpen(stem.map(([a, b]) => [a - 0.8, b])), '#7DB356', 2.4);
  leaf(ctx, x + lean * 0.1, y - tall * 0.12, tall * 0.62, -Math.PI / 2 + (lean < 0 ? 0.55 : -0.55), '#5E9A44');
  at(ctx, tip[0], tip[1], lean * 0.012, tall / 58, () => {
    const petal = (dx: number, w: number, h: number) => smoothClosed([[dx - w, -4], [dx - w * 1.05, -h * 0.55], [dx, -h], [dx + w * 1.05, -h * 0.55], [dx + w, -4], [dx, 4]], 0.9);
    for (const dx of [-7.5, 7.5]) cut(ctx, petal(dx, 6.6, 27), darken(color, 0.12), -1.6, -1.2);
    cut(ctx, petal(0, 8.4, 24), color, -2, -1.6);
    line(ctx, smoothOpen([[-3, -15], [-3.6, -6]]), rgba(lighten(color, 0.6), 0.7), 1.8);
  });
}

/** A snail that crawls along a brim. */
export function snail(ctx: Ctx, x: number, y: number, s: number): void {
  at(ctx, x, y, -0.06, s, () => {
    const body = smoothClosed([[-17, 0], [-10, -4], [6, -5], [14, -9], [19, -15], [24, -12], [22, -3], [16, 0.5]], 0.9);
    line(ctx, smoothOpen([[20, -14], [19, -22]]), '#B8A06E', 1.6);
    line(ctx, smoothOpen([[23, -13], [26, -21]]), '#B8A06E', 1.6);
    for (const [a, b] of [[19, -22], [26, -21]]) fill(ctx, circle(a, b, 1.8), '#2A1A24');
    cut(ctx, body, '#D9C48E', -0.8, -1.4);
    cut(ctx, circle(-1, -13, 12), '#B4663A', -2, -2.4);
    const spiral = new Path2D();
    for (let i = 0; i <= 40; i++) {
      const a = i * 0.36;
      const d = 9.6 * (1 - i / 44);
      if (i) spiral.lineTo(-1 + Math.cos(a) * d, -13 + Math.sin(a) * d);
      else spiral.moveTo(-1 + d, -13);
    }
    line(ctx, spiral, '#7A3F20', 1.7);
  });
}

/** A straw hat with a wide brim. `torn`: it has seen a lot of weather. */
export function strawHat(ctx: Ctx, g: FaceGeo, band: string, torn: boolean): void {
  const k = g.hwT / 108;
  const X = (dx: number) => CX + dx * k;
  const y = g.T + 12;
  const straw = torn ? '#C79A4A' : '#E6C27A';
  const dark = darken(straw, 0.4);
  const r = makeRng(torn ? 31 : 12);
  const rim: Pt[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = i / 26;
    const jag = torn ? range(r, -5, 6) * (i % 2 ? 1 : -0.6) : 0;
    rim.push([X(-184 + 368 * t), y + 10 + Math.sin(t * Math.PI) * 26 - (torn ? 0 : Math.cos(t * Math.PI * 2) * 4) + jag]);
  }
  const brim = new Path2D();
  brim.moveTo(...rim[0]);
  brim.bezierCurveTo(X(-150), y - 26, X(-70), y - 26, X(0), y - 25);
  brim.bezierCurveTo(X(70), y - 26, X(150), y - 26, X(184), y + 10);
  for (const p of rim.slice(0, -1).reverse()) brim.lineTo(...p);
  brim.closePath();
  withShadow(ctx, () => fill(ctx, brim, dark));
  cut(ctx, brim, straw, -3, -5, dark);
  const weave = (p: Path2D, lines: Pt[][]) => inside(ctx, p, () => {
    for (const l of lines) {
      line(ctx, smoothOpen(l), rgba(dark, 0.5), 1.5);
      line(ctx, smoothOpen(l.map(([a, b]) => [a, b - 1.8])), rgba(lighten(straw, 0.5), 0.5), 1);
    }
    for (let i = 0; i < 90; i++) {
      const [a, b] = [X(range(r, -180, 180)), range(r, y - 84, y + 40)];
      line(ctx, smoothOpen([[a, b], [a + range(r, 5, 11), b + range(r, -2, 2)]]), rgba(chance(r, 0.5) ? dark : lighten(straw, 0.4), 0.45), 1);
    }
  });
  weave(brim, [4, 13, 22].map((d) => [[X(-184), y - 4 + d * 0.4], [X(-90), y + d], [X(0), y + 6 + d], [X(90), y + d], [X(184), y - 4 + d * 0.4]]));
  const crown = new Path2D();
  crown.moveTo(X(-90), y + 6);
  crown.bezierCurveTo(X(-90), y - 44, X(-74), y - 76, X(-34), y - 80);
  crown.quadraticCurveTo(X(0), y - (torn ? 70 : 84), X(36), y - 80);
  crown.bezierCurveTo(X(76), y - 76, X(90), y - 44, X(90), y + 6);
  crown.quadraticCurveTo(X(0), y + 24, X(-90), y + 6);
  crown.closePath();
  cutOver(ctx, crown, straw, -8, -5, dark);
  weave(crown, [-66, -52, -38].map((d) => [[X(-92), y + d + 6], [X(0), y + d + 14], [X(92), y + d + 6]]));
  inside(ctx, crown, () => {
    line(ctx, smoothOpen([[X(-100), y - 16], [X(-50), y - 5], [X(0), y - 2], [X(50), y - 5], [X(100), y - 16]]), darken(band, 0.35), 22);
    line(ctx, smoothOpen([[X(-100), y - 17.5], [X(-50), y - 6.5], [X(0), y - 3.5], [X(50), y - 6.5], [X(100), y - 17.5]]), band, 18);
  });
  if (!torn) return;
  // straws that stick out, and a hole
  for (const [a, b, dx, dy] of [[-150, 26, -16, 14], [-118, 32, -7, 17], [-60, 38, -4, 13], [58, 38, 5, 14], [112, 32, 9, 16], [150, 24, 17, 12], [-26, -74, -6, -15], [-20, -74, 3, -17], [-12, -72, 10, -12]])
    line(ctx, smoothOpen([[X(a), y + b - 6], [X(a) + dx * 0.6, y + b + dy * 0.4], [X(a) + dx, y + b + dy]]), pick(r, ['#D9B25E', '#B98A3A', '#EBCB83']), 2);
  blotch(ctx, X(44), y - 52, 12, '#4A3416', 4);
  for (const [a, b] of [[36, -58], [44, -62], [52, -56]]) line(ctx, smoothOpen([[X(a), y + b], [X(a + 3), y + b + 12]]), '#D9B25E', 1.6);
}

/** Two small wings, for a brooch or a hairpin. */
export function bat(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  at(ctx, x, y, 0, s, () => {
    const p = new Path2D();
    p.moveTo(0, -3);
    for (const k of [1, -1]) {
      p.quadraticCurveTo(k * 9, -11, k * 22, -7);
      p.quadraticCurveTo(k * 15, -3, k * 14, 4);
      p.quadraticCurveTo(k * 9, 0, k * 6, 5);
      p.quadraticCurveTo(k * 3, 3, 0, 8);
      if (k > 0) p.moveTo(0, -3);
    }
    p.closePath();
    cut(ctx, p, color, -0.6, -1);
    for (const k of [-1, 1]) cut(ctx, polygonPath([[k * 0.6, -3], [k * 3.6, -8], [k * 4.2, -2]]), color, 0, 0);
    for (const k of [-1, 1]) fill(ctx, circle(k * 1.7, -1.4, 0.9), '#FF4A4A');
  });
}

/** An open skull: her brain gets some fresh air. */
export function brain(ctx: Ctx, x: number, y: number, s: number, skin: string): void {
  at(ctx, x, y, 0.3, s, () => {
    const hole = smoothClosed([[-40, 8], [-30, -12], [-8, -22], [20, -20], [40, -4], [38, 14], [22, 20], [8, 15], [-8, 22], [-26, 17]], 0.8);
    withShadow(ctx, () => fill(ctx, hole, darken(skin, 0.45)));
    line(ctx, hole, '#EFE6D2', 6);
    line(ctx, hole, rgba('#9C8A6A', 0.7), 1);
    inside(ctx, hole, () => {
      fill(ctx, hole, '#5E0D1E');
      const lobes = [[-22, 2, 15], [-6, -8, 16], [13, -9, 15], [27, 3, 14], [4, 6, 15], [-12, 10, 11], [18, 11, 11]];
      for (const [a, b, r] of lobes) fill(ctx, circle(a + 1.6, b + 2.4, r), '#A8485E');
      for (const [a, b, r] of lobes) fill(ctx, circle(a, b, r * 0.95), '#E88FA0');
      for (const l of [[[-34, 4], [-24, -4], [-20, 6], [-10, 0], [-14, -10]], [[-8, -18], [-2, -8], [8, -12], [6, 0], [-4, 4]], [[14, -18], [18, -8], [28, -8], [26, 2], [14, 2]], [[-4, 12], [6, 8], [12, 14], [22, 8], [34, 10]], [[-26, 14], [-16, 10], [-8, 18]]] as Pt[][]) {
        line(ctx, smoothOpen(l), '#B4506A', 2.6);
        line(ctx, smoothOpen(l.map(([a, b]) => [a - 1.2, b - 1.8])), 'rgba(255,215,222,0.85)', 1.2);
      }
      for (const [a, b] of [[-18, -5], [2, -13], [22, -3], [6, 4]]) fill(ctx, ellipse(a, b, 3, 1.5, -0.5), 'rgba(255,255,255,0.75)');
    });
    // it runs down a little
    for (const [a, l, w] of [[-20, 15, 3.4], [12, 21, 4], [27, 11, 3]]) {
      line(ctx, smoothOpen([[a, 17], [a + 0.5, 17 + l]]), '#8E1020', w);
      fill(ctx, circle(a + 0.5, 17 + l, w * 0.72), '#8E1020');
      fill(ctx, circle(a - 0.4, 16 + l, w * 0.2), 'rgba(255,255,255,0.8)');
    }
  });
}

/** Sackcloth instead of skin. */
export function sackcloth(ctx: Ctx, g: FaceGeo, color: string): void {
  const r = makeRng(3);
  for (let i = 0; i < 62; i++) {
    const y = g.T - 6 + i * 5.2;
    line(ctx, smoothOpen([[60, y + range(r, -1, 1)], [200, y + range(r, -1.4, 1.4)], [340, y + range(r, -1, 1)]]), rgba(darken(color, 0.35), 0.24), 1.3);
    const x = 70 + i * 4.4;
    line(ctx, smoothOpen([[x + range(r, -1, 1), 80], [x + range(r, -1.4, 1.4), 250], [x + range(r, -1, 1), 420]]), rgba(lighten(color, 0.45), 0.2), 1.2);
  }
}

/** Fish skin: rows of scales inside a shape. */
export function scales(ctx: Ctx, shape: Path2D, box: [number, number, number, number], s: number, color: string): void {
  const [x0, y0, x1, y1] = box;
  inside(ctx, shape, () => {
    let row = 0;
    for (let y = y1 + s; y > y0 - s; y -= s * 0.72, row++)
      for (let x = x0 - s + (row % 2 ? s * 0.5 : 0); x < x1 + s; x += s) {
        const p = new Path2D();
        p.arc(x, y, s * 0.58, 0, Math.PI);
        p.closePath();
        const k = (Math.sin(x * 0.7 + y * 1.3) + 1) / 2;
        fill(ctx, p, rgba(mix(color, '#FFFFFF', 0.1 + k * 0.3), 0.75));
        line(ctx, p, rgba(darken(color, 0.45), 0.6), 0.9);
        fill(ctx, ellipse(x - s * 0.18, y + s * 0.16, s * 0.14, s * 0.07, -0.5), 'rgba(255,255,255,0.8)');
      }
  });
}

// ---------------------------------------------------------------- animals

/** Fur all around the face: only the middle is bare. */
export function furFace(ctx: Ctx, g: FaceGeo, color: string, len: number): void {
  const { T } = g;
  const half: Pt[] = [[74, T - 20], [126, T + 34], [146, 210], [150, 290], [124, 372], [72, 424]];
  const hole: Pt[] = [[48, T + 36], [82, T + 68], [96, 220], [101, 262], [99, 312], [80, 356], [44, 392]];
  const around = (right: Pt[], top: Pt, bottom: Pt): Pt[] => [top, ...right.map(([x, y]): Pt => [CX + x, y]), bottom, ...right.map(([x, y]): Pt => [CX - x, y]).reverse()];
  furRing(ctx, around(half, [CX, T - 32], [CX, 440]), around(hole, [CX, T + 36], [CX, 400]), color, len, g.look.seed);
}

/** Shoulders full of fur. */
export function furBody(ctx: Ctx, g: FaceGeo, color: string): void {
  const p = shaggy([[CX - 214, 600], [CX - 188, 474], [CX - 118, 444], [CX, 436], [CX + 118, 444], [CX + 188, 474], [CX + 214, 600]], 22, 14, g.look.seed + 9);
  cut(ctx, p, color, -3, -4);
  const r = makeRng(g.look.seed + 4);
  inside(ctx, p, () => {
    for (let i = 0; i < 190; i++) {
      const [x, y] = [range(r, -10, 410), range(r, 430, 590)];
      line(ctx, smoothOpen([[x, y], [x + (x - CX) * 0.03, y + range(r, 9, 18)]]), rgba(chance(r, 0.4) ? lighten(color, 0.4) : darken(color, 0.3), 0.5), range(r, 0.8, 1.6));
    }
  });
}

/** The tip of an animal's nose. */
export function snout(ctx: Ctx, g: FaceGeo, color: string): void {
  const y = g.nose.tipY;
  const p = smoothClosed([[CX - 17, y - 10], [CX, y - 14], [CX + 17, y - 10], [CX + 13, y + 1], [CX, y + 9], [CX - 13, y + 1]], 0.9);
  cut(ctx, p, color, -1.4, -1.8);
  line(ctx, smoothOpen([[CX, y + 8], [CX, g.lips.y - 10]]), rgba(darken(color, 0.3), 0.8), 1.8);
  both((side) => fill(ctx, ellipse(CX + side * 7, y - 2, 3, 2, side * 0.5), darken(color, 0.65)));
  fill(ctx, ellipse(CX - 6, y - 9, 4.6, 1.8, -0.2), 'rgba(255,255,255,0.6)');
}

export function whiskers(ctx: Ctx, g: FaceGeo): void {
  const y = g.nose.tipY;
  both((side) => {
    for (const [dy, up, len] of [[8, -9, 52], [14, 0, 56], [20, 10, 48]]) line(ctx, smoothOpen([[CX + side * 26, y + dy], [CX + side * (26 + len * 0.55), y + dy + up * 0.35], [CX + side * (26 + len), y + dy + up]]), 'rgba(255,250,240,0.85)', 1.3);
    for (const [dx, dy] of [[24, 9], [30, 14], [25, 19]]) fill(ctx, circle(CX + side * dx, y + dy, 1.2), 'rgba(70,40,30,0.7)');
  });
}

/** Two front teeth, made for carrots. */
export function buckTeeth(ctx: Ctx, g: FaceGeo): void {
  const y = g.lips.y + 0.5;
  both((side) => {
    const tooth = smoothClosed([[CX + side * 0.7, y], [CX + side * 9.6, y], [CX + side * 9.2, y + 15], [CX + side * 5, y + 17.5], [CX + side * 1, y + 16]], 0.5);
    fill(ctx, tooth, '#7A5A34');
    ctx.save();
    ctx.translate(-0.4, -0.8);
    fill(ctx, smoothClosed([[CX + side * 1.4, y], [CX + side * 8.8, y], [CX + side * 8.4, y + 14.4], [CX + side * 5, y + 16.4], [CX + side * 1.6, y + 15]], 0.5), '#FFF9E6');
    ctx.restore();
  });
}

/** A crow that has made itself at home. */
export function crow(ctx: Ctx, x: number, y: number, s: number): void {
  at(ctx, x, y, 0, s, () => {
    for (const dx of [-4, 5]) line(ctx, smoothOpen([[dx, -8], [dx, 1], [dx - 5, 3]]), '#D98A2A', 2.2);
    const tail = polygonPath([[14, -22], [44, -8], [40, -2], [32, 0], [8, -10]]);
    cut(ctx, tail, '#2A2634', -1, -1.4);
    const body = smoothClosed([[-20, -34], [-10, -48], [6, -44], [22, -26], [18, -10], [2, -5], [-12, -10], [-20, -22]], 0.9);
    cut(ctx, body, '#302C3E', -2, -2.4);
    cut(ctx, circle(-13, -46, 11.5), '#302C3E', -1.6, -2);
    cut(ctx, polygonPath([[-22, -52], [-41, -43], [-22, -41]]), '#E8A33A', -0.6, -1);
    line(ctx, smoothOpen([[-23, -46], [-37, -43.4]]), '#8A5A14', 1);
    cut(ctx, smoothClosed([[-6, -34], [10, -34], [28, -14], [12, -12], [-2, -18]], 0.8), '#46415A', -1.2, -1.6);
    fill(ctx, circle(-16, -49, 3.2), '#FFFFFF');
    fill(ctx, circle(-17, -48.6, 1.5), '#17101C');
  });
}

/** A fly that likes the smell. */
export function fly(ctx: Ctx, x: number, y: number, s: number): void {
  const trail = new Path2D();
  trail.arc(x + 15 * s, y + 9 * s, 14 * s, -2.7, 1.1);
  ctx.save();
  ctx.setLineDash([2.5, 4.5]);
  line(ctx, trail, 'rgba(255,255,255,0.5)', 1.3);
  ctx.restore();
  at(ctx, x, y, -0.5, s, () => {
    for (const side of [-1, 1]) fill(ctx, ellipse(side * 5, -5, 6.4, 3.2, side * -0.7), 'rgba(225,235,245,0.8)');
    fill(ctx, ellipse(0, 1, 4.4, 6, 0), '#262A30');
    fill(ctx, ellipse(-1, 2, 1.8, 2.8, 0), '#5E8A6A');
    for (const dx of [-2.4, 2.4]) fill(ctx, circle(dx, -5, 2), '#C9182F');
  });
}

/** A beetle out of gold and blue stones, like the queens of Egypt wore. */
export function scarab(ctx: Ctx, x: number, y: number, s: number): void {
  at(ctx, x, y, 0, s, () => {
    const GOLD = '#EDBE4A';
    both((side) => {
      const wing = smoothClosed([[side * 7, 2], [side * 22, -10], [side * 44, -17], [side * 40, 0], [side * 24, 11], [side * 8, 10]], 0.7);
      cutOver(ctx, wing, GOLD, -1.2, -1.6);
      inside(ctx, wing, () => {
        for (let i = 0; i < 6; i++) line(ctx, smoothOpen([[side * (10 + i * 5.4), 12 - i], [side * (14 + i * 6), -14 - i]]), ['#2E7FA8', '#C9382F', '#3FA38E'][i % 3], 2.9);
      });
      for (const [dy, l] of [[-7, 9], [12, 10]]) line(ctx, smoothOpen([[side * 8, dy], [side * (8 + l * 0.7), dy + (dy < 0 ? -5 : 4)], [side * (6 + l * 0.6), dy + (dy < 0 ? -11 : 9)]]), '#A87A1E', 2.4);
    });
    cut(ctx, circle(0, -21, 7), '#D8402F', -1, -1.4);
    cut(ctx, smoothClosed([[-7, -9], [0, -14], [7, -9], [6, -5], [-6, -5]], 0.9), GOLD, -0.8, -1.2);
    const shell = ellipse(0, 6, 10.5, 13);
    cutOver(ctx, shell, '#2F9FB0', -1.4, -1.8);
    line(ctx, smoothOpen([[0, -6], [0, 18]]), GOLD, 1.6);
    line(ctx, smoothOpen([[-9.4, 0], [0, -2.4], [9.4, 0]]), GOLD, 1.6);
    fill(ctx, ellipse(-4, 2, 2, 4.4, 0.35), 'rgba(255,255,255,0.65)');
  });
}
