// The stone from the bottom of a belly button, and the box in which it looks like a diamond.

import { ellipse, lerp, polygonPath, smoothClosed, smoothOpen, type Pt } from './geom';
import { blob, crease } from './foot-art';
import { drawFly, drawStink } from './foot-dirt';
import { HeldUp } from './leftovers';
import { mix, rgba } from '../game/color';
import { makeRng, pick, range } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

const CORNERS = 11;
/** The light comes from up here. */
const LIGHT = -2.2;

/** Hard, black and shiny, with a hair in it. Around (0, 0). */
export function drawCoal(ctx: Ctx, r: number, seed: number): void {
  const rng = makeRng(seed);
  const edge = Array.from({ length: CORNERS }, (_, i): Pt => {
    const [a, d] = [(i / CORNERS) * Math.PI * 2 + range(rng, -0.14, 0.14), r * range(rng, 0.86, 1.06)];
    return [Math.cos(a) * d, Math.sin(a) * d * 0.9];
  });
  const top = edge.map(([x, y]): Pt => [x * range(rng, 0.46, 0.6) - r * 0.05, y * range(rng, 0.44, 0.56) - r * 0.13]);
  crease(ctx, [[-r * 0.7, r * 0.5], [-r * 1.15, r * 0.3], [-r * 1.3, -r * 0.2], [-r * 1.05, -r * 0.5]], Math.max(0.5, r * 0.05), '#1B0D08', 0.9);
  ctx.save();
  ctx.translate(r * 0.05, r * 0.09);
  ctx.fillStyle = '#030203';
  ctx.fill(polygonPath(edge));
  ctx.restore();
  ctx.fillStyle = '#17100F';
  ctx.fill(polygonPath(edge));
  // every side of it catches another bit of light
  for (let i = 0; i < CORNERS; i++) {
    const j = (i + 1) % CORNERS;
    const turn = Math.cos(((i + 0.5) / CORNERS) * Math.PI * 2 - LIGHT);
    ctx.fillStyle = mix('#0A0708', '#7C6A70', Math.max(0, turn) ** 1.5 * range(rng, 0.6, 1));
    ctx.fill(polygonPath([edge[i], edge[j], top[j], top[i]]));
  }
  const g = ctx.createLinearGradient(-r * 0.4, -r * 0.6, r * 0.4, r * 0.3);
  g.addColorStop(0, '#A08D95');
  g.addColorStop(0.5, '#3B2E33');
  g.addColorStop(1, '#150E11');
  ctx.fillStyle = g;
  ctx.fill(polygonPath(top));
  // dirt in the cracks
  for (let i = 0; i < 12; i++) {
    const [a, d] = [rng() * 6.28, r * range(rng, 0.5, 0.95)];
    ctx.fillStyle = rgba(pick(rng, ['#8A5A24', '#B98A3E', '#5A3212']), 0.8);
    ctx.fill(ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.86, r * range(rng, 0.04, 0.12), r * range(rng, 0.03, 0.06), a));
  }
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill(ellipse(-r * 0.3, -r * 0.42, r * 0.17, r * 0.06, -0.5));
  ctx.fill(ellipse(-r * 0.62, -r * 0.2, r * 0.05, r * 0.11, 0.5));
}

const [VELVET, DEEP, GOLD] = ['#7E0F2C', '#3E0414', '#D9A93E'];

/** It is open. Somebody is about to ask something. */
export class RingBox extends HeldUp {
  protected override tall = 88;

  constructor(
    private seed: number,
    calm: boolean,
  ) {
    super(calm);
  }

  protected paint(ctx: Ctx): void {
    const t = this.calm ? 0 : this.t;
    paintLid(ctx);
    ctx.shadowColor = 'transparent';
    paintCushion(ctx);
    paintRing(ctx);
    ctx.save();
    ctx.translate(0, -7);
    drawCoal(ctx, 12.5, this.seed);
    ctx.restore();
    for (const [x, k] of [[-13, 0], [13, 3]]) drawStink(ctx, x, -16, 24, t + k, 0.7);
    paintFront(ctx);
    // it shines like a real one
    for (const [x, y, k] of [[-9, -14, 0], [9, -3, 1.3], [3, -18, 2.4]]) twinkle(ctx, x, y, this.calm ? 3.4 : 4.6 * Math.max(0, Math.sin(this.t * 3 + k)));
    ctx.save();
    ctx.translate(27, -30 + Math.sin(t * 5) * 1.2);
    ctx.rotate(0.6);
    drawFly(ctx, t);
    ctx.restore();
  }
}

