// Earwax: sticky lumps, the long plug from deep inside, and the pad where it all ends up.

import { circle, ellipse, lerp, smoothOpen, type Pt } from './geom';
import { ribbon } from './face';
import { mix, rgba } from '../game/color';
import { makeRng, range } from '../game/rng';
import { HeldUp } from './leftovers';

/** fresh and wet .. old and hard */
const tone = (fresh: string, old: string) => (age: number) => mix(fresh, old, age);
const dark = tone('#8F5510', '#331706');
const base = tone('#DD962A', '#7C4212');
const light = tone('#FBD77E', '#C98540');
export const waxColor = base;

const SPECK = ['#F0DDB0', '#4A2408', '#E9C27A', '#2E1405'];

interface LumpColors {
  dark: string;
  base: string;
  light: string;
  shine: string;
  /** crumbs in it */
  specks: readonly string[];
  hair?: string;
}

/** One lump around (0, 0). age: 0 fresh .. 1 old */
export function drawWax(ctx: CanvasRenderingContext2D, r: number, seed: number, age: number): void {
  drawLump(ctx, r, seed, { dark: dark(age), base: base(age), light: light(age), shine: '#FFF3CF', specks: SPECK, hair: '#2A150A' });
}

/** A greasy lump around (0, 0), made of whatever somebody had in there. */
export function drawLump(ctx: CanvasRenderingContext2D, r: number, seed: number, c: LumpColors): void {
  const rng = makeRng(seed);
  const lobes = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2 + range(rng, -0.5, 0.5);
    const d = r * range(rng, 0.3, 0.74);
    return { x: Math.cos(a) * d * 1.15, y: Math.sin(a) * d * 0.86, r: r * range(rng, 0.2, 0.44) };
  });
  const heap = (dx: number, dy: number, grow: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(dx, dy, r * 0.72 + grow, r * 0.6 + grow, 0, 0, Math.PI * 2);
    for (const l of lobes) {
      ctx.moveTo(l.x + dx + l.r + grow, l.y + dy);
      ctx.arc(l.x + dx, l.y + dy, Math.max(0.1, l.r + grow), 0, Math.PI * 2);
    }
    ctx.fill();
  };
  // a hair grew into it
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(0.5, r * 0.07);
  for (let i = 0; c.hair && i < 2; i++) {
    ctx.strokeStyle = c.hair;
    const a = range(rng, 0, 6.28);
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
    ctx.quadraticCurveTo(Math.cos(a + 0.5) * r * 1.1, Math.sin(a + 0.5) * r * 1.1, Math.cos(a + 0.2) * r * 1.55, Math.sin(a + 0.2) * r * 1.5);
    ctx.stroke();
  }
  heap(r * 0.08, r * 0.14, r * 0.09, c.dark);
  heap(0, 0, 0, c.base);
  heap(-r * 0.07, -r * 0.1, -r * 0.13, mix(c.base, c.light, 0.45));
  // crumbs and flakes of skin
  for (let i = 0; i < 9; i++) {
    const [a, d] = [rng() * 6.28, Math.sqrt(rng()) * r * 0.75];
    ctx.fillStyle = rgba(c.specks[i % c.specks.length], 0.8);
    ctx.fill(ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.85, r * range(rng, 0.05, 0.12), r * range(rng, 0.03, 0.07), a));
  }
  // greasy
  ctx.fillStyle = rgba(c.shine, 0.85);
  ctx.fill(ellipse(-r * 0.32, -r * 0.36, r * 0.27, r * 0.11, -0.5));
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill(circle(-r * 0.4, -r * 0.4, r * 0.065));
  ctx.fillStyle = rgba(c.shine, 0.5);
  ctx.fill(ellipse(r * 0.3, r * 0.05, r * 0.12, r * 0.05, 0.4));
}

export const PLUG_LEN = 172;
const PLUG_W = 30;
const PLUG_SEED = 77;

/** How thick the plug is, from the old end in front (0) to the one from deep inside (1). */
const girth = (s: number) => (s < 0.08 ? 0.62 + 4.7 * s : 1 - 0.42 * s) * (1 + 0.13 * Math.sin(s * 34) + 0.08 * Math.sin(s * 71 + 1)) * (s > 0.86 ? 1 - ((s - 0.86) / 0.14) ** 2 * 0.72 : 1);

