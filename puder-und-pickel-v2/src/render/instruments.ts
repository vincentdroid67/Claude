// What you hold in your hand at the mouth and at the ear. The tip is where the finger is, the handle points down to the hand.

import { ellipse, type Pt } from './geom';
import type { Step } from './dental';
import type { EarStep } from './ear';
import { waxColor } from './wax';
import { mix } from '../game/color';

const steelOf = (ctx: CanvasRenderingContext2D, w: number) => {
  const g = ctx.createLinearGradient(-w, 0, w, 0);
  g.addColorStop(0, '#F6F8FA');
  g.addColorStop(0.45, '#BCC4CC');
  g.addColorStop(1, '#6C757F');
  return g;
};

/** room for every instrument, measured from its tip in face units */
const BOX = { x: -17, y: -17, w: 60, h: 78 };
/** the one in your hand is painted once, with its soft shadow */
let ready: { key: string; canvas: HTMLCanvasElement } | null = null;

/** s: css pixels per face unit, t: seconds, for what moves by itself. dirty: 0 .. 1, only for the cotton swab */
export function drawInstrument(ctx: CanvasRenderingContext2D, tool: Step | EarStep, x: number, y: number, s: number, t: number, dirty = 0): void {
  if (tool === 'wasser') return;
  if (tool === 'licht') {
    // the light lies on the teeth, so you see where it works
    const glow = ctx.createRadialGradient(x, y, 1, x, y, 17 * s);
    glow.addColorStop(0, 'rgba(190,225,255,0.85)');
    glow.addColorStop(0.5, 'rgba(110,175,255,0.55)');
    glow.addColorStop(1, 'rgba(70,130,255,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = glow;
    ctx.fill(ellipse(x, y, 17 * s, 17 * s));
    ctx.restore();
  }
  const scale = s * ctx.getTransform().a;
  const brown = Math.round(dirty * 5) / 5;
  const key = `${tool} ${scale} ${brown}`;
  if (ready?.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(BOX.w * scale);
    canvas.height = Math.ceil(BOX.h * scale);
    const c = canvas.getContext('2d')!;
    c.scale(scale, scale);
    c.translate(-BOX.x, -BOX.y);
    paint(c, tool, brown);
    ready = { key, canvas };
  }
  const shake = tool === 'buerste' ? Math.sin(t * 46) * 0.35 * s : 0;
  ctx.drawImage(ready.canvas, x + BOX.x * s + shake, y + BOX.y * s, BOX.w * s, BOX.h * s);
}

/** The tip is at (0, 0). */
function paint(ctx: CanvasRenderingContext2D, tool: Step | EarStep, dirty: number): void {
  ctx.rotate(-0.62);
  ctx.shadowColor = 'rgba(30,10,20,0.4)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.lineJoin = 'round';
  const shape = (pts: Pt[], fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.closePath();
    ctx.fill();
  };
  const round = (x0: number, y0: number, w: number, h: number, r: number, fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x0, y0, w, h, r);
    ctx.fill();
  };
  switch (tool) {
    case 'stocher': {
      const wood = ctx.createLinearGradient(-1.2, 0, 1.2, 0);
      wood.addColorStop(0, '#F3D8A6');
      wood.addColorStop(0.5, '#DDB377');
      wood.addColorStop(1, '#A8793F');
      shape([[-0.15, 0], [0.15, 0], [1.15, 9], [1.15, 50], [0.8, 52], [-0.8, 52], [-1.15, 50], [-1.15, 9]], wood);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(120,80,36,0.55)';
      ctx.lineWidth = 0.35;
      for (const v of [44, 46, 48]) {
        ctx.beginPath();
        ctx.moveTo(-1.1, v);
        ctx.lineTo(1.1, v);
        ctx.stroke();
      }
      break;
    }
    case 'kratzer': {
      // a sharp hook, a thin neck, a heavy handle
      ctx.lineCap = 'round';
      const neck = (color: string, w: number, dx: number) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(dx, 0);
        ctx.quadraticCurveTo(-5 + dx, 2.4, -3.4 + dx, 8);
        ctx.quadraticCurveTo(-2 + dx, 12, dx, 17);
        ctx.stroke();
      };
      neck('#6C757F', 1.9, 0);
      ctx.shadowColor = 'transparent';
      neck('#D9DFE5', 1.05, -0.25);
      ctx.shadowColor = 'rgba(30,10,20,0.4)';
      shape([[-1, 15.5], [1, 15.5], [2.6, 20], [2.6, 60], [-2.6, 60], [-2.6, 20]], steelOf(ctx, 2.6));
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(60,68,78,0.55)';
      for (let v = 22; v < 36; v += 2) ctx.fillRect(-2.6, v, 5.2, 0.7);
      ctx.fillStyle = '#B3123B';
      ctx.fillRect(-2.6, 38, 5.2, 2.2);
      break;
    }
    case 'buerste': {
      // seen from behind: the bristles look out at the sides
      round(-4.6, -7.4, 9.2, 15.4, 2.2, '#DDEFF4');
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(90,140,165,0.6)';
      ctx.lineWidth = 0.45;
      for (let v = -6; v < 7.6; v += 1.5)
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 3, v);
          ctx.lineTo(side * 4.5, v + 0.1);
          ctx.stroke();
        }
      const red = ctx.createLinearGradient(-3.4, 0, 3.4, 0);
      red.addColorStop(0, '#E2486E');
      red.addColorStop(0.5, '#B3123B');
      red.addColorStop(1, '#7C0A28');
      ctx.shadowColor = 'rgba(30,10,20,0.4)';
      ctx.fillStyle = red;
      ctx.beginPath();
      ctx.roundRect(-3.2, -6.6, 6.4, 13.8, 3);
      ctx.fill();
      shape([[-1.5, 6], [1.5, 6], [1.7, 15], [2.9, 22], [2.9, 62], [-2.9, 62], [-2.9, 22], [-1.7, 15]], red);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fill(ellipse(-1.3, 0, 0.7, 4.6));
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.roundRect(-0.9, 28, 1.8, 14, 0.9);
      ctx.fill();
      break;
    }
    case 'haken': {
      // a tiny steel spoon with a sharp rim, bent at the neck
      ctx.lineCap = 'round';
      for (const [color, w, dx] of [['#6C757F', 2.1, 0], ['#D9DFE5', 1.2, -0.3]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.ellipse(dx, 0, 2.6, 3.8, 0, 0, Math.PI * 2);
        ctx.moveTo(dx, 3.8);
        ctx.bezierCurveTo(1.4 + dx, 9, -1 + dx, 13, dx, 21);
        ctx.stroke();
        ctx.shadowColor = 'transparent';
      }
      ctx.shadowColor = 'rgba(30,10,20,0.4)';
      shape([[-1, 19.5], [1, 19.5], [2.5, 24], [2.5, 60], [-2.5, 60], [-2.5, 24]], steelOf(ctx, 2.5));
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(60,68,78,0.55)';
      for (let v = 26; v < 40; v += 2) ctx.fillRect(-2.5, v, 5, 0.7);
      ctx.fillStyle = '#B8862B';
      ctx.fillRect(-2.5, 42, 5, 2.2);
      break;
    }
    case 'staebchen': {
      const stick = ctx.createLinearGradient(-1.1, 0, 1.1, 0);
      stick.addColorStop(0, '#FFFFFF');
      stick.addColorStop(0.5, '#F7C9D6');
      stick.addColorStop(1, '#D98BA4');
      round(-1.1, 4, 2.2, 52, 1.1, stick);
      const cotton = (color: string, w: number, h: number, dy: number) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.ellipse(0, dy, w, h, 0, 0, Math.PI * 2);
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          const [px0, py0] = [Math.cos(a) * w * 0.93, dy + Math.sin(a) * h * 0.95];
          ctx.moveTo(px0 + 0.8, py0);
          ctx.arc(px0, py0, 0.8, 0, Math.PI * 2);
        }
        ctx.fill();
      };
      cotton(mix('#D9CFC4', waxColor(0.8), dirty), 4.3, 7.4, 0.3);
      ctx.shadowColor = 'transparent';
      cotton(mix('#FFFFFF', waxColor(0.3), dirty), 3.8, 6.9, 0);
      ctx.fillStyle = mix('#FFFFFF', waxColor(0), dirty * 0.7);
      ctx.fill(ellipse(-1.2, -1.6, 1.4, 3.4, 0.1));
      // what stuck to it
      ctx.fillStyle = waxColor(0.9);
      for (let i = 0; i < dirty * 14; i++) ctx.fill(ellipse(Math.sin(i * 2.4) * 3, Math.cos(i * 1.7) * 5.4, 0.5 + (i % 3) * 0.28, 0.45, i));
      ctx.strokeStyle = 'rgba(150,130,115,0.35)';
      ctx.lineWidth = 0.35;
      for (const v of [-3.6, 0, 3.6]) {
        ctx.beginPath();
        ctx.moveTo(-3.4, v + 0.8);
        ctx.quadraticCurveTo(0, v - 0.9, 3.4, v + 0.5);
        ctx.stroke();
      }
      break;
    }
    case 'licht': {
      // a white ring with blue lamps, the teeth stay visible in the middle
      ctx.lineWidth = 3.6;
      ctx.strokeStyle = '#F4F1EC';
      ctx.stroke(ellipse(0, 0, 11.4, 11.4));
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(120,120,135,0.5)';
      ctx.lineWidth = 0.6;
      ctx.stroke(ellipse(0, 0, 13.2, 13.2));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        ctx.fillStyle = '#4C8DFF';
        ctx.fill(ellipse(Math.cos(a) * 11.4, Math.sin(a) * 11.4, 1.1, 1.1));
        ctx.fillStyle = '#D8EBFF';
        ctx.fill(ellipse(Math.cos(a) * 11.4, Math.sin(a) * 11.4, 0.5, 0.5));
      }
      ctx.shadowColor = 'rgba(30,10,20,0.4)';
      const body = ctx.createLinearGradient(-3.4, 0, 3.4, 0);
      body.addColorStop(0, '#FFFFFF');
      body.addColorStop(0.55, '#E9E4DD');
      body.addColorStop(1, '#A9A29B');
      round(-3.4, 12.6, 6.8, 46, 3.2, body);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#B3123B';
      ctx.fill(ellipse(0, 20, 1.5, 1.5));
      break;
    }
  }
}
