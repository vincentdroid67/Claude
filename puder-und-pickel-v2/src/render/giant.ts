// The giant in the middle of the back: how it looks, the hole it leaves, and what sat deep inside.

import { blob } from './foot-art';
import { circle, clamp, ellipse, lerp, smoothClosed, smoothOpen, type Pt } from './geom';
import { ribbon } from './face';
import { GOO_COLORS } from './goo';
import { darken, mix, rgba } from '../game/color';

type Ctx = CanvasRenderingContext2D;

export interface GiantLook {
  x: number;
  y: number;
  size: number;
  /** 0 .. 1 how much is out */
  progress: number;
  pressure: number;
}

/** t: seconds, it beats like a heart. 0 for people who want less motion. */
export function drawGiant(ctx: Ctx, g: GiantLook, skin: string, t: number): void {
  const { size: s, progress, pressure } = g;
  const beat = t ? 0.022 * Math.max(0, Math.sin(t * 4.2)) ** 3 : 0;
  const shake = pressure > 0.2 && t ? Math.sin(t * 47) * 0.5 * pressure : 0;
  // it gets smaller with everything that comes out
  const r = s * (1 - progress * 0.24) * (1 + beat + pressure * 0.14);
  ctx.save();
  ctx.translate(g.x + shake, g.y);
  ctx.lineCap = 'round';
  // the skin around it is hot, and thick veins run to it
  blob(ctx, 0, 0, s * 2.7, s * 2.5, '#C4212C', 0.72);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const long = s * (1.75 + 0.55 * Math.sin(i * 2.7));
    const at = (k: number, bend: number): Pt => [Math.cos(a + bend) * lerp(r * 0.95, long, k), Math.sin(a + bend) * lerp(r * 0.95, long, k)];
    const vein = [at(0, 0), at(0.35, 0.16), at(0.7, -0.06), at(1, 0.12)];
    ctx.fillStyle = rgba('#5E2350', 0.42);
    ctx.fill(ribbon(vein, [s * 0.11, s * 0.08, s * 0.05, 0.3]));
    ctx.fill(ribbon([at(0.35, 0.16), at(0.6, 0.4), at(0.82, 0.42)], [s * 0.06, s * 0.04, 0.3]));
  }
  // so high that it throws a shadow
  blob(ctx, r * 0.2, r * 0.36, r * 1.24, r * 1.12, '#3C0A12', 0.8);
  const dome = ctx.createRadialGradient(-r * 0.34, -r * 0.42, r * 0.06, 0, 0, r);
  dome.addColorStop(0, mix(skin, '#FFE3D6', 0.72));
  dome.addColorStop(0.36, mix(skin, '#EE7F6C', 0.72));
  dome.addColorStop(0.74, mix(skin, '#C0303A', 0.82));
  dome.addColorStop(1, mix(skin, '#6E1226', 0.86));
  ctx.fillStyle = dome;
  ctx.fill(bumpy(r, r * 0.97, 1, 0.03));
  // the skin is so tight that it tears
  ctx.strokeStyle = rgba('#8E1626', 0.5);
  ctx.lineWidth = s * 0.03;
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2 + 0.2;
    const [r0, r1] = [r * 0.6, r * (0.78 + 0.1 * Math.sin(i * 3.1))];
    ctx.stroke(smoothOpen([[Math.cos(a) * r0, Math.sin(a) * r0], [Math.cos(a + 0.07) * (r0 + r1) * 0.5, Math.sin(a + 0.07) * (r0 + r1) * 0.5], [Math.cos(a) * r1, Math.sin(a) * r1]]));
  }
  drawHeadOf(ctx, r, pressure, progress);
  // old crust at the edge, and hairs that nobody ever plucked
  for (const [a, k] of [[0.5, 0.15], [0.85, 0.1], [2.6, 0.13], [3, 0.08], [-1.2, 0.09]]) {
    const crust = ellipse(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.55, r * k, r * k * 0.62, a + 1.2);
    ctx.fillStyle = '#A8762F';
    ctx.fill(crust);
    ctx.strokeStyle = '#6A4416';
    ctx.lineWidth = s * 0.02;
    ctx.stroke(crust);
  }
  for (const [a, k, bend] of [[-0.55, 0.84, 1], [0.95, 0.86, 1], [2.75, 0.86, -1]]) {
    const [x, y] = [Math.cos(a) * r * k, Math.sin(a) * r * k];
    ctx.fillStyle = rgba('#3C0A12', 0.7);
    ctx.fill(circle(x, y, s * 0.045));
    ctx.fillStyle = '#1E120E';
    // curled like a pig's tail
    ctx.fill(ribbon([[x, y], [x + bend * 5, y - 6], [x + bend * 11, y - 7], [x + bend * 13, y - 2], [x + bend * 9, y], [x + bend * 9, y - 6], [x + bend * 15, y - 11]], [0.9, 0.9, 0.8, 0.7, 0.6, 0.5, 0.2]));
  }
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fill(ellipse(-r * 0.5, -r * 0.62, r * 0.23, r * 0.09, -0.72));
  ctx.restore();
}

