// The big conversions of the salon: a coffee bar, a velvet armchair, an aquarium and a chandelier.
// Bar, cabinet and chandelier belong to the room behind the customer, in units of 1 % of the shorter side.
// The fish swim behind a hole in the wall, like the snow behind the window. The armchair moves with whoever sits in it.

import { darken, mix, rgba } from '../game/color';
import { NIGHT_BLUE } from './window';

type Ctx = CanvasRenderingContext2D;

const CHERRY = '#B3123B';
const BRASS = '#B8862B';
const BRASS_L = '#E2B85A';
const BRASS_D = '#8C6420';
const INK = '#2A1A24';
const WOOD = '#6B4330';

function shape(ctx: Ctx, fill: string | CanvasGradient, draw: () => void): void {
  ctx.fillStyle = fill;
  ctx.beginPath();
  draw();
  ctx.fill();
}

function dot(ctx: Ctx, x: number, y: number, r: number, fill: string, ry = r): void {
  shape(ctx, fill, () => ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2));
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, strength: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(color, strength));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

// ------------------------------------------------------------------ coffee bar

/** Down at the right: a counter with a big red coffee machine. (w, h) is the corner of the mirror. */
export function coffeeBar(ctx: Ctx, w: number, h: number, u: number): void {
  ctx.save();
  ctx.translate(w, h);
  ctx.scale(u, u);
  // the counter
  const front = ctx.createLinearGradient(-35, 0, 2, 0);
  front.addColorStop(0, WOOD);
  front.addColorStop(1, darken(WOOD, 0.35));
  ctx.fillStyle = front;
  ctx.fillRect(-34, -22, 36, 24);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = -29; x < 0; x += 6) ctx.fillRect(x, -21, 0.5, 23);
  ctx.fillStyle = BRASS;
  ctx.fillRect(-34, -4.5, 36, 1.1);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-34, -22, 36, 1.4);
  shape(ctx, '#F2EEE9', () => ctx.roundRect(-36, -25, 40, 3.2, 1.2));
  ctx.fillStyle = 'rgba(120,108,100,0.35)';
  ctx.fillRect(-36, -23, 40, 1.2);

  // steam from the machine
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  for (const [x, k] of [[-24, 1], [-20.5, 1.25], [-17, 0.9]]) {
    ctx.beginPath();
    ctx.moveTo(x, -52);
    ctx.bezierCurveTo(x - 3, -55 * k, x + 3, -58 * k, x, -61 * k);
    ctx.stroke();
  }
  // the machine
  shape(ctx, darken(CHERRY, 0.35), () => ctx.roundRect(-31, -47, 25, 22, 2.4));
  const red = ctx.createLinearGradient(-31, 0, -6, 0);
  red.addColorStop(0, '#D93A5C');
  red.addColorStop(0.35, CHERRY);
  red.addColorStop(1, '#7E0A29');
  shape(ctx, red, () => ctx.roundRect(-31.5, -48, 26, 10, 2.4));
  shape(ctx, 'rgba(255,255,255,0.45)', () => ctx.roundRect(-29.5, -46.6, 15, 1.1, 0.6));
  // brass eagle rail with cups on top
  ctx.fillStyle = BRASS_L;
  ctx.fillRect(-30.5, -49.4, 24, 1.3);
  for (const x of [-27, -21.6, -16.2, -10.8]) {
    shape(ctx, '#FFFDF8', () => {
      ctx.moveTo(x - 2.3, -52.8);
      ctx.lineTo(x + 2.3, -52.8);
      ctx.bezierCurveTo(x + 2.2, -50.4, x + 1.4, -49.4, x, -49.4);
      ctx.bezierCurveTo(x - 1.4, -49.4, x - 2.2, -50.4, x - 2.3, -52.8);
    });
    dot(ctx, x, -52.8, 2.3, '#D9CFC6', 0.55);
  }
  // pressure gauge, two spouts, the cup under them
  dot(ctx, -10, -43, 2.7, BRASS_L);
  dot(ctx, -10, -43, 2, '#FFFDF8');
  ctx.strokeStyle = CHERRY;
  ctx.lineWidth = 0.5;
  ctx.beginPath();
  ctx.moveTo(-10, -43);
  ctx.lineTo(-8.8, -44.2);
  ctx.stroke();
  for (const x of [-25, -16.5]) {
    shape(ctx, '#C9D0DA', () => ctx.roundRect(x - 2.6, -38, 5.2, 2.4, 0.8));
    shape(ctx, INK, () => ctx.roundRect(x - 0.9, -36, 7.4, 1.5, 0.7));
    ctx.fillStyle = '#8E97A6';
    ctx.fillRect(x - 0.8, -35.6, 1.6, 2);
  }
  ctx.fillStyle = '#5B3218';
  ctx.fillRect(-25.3, -33.8, 0.6, 3.4);
  shape(ctx, '#FFFDF8', () => ctx.roundRect(-27.6, -30.6, 5.2, 3.9, 1.4));
  dot(ctx, -25, -30.5, 2.2, '#5B3218', 0.55);
  ctx.fillStyle = '#C9D0DA';
  ctx.fillRect(-30, -26.8, 23, 1.6);
  // cookies under a glass bell
  shape(ctx, '#C98E4E', () => ctx.ellipse(-1.5, -26.6, 3.4, 1.5, 0, 0, Math.PI * 2));
  dot(ctx, -2.4, -28.4, 1.8, '#D9A05E', 1);
  shape(ctx, 'rgba(225,240,245,0.3)', () => {
    ctx.moveTo(-6, -25.2);
    ctx.bezierCurveTo(-6, -36, 3, -36, 3, -25.2);
  });
  ctx.restore();
}

