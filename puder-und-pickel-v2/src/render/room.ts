// Things you bought for the salon, seen in the mirror behind the customer.
// Drawn once into the cached background, in screen pixels.

import { SILL, type View } from './window';
import { chandelier, coffeeBar, tank } from './conversions';
import { petraSign } from './sign';
import { LETTERS, PETRA_SIGN } from '../data/petra';
import type { AwayId } from '../data/places';
import type { StarShape } from '../data/star-shapes';
import { drawCup } from './cup';
import type { Show } from './show';

export interface Room {
  /** room top, room bottom */
  wall: [string, string];
  /** colour of the light from the mirror bulbs */
  light: string;
  items: readonly string[];
  /** what the street outside looks like */
  view: View;
  night?: boolean;
  /** Botch-Petra across the street: so many letters of her sign are on */
  petra?: number;
  /** The salon travels: this is around it now, and nothing of what stands at home. */
  place?: AwayId;
  /** A contest is on: you see the stage and nothing else. */
  show?: Show;
  /** The cups you have won, each with the star of its place. */
  cups?: readonly StarShape[];
}

export const DEFAULT_ROOM: Room = { wall: ['#2F5F59', '#1A3936'], light: '#FFE2A0', items: [], view: 'sommer' };

const CHERRY = '#B3123B';
const BRASS = '#B8862B';
const INK = '#2A1A24';

/** On the window sill, from left to right. The last ones stand behind the first ones when there are many. */
export function drawCups(ctx: CanvasRenderingContext2D, w: number, h: number, cups: readonly StarShape[]): void {
  const tall = Math.min(w, h) * 0.15;
  const step = Math.min(tall * 1.12, (w * 0.62) / Math.max(1, cups.length - 1));
  cups.forEach((shape, i) => drawCup(ctx, w * 0.12 + i * step, h * SILL, tall, shape));
}

/** They have their own light: at night they stay as bright as before. */
export const LAMPS: readonly string[] = ['neon', 'papierstern', 'christbaum', 'lichterkette', 'kronleuchter', PETRA_SIGN];

/** `right`: something big stands at the right already, so the Christmas tree goes to the left, behind the plant. */
export function drawRoomItems(ctx: CanvasRenderingContext2D, w: number, h: number, items: readonly string[], right: boolean): void {
  const u = Math.min(w, h) / 100; // one unit = 1 % of the shorter side
  if (items.includes('kronleuchter')) chandelier(ctx, w * 0.52, u);
  if (items.includes('poster')) poster(ctx, w * 0.04, h * 0.06, u);
  if (items.includes('neon')) neon(ctx, w * 0.91, h * 0.09, u);
  if (items.includes(PETRA_SIGN)) petraSign(ctx, { x: w * 0.092, y: h * 0.36, long: h * 0.26, upright: true, tilt: -0.05 }, LETTERS);
  if (items.includes('aquarium')) tank(ctx, w, h, u);
  if (items.includes('kaffeebar')) coffeeBar(ctx, w, h, u);
  if (items.includes('christbaum')) firTree(ctx, w * (right ? 0.2 : 0.93), h * (right ? 0.93 : 0.97), u);
  if (items.includes('pflanze')) plant(ctx, w * 0.07, h, u);
  if (items.includes('papierstern')) paperStar(ctx, w * 0.3, h, u);
  if (items.includes('diskokugel')) disco(ctx, w * 0.74, h, u);
  if (items.includes('lichterkette')) lights(ctx, w, u);
}

