// The shop window behind the customer, seen in the mirror: the same street all year round.
// Three layers: the street, what falls from the sky, and the wall with holes where the glass is. Only the middle one moves.

import { chance, makeRng, pick, range, type Rng } from '../game/rng';
import { darken, lighten, mix, rgba } from '../game/color';
import { petraSign } from './sign';

export type View = 'winter' | 'fruehling' | 'sommer' | 'herbst' | 'silvester' | 'halloween';
type Falls = 'schnee' | 'blueten' | 'blaetter' | 'gluehwuermchen' | 'raketen';
type Ctx = CanvasRenderingContext2D;

interface Scene {
  sky: [string, string];
  /** houses across the street: far, near */
  houses: [string, string];
  ground: string;
  /** the tree by the window. Bare without. */
  leaves?: string;
  snow?: boolean;
  moon?: boolean;
  falls: Falls;
}

const SCENES: Record<View, Scene> = {
  winter: { sky: ['#16213F', '#3A4C78'], houses: ['#2A3963', '#1C2747'], ground: '#93A7CC', snow: true, falls: 'schnee' },
  silvester: { sky: ['#0E1533', '#2C3866'], houses: ['#232F57', '#151E3B'], ground: '#7E92BC', snow: true, falls: 'raketen' },
  fruehling: { sky: ['#4B4D80', '#C58CA2'], houses: ['#6B6390', '#4A4570'], ground: '#5F7257', leaves: '#F0B4C8', falls: 'blueten' },
  sommer: { sky: ['#2F5F85', '#E3A06C'], houses: ['#6A6780', '#41496A'], ground: '#5B7050', leaves: '#5E9A56', falls: 'gluehwuermchen' },
  herbst: { sky: ['#3B3350', '#B87048'], houses: ['#6A4C58', '#432F42'], ground: '#6E5038', leaves: '#D9812F', falls: 'blaetter' },
  halloween: { sky: ['#1D1433', '#6E3F63'], houses: ['#3B2850', '#1E1430'], ground: '#2C2136', leaves: '#A8521F', moon: true, falls: 'blaetter' },
};

const SNOW = '#E3ECF8';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The big window, with the glass door next to it. */
function windowBox(w: number, h: number): Box {
  return { x: w * 0.045, y: h * 0.06, w: w * 0.735, h: h * 0.51 };
}

/** Below this line there is only wall (share of the height). */
export const STREET_END = 0.57;
/** What stands on the window sill stands here. */
export const SILL = 0.584;

/** Every piece of glass you can look through. */
function panes(w: number, h: number): Box[] {
  const b = windowBox(w, h);
  const bar = Math.max(4, w * 0.014);
  const cw = (b.w - bar * 2) / 3;
  const top = b.h * 0.2;
  const out: Box[] = [];
  for (let i = 0; i < 3; i++) {
    const x = b.x + i * (cw + bar);
    out.push({ x, y: b.y, w: cw, h: top }, { x, y: b.y + top + bar, w: cw, h: b.h - top - bar });
  }
  const dx = w * 0.855;
  out.push({ x: dx, y: h * 0.16, w: w + 20 - dx, h: h * 0.4 });
  return out;
}