/** `pts` lead from the old end to where it sits in the ear, `share` is how much of it that is. thin: pulled out long. */
export function drawPlug(ctx: CanvasRenderingContext2D, pts: Pt[], share: number, thin = 1): void {
  const n = pts.length - 1;
  if (n < 1) return;
  const s = (i: number) => (i / n) * share;
  const pass = (color: (age: number) => string, k: number, dx: number, dy: number) => {
    for (let i = n; i >= 0; i--) {
      const r = (PLUG_W / 2) * girth(s(i)) * thin * k;
      ctx.fillStyle = color(Math.max(0, 1 - s(i) * 1.7));
      ctx.beginPath();
      ctx.arc(pts[i][0] + PLUG_W * dx, pts[i][1] + PLUG_W * dy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  };
  const rng = makeRng(PLUG_SEED);
  ctx.lineCap = 'round';
  // hairs stick out on both sides
  ctx.strokeStyle = '#24110A';
  ctx.lineWidth = 1.2;
  for (let k = 0; k < 11; k++) {
    const at = range(rng, 0.04, 0.9);
    const [a, l] = [range(rng, 0, 6.28), range(rng, 1.1, 1.7)];
    if (at > share) continue;
    const [x, y] = pts[Math.round((at / share) * n)];
    const r = (PLUG_W / 2) * girth(at) * thin;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * r * 1.2, y + Math.sin(a) * r * 1.2, x + Math.cos(a + 0.4) * r * l, y + Math.sin(a + 0.4) * r * l);
    ctx.stroke();
  }
  pass(dark, 1.1, 0.03, 0.06);
  pass(base, 1, 0, 0);
  ctx.fillStyle = rgba(light(0.45), 0.5);
  ctx.save();
  ctx.translate(-PLUG_W * 0.09, -PLUG_W * 0.11);
  ctx.fill(ribbon(pts, pts.map((_, i) => PLUG_W * 0.42 * girth(s(i)) * thin * Math.min(1, i / 2, (n - i) / 2 + 0.3))));
  ctx.restore();
  // rings, crumbs and wet spots move with it
  for (let k = 0; k < 46; k++) {
    const at = rng();
    const [side, size, kind] = [range(rng, -0.7, 0.7), rng(), k % 4];
    if (at > share) continue;
    const i = Math.min(n, Math.round((at / share) * n));
    const [ax, ay] = pts[Math.max(0, i - 1)];
    const [bx, by] = pts[Math.min(n, i + 1)];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const r = (PLUG_W / 2) * girth(at) * thin;
    const x = pts[i][0] - ((by - ay) / d) * r * side;
    const y = pts[i][1] + ((bx - ax) / d) * r * side;
    if (kind === 3) {
      ctx.fillStyle = 'rgba(255,246,214,0.75)';
      ctx.fill(ellipse(x, y, 1 + size * 2.4, 0.7 + size * 0.6, Math.atan2(by - ay, bx - ax)));
    } else {
      ctx.fillStyle = rgba(SPECK[k % SPECK.length], 0.75);
      ctx.fill(ellipse(x, y, 0.8 + size * 1.7, 0.6 + size, at * 9));
    }
  }
}

/** Sticky threads between two places. */
export function drawThreads(ctx: CanvasRenderingContext2D, a: Pt, b: Pt, wide: number, age: number, tear: number, color = (bright: boolean) => (bright ? light(age) : base(age))): void {
  ctx.lineCap = 'round';
  for (let i = -1.5; i <= 1.5; i++) {
    ctx.strokeStyle = rgba(color(i % 1 === 0), 0.85);
    ctx.lineWidth = Math.max(0.5, (2.6 - Math.abs(i)) * (1 - tear * 0.75));
    const [x0, x1] = [a[0] + i * wide * 0.4, b[0] + i * wide * 0.25];
    ctx.beginPath();
    ctx.moveTo(x0, a[1]);
    ctx.quadraticCurveTo(lerp(x0, x1, 0.5) + i * 1.5, lerp(a[1], b[1], 0.5) + 6 + Math.abs(i) * 2, x1, b[1]);
    ctx.stroke();
  }
}

export interface Lump {
  r: number;
  seed: number;
  age: number;
}

/** A cotton pad with everything that was in the ear. */
export class Pad extends HeldUp {
  constructor(
    private lumps: readonly Lump[],
    calm: boolean,
  ) {
    super(calm);
  }

  protected paint(ctx: CanvasRenderingContext2D): void {
    const cotton = ctx.createRadialGradient(-10, -12, 4, 0, 0, 40);
    cotton.addColorStop(0, '#FFFFFF');
    cotton.addColorStop(0.75, '#F4EFE8');
    cotton.addColorStop(1, '#D9D0C6');
    ctx.fillStyle = cotton;
    ctx.fill(circle(0, 0, 38));
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(160,145,130,0.4)';
    ctx.lineWidth = 0.5;
    ctx.setLineDash([1.6, 1.4]);
    ctx.stroke(circle(0, 0, 33.5));
    ctx.setLineDash([]);
    ctx.strokeStyle = 'rgba(160,145,130,0.16)';
    for (let i = -5; i <= 5; i++) {
      const [d, l] = [i * 6, Math.sqrt(33 * 33 - i * i * 36)];
      ctx.beginPath();
      ctx.moveTo(d, -l);
      ctx.lineTo(d, l);
      ctx.moveTo(-l, d);
      ctx.lineTo(l, d);
      ctx.stroke();
    }
    // grease soaks into the cotton
    const spots: Pt[] = this.lumps.map((_, i) => {
      const a = (i / this.lumps.length) * Math.PI * 2 - 0.9;
      return [Math.cos(a) * 25, Math.sin(a) * 25];
    });
    for (const [x, y] of [...spots, [0, 0] as Pt]) {
      const g = ctx.createRadialGradient(x, y, 1, x, y, x || y ? 9 : 19);
      g.addColorStop(0, 'rgba(206,140,40,0.65)');
      g.addColorStop(1, 'rgba(206,140,40,0)');
      ctx.fillStyle = g;
      ctx.fill(circle(x, y, 19));
    }
    // the plug is so long that it is rolled up
    const roll: Pt[] = [];
    for (let i = 0; i <= 60; i++) {
      const a = 0.6 + (i / 60) * 9.2;
      const d = 14.5 - (i / 60) * 11.5;
      roll.push([(Math.cos(a) * d) / 0.24, (Math.sin(a) * d) / 0.24]);
    }
    ctx.save();
    ctx.scale(0.24, 0.24);
    drawPlug(ctx, roll.reverse(), 1);
    ctx.restore();
    this.lumps.forEach((l, i) => {
      ctx.save();
      ctx.translate(...spots[i]);
      ctx.rotate(i * 1.3);
      drawWax(ctx, l.r * 0.42, l.seed, l.age);
      ctx.restore();
    });
    ctx.strokeStyle = '#24110A';
    ctx.lineWidth = 0.35;
    ctx.stroke(smoothOpen([[-20, 8], [-14, 14], [-9, 12], [-4, 18]]));
    ctx.stroke(smoothOpen([[12, -20], [17, -14], [15, -9]]));
  }
}