function poster(ctx: CanvasRenderingContext2D, x: number, y: number, u: number): void {
  const pw = 17 * u;
  const ph = 23 * u;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + u, y + u * 1.2, pw, ph);
  ctx.fillStyle = BRASS;
  ctx.fillRect(x, y, pw, ph);
  ctx.fillStyle = '#F6DADA';
  ctx.fillRect(x + u, y + u, pw - 2 * u, ph - 2 * u);
  // big red lips
  ctx.translate(x + pw / 2, y + ph * 0.45);
  const s = pw / 64;
  ctx.scale(s, s);
  ctx.fillStyle = CHERRY;
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.bezierCurveTo(-4, -13, -13, -15, -20, -10);
  ctx.bezierCurveTo(-25, -6, -27, -1, -28, 2);
  ctx.bezierCurveTo(-18, 4, -8, 3, 0, 1);
  ctx.bezierCurveTo(8, 3, 18, 4, 28, 2);
  ctx.bezierCurveTo(27, -1, 25, -6, 20, -10);
  ctx.bezierCurveTo(13, -15, 4, -13, 0, -6);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-28, 4);
  ctx.bezierCurveTo(-22, 14, -12, 19, 0, 19);
  ctx.bezierCurveTo(12, 19, 22, 14, 28, 4);
  ctx.bezierCurveTo(18, 7, 8, 7, 0, 5);
  ctx.bezierCurveTo(-8, 7, -18, 7, -28, 4);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(-9, 11, 6, 2, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // a line of text under the lips
  ctx.fillStyle = 'rgba(42,26,36,0.45)';
  ctx.fillRect(x + pw * 0.2, y + ph * 0.78, pw * 0.6, u * 0.9);
  ctx.fillRect(x + pw * 0.28, y + ph * 0.85, pw * 0.44, u * 0.9);
}