/** Frame, frost and holes for the glass. Needs a painted wall. */
export function drawWindow(ctx: Ctx, w: number, h: number, view: View, wall: string): void {
  const s = SCENES[view];
  const list = panes(w, h);
  const b = windowBox(w, h);
  const bar = Math.max(4, w * 0.014);
  const wood = lighten(wall, 0.2);
  const dark = darken(wall, 0.45);
  // the frame, with a soft shadow on the wall
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = w * 0.03;
  ctx.fillStyle = wood;
  ctx.fillRect(b.x - bar, b.y - bar, b.w + bar * 2, b.h + bar * 2);
  ctx.restore();
  ctx.fillStyle = wood;
  const door = list[list.length - 1];
  ctx.fillRect(door.x - bar, door.y - bar, door.w + bar, door.h + bar * 2);
  // the window sill
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(b.x - bar * 2, b.y + b.h + bar * 2, b.w + bar * 4, bar * 1.6);
  ctx.fillStyle = lighten(wall, 0.32);
  ctx.fillRect(b.x - bar * 2.4, b.y + b.h + bar * 0.6, b.w + bar * 4.8, bar * 1.8);

  for (const p of list) {
    ctx.clearRect(p.x, p.y, p.w, p.h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(p.x, p.y, p.w, p.h);
    ctx.clip();
    if (s.snow) frost(ctx, p, w * 0.075);
    // light from the salon on the glass
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.beginPath();
    ctx.moveTo(p.x + p.w * 0.2, p.y + p.h);
    ctx.lineTo(p.x + p.w * 0.75, p.y);
    ctx.lineTo(p.x + p.w * 1.05, p.y);
    ctx.lineTo(p.x + p.w * 0.5, p.y + p.h);
    ctx.fill();
    // the frame throws a thin shadow
    ctx.strokeStyle = rgba(dark, 0.7);
    ctx.lineWidth = Math.max(2, w * 0.006);
    ctx.strokeRect(p.x, p.y, p.w, p.h);
    ctx.restore();
  }
}

/** The colour of the night: over the street, the salon and the wall around the mirror. */
export const NIGHT_BLUE = '#080C24';

/** The same street, only later: hardly a light on, and the moon is out. */
function asleep(s: Scene): Scene {
  const dark = (c: string, k: number) => mix(c, NIGHT_BLUE, k);
  return {
    ...s,
    sky: [dark(s.sky[0], 0.72), dark(s.sky[1], 0.55)],
    houses: [dark(s.houses[0], 0.5), dark(s.houses[1], 0.62)],
    ground: dark(s.ground, 0.5),
    ...(s.leaves ? { leaves: dark(s.leaves, 0.42) } : {}),
    moon: true,
  };
}

/** `petra`: so many letters of her sign across the street are on. `tank`: the fish stand in front of the door. */
export function drawStreet(ctx: Ctx, w: number, h: number, view: View, night = false, petra?: number, tank = false): void {
  const s = night ? asleep(SCENES[view]) : SCENES[view];
  const b = windowBox(w, h);
  const r = makeRng(20);
  const bottom = b.y + b.h;
  const street = b.y + b.h * 0.8;
  const sky = ctx.createLinearGradient(0, b.y, 0, street);
  sky.addColorStop(0, s.sky[0]);
  sky.addColorStop(1, s.sky[1]);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, bottom);
  for (let i = 0; i < (night ? 80 : 26); i++) {
    ctx.fillStyle = `rgba(255,248,225,${range(r, 0.15, night ? 0.9 : 0.6)})`;
    ctx.beginPath();
    ctx.arc(r() * w, b.y + r() * b.h * 0.45, range(r, 0.5, 1.2), 0, Math.PI * 2);
    ctx.fill();
  }
  if (night) moon(ctx, b.x + b.w * 0.86, b.y + b.h * 0.2, w * 0.1);
  else if (s.moon) moon(ctx, b.x + b.w * 0.7, b.y + b.h * 0.13, w * 0.075);
  houses(ctx, r, w, street, b.h * 0.56, s.houses[0], s, 0);
  houses(ctx, r, w, street, b.h * 0.4, s.houses[1], s, night ? 0.1 : 0.35);
  // the street in front
  ctx.fillStyle = s.ground;
  ctx.fillRect(0, street, w, bottom - street);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, street + (bottom - street) * 0.35, w, 2);
  const door = petra !== undefined && !tank;
  lamp(ctx, w * (door ? 0.985 : 0.93), street + b.h * 0.05, b.h * 0.5);
  tree(ctx, makeRng(5), w * 0.125, street + b.h * 0.06, b.h * 0.62, s);
  if (night) owl(ctx, b.x + b.w * 0.2, street - b.h * 0.3, w * 0.034);
  if (petra !== undefined) petraSign(ctx, door ? { x: w * 0.915, y: h * 0.31, long: h * 0.27, upright: true } : { x: w * 0.655, y: h * 0.225, long: w * 0.2 }, petra);
  if (s.moon) for (const [x, y, k] of [[0.16, 0.12, 1], [0.24, 0.22, 0.7], [0.5, 0.08, 0.8]]) bat(ctx, b.x + b.w * x, b.y + b.h * y, w * 0.03 * k);
}