// ------------------------------------------------------------------ aquarium

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The water of the aquarium, at the right. It hides the glass of the door. */
export const tankBox = (w: number, h: number): Box => ({ x: w * 0.79, y: h * 0.175, w: w * 0.185, h: h * 0.4 });

/** The cabinet, the frame and the glass, with a hole for the water. */
export function tank(ctx: Ctx, w: number, h: number, u: number): void {
  const b = tankBox(w, h);
  const rim = u * 1.6;
  const wood = ctx.createLinearGradient(b.x, 0, b.x + b.w, 0);
  wood.addColorStop(0, WOOD);
  wood.addColorStop(1, darken(WOOD, 0.3));
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(b.x - rim * 2, b.y + b.h, rim, h);
  ctx.fillStyle = wood;
  ctx.fillRect(b.x - rim, b.y + b.h, b.w + rim * 2, h);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = u * 0.6;
  ctx.strokeRect(b.x + rim, b.y + b.h + rim * 2.6, b.w / 2 - rim * 1.3, h);
  ctx.strokeRect(b.x + b.w / 2 + rim * 0.3, b.y + b.h + rim * 2.6, b.w / 2 - rim * 1.3, h);
  ctx.fillStyle = INK;
  ctx.fillRect(b.x - rim, b.y - rim * 1.6, b.w + rim * 2, b.h + rim * 2.6);
  ctx.fillStyle = BRASS;
  ctx.fillRect(b.x - rim, b.y - rim * 1.6, b.w + rim * 2, u * 0.7);
  ctx.fillRect(b.x - rim, b.y + b.h + rim, b.w + rim * 2, u * 0.7);
  ctx.clearRect(b.x, b.y, b.w, b.h);
  // a reflection on the glass
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.beginPath();
  ctx.moveTo(b.x + b.w * 0.1, b.y);
  ctx.lineTo(b.x + b.w * 0.42, b.y);
  ctx.lineTo(b.x + b.w * 0.16, b.y + b.h);
  ctx.lineTo(b.x, b.y + b.h);
  ctx.lineTo(b.x, b.y + b.h * 0.36);
  ctx.fill();
}

