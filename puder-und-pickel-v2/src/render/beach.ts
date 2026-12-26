// The beach in the mirror: the salon stands in a wooden hut that is open towards the sea.
// Three layers like at home: sky, sea and sand, what moves on them, and the hut in front.

import { makeRng, range } from '../game/rng';
import { darken, lighten, mix, rgba } from '../game/color';
import { starfishPath } from './headband';
import { NIGHT_BLUE } from './window';

type Ctx = CanvasRenderingContext2D;

/** Where the sky meets the sea, and the sea the sand (share of the height). */
const HORIZON = 0.37;
const SHORE = 0.545;
const GOLD = '#FFE3A1';

/** The same colour at night. */
const at = (night: boolean, color: string, k = 0.58): string => (night ? mix(color, NIGHT_BLUE, k) : color);

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, turn = 0): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2);
  ctx.fill();
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function shade(ctx: Ctx, y0: number, y1: number, stops: readonly (readonly [number, string])[], w: number): void {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, y0, w, y1 - y0 + 1);
}

function cloud(ctx: Ctx, x: number, y: number, s: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [dx, dy, r] of [[-1.5, 0.12, 0.5], [-0.8, -0.2, 0.72], [0.1, -0.42, 0.9], [0.95, -0.12, 0.66], [1.6, 0.16, 0.44]]) {
    ctx.moveTo(x + dx * s + r * s, y + dy * s);
    ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2);
  }
  ctx.rect(x - 1.6 * s, y + 0.1 * s, 3.3 * s, 0.5 * s);
  ctx.fill();
}

/** It stands on a rock far out. At night it is on. */
function lighthouse(ctx: Ctx, x: number, foot: number, tall: number, night: boolean): void {
  const wide = tall * 0.2;
  oval(ctx, x, foot, wide * 2.6, tall * 0.13, at(night, '#6C7A72'));
  oval(ctx, x - wide * 1.2, foot + tall * 0.02, wide * 1.4, tall * 0.09, at(night, '#5B6963'));
  const half = (y: number) => wide * (0.36 + 0.24 * y);
  for (let i = 0; i < 5; i++) {
    const [a, b] = [i / 5, (i + 1) / 5];
    ctx.fillStyle = at(night, i % 2 ? '#F7F3EA' : '#D2404B', 0.45);
    ctx.beginPath();
    ctx.moveTo(x - half(a), foot - tall * (1 - a));
    ctx.lineTo(x + half(a), foot - tall * (1 - a));
    ctx.lineTo(x + half(b), foot - tall * (1 - b));
    ctx.lineTo(x - half(b), foot - tall * (1 - b));
    ctx.fill();
  }
  ctx.fillStyle = at(night, '#3D4A55', 0.4);
  ctx.fillRect(x - wide * 0.5, foot - tall * 1.03, wide, tall * 0.035);
  ctx.fillStyle = night ? '#FFF3C4' : '#FCE9B0';
  ctx.fillRect(x - wide * 0.27, foot - tall * 1.17, wide * 0.54, tall * 0.14);
  ctx.fillStyle = at(night, '#D2404B', 0.4);
  ctx.beginPath();
  ctx.moveTo(x - wide * 0.42, foot - tall * 1.17);
  ctx.lineTo(x, foot - tall * 1.32);
  ctx.lineTo(x + wide * 0.42, foot - tall * 1.17);
  ctx.fill();
}

