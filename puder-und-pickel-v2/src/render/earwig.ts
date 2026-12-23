// The guest in the ear: an earwig with feelers, six legs and pincers.

import { ellipse, lerp, type Pt } from './geom';
import { mix } from '../game/color';

const LEG = '#C48A3A';
const SHELL = '#5A2410';

/** Two thin feelers that grope around, from the head at (0, 0) looking to the right. */
function feelers(ctx: CanvasRenderingContext2D, w: number, t: number): void {
  ctx.strokeStyle = '#7A4318';
  ctx.lineCap = 'round';
  ctx.lineWidth = w * 0.09;
  for (const side of [-1, 1]) {
    const swing = Math.sin(t * 7 + side) * 0.35;
    ctx.beginPath();
    ctx.moveTo(w * 0.25, side * w * 0.16);
    ctx.quadraticCurveTo(w * 1.1, side * w * (0.55 + swing), w * 1.75, side * w * (0.42 + swing * 1.8));
    ctx.stroke();
  }
}

function head(ctx: CanvasRenderingContext2D, w: number): void {
  ctx.fillStyle = '#3A1408';
  ctx.fill(ellipse(w * 0.04, w * 0.05, w * 0.42, w * 0.4));
  ctx.fillStyle = '#8A3A18';
  ctx.fill(ellipse(0, 0, w * 0.38, w * 0.36));
  ctx.fillStyle = '#120503';
  for (const side of [-1, 1]) ctx.fill(ellipse(w * 0.14, side * w * 0.24, w * 0.1, w * 0.08));
  ctx.fillStyle = 'rgba(255,235,200,0.8)';
  ctx.fill(ellipse(w * 0.02, -w * 0.12, w * 0.12, w * 0.05));
}

/** `pts` lead from the head to the tail. w: how thick it is, run: 0 stands still .. 1 runs */
export function drawEarwig(ctx: CanvasRenderingContext2D, pts: Pt[], w: number, t: number, run = 1): void {
  const n = pts.length - 1;
  const place = (s: number, draw: () => void) => {
    const f = s * n;
    const i = Math.min(n - 1, Math.floor(f));
    const [a, b] = [pts[i], pts[i + 1]];
    ctx.save();
    ctx.translate(lerp(a[0], b[0], f - i), lerp(a[1], b[1], f - i));
    // x points to the head
    ctx.rotate(Math.atan2(a[1] - b[1], a[0] - b[0]));
    draw();
    ctx.restore();
  };
  ctx.lineJoin = 'round';
  // legs: always two thirds of them on the ground
  [0.16, 0.25, 0.35].forEach((s, k) =>
    place(s, () => {
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const step = Math.sin(t * 26 + k * 2.1 + (side > 0 ? Math.PI : 0)) * 0.42 * run;
        const lean = (1 - k) * 0.55 + step;
        ctx.strokeStyle = '#6E4212';
        ctx.lineWidth = w * 0.17;
        const leg = () => {
          ctx.beginPath();
          ctx.moveTo(0, side * w * 0.3);
          ctx.lineTo(w * lean * 0.8, side * w * 0.95);
          ctx.lineTo(w * (lean * 1.5 - 0.1), side * w * 1.45);
          ctx.stroke();
        };
        leg();
        ctx.strokeStyle = LEG;
        ctx.lineWidth = w * 0.1;
        leg();
      }
    }),
  );
  // pincers at the end: they snap
  place(0.985, () => {
    const snap = 0.5 + 0.5 * Math.sin(t * 9);
    for (const [color, width] of [['#2A0E05', 0.24], ['#9A4A1C', 0.15]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w * width;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const side of [-1, 1]) {
        ctx.moveTo(w * 0.1, side * w * 0.16);
        ctx.bezierCurveTo(-w * 0.5, side * w * (0.5 + snap * 0.25), -w * 1, side * w * (0.42 + snap * 0.2), -w * 1.2, side * w * (0.06 + snap * 0.18));
      }
      ctx.stroke();
    }
  });
  // the long back end: shiny rings, the front ones lie on top
  for (let k = 8; k >= 0; k--)
    place(0.4 + (k / 8) * 0.56, () => {
      const wide = w * (0.36 + 0.13 * Math.sin((k / 8) * Math.PI));
      ctx.fillStyle = '#260C04';
      ctx.fill(ellipse(0, 0, w * 0.34, wide + w * 0.03));
      ctx.fillStyle = mix(SHELL, '#8C4320', k % 2 ? 0.35 : 0.1);
      ctx.fill(ellipse(w * 0.05, 0, w * 0.28, wide));
      ctx.fillStyle = 'rgba(255,220,170,0.42)';
      ctx.fill(ellipse(w * 0.06, -wide * 0.42, w * 0.15, w * 0.06));
    });
  place(0.27, () => {
    // short wings
    ctx.fillStyle = '#4A2410';
    ctx.fill(ellipse(0, 0, w * 0.62, w * 0.44));
    ctx.fillStyle = '#A8682E';
    for (const side of [-1, 1]) ctx.fill(ellipse(0, side * w * 0.19, w * 0.56, w * 0.19));
    ctx.fillStyle = 'rgba(255,232,190,0.6)';
    ctx.fill(ellipse(w * 0.05, -w * 0.26, w * 0.3, w * 0.05));
  });
  place(0.13, () => {
    ctx.fillStyle = '#3A1408';
    ctx.fill(ellipse(0, 0, w * 0.32, w * 0.36));
    ctx.fillStyle = '#7A3216';
    ctx.fill(ellipse(0, -w * 0.02, w * 0.26, w * 0.3));
  });
  place(0.02, () => {
    feelers(ctx, w, t);
    head(ctx, w);
  });
}

/** It looks out of the hole at (0, 0) to the left: only feelers, head and two legs. out: 0 .. 1 */
export function drawPeek(ctx: CanvasRenderingContext2D, w: number, t: number, out: number): void {
  ctx.save();
  ctx.rotate(Math.PI - 0.25);
  ctx.translate(-w * 1.5 * (1 - out), 0);
  ctx.strokeStyle = LEG;
  ctx.lineCap = 'round';
  ctx.lineWidth = w * 0.13;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.35, side * w * 0.3);
    ctx.lineTo(w * 0.1, side * w * (0.75 + 0.1 * Math.sin(t * 11 + side)));
    ctx.lineTo(w * 0.42, side * w * 0.95);
    ctx.stroke();
  }
  ctx.fillStyle = '#7A3216';
  ctx.fill(ellipse(-w * 0.5, 0, w * 0.42, w * 0.36));
  feelers(ctx, w, t);
  head(ctx, w);
  ctx.restore();
}