/** A shape that is nearly round, but bumpy. */
function bumpy(rx: number, ry: number, seed: number, rough: number, n = 13): Path2D {
  return smoothClosed(Array.from({ length: n }, (_, i): Pt => {
    const a = (i / n) * Math.PI * 2;
    const k = 1 + rough * Math.sin(i * 2.3 + seed) + rough * 0.6 * Math.sin(i * 4.1 + seed * 2);
    return [Math.cos(a) * rx * k, Math.sin(a) * ry * k];
  }));
}

/** A thick heap of pus under a skin as thin as paper. */
function drawHeadOf(ctx: Ctx, r: number, pressure: number, progress: number): void {
  const pus = GOO_COLORS.pus;
  const h = r * (0.5 + pressure * 0.17 - progress * 0.06);
  ctx.save();
  ctx.translate(-r * 0.05, -r * 0.09);
  ctx.fillStyle = rgba('#7A1522', 0.7);
  ctx.fill(bumpy(h * 1.24, h * 1.08, 1, 0.05));
  ctx.fillStyle = mix(GOO_COLORS.gruen.dark, '#7A4A1C', 0.35);
  ctx.fill(bumpy(h * 1.12, h * 0.96, 1, 0.05));
  const heap = bumpy(h * 1.05, h * 0.88, 1, 0.06);
  const g = ctx.createLinearGradient(-h * 0.7, -h * 0.9, h * 0.7, h);
  g.addColorStop(0, '#FFF9DC');
  g.addColorStop(0.42, mix(pus.base, '#FFFFFF', 0.15));
  g.addColorStop(1, mix(GOO_COLORS.gruen.base, GOO_COLORS.gruen.dark, 0.35));
  ctx.fillStyle = g;
  ctx.fill(heap);
  ctx.save();
  ctx.clip(heap);
  // lumps press against it from inside
  for (const [x, y, k] of [[-0.42, 0.22, 0.42], [0.36, -0.26, 0.38], [0.44, 0.38, 0.4], [-0.02, 0.55, 0.32], [-0.62, -0.3, 0.3]]) {
    blob(ctx, x * h + h * 0.05, y * h + h * 0.07, h * k * 1.15, h * k, GOO_COLORS.gruen.dark, 0.55);
    blob(ctx, x * h - h * 0.05, y * h - h * 0.06, h * k * 0.85, h * k * 0.7, '#FFFBE0', 0.85);
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill(ellipse(-h * 0.42, -h * 0.5, h * 0.3, h * 0.1, -0.42));
  ctx.fill(ellipse(h * 0.3, -h * 0.5, h * 0.09, h * 0.05, 0.3));
  ctx.restore();
}

/** The torn edge: far out, and close to the hole. */
const TORN: [turn: number, far: number][] = [[0, 0.66], [0.42, 0.5], [0.95, 0.72], [1.5, 0.52], [2.05, 0.68], [2.6, 0.48], [3.2, 0.74], [3.75, 0.52], [4.3, 0.64], [4.9, 0.5], [5.55, 0.7], [5.95, 0.54]];

/** What is left when it is empty: a deep hole, like a bubble that burst. wet: 1 fresh .. 0 wiped */
export function drawCrater(ctx: Ctx, x: number, y: number, s: number, skin: string, wet: number): void {
  const { blood, gruen } = GOO_COLORS;
  ctx.save();
  ctx.translate(x, y);
  blob(ctx, 0, 0, s * 1.8, s * 1.7, '#B9202E', 0.45 + 0.35 * wet);
  // the skin around it is still swollen
  blob(ctx, s * 0.1, s * 0.16, s * 1.15, s * 1.02, mix(skin, '#6E1020', 0.75), 0.6);
  blob(ctx, -s * 0.2, -s * 0.3, s * 0.85, s * 0.6, mix(skin, '#FFC9B8', 0.6), 0.55);
  // raw under the skin
  const edge = smoothClosed(TORN.map(([a, d]): Pt => [Math.cos(a) * d * s, Math.sin(a) * d * s * 0.86]), 0.55);
  ctx.fillStyle = mix(skin, '#FFE0D2', 0.55);
  ctx.save();
  ctx.translate(-s * 0.02, -s * 0.03);
  ctx.scale(1.07, 1.08);
  ctx.fill(edge);
  ctx.restore();
  ctx.fillStyle = mix(skin, '#C2303A', 0.78);
  ctx.fill(edge);
  ctx.save();
  ctx.clip(edge);
  // light comes from above: the upper wall lies in the dark
  blob(ctx, 0, -s * 0.3, s * 0.6, s * 0.34, '#5E0A16', 0.75);
  blob(ctx, 0, s * 0.42, s * 0.5, s * 0.22, '#F08078', 0.6);
  ctx.restore();
  const hole = ctx.createRadialGradient(0, -s * 0.1, 0, 0, 0, s * 0.42);
  hole.addColorStop(0, mix(skin, '#140205', 0.95));
  hole.addColorStop(0.65, mix(skin, '#33040C', 0.92));
  hole.addColorStop(1, mix(skin, '#6E1020', 0.86));
  ctx.fillStyle = hole;
  ctx.fill(bumpy(s * 0.41, s * 0.32, 3, 0.05));
  if (wet > 0.05) {
    ctx.globalAlpha *= clamp(wet, 0, 1);
    // it still wells up, and slime hangs over the edge
    ctx.fillStyle = blood.base;
    ctx.fill(ellipse(s * 0.02, s * 0.12, s * 0.33, s * 0.17));
    ctx.fillStyle = blood.light;
    ctx.fill(ellipse(-s * 0.1, s * 0.06, s * 0.13, s * 0.03, -0.1));
    for (const [px0, py0, w, long] of [[-0.44, 0.1, 0.13, 0.34], [0.3, 0.34, 0.17, 0.46], [0.54, -0.12, 0.09, 0.2], [-0.12, 0.44, 0.1, 0.22]]) {
      const drop = smoothClosed([[-w * 0.6, 0], [0, -w * 0.7], [w * 0.6, 0], [w * 0.42, long * 0.5], [w * 0.62, long * 0.85], [0, long + w * 0.3], [-w * 0.6, long * 0.85], [-w * 0.4, long * 0.5]].map(([a, b]): Pt => [(px0 + a) * s, (py0 + b) * s]));
      ctx.fillStyle = gruen.dark;
      ctx.save();
      ctx.translate(0.5, 0.8);
      ctx.fill(drop);
      ctx.restore();
      ctx.fillStyle = gruen.base;
      ctx.fill(drop);
      ctx.fillStyle = gruen.light;
      ctx.fill(ellipse((px0 - w * 0.2) * s, (py0 + long * 0.75) * s, w * s * 0.16, w * s * 0.34));
    }
  }
  ctx.restore();
}

/** The core around (0, 0), about 1 high: a hard piece of old fat with a root. */
function drawCore(ctx: Ctx): void {
  const { pus, gruen, blood } = GOO_COLORS;
  // threads of slime hang on it
  ctx.lineCap = 'round';
  for (const [color, dx] of [[gruen.dark, 0.012], [gruen.base, 0]] as const) {
    ctx.strokeStyle = color;
    for (const [x, long, w] of [[-0.12, 0.24, 0.035], [0.05, 0.42, 0.055], [0.15, 0.2, 0.03]]) {
      ctx.lineWidth = w;
      ctx.stroke(smoothOpen([[x + dx, 0.34], [x * 1.6 + dx, 0.36 + long * 0.5], [x + 0.03 + dx, 0.36 + long]]));
    }
  }
  const body = smoothClosed([[-0.13, -0.47], [0.05, -0.5], [0.2, -0.42], [0.22, -0.22], [0.27, -0.04], [0.2, 0.14], [0.17, 0.32], [0.08, 0.44], [0.06, 0.55], [-0.02, 0.47], [-0.1, 0.4], [-0.15, 0.22], [-0.25, 0.08], [-0.24, -0.1], [-0.18, -0.24], [-0.21, -0.38]]);
  ctx.fillStyle = darken(pus.dark, 0.42);
  ctx.save();
  ctx.translate(0.018, 0.03);
  ctx.scale(1.08, 1.04);
  ctx.fill(body);
  ctx.restore();
  ctx.shadowColor = 'transparent';
  const fat = ctx.createLinearGradient(-0.25, -0.3, 0.28, 0.25);
  fat.addColorStop(0, '#FFFAE2');
  fat.addColorStop(0.5, mix(pus.base, '#FFFFFF', 0.25));
  fat.addColorStop(1, pus.dark);
  ctx.fillStyle = fat;
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  // lumps and dents
  for (const [x, y, k] of [[-0.08, -0.16, 0.13], [0.12, -0.02, 0.14], [-0.1, 0.1, 0.12], [0.06, 0.24, 0.1], [0.08, -0.3, 0.1]]) {
    blob(ctx, x + 0.025, y + 0.03, k * 1.1, k, '#7E5F1E', 0.55);
    blob(ctx, x - 0.015, y - 0.02, k * 0.85, k * 0.75, '#FFFCEB', 0.9);
  }
  // that end was at the air for years
  blob(ctx, 0.03, -0.5, 0.3, 0.15, '#2A1C10', 1);
  blob(ctx, 0.03, -0.5, 0.24, 0.11, '#1C120A', 1);
  // and the root bleeds
  blob(ctx, 0.04, 0.5, 0.2, 0.2, blood.base, 0.95);
  ctx.fillStyle = blood.base;
  ctx.fill(ellipse(-0.17, 0.06, 0.05, 0.1, 0.5));
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fill(ellipse(-0.13, -0.24, 0.025, 0.09, 0.2));
  ctx.fill(circle(-0.16, -0.05, 0.02));
}

const FLIGHT = 0.3;
const STICKS = 1.5;
const SLIDES = 1.7;

/** It shoots at the mirror, sticks to it and slides down slowly. Everything in css px. */
export class Core {
  private t = 0;
  private hit = false;

  /** `size`: how high it is on the glass */
  constructor(
    private from: Pt,
    private to: Pt,
    private size: number,
    private calm: boolean,
  ) {}

  get done(): boolean {
    return this.t >= FLIGHT + STICKS + SLIDES;
  }

  /** Returns true in the moment when it hits the glass. */
  update(dt: number): boolean {
    this.t += dt;
    if (this.hit || this.t < FLIGHT) return false;
    return (this.hit = true);
  }

  dismiss(): void {
    this.t = Math.max(this.t, FLIGHT + STICKS);
  }

  draw(ctx: Ctx, h: number): void {
    const { from, to, size, calm } = this;
    const fly = clamp(this.t / FLIGHT, 0, 1);
    const stuck = clamp(this.t - FLIGHT, 0, STICKS);
    const slide = clamp((this.t - FLIGHT - STICKS) / SLIDES, 0, 1);
    const [x, y] = calm ? to : [lerp(from[0], to[0], fly), lerp(from[1], to[1], fly)];
    const down = calm ? 0 : slide * slide * (h - to[1] + size);
    // like jelly when it hits
    const jelly = this.hit && !calm ? Math.exp(-stuck * 5) * Math.sin(stuck * 30) * 0.24 : 0;
    ctx.save();
    if (calm) ctx.globalAlpha *= fly * (1 - slide);
    if (down > 0) {
      // what it leaves on the way
      const trail = ctx.createLinearGradient(0, to[1], 0, to[1] + down);
      trail.addColorStop(0, rgba(GOO_COLORS.gruen.light, 0));
      trail.addColorStop(1, rgba(GOO_COLORS.gruen.light, 0.5));
      ctx.fillStyle = trail;
      ctx.fillRect(x - size * 0.2, to[1], size * 0.4, down);
    }
    ctx.translate(x + (down ? Math.sin(slide * 14) * size * 0.03 : 0), y + down);
    ctx.rotate(calm ? 0.2 : lerp(-3.5, 0.2, fly) + slide * 0.35);
    const k = calm ? size : size * lerp(0.25, 1, fly);
    ctx.scale(k * (1 + jelly), k * (1 - jelly));
    ctx.shadowColor = 'rgba(30,10,10,0.5)';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetX = 5;
    ctx.shadowOffsetY = 7;
    drawCore(ctx);
    ctx.restore();
  }
}