function parasol(ctx: Ctx, x: number, foot: number, s: number, night: boolean): void {
  oval(ctx, x + s * 0.24, foot + s * 0.02, s * 0.75, s * 0.1, 'rgba(60,35,20,0.22)');
  ctx.save();
  ctx.translate(x, foot);
  ctx.rotate(0.13);
  ctx.fillStyle = at(night, '#F4EFE4', 0.5);
  ctx.fillRect(-s * 0.022, -s * 1.42, s * 0.044, s * 1.42);
  const top = -s * 1.5;
  const rim = -s * 0.98;
  const edge = (i: number): number => -s * 0.8 + (s * 1.6 * i) / 6;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = at(night, i % 2 ? '#F9F4E9' : '#DB4A4F', 0.5);
    ctx.beginPath();
    ctx.moveTo(0, top);
    ctx.quadraticCurveTo(edge(i) * 0.72, top + s * 0.1, edge(i), rim);
    ctx.quadraticCurveTo((edge(i) + edge(i + 1)) / 2, rim - s * 0.07, edge(i + 1), rim);
    ctx.quadraticCurveTo(edge(i + 1) * 0.72, top + s * 0.1, 0, top);
    ctx.fill();
  }
  // the side away from the sun
  ctx.fillStyle = 'rgba(70,20,40,0.16)';
  ctx.beginPath();
  ctx.moveTo(0, top);
  ctx.quadraticCurveTo(s * 0.58, top + s * 0.1, s * 0.8, rim);
  ctx.lineTo(s * 0.27, rim);
  ctx.quadraticCurveTo(s * 0.2, top + s * 0.12, 0, top);
  ctx.fill();
  oval(ctx, 0, top - s * 0.01, s * 0.045, s * 0.045, at(night, '#F4EFE4', 0.5));
  ctx.restore();
}

function surfboard(ctx: Ctx, x: number, foot: number, tall: number, night: boolean): void {
  ctx.save();
  ctx.translate(x, foot);
  ctx.rotate(-0.14);
  const wide = tall * 0.15;
  const board = new Path2D();
  board.moveTo(0, -tall);
  board.bezierCurveTo(wide * 1.15, -tall * 0.78, wide * 1.2, -tall * 0.2, wide * 0.5, 0);
  board.lineTo(-wide * 0.5, 0);
  board.bezierCurveTo(-wide * 1.2, -tall * 0.2, -wide * 1.15, -tall * 0.78, 0, -tall);
  ctx.fillStyle = at(night, '#F6EEDC', 0.5);
  ctx.fill(board);
  ctx.save();
  ctx.clip(board);
  ctx.fillStyle = at(night, '#F0913F', 0.5);
  ctx.fillRect(-wide * 2, -tall * 0.62, wide * 4, tall * 0.1);
  ctx.fillStyle = at(night, '#2C9AA0', 0.5);
  ctx.fillRect(-wide * 2, -tall * 0.5, wide * 4, tall * 0.055);
  ctx.fillStyle = 'rgba(70,40,30,0.2)';
  ctx.fillRect(wide * 0.45, -tall, wide, tall);
  ctx.restore();
  ctx.fillStyle = at(night, '#B98A55', 0.5);
  ctx.fillRect(-tall * 0.006, -tall * 0.97, tall * 0.012, tall * 0.95);
  ctx.restore();
}

/** With four towers and a flag. */
function sandcastle(ctx: Ctx, x: number, foot: number, s: number, night: boolean): void {
  const sand = at(night, '#D8B274');
  const dark = at(night, '#B78E52');
  oval(ctx, x + s * 0.1, foot, s * 1.05, s * 0.13, 'rgba(60,35,20,0.2)');
  const tower = (dx: number, wide: number, tall: number): void => {
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(x + (dx - wide / 2) * s, foot);
    ctx.lineTo(x + (dx - wide * 0.42) * s, foot - tall * s);
    ctx.lineTo(x + (dx + wide * 0.42) * s, foot - tall * s);
    ctx.lineTo(x + (dx + wide / 2) * s, foot);
    ctx.fill();
    for (let i = 0; i < 3; i++) ctx.fillRect(x + (dx - wide * 0.42 + (i * wide * 0.84 * 2) / 5) * s, foot - (tall + 0.1) * s, (wide * 0.84 * s) / 5, s * 0.11);
    ctx.fillStyle = rgba(dark, 0.5);
    ctx.fillRect(x + (dx + wide * 0.14) * s, foot - tall * s, wide * 0.28 * s, tall * s);
  };
  tower(-0.6, 0.42, 0.62);
  tower(0.6, 0.42, 0.62);
  tower(0, 0.95, 0.46);
  tower(0, 0.4, 0.95);
  oval(ctx, x, foot - s * 0.1, s * 0.11, s * 0.17, dark);
  ctx.fillStyle = at(night, '#8A5A34');
  ctx.fillRect(x - s * 0.02, foot - s * 1.42, s * 0.035, s * 0.42);
  ctx.fillStyle = at(night, '#D2404B', 0.45);
  ctx.beginPath();
  ctx.moveTo(x + s * 0.015, foot - s * 1.42);
  ctx.lineTo(x + s * 0.36, foot - s * 1.31);
  ctx.lineTo(x + s * 0.015, foot - s * 1.2);
  ctx.fill();
}