/** It sits in the tree and watches who comes in. */
function owl(ctx: Ctx, x: number, y: number, s: number): void {
  const oval = (dx: number, dy: number, rx: number, ry: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x + dx * s, y + dy * s, rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  oval(0, 0, 1, 1.45, '#2B2130');
  ctx.beginPath();
  ctx.moveTo(x - s * 0.95, y - s * 1.75);
  ctx.quadraticCurveTo(x, y - s * 1.05, x + s * 0.95, y - s * 1.75);
  ctx.lineTo(x + s * 0.8, y - s * 0.4);
  ctx.lineTo(x - s * 0.8, y - s * 0.4);
  ctx.fill();
  oval(0, 0.45, 0.62, 0.85, '#544659');
  for (const side of [-1, 1]) {
    oval(side * 0.4, -0.72, 0.4, 0.4, '#F6C945');
    oval(side * 0.4, -0.72, 0.19, 0.19, '#120B1E');
  }
  ctx.fillStyle = '#E0913A';
  ctx.beginPath();
  ctx.moveTo(x - s * 0.14, y - s * 0.5);
  ctx.lineTo(x + s * 0.14, y - s * 0.5);
  ctx.lineTo(x, y - s * 0.16);
  ctx.fill();
}

export function moon(ctx: Ctx, x: number, y: number, r: number): void {
  const g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 3);
  g.addColorStop(0, 'rgba(255,236,180,0.45)');
  g.addColorStop(1, 'rgba(255,236,180,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
  ctx.fillStyle = '#F7E7B4';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(190,160,100,0.35)';
  for (const [dx, dy, k] of [[-0.35, -0.2, 0.22], [0.25, 0.3, 0.28], [0.35, -0.35, 0.14]]) {
    ctx.beginPath();
    ctx.arc(x + dx * r, y + dy * r, k * r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bat(ctx: Ctx, x: number, y: number, s: number): void {
  ctx.fillStyle = '#120B1E';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.15);
  ctx.quadraticCurveTo(x + s * 0.5, y - s * 0.75, x + s * 1.3, y - s * 0.35);
  ctx.quadraticCurveTo(x + s * 0.95, y - s * 0.05, x + s * 0.85, y + s * 0.25);
  ctx.quadraticCurveTo(x + s * 0.55, y - s * 0.05, x + s * 0.35, y + s * 0.3);
  ctx.quadraticCurveTo(x + s * 0.15, y + s * 0.15, x, y + s * 0.45);
  ctx.quadraticCurveTo(x - s * 0.15, y + s * 0.15, x - s * 0.35, y + s * 0.3);
  ctx.quadraticCurveTo(x - s * 0.55, y - s * 0.05, x - s * 0.85, y + s * 0.25);
  ctx.quadraticCurveTo(x - s * 0.95, y - s * 0.05, x - s * 1.3, y - s * 0.35);
  ctx.quadraticCurveTo(x - s * 0.5, y - s * 0.75, x, y - s * 0.15);
  ctx.fill();
}

function houses(ctx: Ctx, r: Rng, w: number, street: number, tall: number, color: string, s: Scene, lit: number): void {
  let x = -r() * w * 0.08;
  while (x < w) {
    const hw = range(r, 0.13, 0.19) * w;
    const hh = tall * range(r, 0.62, 0.86);
    const roof = tall * range(r, 0.14, 0.26);
    const y = street - hh;
    ctx.fillStyle = color;
    ctx.fillRect(x, y, hw + 1, hh);
    // roof with a chimney
    ctx.fillRect(x + hw * 0.68, y - roof * 1.05, hw * 0.1, roof);
    const gable = () => {
      ctx.beginPath();
      ctx.moveTo(x - hw * 0.03, y + 0.5);
      ctx.lineTo(x + hw * 0.5, y - roof);
      ctx.lineTo(x + hw * 1.03, y + 0.5);
    };
    // snow covers the whole roof
    ctx.fillStyle = s.snow ? mix(color, SNOW, lit ? 0.72 : 0.42) : darken(color, 0.18);
    gable();
    ctx.fill();
    if (s.snow) ctx.fillRect(x + hw * 0.665, y - roof * 1.08, hw * 0.13, Math.max(2, w * 0.008));
    if (!lit) {
      x += hw;
      continue;
    }
    // windows, some with the light on
    const cols = hw > w * 0.16 ? 3 : 2;
    const ww = hw * 0.14;
    const wh = ww * 1.35;
    for (let row = 0; y + hh * 0.12 + row * wh * 1.75 < street - wh * 1.5; row++)
      for (let c = 0; c < cols; c++) {
        ctx.fillStyle = chance(r, lit) ? pick(r, ['#FFD98A', '#FFC76B', '#FFE7B0']) : rgba('#0B1022', 0.35);
        ctx.fillRect(x + (hw * (c + 0.5)) / cols - ww / 2, y + hh * 0.12 + row * wh * 1.75, ww, wh);
      }
    x += hw;
  }
}

function lamp(ctx: Ctx, x: number, foot: number, tall: number): void {
  const top = foot - tall;
  const g = ctx.createRadialGradient(x, top, 0, x, top, tall * 0.5);
  g.addColorStop(0, 'rgba(255,220,140,0.75)');
  g.addColorStop(1, 'rgba(255,220,140,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - tall, top - tall, tall * 2, tall * 2);
  ctx.fillStyle = '#14131F';
  ctx.fillRect(x - tall * 0.012, top, tall * 0.024, tall);
  ctx.fillRect(x - tall * 0.05, top + tall * 0.07, tall * 0.1, tall * 0.02);
  ctx.fillStyle = '#FFF0C4';
  ctx.beginPath();
  ctx.arc(x, top, tall * 0.055, 0, Math.PI * 2);
  ctx.fill();
}

function tree(ctx: Ctx, r: Rng, x: number, foot: number, tall: number, s: Scene): void {
  const bark = '#1E1720';
  const tips: [number, number][] = [];
  ctx.lineCap = 'round';
  const branch = (x0: number, y0: number, a: number, len: number, width: number) => {
    const x1 = x0 + Math.sin(a) * len;
    const y1 = y0 - Math.cos(a) * len;
    ctx.strokeStyle = bark;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    if (s.snow && Math.abs(a) > 0.25) {
      ctx.strokeStyle = rgba(SNOW, 0.9);
      ctx.lineWidth = Math.max(1, width * 0.45);
      ctx.beginPath();
      ctx.moveTo(x0, y0 - width * 0.45);
      ctx.lineTo(x1, y1 - width * 0.45);
      ctx.stroke();
    }
    if (len < tall * 0.11) {
      tips.push([x1, y1]);
      return;
    }
    branch(x1, y1, a - range(r, 0.3, 0.6), len * range(r, 0.66, 0.78), width * 0.66);
    branch(x1, y1, a + range(r, 0.3, 0.6), len * range(r, 0.66, 0.78), width * 0.66);
  };
  branch(x, foot, 0.02, tall * 0.32, tall * 0.045);
  if (!s.leaves) return;
  for (const [tx, ty] of [...tips, ...tips]) {
    ctx.fillStyle = rgba(chance(r, 0.5) ? s.leaves : darken(s.leaves, 0.16), 0.92);
    ctx.beginPath();
    ctx.arc(tx + range(r, -1, 1) * tall * 0.04, ty + range(r, -1, 1) * tall * 0.04, tall * range(r, 0.03, 0.055), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Ice in the corners and snow on the ledge outside. */
function frost(ctx: Ctx, p: Box, r: number): void {
  const bottom = p.y + p.h;
  for (const x of [p.x, p.x + p.w]) {
    const g = ctx.createRadialGradient(x, bottom, 0, x, bottom, r);
    g.addColorStop(0, 'rgba(235,243,255,0.7)');
    g.addColorStop(1, 'rgba(235,243,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(p.x, p.y, p.w, p.h);
  }
  const deep = r * 0.24;
  ctx.fillStyle = '#F1F6FD';
  ctx.beginPath();
  ctx.moveTo(p.x, bottom);
  ctx.lineTo(p.x, bottom - deep * 1.3);
  ctx.bezierCurveTo(p.x + p.w * 0.25, bottom - deep * 0.4, p.x + p.w * 0.4, bottom - deep * 1.6, p.x + p.w * 0.62, bottom - deep * 0.9);
  ctx.quadraticCurveTo(p.x + p.w * 0.85, bottom - deep * 0.3, p.x + p.w, bottom - deep * 1.5);
  ctx.lineTo(p.x + p.w, bottom);
  ctx.fill();
}

// ---------------------------------------------------------------- what moves

interface Bit {
  x: number;
  y: number;
  r: number;
  v: number;
  phase: number;
  color: string;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  color: string;
}

const COLORS: Record<Falls, string[]> = {
  schnee: ['#FFFFFF', '#E6EEFA'],
  blueten: ['#F9CCD9', '#F3B3C6'],
  blaetter: ['#D9812F', '#B8501F', '#E3A83C'],
  gluehwuermchen: ['#F5F08A'],
  raketen: ['#FFD766', '#FF8FB5', '#8EE3B5', '#8CC8FF', '#FFFFFF', '#FF6A5E'],
};

export class Weather {
  private readonly falls: Falls;
  private readonly box: Box;
  private readonly bits: Bit[] = [];
  private sparks: Spark[] = [];
  private t = 0;
  private next = 0.5;

  constructor(
    private readonly w: number,
    h: number,
    view: View,
  ) {
    this.falls = SCENES[view].falls;
    this.box = windowBox(w, h);
    const { y, h: bh } = this.box;
    const n = { schnee: Math.max(36, Math.min(150, (w * bh) / 1500)), blueten: 13, blaetter: 11, gluehwuermchen: 12, raketen: 0 }[this.falls];
    for (let i = 0; i < n; i++) {
      const size = this.falls === 'schnee' ? range(Math.random, 0.8, 2.5) : range(Math.random, 2.4, 3.8);
      const v = this.falls === 'schnee' ? 13 + size * 13 : range(Math.random, 12, 22);
      this.bits.push({ x: Math.random() * w, y: y + Math.random() * bh, r: size, v, phase: Math.random() * 7, color: pick(Math.random, COLORS[this.falls]) });
    }
    if (this.falls === 'raketen') {
      // already going on when you look up
      this.burst();
      this.update(0.25);
      this.burst();
      this.update(0.3);
    }
  }

  private burst(): void {
    const x = Math.random() * this.w;
    const y = this.box.y + this.box.h * range(Math.random, 0.08, 0.4);
    const colors = [pick(Math.random, COLORS.raketen), pick(Math.random, COLORS.raketen)];
    const speed = this.box.h * range(Math.random, 0.42, 0.72);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2 + Math.random() * 0.1;
      const v = speed * [1, 0.62, 0.32][i % 3] * range(Math.random, 0.9, 1.05);
      const max = range(Math.random, 1.3, 2.1);
      this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, color: colors[i % 2] });
    }
  }

  update(dt: number): void {
    this.t += dt;
    const { y, h } = this.box;
    for (const b of this.bits) {
      if (this.falls === 'gluehwuermchen') {
        b.x += Math.sin(this.t * 0.7 + b.phase) * dt * 9;
        b.y += Math.cos(this.t * 0.9 + b.phase * 2) * dt * 7;
        continue;
      }
      b.y += b.v * dt;
      b.x += Math.sin(this.t * 1.1 + b.phase) * dt * (this.falls === 'schnee' ? 7 : 20);
      if (b.y > y + h + 6) {
        b.y = y - 6;
        b.x = Math.random() * this.w;
      }
    }
    if (this.falls !== 'raketen') return;
    this.next -= dt;
    if (this.next <= 0) {
      this.next = range(Math.random, 0.5, 1.3);
      this.burst();
    }
    const drag = 0.16 ** dt;
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= drag;
      s.vy = s.vy * drag + h * 0.12 * dt;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
  }

  draw(ctx: Ctx): void {
    ctx.save();
    for (const b of this.bits) {
      ctx.fillStyle = b.color;
      if (this.falls === 'schnee') {
        ctx.globalAlpha = 0.55 + b.r * 0.16;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (this.falls === 'gluehwuermchen') {
        const on = Math.max(0, Math.sin(this.t * 1.5 + b.phase * 3));
        ctx.globalAlpha = on * 0.35;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = on;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.ellipse(b.x, b.y, b.r * 1.25, b.r * (0.35 + 0.4 * Math.abs(Math.sin(this.t * 1.3 + b.phase))), Math.sin(this.t + b.phase) * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // sparks: a bright head with a tail that points back to the middle
    ctx.lineCap = 'round';
    for (const s of this.sparks) {
      const left = s.life / s.max;
      ctx.globalAlpha = Math.min(1, left * 1.6);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 1 + left * 1.6;
      ctx.beginPath();
      ctx.moveTo(s.x - s.vx * 0.16, s.y - s.vy * 0.16);
      ctx.lineTo(s.x, s.y);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(s.x, s.y, 0.6 + left, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
