// A bag of popcorn. It comes from a throat.

import { ellipse, smoothClosed, type Pt } from './geom';
import { blob } from './foot-art';
import { drawFly, drawStink } from './foot-dirt';
import { HeldUp } from './leftovers';
import { drawStone } from './stone-art';
import { darken } from '../game/color';

type Ctx = CanvasRenderingContext2D;

const STRIPES = 7;
const [RED, WHITE] = ['#C2123F', '#FFF8EE'];
/** half as wide as the bag is there */
const wide = (y: number): number => 27 - ((y + 6) / 48) * 6;
/** They lie on a heap, the last ones on top of the sauce. */
const HEAP: Pt[] = [[-16, -11], [1, -13], [17, -11], [-7, -21], [9, -20]];

export class PopcornBag extends HeldUp {
  protected override tall = 86;

  constructor(
    /** those she did not swallow */
    readonly stones: readonly { r: number; seed: number }[],
    calm: boolean,
  ) {
    super(calm);
  }

  protected paint(ctx: Ctx): void {
    ctx.translate(0, -5);
    const path = new Path2D();
    path.moveTo(-wide(-6), -6);
    path.lineTo(-wide(42), 42);
    path.quadraticCurveTo(0, 46, wide(42), 42);
    path.lineTo(wide(-6), -6);
    path.closePath();
    ctx.fillStyle = darken(RED, 0.5);
    ctx.fill(path);
    ctx.shadowColor = 'transparent';
    const t = this.calm ? 0 : this.t;
    for (const [x, k] of [[-20, 0], [0, 2], [19, 4]]) drawStink(ctx, x, -22, 26, t + k, 0.55);
    ctx.fillStyle = '#4A1020';
    ctx.fill(ellipse(0, -6, 27, 4));
    const lay = (from: number, to: number) =>
      this.stones.slice(from, to).forEach((s, i) => {
        ctx.save();
        ctx.translate(...HEAP[from + i]);
        ctx.rotate(s.seed % 6);
        drawStone(ctx, 7.6 + s.r * 0.22, s.seed);
        ctx.restore();
      });
    lay(0, 3);
    this.paintFront(ctx, path);
    paintSauce(ctx, 12);
    lay(3, HEAP.length);
    ctx.save();
    ctx.translate(21, -29 + (this.calm ? 0 : Math.sin(t * 5) * 1.5));
    ctx.rotate(0.5);
    drawFly(ctx, t);
    ctx.restore();
  }

  /** Red and white, with teeth at the top. */
  private paintFront(ctx: Ctx, path: Path2D): void {
    for (let i = 0; i < STRIPES; i++) {
      const [a, b] = [(i / STRIPES) * 2 - 1, ((i + 1) / STRIPES) * 2 - 1];
      const [top, low] = [wide(-4), wide(42)];
      ctx.fillStyle = i % 2 ? WHITE : RED;
      ctx.beginPath();
      ctx.moveTo(a * top, -2);
      ctx.lineTo(((a + b) / 2) * top, -8);
      ctx.lineTo(b * top, -2);
      ctx.lineTo(b * low, 42 + (1 - b * b) * 1.9);
      ctx.lineTo(a * low, 42 + (1 - a * a) * 1.9);
      ctx.closePath();
      ctx.fill();
    }
    ctx.save();
    ctx.clip(path);
    blob(ctx, 24, 22, 18, 40, '#5A0820', 0.5);
    blob(ctx, -17, 16, 9, 30, '#FFFFFF', 0.45);
    ctx.restore();
    // her mouth is the trademark
    ctx.fillStyle = '#FFF8EE';
    ctx.fill(ellipse(0, 21, 14, 11.5));
    ctx.strokeStyle = '#B8862B';
    ctx.lineWidth = 1;
    ctx.stroke(ellipse(0, 21, 12.6, 10.1));
    ctx.fillStyle = '#7C0A28';
    ctx.fill(ellipse(0, 18.6, 8.4, 5));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-5, 14.2, 10, 2.2);
    ctx.fillStyle = '#E8707E';
    ctx.fill(ellipse(0, 23, 4.6, 5.4));
    ctx.fillStyle = '#E4D27A';
    ctx.fill(ellipse(-0.4, 23.4, 3, 3.6));
  }
}

/** The best comes from the tongue: it runs over everything and down the bag. high: so far up */
function paintSauce(ctx: Ctx, high: number): void {
  const y = -high;
  const over: Pt[] = [[-27, -5], [-22, y * 0.62], [-12, y], [-3, y * 0.78], [6, y * 1.08], [17, y * 0.84], [25, y * 0.5], [26, 0], [21, 16], [17.5, 15], [16, 0], [11, -1], [8.4, 9], [5.4, 8], [4, -2], [-2, -3], [-4, 3], [-7, 2], [-9, -3], [-13, -1], [-15, 20], [-19, 20], [-20, 0], [-24, 3]];
  const shape = smoothClosed(over, 0.9);
  ctx.save();
  ctx.translate(0.9, 1.6);
  ctx.fillStyle = 'rgba(60,40,8,0.5)';
  ctx.fill(shape);
  ctx.restore();
  ctx.fillStyle = '#D8C565';
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  ctx.translate(-1, -1.5);
  ctx.fillStyle = '#F1E5A4';
  ctx.fill(shape);
  blob(ctx, -14, y * 0.8, 10, 5, '#FFFFFF', 0.7, -0.4);
  blob(ctx, 8, y, 9, 4, '#FFFFFF', 0.6, 0.1);
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (const [x, v] of [[-18, 17], [-6, 0.6], [6.2, 6], [18.4, 13]]) ctx.fill(ellipse(x, v, 0.5, 1.4));
  // curds
  for (const [x, v, r] of [[-20, -4, 2], [-10, y * 0.6, 2.6], [1, y * 0.7, 1.8], [13, y * 0.5, 2.5], [21, -6, 1.9], [4, -6, 2.2], [-4, -7, 1.6]]) {
    ctx.fillStyle = 'rgba(120,96,30,0.35)';
    ctx.fill(ellipse(x + 0.4, v + 0.6, r, r * 0.7));
    ctx.fillStyle = '#FBF4CC';
    ctx.fill(ellipse(x, v, r, r * 0.66));
  }
}