function seaShell(ctx: Ctx, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 0.6);
  ctx.arc(x, y, r, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();
  ctx.strokeStyle = rgba(darken(color, 0.3), 0.7);
  ctx.lineWidth = Math.max(0.6, r * 0.13);
  ctx.beginPath();
  for (const a of [-2.4, -1.95, -1.57, -1.2, -0.75]) {
    ctx.moveTo(x, y + r * 0.5);
    ctx.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9);
  }
  ctx.stroke();
}

/** Sky, sea and sand, with everything that stands on it. */
export function drawShore(ctx: Ctx, w: number, h: number, night = false): void {
  const r = makeRng(31);
  const u = Math.min(w, h) / 100;
  const sea = h * HORIZON;
  const sand = h * SHORE;
  shade(ctx, 0, sea, night ? [[0, '#070D26'], [0.65, '#152A55'], [1, '#33558A']] : [[0, '#3FA3D6'], [0.6, '#8CD0E8'], [1, '#F7E8C4']], w);
  if (night) {
    for (let i = 0; i < 90; i++) oval(ctx, r() * w, r() * sea * 0.85, range(r, 0.5, 1.2), range(r, 0.5, 1.2), `rgba(255,248,225,${range(r, 0.2, 0.95)})`);
    glow(ctx, w * 0.2, h * 0.17, u * 26, '#FFECB4', 0.4);
    oval(ctx, w * 0.2, h * 0.17, u * 7.5, u * 7.5, '#F7E7B4');
    for (const [dx, dy, k] of [[-0.35, -0.2, 0.22], [0.25, 0.3, 0.28], [0.35, -0.35, 0.14]]) oval(ctx, w * 0.2 + dx * u * 7.5, h * 0.17 + dy * u * 7.5, k * u * 7.5, k * u * 7.5, 'rgba(190,160,100,0.35)');
  } else {
    glow(ctx, w * 0.2, h * 0.17, u * 42, '#FFF2C2', 0.95);
    oval(ctx, w * 0.2, h * 0.17, u * 6.5, u * 6.5, '#FFF7DC');
    cloud(ctx, w * 0.78, h * 0.13, u * 8, 'rgba(255,255,255,0.92)');
    cloud(ctx, w * 0.45, h * 0.24, u * 4.5, 'rgba(255,255,255,0.7)');
  }
  shade(ctx, sea, sand, night ? [[0, '#24477B'], [0.5, '#16305C'], [1, '#1F4A6B']] : [[0, '#1F7FA8'], [0.45, '#2FA6B8'], [1, '#8FDDCF']], w);
  // the way of the light over the water
  const far = sand - sea;
  for (let i = 0; i < 26; i++) {
    const t = (i + 0.5) / 26;
    ctx.fillStyle = rgba(night ? '#FFECB4' : '#FFFFFF', (night ? 0.5 : 0.42) * range(r, 0.4, 1));
    const wide = u * range(r, 1.5, 5) * (0.5 + t);
    ctx.fillRect(w * 0.2 + range(r, -1, 1) * u * (2 + 9 * t) - wide / 2, sea + far * t, wide, Math.max(1, u * 0.35 * (0.4 + t)));
  }
  lighthouse(ctx, w * 0.905, sea + u * 1.6, h * 0.17, night);
  shade(ctx, sand, h, night ? [[0, '#54597A'], [0.25, '#3D4164'], [1, '#262A4A']] : [[0, '#E9CF9C'], [0.12, '#F3E0B6'], [1, '#DDBB82']], w);
  // small waves of sand, and grains
  ctx.lineWidth = Math.max(1, u * 0.35);
  for (let i = 0; i < 9; i++) {
    const y = sand + (h - sand) * (0.14 + 0.1 * i);
    ctx.strokeStyle = rgba(at(night, i % 2 ? '#C79F66' : '#FFF3D4'), 0.35);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 4; x++) ctx.quadraticCurveTo(w * (x / 4 + 0.125), y + range(r, -1.6, 1.6) * u, w * ((x + 1) / 4), y + range(r, -0.5, 0.5) * u);
    ctx.stroke();
  }
  for (let i = 0; i < 160; i++) oval(ctx, r() * w, sand + u * 2 + r() * (h - sand), range(r, 0.4, 1), range(r, 0.4, 1), rgba(at(night, r() < 0.5 ? '#A97F48' : '#FFF6DE'), 0.5));
  parasol(ctx, w * 0.17, sand + h * 0.17, h * 0.27, night);
  sandcastle(ctx, w * 0.6, sand + h * 0.33, u * 8.5, night);
  for (const [x, y, s, c] of [[0.07, 0.24, 2.4, '#F3B7A0'], [0.93, 0.27, 2.8, '#D9C4EC'], [0.27, 0.36, 2, '#FBEFE0'], [0.4, 0.22, 2.2, '#F3B7A0']] as const) seaShell(ctx, w * x, sand + h * y, u * s, at(night, c));
  ctx.save();
  ctx.translate(w * 0.72, sand + h * 0.15);
  ctx.rotate(0.4);
  const fish = starfishPath(u * 3.4);
  ctx.fillStyle = at(night, '#E8793A');
  ctx.fill(fish);
  ctx.strokeStyle = at(night, '#B4511F');
  ctx.lineWidth = Math.max(0.8, u * 0.3);
  ctx.stroke(fish);
  ctx.restore();
}