/** At night the water lights up the room. */
export function tankGlow(ctx: Ctx, w: number, h: number): void {
  const b = tankBox(w, h);
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  glow(ctx, b.x + b.w / 2, b.y + b.h / 2, b.h * 0.95, '#7FE3EA', 0.42);
  ctx.restore();
}

interface Fish {
  /** 0 top .. 1 bottom */
  y: number;
  speed: number;
  phase: number;
  size: number;
  body: string;
  fin: string;
  stripes?: string;
  /** a round one with pimples. Even here. */
  pimples?: boolean;
}

const SHOAL: Fish[] = [
  { y: 0.2, speed: 0.17, phase: 0.2, size: 1, body: '#FF9A3D', fin: '#FFC46B', stripes: '#FFF4E2' },
  { y: 0.38, speed: 0.12, phase: 1.1, size: 0.9, body: '#4F7FE0', fin: '#FFD94F' },
  { y: 0.55, speed: 0.075, phase: 0.6, size: 1.25, body: '#F0CF7C', fin: '#D9A94E', pimples: true },
  { y: 0.7, speed: 0.2, phase: 1.6, size: 0.75, body: '#FF7FB0', fin: '#FFB6D3' },
  { y: 0.8, speed: 0.14, phase: 0.05, size: 0.85, body: '#FFB23D', fin: '#FF8A2B' },
];

/** What moves in the aquarium: water plants, bubbles and fish. */
export class Shoal {
  private t = Math.random() * 60;
  private readonly box: Box;

  constructor(w: number, h: number) {
    this.box = tankBox(w, h);
  }

  update(dt: number): void {
    this.t += dt;
  }

  draw(ctx: Ctx): void {
    const { x, y, w, h } = this.box;
    const { t } = this;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const water = ctx.createLinearGradient(0, y, 0, y + h);
    water.addColorStop(0, '#9BE8E6');
    water.addColorStop(0.45, '#3FA7BE');
    water.addColorStop(1, '#1B5E80');
    ctx.fillStyle = water;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x, y + h * 0.03 + Math.sin(t * 1.3) * h * 0.003, w, Math.max(1, h * 0.008));
    // plants that sway
    ctx.lineCap = 'round';
    for (const [px, tall, wide, color] of [[0.14, 0.62, 0.075, '#2F8F5B'], [0.26, 0.42, 0.06, '#4DB36F'], [0.86, 0.5, 0.07, '#2F8F5B'], [0.74, 0.3, 0.055, '#58BE78']] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w * wide;
      const sway = Math.sin(t * 0.9 + px * 9) * w * 0.07;
      ctx.beginPath();
      ctx.moveTo(x + w * px, y + h);
      ctx.bezierCurveTo(x + w * px - sway, y + h * (1 - tall * 0.35), x + w * px + sway, y + h * (1 - tall * 0.7), x + w * px + sway * 1.4, y + h * (1 - tall));
      ctx.stroke();
    }
    // sand with a stone
    shape(ctx, '#E3C48C', () => {
      ctx.moveTo(x, y + h * 0.94);
      ctx.quadraticCurveTo(x + w * 0.4, y + h * 0.9, x + w, y + h * 0.95);
      ctx.lineTo(x + w, y + h);
      ctx.lineTo(x, y + h);
    });
    dot(ctx, x + w * 0.55, y + h * 0.95, w * 0.13, '#6E7F8C', h * 0.03);
    // bubbles in a row
    for (let i = 0; i < 7; i++) {
      const up = (t * 0.16 + i / 7) % 1;
      ctx.strokeStyle = `rgba(255,255,255,${0.75 - up * 0.4})`;
      ctx.lineWidth = Math.max(0.8, w * 0.014);
      ctx.beginPath();
      ctx.arc(x + w * (0.58 + Math.sin(t * 2 + i * 2.3) * 0.045), y + h * (0.93 - up * 0.9), w * (0.022 + 0.026 * up), 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const f of SHOAL) this.fish(ctx, f);
    ctx.restore();
  }

