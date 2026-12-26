// A wart from a witch, warm and frozen, and the splinters it breaks into.

import { blob } from '../foot-art';
import { circle, ellipse, polygonPath, smoothClosed, smoothOpen, type Pt } from '../geom';
import { darken, lighten, mix, rgba } from '../../game/color';
import { makeRng, pick, range } from '../../game/rng';

type Ctx = CanvasRenderingContext2D;

/** One stares at you, one has hairs, the others are just ugly. */
export type WartKind = 'auge' | 'haare' | 'glatt';

const LUMPS = ['#8F8440', '#7D8C40', '#9A824C', '#717B38'];
const ICE = '#7FC4EA';

interface Lump {
  x: number;
  y: number;
  s: number;
  color: string;
}

/** It looks like cauliflower: small lumps outside, big ones on top. */
function lumpsOf(seed: number, r: number): Lump[] {
  const rnd = makeRng(seed);
  const ring = (n: number, far: number, size: number): Lump[] =>
    Array.from({ length: n }, (_, i) => {
      const a = ((i + range(rnd, -0.2, 0.2)) / n) * Math.PI * 2;
      return { x: Math.cos(a) * r * far, y: Math.sin(a) * r * far * 0.94, s: r * size * range(rnd, 0.86, 1.18), color: pick(rnd, LUMPS) };
    });
  return [...ring(9, 0.7, 0.33), ...ring(6, 0.4, 0.34), { x: 0, y: 0, s: r * 0.4, color: LUMPS[0] }];
}

function drawEye(ctx: Ctx, r: number, look: number, open: number): void {
  ctx.fillStyle = '#4E4A22';
  ctx.fill(ellipse(0, 0, r * 0.66, r * 0.6));
  ctx.save();
  ctx.clip(ellipse(0, 0, r * 0.56, r * 0.5 * Math.max(0.06, open)));
  ctx.fillStyle = '#F6EFC0';
  ctx.fillRect(-r, -r, r * 2, r * 2);
  const x = look * r * 0.18;
  ctx.fillStyle = '#E8A51E';
  ctx.fill(circle(x, 0, r * 0.36));
  ctx.strokeStyle = 'rgba(140,60,10,0.7)';
  ctx.lineWidth = r * 0.05;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.stroke(smoothOpen([[x + Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16], [x + Math.cos(a) * r * 0.34, Math.sin(a) * r * 0.34]]));
  }
  ctx.fillStyle = '#120A08';
  ctx.fill(ellipse(x, 0, r * 0.1, r * 0.33));
  ctx.strokeStyle = 'rgba(200,30,30,0.75)';
  ctx.lineWidth = r * 0.045;
  for (const [a, b] of [[-0.5, -0.12], [-0.48, 0.16], [0.5, -0.08], [0.46, 0.18]]) ctx.stroke(smoothOpen([[a * r, b * r], [a * r * 0.86, b * r * 1.5], [a * r * 0.7, b * r]]));
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(circle(x - r * 0.12, -r * 0.16, r * 0.09));
  ctx.restore();
}