/** The lid stands open behind everything. Inside it is satin. */
function paintLid(ctx: Ctx): void {
  ctx.fillStyle = VELVET;
  ctx.fill(smoothClosed([[-35, 6], [-34, -34], [-26, -42], [0, -43], [26, -42], [34, -34], [35, 6]], 0.5));
  ctx.shadowColor = 'transparent';
  const satin = smoothClosed([[-30, 6], [-29.5, -31], [-23, -37], [0, -38], [23, -37], [29.5, -31], [30, 6]], 0.5);
  const g = ctx.createLinearGradient(0, -38, 0, 6);
  g.addColorStop(0, '#FFF7E6');
  g.addColorStop(1, '#D9C4A0');
  ctx.fillStyle = g;
  ctx.fill(satin);
  ctx.save();
  ctx.clip(satin);
  for (let i = -3; i <= 3; i++) crease(ctx, [[i * 9, -40], [i * 8 + 1, -18], [i * 7, 8]], 1.6, '#A98E62', 0.35);
  ctx.restore();
}

function paintCushion(ctx: Ctx): void {
  ctx.fillStyle = DEEP;
  ctx.fill(polygonPath([[-35, 5], [35, 5], [38, 20], [-38, 20]]));
  const g = ctx.createLinearGradient(0, 5, 0, 20);
  g.addColorStop(0, '#FFFDF6');
  g.addColorStop(1, '#D6C09A');
  ctx.fillStyle = g;
  ctx.fill(smoothClosed([[-32, 8], [0, 5], [32, 8], [35, 19], [0, 22], [-35, 19]], 0.7));
  // dirt has run down onto it
  blob(ctx, 0, 14, 17, 6, '#7A4A18', 0.6);
  ctx.fillStyle = '#5A4426';
  ctx.fill(ellipse(0, 12.5, 12, 1.9));
}

function paintRing(ctx: Ctx): void {
  const ring = new Path2D();
  ring.ellipse(0, 5, 9.5, 9.5, 0, Math.PI * 0.82, Math.PI * 2.18);
  for (const [color, w] of [['#7A5510', 4.4], [GOLD, 3.2], ['#FFF0B8', 0.9]] as const) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke(ring);
  }
  // claws hold the stone
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'round';
  for (const x of [-7, 0, 7]) ctx.stroke(smoothOpen([[x * 0.4, -2], [x * 0.9, 1], [x * 1.25, -3]]));
}

function paintFront(ctx: Ctx): void {
  const front = smoothClosed([[-38, 19], [0, 21], [38, 19], [37, 38], [30, 42], [0, 43], [-30, 42], [-37, 38]], 0.5);
  const g = ctx.createLinearGradient(0, 19, 0, 43);
  g.addColorStop(0, '#A51A3E');
  g.addColorStop(1, DEEP);
  ctx.fillStyle = g;
  ctx.fill(front);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.stroke(smoothOpen([[-37.5, 20], [0, 22], [37.5, 20]]));
  ctx.fillStyle = GOLD;
  ctx.fill(ellipse(0, 25.5, 3.6, 2.6));
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill(ellipse(-20, 29, 11, 3.4, 0.05));
}

function twinkle(ctx: Ctx, x: number, y: number, r: number): void {
  if (r < 0.3) return;
  ctx.fillStyle = 'rgba(255,255,255,0.96)';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const [a, d] = [(i / 8) * Math.PI * 2, i % 2 ? r * 0.18 : r];
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.fill();
}

/** How big the stone is while it comes. It fills the hole, and there is more of it than you think. */
export const coalSize = (out: number): number => lerp(30, 41, out);