  private fish(ctx: Ctx, f: Fish): void {
    const { x, y, w, h } = this.box;
    const { t } = this;
    // there and back again. At the glass it turns round
    const p = (t * f.speed + f.phase) % 2;
    const k = p < 1 ? p : 2 - p;
    const turn = Math.min(1, 0.12 + Math.min(k, 1 - k) * 9);
    const s = (w * 0.34 * f.size) / 20;
    ctx.save();
    ctx.translate(x + w * (0.17 + 0.66 * k), y + h * f.y + Math.sin(t * 1.7 + f.phase * 5) * h * 0.012);
    ctx.scale(s * turn * (p < 1 ? 1 : -1), s);
    const wag = Math.sin(t * 8 + f.phase * 4) * 2;
    shape(ctx, f.fin, () => {
      ctx.moveTo(-6, 0);
      ctx.quadraticCurveTo(-11, -5 + wag, -14, -5.5 + wag);
      ctx.quadraticCurveTo(-11.5, wag * 0.6, -14, 5.5 + wag);
      ctx.quadraticCurveTo(-11, 5 + wag, -6, 0);
    });
    shape(ctx, f.fin, () => {
      ctx.moveTo(-3, -4);
      ctx.quadraticCurveTo(-1, -9, 5, -7.5);
      ctx.lineTo(4, -3);
    });
    const round = f.pimples ? 7.6 : 5.3;
    dot(ctx, 0, 0, 8.6, f.body, round);
    dot(ctx, 0.5, round * 0.45, 6.5, 'rgba(255,255,255,0.3)', round * 0.42);
    if (f.stripes) {
      ctx.fillStyle = f.stripes;
      ctx.fillRect(1.6, -4.9, 1.9, 9.8);
      ctx.fillRect(-4.3, -4.3, 1.7, 8.6);
    }
    if (f.pimples) {
      for (const [px, py, r] of [[-3, -4, 1.7], [1.2, -5.2, 1.3], [-1, 2, 1.5], [7.8, -0.4, 1.8]]) {
        dot(ctx, px, py, r, '#D8475F');
        dot(ctx, px, py - r * 0.2, r * 0.45, '#FFF6D6');
      }
    }
    dot(ctx, 5, -1.7, 1.9, '#fff');
    dot(ctx, 5.5, -1.6, 1, INK);
    ctx.restore();
  }
}

// ------------------------------------------------------------------ chandelier