/** Around (0, 0). cold: 0 warm .. 1 ice. cracks: how often it was hit. look: where its eye goes, open: how far it is open */
export function drawWart(ctx: Ctx, w: { r: number; seed: number; kind: WartKind }, cold: number, cracks = 0, look = 0, open = 1): void {
  const { r, seed, kind } = w;
  const icy = (color: string): string => mix(color, ICE, cold * 0.74);
  const lumps = lumpsOf(seed, r);
  ctx.fillStyle = darken(icy('#5B5526'), 0.36);
  for (const { x, y, s } of lumps) ctx.fill(circle(x + r * 0.06, y + r * 0.13, s * 1.12));
  ctx.save();
  ctx.shadowColor = 'transparent';
  for (const { x, y, s, color } of lumps) {
    ctx.fillStyle = darken(icy(color), 0.24);
    ctx.fill(circle(x, y, s));
    ctx.fillStyle = icy(color);
    ctx.fill(circle(x - s * 0.12, y - s * 0.16, s * 0.82));
    ctx.fillStyle = rgba(lighten(icy(color), 0.5), 0.8);
    ctx.fill(ellipse(x - s * 0.34, y - s * 0.42, s * 0.36, s * 0.22, -0.5));
  }
  // small black dots: that is how you know a wart
  const rnd = makeRng(seed + 5);
  ctx.fillStyle = rgba('#2A2008', 0.75 * (1 - cold * 0.5));
  for (let i = 0; i < 9; i++) ctx.fill(circle(range(rnd, -0.7, 0.7) * r, range(rnd, -0.65, 0.7) * r, range(rnd, 0.35, 0.8)));
  if (kind === 'auge') drawEye(ctx, r, look, open);
  if (kind === 'haare') drawHairs(ctx, r, cold);
  if (cold > 0) drawFrost(ctx, r, cold, seed);
  if (cracks) drawCracks(ctx, r, cracks, seed);
  ctx.restore();
}

function drawHairs(ctx: Ctx, r: number, cold: number): void {
  ctx.lineCap = 'round';
  for (const [x, y, dx, dy, curl] of [[-0.3, -0.3, -0.7, -1.5, -0.5], [0.05, -0.4, 0.2, -1.9, 0.5], [0.35, -0.25, 1.1, -1.3, 0.4], [0.2, 0.1, 1.5, -0.2, 0.3]]) {
    const hair = smoothOpen([[x * r, y * r], [(x + dx * 0.5) * r, (y + dy * 0.6) * r], [(x + dx) * r, (y + dy) * r], [(x + dx + curl) * r, (y + dy - 0.1) * r], [(x + dx + curl * 0.9) * r, (y + dy + 0.28) * r]]);
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.7;
    ctx.stroke(hair);
    ctx.strokeStyle = mix('#1B130C', '#D8F0FF', cold * 0.8);
    ctx.lineWidth = 1.05;
    ctx.stroke(hair);
  }
}

/** Ice grows from above. At the end it is a glass bell with icicles. */
function drawFrost(ctx: Ctx, r: number, cold: number, seed: number): void {
  const rnd = makeRng(seed + 9);
  ctx.save();
  ctx.globalAlpha *= cold;
  // rime on every lump
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  for (let i = 0; i < 26; i++) {
    const a = range(rnd, Math.PI * 0.95, Math.PI * 2.1);
    const d = r * range(rnd, 0.45, 1);
    ctx.fill(circle(Math.cos(a) * d, Math.sin(a) * d, range(rnd, 0.4, 1.1) * (r / 11)));
  }
  if (cold >= 1) {
    const glaze = ctx.createLinearGradient(-r, -r, r, r);
    glaze.addColorStop(0, 'rgba(240,252,255,0.62)');
    glaze.addColorStop(0.5, 'rgba(160,216,246,0.28)');
    glaze.addColorStop(1, 'rgba(60,130,190,0.5)');
    ctx.fillStyle = glaze;
    ctx.fill(circle(0, 0, r * 1.04));
    ctx.strokeStyle = 'rgba(240,252,255,0.95)';
    ctx.lineWidth = 1.1;
    ctx.stroke(circle(0, 0, r * 1.04));
    for (const [x, long, w] of [[-0.62, 0.62, 0.22], [-0.2, 0.95, 0.26], [0.24, 0.7, 0.24], [0.62, 0.42, 0.18]]) {
      const y = Math.sqrt(1 - x * x) * r * 0.98;
      ctx.fillStyle = 'rgba(206,238,255,0.95)';
      ctx.fill(polygonPath([[(x - w / 2) * r, y - r * 0.08], [(x + w / 2) * r, y - r * 0.08], [x * r, y + long * r]]));
      ctx.fillStyle = 'rgba(70,140,196,0.55)';
      ctx.fill(polygonPath([[(x + w * 0.1) * r, y - r * 0.06], [(x + w / 2) * r, y - r * 0.08], [x * r, y + long * r]]));
    }
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.fill(ellipse(-r * 0.46, -r * 0.6, r * 0.34, r * 0.13, -0.7));
    ctx.fill(circle(-r * 0.78, -r * 0.2, r * 0.07));
  }
  ctx.restore();
}