function neon(ctx: CanvasRenderingContext2D, cx: number, cy: number, u: number): void {
  ctx.save();
  ctx.translate(cx, cy);
  const s = (7.5 * u) / 28;
  ctx.scale(s, s);
  const lips = () => {
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.bezierCurveTo(-4, -13, -13, -15, -20, -10);
    ctx.bezierCurveTo(-25, -6, -27, -1, -28, 2);
    ctx.bezierCurveTo(-18, 4, -8, 3, 0, 1);
    ctx.bezierCurveTo(8, 3, 18, 4, 28, 2);
    ctx.bezierCurveTo(27, -1, 25, -6, 20, -10);
    ctx.bezierCurveTo(13, -15, 4, -13, 0, -6);
    ctx.moveTo(-28, 3);
    ctx.bezierCurveTo(-22, 14, -12, 19, 0, 19);
    ctx.bezierCurveTo(12, 19, 22, 14, 28, 3);
  };
  // glow on the wall
  const glow = ctx.createRadialGradient(0, 2, 2, 0, 2, 60);
  glow.addColorStop(0, 'rgba(255,80,160,0.35)');
  glow.addColorStop(1, 'rgba(255,80,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-60, -58, 120, 120);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(255,95,162,0.45)';
  ctx.lineWidth = 9;
  lips();
  ctx.stroke();
  ctx.strokeStyle = '#FFC3DD';
  ctx.lineWidth = 3;
  lips();
  ctx.stroke();
  ctx.restore();
}

function plant(ctx: CanvasRenderingContext2D, x: number, bottom: number, u: number): void {
  ctx.save();
  ctx.translate(x, bottom);
  const s = u * 0.46;
  ctx.scale(s, s);
  // pot, mostly below the mirror edge
  ctx.fillStyle = '#C46A3E';
  ctx.beginPath();
  ctx.moveTo(-18, -26);
  ctx.lineTo(18, -26);
  ctx.lineTo(14, 4);
  ctx.lineTo(-14, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#D9824F';
  ctx.fillRect(-21, -30, 42, 8);
  const leaf = (ang: number, len: number, col: string) => {
    ctx.save();
    ctx.translate(0, -28);
    ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-len * 0.45, -len * 0.25, -len * 0.4, -len * 0.85, 0, -len);
    ctx.bezierCurveTo(len * 0.4, -len * 0.85, len * 0.45, -len * 0.25, 0, 0);
    ctx.fill();
    // monstera slits
    ctx.strokeStyle = 'rgba(26,57,54,0.9)';
    ctx.lineWidth = 2.2;
    ctx.lineCap = 'round';
    for (const t of [0.35, 0.55, 0.75]) {
      ctx.beginPath();
      ctx.moveTo(-len * 0.32, -len * t);
      ctx.lineTo(-len * 0.12, -len * (t - 0.04));
      ctx.moveTo(len * 0.32, -len * t);
      ctx.lineTo(len * 0.12, -len * (t - 0.04));
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -2);
    ctx.lineTo(0, -len * 0.95);
    ctx.stroke();
    ctx.restore();
  };
  leaf(-0.95, 52, '#4E9A58');
  leaf(0.85, 48, '#4E9A58');
  leaf(-0.35, 66, '#5DAA5F');
  leaf(0.25, 58, '#6DBB66');
  ctx.restore();
}

function disco(ctx: CanvasRenderingContext2D, cx: number, h: number, u: number): void {
  const r = 6 * u;
  const cy = h * 0.16;
  ctx.save();
  ctx.strokeStyle = 'rgba(20,12,16,0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, cy - r);
  ctx.stroke();
  // little light spots on the walls
  const spots = [
    [-30, -4],
    [-22, 12],
    [-34, 26],
    [24, 8],
    [30, 22],
    [-14, 34],
    [18, 38],
    [36, -2],
  ];
  for (const [dx, dy] of spots) {
    ctx.fillStyle = 'rgba(255,248,220,0.22)';
    ctx.beginPath();
    ctx.arc(cx + dx * u * 0.9, cy + dy * u * 0.9, u * 0.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#9AA3B0';
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  const n = 7;
  const tile = (r * 2) / n;
  const shades = ['#F4F6FA', '#D5DBE4', '#8E97A6', '#C9D0DA', '#E9EDF3', '#A3ACBA'];
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      ctx.fillStyle = shades[(i * 2 + j * 5) % shades.length];
      ctx.fillRect(cx - r + i * tile + 0.5, cy - r + j * tile + 0.5, tile - 1, tile - 1);
    }
  const shade = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  shade.addColorStop(0, 'rgba(255,255,255,0.25)');
  shade.addColorStop(1, 'rgba(20,20,40,0.45)');
  ctx.fillStyle = shade;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();
  // a sparkle
  ctx.fillStyle = '#FFF4D6';
  star(ctx, cx + r * 0.75, cy - r * 0.7, u * 1.6);
  ctx.restore();
}

/** A paper star with a lamp inside. */
function paperStar(ctx: CanvasRenderingContext2D, cx: number, h: number, u: number): void {
  const r = 6.5 * u;
  const cy = h * 0.17;
  ctx.save();
  ctx.strokeStyle = 'rgba(20,12,16,0.7)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, cy - r);
  ctx.stroke();
  const glow = ctx.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 2.4);
  glow.addColorStop(0, 'rgba(255,190,100,0.55)');
  glow.addColorStop(1, 'rgba(255,190,100,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - r * 2.4, cy - r * 2.4, r * 4.8, r * 4.8);
  ctx.translate(cx, cy);
  // every point is folded paper: a light and a dark half
  const n = 7;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    for (const side of [-1, 1]) {
      ctx.fillStyle = side < 0 ? '#FFD58A' : '#E8874A';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      ctx.lineTo(Math.cos(a + (side * Math.PI) / n) * r * 0.46, Math.sin(a + (side * Math.PI) / n) * r * 0.46);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(255,248,220,0.55)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The Christmas tree from behind door 24. */
function firTree(ctx: CanvasRenderingContext2D, cx: number, bottom: number, u: number): void {
  ctx.save();
  ctx.translate(cx, bottom);
  ctx.scale(u, u);
  ctx.fillStyle = '#5A3A26';
  ctx.fillRect(-2.2, -9, 4.4, 9);
  ctx.fillStyle = CHERRY;
  ctx.fillRect(-6, -4.5, 12, 6);
  const tiers: [number, number, number][] = [
    [-7, 23, 24],
    [-22, 18.5, 21],
    [-36, 13.5, 18],
    [-48, 8.5, 14],
  ];
  tiers.forEach(([y, half, tall], i) => {
    ctx.fillStyle = i % 2 ? '#2F7049' : '#26603D';
    ctx.beginPath();
    ctx.moveTo(0, y - tall);
    ctx.quadraticCurveTo(half * 0.35, y - tall * 0.4, half, y);
    ctx.quadraticCurveTo(half * 0.5, y + 3.2, 0, y + 2);
    ctx.quadraticCurveTo(-half * 0.5, y + 3.2, -half, y);
    ctx.quadraticCurveTo(-half * 0.35, y - tall * 0.4, 0, y - tall);
    ctx.fill();
    ctx.fillStyle = 'rgba(8,30,20,0.25)';
    ctx.beginPath();
    ctx.moveTo(0, y - tall);
    ctx.quadraticCurveTo(half * 0.35, y - tall * 0.4, half, y);
    ctx.quadraticCurveTo(half * 0.6, y + 3, half * 0.15, y + 2.2);
    ctx.closePath();
    ctx.fill();
  });
  // balls and candles
  const balls: [number, number, string][] = [
    [-15, -9, CHERRY], [-4, -12, '#E2B85A'], [8, -9, CHERRY], [17, -10, '#A9CBFF'],
    [-11, -24, '#E2B85A'], [2, -27, CHERRY], [12, -24, '#E2B85A'],
    [-7, -38, CHERRY], [6, -39, '#A9CBFF'], [-2, -50, '#E2B85A'],
  ];
  for (const [x, y, c] of balls) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.arc(x - 0.6, y - 0.7, 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [x, y] of [[-19, -11], [2, -8], [-6, -19], [7, -18], [15, -17], [-9, -31], [8, -31], [0, -44], [4, -56]]) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, 4);
    g.addColorStop(0, 'rgba(255,226,140,0.95)');
    g.addColorStop(0.25, 'rgba(255,214,120,0.5)');
    g.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 4, y - 4, 8, 8);
  }
  ctx.fillStyle = '#FFE08A';
  star(ctx, 0, -64, 5.5);
  ctx.restore();
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.25, y - s * 0.25);
  ctx.lineTo(x + s, y);
  ctx.lineTo(x + s * 0.25, y + s * 0.25);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x - s * 0.25, y + s * 0.25);
  ctx.lineTo(x - s, y);
  ctx.lineTo(x - s * 0.25, y - s * 0.25);
  ctx.closePath();
  ctx.fill();
}

function lights(ctx: CanvasRenderingContext2D, w: number, u: number): void {
  const colors = ['#FF9DBB', '#FFE28A', '#A6E8C6', '#A9CBFF'];
  const sag = 7 * u;
  const top = 1.5 * u;
  const at = (x: number) => {
    // two loops across the mirror
    const t = (x / w) * 2;
    const k = t - Math.floor(t);
    return top + sag * 4 * k * (1 - k);
  };
  ctx.save();
  ctx.strokeStyle = 'rgba(20,12,16,0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 4) (x === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, x, at(x));
  ctx.stroke();
  const step = Math.max(22, 7 * u);
  let i = 0;
  for (let x = step / 2; x < w; x += step, i++) {
    const y = at(x) + u * 1.6;
    const c = colors[i % colors.length];
    const g = ctx.createRadialGradient(x, y, 0, x, y, u * 4);
    g.addColorStop(0, c + 'AA');
    g.addColorStop(1, c + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, u * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.fillRect(x - u * 0.5, y - u * 1.8, u, u * 0.9);
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.ellipse(x, y, u * 0.9, u * 1.3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