/** The hut in front: two posts, the roof of palm leaves, a string of shells, and a surfboard that leans on it. */
export function drawHut(ctx: Ctx, w: number, h: number, wall: string, night = false): void {
  const u = Math.min(w, h) / 100;
  const wood = at(night, '#B98D5C', 0.45);
  const dark = darken(wood, 0.35);
  surfboard(ctx, w * 0.955, h * 0.99, h * 0.56, night);
  const post = u * 5.5;
  for (const [x, lit] of [[0, true], [w - post, false]] as const) {
    ctx.fillStyle = wood;
    ctx.fillRect(x, 0, post, h);
    ctx.fillStyle = rgba(lit ? lighten(wood, 0.4) : dark, 0.55);
    ctx.fillRect(lit ? x + post * 0.2 : x + post * 0.55, 0, post * 0.25, h);
    ctx.strokeStyle = rgba(dark, 0.45);
    ctx.lineWidth = Math.max(0.8, u * 0.25);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const y = h * (0.12 + i * 0.16);
      ctx.moveTo(x + post * 0.3, y);
      ctx.quadraticCurveTo(x + post * 0.55, y + u * 5, x + post * 0.4, y + u * 11);
    }
    ctx.stroke();
    // painted like the wall around the mirror
    ctx.fillStyle = rgba(wall, 0.85);
    ctx.fillRect(x, h * 0.62, post, u * 3);
    ctx.fillRect(x, h * 0.67, post, u * 1.2);
  }
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, w, h * 0.03);
  // the roof, seen from below: palm leaves that hang over the edge
  const r = makeRng(12);
  for (let row = 0; row < 2; row++)
    for (let x = -u * 2; x < w + u * 2; x += u * 2.6) {
      const long = h * range(r, 0.05, 0.088) * (row ? 0.75 : 1);
      ctx.fillStyle = at(night, ['#C9A25B', '#B58A45', '#D9B873', '#A67C3C'][Math.floor(r() * 4)], 0.5);
      ctx.beginPath();
      ctx.moveTo(x - u * 1.9, 0);
      ctx.quadraticCurveTo(x - u * 1.4, long * 0.7, x + range(r, -1, 1) * u, long);
      ctx.quadraticCurveTo(x + u * 1.6, long * 0.6, x + u * 1.9, 0);
      ctx.fill();
    }
  garland(ctx, w, h, u, night);
}