/** Hangs from the ceiling in the middle of the mirror. */
export function chandelier(ctx: Ctx, cx: number, u: number): void {
  ctx.save();
  ctx.translate(cx, 0);
  ctx.scale(u, u);
  glow(ctx, 0, 8, 34, '#FFE7A8', 0.5);
  ctx.lineCap = 'round';
  // chain and stem
  ctx.strokeStyle = BRASS_D;
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(0, -1);
  ctx.lineTo(0, 5);
  ctx.stroke();
  const arms = [-16, -10.4, 10.4, 16, -4.6, 4.6];
  const cupY = (x: number) => 8.6 + (16 - Math.abs(x)) * 0.16;
  // strings of glass beads from arm to arm
  const bead = (x: number, y: number, r: number) => {
    dot(ctx, x, y, r, '#DDF1F6');
    dot(ctx, x - r * 0.3, y - r * 0.3, r * 0.35, '#fff');
  };
  for (const [a, b] of [[-16, -10.4], [-10.4, -4.6], [4.6, 10.4], [10.4, 16], [-4.6, 4.6]])
    for (let i = 1; i < 7; i++) {
      const k = i / 7;
      bead(a + (b - a) * k, cupY(a) + (cupY(b) - cupY(a)) * k + 7.4 * k * (1 - k) + 1, 0.55);
    }
  for (const x of [-16, 16, -10.4, 10.4])
    for (let i = 1; i < 6; i++) bead(x * (1 - i / 6), 8.6 - (6 * i) / 6 + 5 * (i / 6) * (1 - i / 6), 0.45);
  // arms
  for (const [color, width] of [[BRASS_D, 1.7], [BRASS_L, 0.9]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (const x of arms) {
      ctx.beginPath();
      ctx.moveTo(0, 11.5);
      ctx.bezierCurveTo(x * 0.35, 15.6, x * 0.98, 15.4, x, cupY(x));
      ctx.stroke();
    }
  }
  shape(ctx, BRASS, () => {
    ctx.moveTo(-1.1, 4.4);
    ctx.bezierCurveTo(-3.6, 7, -0.6, 8.4, -2.8, 11.4);
    ctx.bezierCurveTo(-2.4, 14, -1, 14.6, 0, 15.6);
    ctx.bezierCurveTo(1, 14.6, 2.4, 14, 2.8, 11.4);
    ctx.bezierCurveTo(0.6, 8.4, 3.6, 7, 1.1, 4.4);
  });
  shape(ctx, 'rgba(255,240,190,0.7)', () => ctx.ellipse(-1, 7, 0.5, 1.6, 0.2, 0, Math.PI * 2));
  // candles with little flames
  for (const x of arms) {
    const y = cupY(x);
    shape(ctx, BRASS_L, () => {
      ctx.moveTo(x - 1.9, y - 0.8);
      ctx.lineTo(x + 1.9, y - 0.8);
      ctx.quadraticCurveTo(x + 1.2, y + 0.9, x, y + 0.9);
      ctx.quadraticCurveTo(x - 1.2, y + 0.9, x - 1.9, y - 0.8);
    });
    ctx.fillStyle = '#FFF8E8';
    ctx.fillRect(x - 0.65, y - 4, 1.3, 3.2);
    glow(ctx, x, y - 5.4, 4.4, '#FFD98A', 0.9);
    shape(ctx, '#FFF6D0', () => {
      ctx.moveTo(x, y - 7.6);
      ctx.bezierCurveTo(x + 1.3, y - 5.8, x + 0.9, y - 4.1, x, y - 4.1);
      ctx.bezierCurveTo(x - 0.9, y - 4.1, x - 1.3, y - 5.8, x, y - 7.6);
    });
    // a drop of glass under each cup
    shape(ctx, 'rgba(221,241,246,0.95)', () => {
      ctx.moveTo(x, y + 1);
      ctx.bezierCurveTo(x + 1.2, y + 2.8, x + 0.8, y + 4, x, y + 4);
      ctx.bezierCurveTo(x - 0.8, y + 4, x - 1.2, y + 2.8, x, y + 1);
    });
  }
  dot(ctx, 0, 17.2, 1.5, '#DDF1F6');
  dot(ctx, -0.5, 16.7, 0.5, '#fff');
  ctx.restore();
}

// ------------------------------------------------------------------ velvet armchair

/** In face space, behind whoever sits in it. Empty you also see the arms and the seat. */
export function armchair(ctx: Ctx, empty = false, night = false): void {
  const tone = (c: string) => (night ? mix(c, NIGHT_BLUE, 0.3) : c);
  const velvet = tone('#BC5870');
  const back = (d: number, foot: number) => {
    const p = new Path2D();
    p.moveTo(62 + d, foot);
    p.lineTo(57 + d, 330);
    p.bezierCurveTo(48 + d, 262 + d * 0.7, 86 + d * 0.6, 233 + d, 124 + d * 0.3, 227 + d);
    p.bezierCurveTo(152, 222 + d, 170, 204 + d, 200, 203 + d);
    p.bezierCurveTo(230, 204 + d, 248, 222 + d, 276 - d * 0.3, 227 + d);
    p.bezierCurveTo(314 - d * 0.6, 233 + d, 352 - d, 262 + d * 0.7, 343 - d, 330);
    p.lineTo(338 - d, foot);
    p.closePath();
    return p;
  };
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.save();
  ctx.translate(7, 8);
  ctx.fill(back(0, 640));
  ctx.restore();
  const frame = ctx.createLinearGradient(57, 203, 343, 420);
  frame.addColorStop(0, tone(BRASS_L));
  frame.addColorStop(0.5, tone(BRASS));
  frame.addColorStop(1, tone(BRASS_D));
  ctx.fillStyle = frame;
  ctx.fill(back(0, 640));
  ctx.fillStyle = tone('#7C2F45');
  ctx.fill(back(8, 640));
  const inner = back(17, 640);
  const plush = ctx.createRadialGradient(150, 270, 20, 200, 340, 260);
  plush.addColorStop(0, tone('#D87F92'));
  plush.addColorStop(0.55, velvet);
  plush.addColorStop(1, tone('#873A50'));
  ctx.fillStyle = plush;
  ctx.fill(inner);
  // quilted: folds from button to button
  ctx.save();
  ctx.clip(inner);
  const [dx, dy] = [48, 46];
  const row = (j: number) => 262 + j * dy;
  const col = (i: number, j: number) => 200 + (i + (j % 2 ? 0.5 : 0)) * dx;
  ctx.lineCap = 'round';
  for (const [shift, color, width] of [[0, rgba(tone('#4E1628'), 0.55), 5], [-3.2, rgba(tone('#FFC2CF'), 0.3), 2.4]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let j = -1; j < 9; j++)
      for (let i = -4; i <= 4; i++) {
        const [x, y] = [col(i, j + 2), row(j)];
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(x + shift, y + shift);
          ctx.quadraticCurveTo(x + (side * dx) / 4 + shift, y + dy / 2 + 4 + shift, x + (side * dx) / 2 + shift, y + dy + shift);
          ctx.stroke();
        }
      }
  }
  for (let j = 0; j < 9; j++)
    for (let i = -4; i <= 4; i++) {
      dot(ctx, col(i, j), row(j), 5, tone('#6D2439'));
      dot(ctx, col(i, j) - 1.2, row(j) - 1.4, 2.2, tone('#E79AAB'));
    }
  ctx.restore();
  // brass nails: a dotted line with round ends
  ctx.strokeStyle = tone('#FFE08A');
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.setLineDash([0.1, 12]);
  ctx.stroke(back(12.5, 640));
  ctx.setLineDash([]);
  if (empty) {
    // the seat
    const seat = ctx.createLinearGradient(0, 398, 0, 470);
    seat.addColorStop(0, tone('#DD8799'));
    seat.addColorStop(1, tone('#92405A'));
    shape(ctx, seat, () => {
      ctx.moveTo(78, 470);
      ctx.bezierCurveTo(70, 418, 96, 402, 130, 400);
      ctx.lineTo(270, 400);
      ctx.bezierCurveTo(304, 402, 330, 418, 322, 470);
    });
    ctx.fillStyle = tone('#7C2F45');
    ctx.fillRect(60, 468, 280, 180);
    ctx.fillStyle = frame;
    ctx.fillRect(60, 520, 280, 12);
    for (const side of [-1, 1]) {
      const x = (d: number) => 200 + side * d;
      shape(ctx, frame, () => {
        ctx.moveTo(x(106), 640);
        ctx.lineTo(x(104), 404);
        ctx.bezierCurveTo(x(102), 352, x(172), 352, x(172), 404);
        ctx.lineTo(x(166), 640);
      });
      shape(ctx, side < 0 ? tone('#CB6C81') : tone('#A54A61'), () => {
        ctx.moveTo(x(114), 640);
        ctx.lineTo(x(112), 406);
        ctx.bezierCurveTo(x(110), 363, x(164), 363, x(164), 406);
        ctx.lineTo(x(158), 640);
      });
      dot(ctx, x(138), 402, 15, tone('#8A3A50'), 17);
      dot(ctx, x(138), 402, 4.5, tone('#FFE08A'));
    }
  }
  ctx.restore();
}