function drawCracks(ctx: Ctx, r: number, n: number, seed: number): void {
  const rnd = makeRng(seed + 21);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < n * 3; i++) {
    const a = (i / (n * 3)) * Math.PI * 2 + range(rnd, -0.3, 0.3);
    const pts = [0.08, 0.36, 0.66, 1.02].map((d, k): Pt => [Math.cos(a + (k % 2 ? 0.26 : -0.16)) * r * d, Math.sin(a + (k % 2 ? 0.26 : -0.16)) * r * d]);
    const line = new Path2D();
    pts.forEach(([x, y], k) => (k ? line.lineTo(x, y) : line.moveTo(x, y)));
    ctx.strokeStyle = 'rgba(16,46,84,0.75)';
    ctx.lineWidth = 2;
    ctx.stroke(line);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 0.9;
    ctx.stroke(line);
  }
}

/** A splinter of ice with a bit of wart in it, around (0, 0). */
export function drawSplinter(ctx: Ctx, size: number, seed: number): void {
  const rnd = makeRng(seed);
  const n = 5;
  const pts = Array.from({ length: n }, (_, i): Pt => [Math.cos((i / n) * Math.PI * 2) * size * range(rnd, 0.6, 1.2), Math.sin((i / n) * Math.PI * 2) * size * range(rnd, 0.6, 1.2)]);
  ctx.fillStyle = mix(pick(rnd, LUMPS), ICE, range(rnd, 0.45, 0.95));
  ctx.fill(polygonPath(pts));
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fill(polygonPath([pts[2], pts[3], [0, 0]]));
}

/** Frost flowers on the skin around it. */
export function drawRime(ctx: Ctx, x: number, y: number, r: number, cold: number, seed: number): void {
  blob(ctx, x, y, r * 2.5, r * 2.3, '#DDF3FF', 0.85 * cold);
  if (cold < 0.35) return;
  const rnd = makeRng(seed + 33);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = `rgba(255,255,255,${0.75 * cold})`;
  ctx.lineWidth = 0.8;
  const fern = new Path2D();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + range(rnd, -0.2, 0.2);
    const long = r * range(rnd, 0.7, 1.25) * cold;
    const [sx, sy] = [x + Math.cos(a) * r, y + Math.sin(a) * r];
    fern.moveTo(sx, sy);
    fern.lineTo(sx + Math.cos(a) * long, sy + Math.sin(a) * long);
    for (const k of [0.4, 0.7])
      for (const side of [-1, 1]) {
        const [bx, by] = [sx + Math.cos(a) * long * k, sy + Math.sin(a) * long * k];
        fern.moveTo(bx, by);
        fern.lineTo(bx + Math.cos(a + side * 0.8) * long * 0.32, by + Math.sin(a + side * 0.8) * long * 0.32);
      }
  }
  ctx.stroke(fern);
  ctx.restore();
}

/** New skin, a little pink, where one was. */
export function drawFresh(ctx: Ctx, x: number, y: number, r: number): void {
  blob(ctx, x, y, r * 1.5, r * 1.4, '#E8707C', 0.6);
  ctx.fillStyle = 'rgba(255,214,206,0.55)';
  ctx.fill(smoothClosed([[x - r * 0.6, y], [x - r * 0.2, y - r * 0.5], [x + r * 0.5, y - r * 0.3], [x + r * 0.5, y + r * 0.4], [x - r * 0.1, y + r * 0.5]]));
}