/** Shells on a string, and between them small lamps. */
function garland(ctx: Ctx, w: number, h: number, u: number, night: boolean): void {
  const point = (t: number): [number, number] => [w * t, h * 0.075 + Math.sin(((t * 3) % 1) * Math.PI) * h * 0.055];
  ctx.strokeStyle = at(night, '#7A5A38', 0.4);
  ctx.lineWidth = Math.max(1, u * 0.4);
  ctx.beginPath();
  for (let i = 0; i <= 60; i++) ctx.lineTo(...point(i / 60));
  ctx.stroke();
  for (let i = 1; i < 18; i++) {
    const [x, y] = point(i / 18);
    if (i % 2) seaShell(ctx, x, y + u * 1.6, u * 1.9, at(night, i % 4 === 1 ? '#F3B7A0' : '#FBF1E2', 0.35));
    else {
      glow(ctx, x, y + u * 1.4, u * (night ? 9 : 4), GOLD, night ? 0.75 : 0.5);
      oval(ctx, x, y + u * 1.4, u * 1.05, u * 1.35, '#FFF3CF');
    }
  }
}

/** What moves at the beach: the waves, the light on them, a sail far out, and a gull now and then. */
export class Surf {
  private t = 0;

  constructor(
    private readonly w: number,
    private readonly h: number,
    private readonly night: boolean,
  ) {}

  update(dt: number): void {
    this.t += dt;
  }

  draw(ctx: Ctx): void {
    const { w, h, t, night } = this;
    const u = Math.min(w, h) / 100;
    ctx.save();
    this.sail(ctx, u);
    this.waves(ctx);
    this.foam(ctx, u);
    if (night) this.beam(ctx, u);
    else {
      this.gull(ctx, ((t * 0.045 + 0.62) % 1.5) * w - w * 0.2, h * (0.15 + 0.03 * Math.sin(t * 0.6)), u * 3.6);
      this.gull(ctx, w * 1.15 - ((t * 0.03 + 0.2) % 1.7) * w, h * (0.25 + 0.02 * Math.sin(t * 0.8 + 2)), u * 2.2);
    }
    ctx.restore();
  }

  private waves(ctx: Ctx): void {
    const { w, h, t, night } = this;
    const [top, deep] = [h * HORIZON, h * (SHORE - HORIZON)];
    ctx.lineCap = 'round';
    for (let row = 0; row < 7; row++) {
      const k = (row + 0.6) / 7;
      const y = top + deep * k;
      ctx.strokeStyle = rgba(night ? '#9CC4E8' : '#FFFFFF', (night ? 0.28 : 0.5) * (0.35 + 0.65 * k));
      ctx.lineWidth = 0.8 + 1.8 * k;
      ctx.beginPath();
      const step = w * (0.09 + 0.12 * k);
      const from = ((t * (4 + 9 * k) * (row % 2 ? 1 : -1) + row * 37) % step) - step;
      for (let x = from; x < w + step; x += step) {
        const long = step * (0.36 + 0.14 * Math.sin(t * 0.9 + x * 0.05 + row));
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + long / 2, y - deep * 0.035 * (1 + k), x + long, y);
      }
      ctx.stroke();
    }
  }

  /** The last wave runs up the sand and back again. */
  private foam(ctx: Ctx, u: number): void {
    const { w, h, t, night } = this;
    const up = (0.5 + 0.5 * Math.sin(t * 0.75)) * h * 0.028;
    const y = h * SHORE + up;
    const line = (dy: number): void => {
      ctx.lineTo(0, y + dy);
      for (let i = 0; i < 8; i++) ctx.quadraticCurveTo(w * ((i + 0.5) / 8), y + dy + Math.sin(i * 2.4 + t * 0.4) * u * 1.7 + u, w * ((i + 1) / 8), y + dy);
    };
    // wet sand
    ctx.fillStyle = rgba(night ? '#1D2342' : '#B4884E', 0.35);
    ctx.beginPath();
    ctx.moveTo(0, h * SHORE);
    line(h * 0.03 - up + u);
    ctx.lineTo(w, h * SHORE);
    ctx.fill();
    ctx.fillStyle = night ? '#1F4A6B' : '#8FDDCF';
    ctx.beginPath();
    ctx.moveTo(0, h * SHORE - 1);
    line(0);
    ctx.lineTo(w, h * SHORE - 1);
    ctx.fill();
    ctx.strokeStyle = rgba(night ? '#C5DDF2' : '#FFFFFF', night ? 0.6 : 0.95);
    ctx.lineWidth = u * 1.1;
    ctx.beginPath();
    line(0);
    ctx.stroke();
  }

  private sail(ctx: Ctx, u: number): void {
    const { w, h, t, night } = this;
    const x = w * (0.62 + 0.13 * Math.sin(t * 0.05));
    const y = h * HORIZON + u * 1.2 + Math.sin(t * 1.3) * u * 0.25;
    const s = u * 6;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(t * 1.3) * 0.03);
    ctx.fillStyle = at(night, '#7A4A2C', 0.4);
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, -s * 0.12);
    ctx.lineTo(s * 0.6, -s * 0.12);
    ctx.lineTo(s * 0.38, s * 0.12);
    ctx.lineTo(-s * 0.4, s * 0.12);
    ctx.fill();
    ctx.fillStyle = at(night, '#FFFDF6', 0.45);
    ctx.beginPath();
    ctx.moveTo(0, -s * 1.5);
    ctx.quadraticCurveTo(s * 0.62, -s * 0.8, s * 0.5, -s * 0.2);
    ctx.lineTo(0, -s * 0.2);
    ctx.fill();
    ctx.fillStyle = at(night, '#F0913F', 0.45);
    ctx.beginPath();
    ctx.moveTo(-s * 0.06, -s * 1.3);
    ctx.quadraticCurveTo(-s * 0.36, -s * 0.7, -s * 0.44, -s * 0.2);
    ctx.lineTo(-s * 0.06, -s * 0.2);
    ctx.fill();
    ctx.restore();
  }

  private gull(ctx: Ctx, x: number, y: number, s: number): void {
    const beat = Math.sin(this.t * 5 + x * 0.01) * 0.5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = s * 0.3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x - s * 1.5, y - s * (0.2 + beat * 0.8));
    ctx.quadraticCurveTo(x - s * 0.7, y - s * (0.75 + beat * 0.3), x, y);
    ctx.quadraticCurveTo(x + s * 0.7, y - s * (0.75 + beat * 0.3), x + s * 1.5, y - s * (0.2 + beat * 0.8));
    ctx.stroke();
    oval(ctx, x, y + s * 0.04, s * 0.42, s * 0.2, '#FFFFFF');
    ctx.fillStyle = '#4A5560';
    for (const side of [-1, 1]) ctx.fillRect(x + side * s * 1.42 - s * 0.12, y - s * (0.2 + beat * 0.8) - s * 0.1, s * 0.24, s * 0.2);
  }

  /** The lighthouse turns its light over the sea. */
  private beam(ctx: Ctx, u: number): void {
    const { w, h, t } = this;
    const turn = Math.sin(t * 0.55);
    const x = w * 0.905;
    const y = h * HORIZON + u * 1.6 - h * 0.17 * 1.1;
    const long = w * 1.1 * turn;
    const g = ctx.createLinearGradient(x, y, x + long, y);
    g.addColorStop(0, 'rgba(255,240,190,0.75)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - u * 0.8);
    ctx.lineTo(x + long, y - u * 13);
    ctx.lineTo(x + long, y + u * 9);
    ctx.lineTo(x, y + u * 0.8);
    ctx.fill();
    glow(ctx, x, y, u * (6 + 6 * (1 - Math.abs(turn))), '#FFF3C4', 0.9);
  }
}
