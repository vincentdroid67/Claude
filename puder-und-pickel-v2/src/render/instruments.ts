// What you hold in your hand at the mouth, in the throat, at the ear, at the back, at the foot and at other places. The tip is where the finger is, the handle points down to the hand.

import { ellipse, type Pt } from './geom';
import type { Step } from './dental';
import type { EarStep } from './ear';
import type { ThroatStep } from './throat';
import type { FeetStep } from './foot';
import type { CoverTool } from './covers/cover';
import { waxColor } from './wax';
import { CASTLE_TOOLS, drawCastleTool, type CastleTool } from './castle-tools';
import { drawPliers } from './toe-art';
import { mix } from '../game/color';

/** at the back only the needle is one of them */
type Instrument = Step | EarStep | ThroatStep | FeetStep | 'nadel' | Exclude<CoverTool, 'finger'>;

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

const ofTheCastle = (tool: Instrument): tool is CastleTool => CASTLE_TOOLS.some((t) => t === tool);

/** s: css pixels per face unit, t: seconds, for what moves by itself. dirty: 0 .. 1, how much is on it or in it. color: of the nail polish */
export function drawInstrument(ctx: CanvasRenderingContext2D, tool: Instrument, x: number, y: number, s: number, t: number, dirty = 0, color = '#B3123B'): void {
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
  const amount = Math.round(dirty * 20) / 20;
  const key = `${tool} ${scale} ${amount} ${color}`;
  if (ready?.key !== key) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(BOX.w * scale);
    canvas.height = Math.ceil(BOX.h * scale);
    const c = canvas.getContext('2d')!;
    c.scale(scale, scale);
    c.translate(-BOX.x, -BOX.y);
    paint(c, tool, amount, color);
    ready = { key, canvas };
  }
  const shake = tool === 'buerste' || tool === 'nadel' || tool === 'sauger' ? Math.sin(t * 46) * 0.35 * s : 0;
  ctx.drawImage(ready.canvas, x + BOX.x * s + shake, y + BOX.y * s, BOX.w * s, BOX.h * s);
}

/** The tip is at (0, 0). */
function paint(ctx: CanvasRenderingContext2D, tool: Instrument, dirty: number, color: string): void {
  ctx.rotate(-0.62);
  ctx.shadowColor = 'rgba(30,10,20,0.4)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 3;
  ctx.lineJoin = 'round';
  if (ofTheCastle(tool)) return drawCastleTool(ctx, tool, dirty);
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
    case 'zange': {
      // two arms of steel, one red ring
      for (const side of [1, -1]) shape([[0, 0], [side * 0.7, 0.4], [side * 2.7, 13], [side * 3.4, 30], [side * 2.4, 52], [0, 56], [side * 0.5, 40], [side * 1.3, 26], [side * 0.9, 12]], side > 0 ? '#7C848E' : steelOf(ctx, 3.4));
      ctx.shadowColor = 'transparent';
      round(-3.1, 42, 6.2, 3, 1.2, '#B3123B');
      round(-2.4, 51, 4.8, 6.5, 2.2, '#6C757F');
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill(ellipse(-2.2, 24, 0.4, 8, 0.03));
      break;
    }
    case 'naehnadel': {
      // a sewing needle, and the red thread is still in it
      ctx.strokeStyle = '#B3123B';
      ctx.lineWidth = 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, 39.5);
      ctx.bezierCurveTo(9, 36, 11, 47, 5, 50);
      ctx.bezierCurveTo(-2, 53, 0, 60, 10, 58);
      ctx.stroke();
      shape([[-0.1, 0], [0.1, 0], [0.9, 12], [1.1, 36], [1.5, 39], [1.1, 43], [-1.1, 43], [-1.5, 39], [-1.1, 36], [-0.9, 12]], steelOf(ctx, 1.2));
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#4A2A36';
      ctx.fill(ellipse(0, 39.4, 0.6, 1.9));
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill(ellipse(-0.35, 20, 0.2, 13));
      break;
    }
    case 'kneifzange': {
      ctx.scale(0.62, 0.62);
      drawPliers(ctx, [0, 0], [0, 1], 1);
      break;
    }
    case 'spachtel': {
      shape([[-7.6, 0], [7.6, 0], [6.6, 3.4], [2.2, 15], [-2.2, 15], [-6.6, 3.4]], steelOf(ctx, 7.6));
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(-7.5, 0, 15, 0.7);
      // what is left of the last shell
      for (const [a, b, d] of [[-4, 2.6, 1.3], [-1, 1.8, 0.9], [3.4, 2.4, 1.1]]) {
        ctx.fillStyle = '#A79C8C';
        ctx.fill(ellipse(a, b, d, d * 0.7));
        ctx.fillStyle = '#EDE6DA';
        ctx.fill(ellipse(a - 0.2, b - 0.2, d * 0.7, d * 0.45));
      }
      ctx.shadowColor = 'rgba(30,10,20,0.4)';
      round(-1.5, 14, 3, 8, 0.8, steelOf(ctx, 1.5));
      const red = ctx.createLinearGradient(-3.6, 0, 3.6, 0);
      red.addColorStop(0, '#E2486E');
      red.addColorStop(0.5, '#B3123B');
      red.addColorStop(1, '#7C0A28');
      round(-3.4, 21, 6.8, 38, 3, red);
      ctx.shadowColor = 'transparent';
      round(-2.2, 25, 1.4, 26, 0.7, 'rgba(255,255,255,0.35)');
      break;
    }
    case 'gel': {
      // a leaf of aloe, cut open: the gel is inside
      const leaf = ctx.createLinearGradient(-7, 0, 7, 0);
      leaf.addColorStop(0, '#8CC46A');
      leaf.addColorStop(0.45, '#4F9A45');
      leaf.addColorStop(1, '#2C6A34');
      ctx.fillStyle = leaf;
      ctx.beginPath();
      ctx.moveTo(-7.2, 0);
      ctx.bezierCurveTo(-7.6, 18, -5, 40, 0.6, 61);
      ctx.bezierCurveTo(5.4, 40, 7.8, 18, 7.2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.shadowColor = 'transparent';
      // little teeth along both edges
      ctx.fillStyle = '#C6E39A';
      for (let v = 6; v < 52; v += 6)
        for (const side of [-1, 1]) {
          const at = side * (7.3 * (1 - (v / 64) ** 2));
          ctx.beginPath();
          ctx.moveTo(at, v);
          ctx.lineTo(at + side * 1.6, v + 1.2);
          ctx.lineTo(at - side * 0.2, v + 2.4);
          ctx.fill();
        }
      ctx.fillStyle = 'rgba(224,244,190,0.55)';
      ctx.fill(ellipse(-3.2, 20, 0.9, 13, -0.05));
      ctx.fillStyle = '#2F6E36';
      ctx.fill(ellipse(0, 0.4, 7.4, 4.4));
      const wet = ctx.createRadialGradient(-2, -1.4, 0.5, 0, 0, 7);
      wet.addColorStop(0, '#F4FFF6');
      wet.addColorStop(0.55, '#B9EBCF');
      wet.addColorStop(1, '#7FCFAE');
      ctx.fillStyle = wet;
      ctx.fill(ellipse(0, 0, 6.6, 3.7));
      ctx.fill(ellipse(-3.4, 3.4, 1.5, 3.2, 0.12));
      ctx.fill(ellipse(-3.6, 7.4, 1.1, 1.4));
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.fill(ellipse(-2.6, -1.1, 1.9, 0.8, -0.2));
      ctx.fill(ellipse(-3.9, 6.9, 0.3, 0.5));
      break;
    }
    case 'essig': {
      // the nozzle is a little away: you must see what you hit
      const mist = ctx.createLinearGradient(0, 0, 0, 11);
      mist.addColorStop(0, 'rgba(255,255,236,0)');
      mist.addColorStop(0.5, 'rgba(255,255,236,0.5)');
      mist.addColorStop(1, 'rgba(255,255,236,0.75)');
      ctx.shadowColor = 'transparent';
      shape([[-6.4, 0], [6.4, 0], [0.9, 11], [-0.9, 11]], mist);
      ctx.shadowColor = 'rgba(30,10,20,0.4)';
      shape([[6.2, 13.5], [8.6, 14], [8.2, 25], [5.8, 24]], '#7C0A28');
      round(-2.4, 10.6, 8.8, 7.4, 2, '#B3123B');
      round(-1.4, 17, 5.6, 7, 1, '#EFE7DC');
      const glass = ctx.createLinearGradient(-8, 0, 10, 0);
      glass.addColorStop(0, 'rgba(250,246,214,0.95)');
      glass.addColorStop(0.5, 'rgba(232,218,146,0.95)');
      glass.addColorStop(1, 'rgba(184,160,84,0.95)');
      ctx.fillStyle = glass;
      ctx.beginPath();
      ctx.roundRect(-7.6, 23, 18, 36, [6, 6, 3, 3]);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      round(-7.6, 33, 18, 14, 0, '#FFFDF4');
      ctx.fillStyle = '#5E9A3C';
      for (const [a, b, turn] of [[-1, 40, -0.6], [3.4, 40, 0.6]]) ctx.fill(ellipse(a, b, 3.4, 1.7, turn));
      ctx.fillStyle = '#C8323C';
      ctx.fill(ellipse(1.2, 42, 2.4, 2.2));
      round(-5.8, 26, 1.6, 30, 0.8, 'rgba(255,255,255,0.75)');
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
    case 'schaber': {
      // a band of steel, bent like a bridge, on a red handle
      ctx.lineCap = 'round';
      for (const [color, w, dy] of [['#6C757F', 2.3, 0.5], ['#EEF1F4', 1.3, 0]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(-1.2, 15 + dy);
        ctx.bezierCurveTo(-2, 9 + dy, -7.5, 9 + dy, -7, 2.5 + dy);
        ctx.quadraticCurveTo(0, -3 + dy, 7, 2.5 + dy);
        ctx.bezierCurveTo(7.5, 9 + dy, 2, 9 + dy, 1.2, 15 + dy);
        ctx.stroke();
        ctx.shadowColor = 'transparent';
      }
      ctx.shadowColor = 'rgba(30,10,20,0.4)';
      const grip = ctx.createLinearGradient(-3, 0, 3, 0);
      grip.addColorStop(0, '#F0708F');
      grip.addColorStop(0.5, '#B3123B');
      grip.addColorStop(1, '#6E0820');
      round(-2.6, 14, 5.2, 46, 2.6, grip);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(80,4,24,0.5)';
      for (let v = 30; v < 42; v += 3) ctx.fillRect(-2.2, v, 4.4, 1);
      break;
    }
    case 'raspel': {
      // a small grater on a red handle
      const red = ctx.createLinearGradient(-4, 0, 4, 0);
      red.addColorStop(0, '#E2486E');
      red.addColorStop(0.5, '#B3123B');
      red.addColorStop(1, '#7C0A28');
      round(-3.6, 9, 7.2, 50, 3.4, red);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fill(ellipse(-1.7, 34, 0.7, 14));
      ctx.shadowColor = 'rgba(30,10,20,0.4)';
      round(-7.6, -12.5, 15.2, 26, 6.6, red);
      ctx.shadowColor = 'transparent';
      const plate = ctx.createLinearGradient(-6, -10, 6, 10);
      plate.addColorStop(0, '#F6F8FA');
      plate.addColorStop(0.5, '#B9C1CA');
      plate.addColorStop(1, '#7E8791');
      round(-6, -10.9, 12, 22.8, 5.2, plate);
      for (let v = -8.4; v < 10; v += 2.7)
        for (let u = -3.6; u < 4; u += 2.4) {
          const px0 = u + (Math.round(v / 2.7) % 2 ? 0.6 : -0.6);
          ctx.fillStyle = '#4C545E';
          ctx.fill(ellipse(px0, v, 0.85, 0.62));
          ctx.fillStyle = '#FFFFFF';
          ctx.fill(ellipse(px0, v + 0.62, 0.85, 0.26));
        }
      break;
    }
    case 'spatel': {
      // a stick like the one in an ice cream
      const wood = ctx.createLinearGradient(-2.6, 0, 2.6, 0);
      wood.addColorStop(0, '#F6DDB2');
      wood.addColorStop(0.55, '#E2BB83');
      wood.addColorStop(1, '#AE8047');
      round(-2.6, -2.4, 5.2, 60, 2.6, wood);
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(140,96,44,0.35)';
      ctx.lineWidth = 0.3;
      for (const u of [-1.2, 0.3, 1.5]) {
        ctx.beginPath();
        ctx.moveTo(u, 1);
        ctx.quadraticCurveTo(u + 0.5, 28, u - 0.2, 55);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(227,201,94,0.9)';
      ctx.fill(ellipse(0, -0.6, 2.2, 1.6));
      break;
    }
    case 'lack': {
      // the brush out of the little bottle
      shape([[-1.2, 9], [1.2, 9], [1, 20], [-1, 20]], steelOf(ctx, 1.2));
      const cap = ctx.createLinearGradient(-4, 0, 4, 0);
      cap.addColorStop(0, '#6A5A66');
      cap.addColorStop(0.35, '#3A2A34');
      cap.addColorStop(1, '#150C12');
      round(-3.9, 18, 7.8, 40, 2.4, cap);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fill(ellipse(-2, 36, 0.7, 13));
      ctx.fillStyle = '#E2B85A';
      ctx.fillRect(-3.9, 21, 7.8, 1.6);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-1.5, 9.4);
      ctx.bezierCurveTo(-3.4, 4, -2.6, 0.6, 0, -0.6);
      ctx.bezierCurveTo(2.6, 0.6, 3.4, 4, 1.5, 9.4);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fill(ellipse(-1, 3.6, 0.5, 2.2, 0.1));
      break;
    }
    case 'nadel': {
      // a tattoo machine: a needle in a steel tube, a grip, two copper coils and the cable
      ctx.strokeStyle = '#3A2A34';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(4, 46);
      ctx.bezierCurveTo(15, 48, 11, 60, 21, 62);
      ctx.stroke();
      shape([[-0.35, 0], [0.35, 0], [1.5, 7], [1.7, 14], [-1.7, 14], [-1.5, 7]], steelOf(ctx, 1.6));
      const grip = ctx.createLinearGradient(-4.4, 0, 4.4, 0);
      grip.addColorStop(0, '#6A5A66');
      grip.addColorStop(0.4, '#3A2A34');
      grip.addColorStop(1, '#150C12');
      round(-4.4, 12.5, 8.8, 17, 3, grip);
      const frame = ctx.createLinearGradient(-6, 0, 9, 0);
      frame.addColorStop(0, '#E2486E');
      frame.addColorStop(0.5, '#B3123B');
      frame.addColorStop(1, '#7C0A28');
      round(-6, 29, 15, 24, 3.4, frame);
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      for (let v = 15.5; v < 28; v += 3) ctx.fillRect(-4.4, v, 8.8, 0.9);
      for (const u of [-3.6, 2.4]) {
        const coil = ctx.createLinearGradient(u, 0, u + 4.6, 0);
        coil.addColorStop(0, '#F0B27A');
        coil.addColorStop(0.5, '#C8743A');
        coil.addColorStop(1, '#7E4218');
        round(u, 32.5, 4.6, 14.5, 1, coil);
        ctx.fillStyle = 'rgba(80,36,10,0.55)';
        for (let v = 34; v < 46.4; v += 1.5) ctx.fillRect(u, v, 4.6, 0.45);
      }
      ctx.fillStyle = '#D9DFE5';
      ctx.fillRect(-4.6, 30.2, 12.2, 1.6);
      ctx.fillStyle = '#E2B85A';
      ctx.fill(ellipse(1.4, 50, 1.5, 1.5));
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

/** The corkscrew stands in the corn: you look at its handle from above. Around (0, 0), in units of the foot. come: 0 .. 1 while it arrives */
export function drawCorkscrew(ctx: CanvasRenderingContext2D, turn: number, come: number): void {
  if (come <= 0) return;
  ctx.save();
  ctx.globalAlpha *= come;
  ctx.rotate(turn);
  ctx.scale(2 - come, 2 - come);
  ctx.save();
  ctx.translate(3, 5);
  ctx.fillStyle = 'rgba(40,14,10,0.35)';
  ctx.beginPath();
  ctx.roundRect(-37, -6.5, 74, 13, 6.5);
  ctx.fill();
  ctx.restore();
  const red = ctx.createLinearGradient(0, -7, 0, 7);
  red.addColorStop(0, '#E8587C');
  red.addColorStop(0.42, '#B3123B');
  red.addColorStop(1, '#6E0823');
  ctx.fillStyle = red;
  ctx.beginPath();
  ctx.roundRect(-37, -6.5, 74, 13, 6.5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (const x of [-22, 22]) ctx.fill(ellipse(x, -3, 9.5, 1.1));
  for (const x of [-29, 26]) {
    ctx.fillStyle = '#E2B85A';
    ctx.fillRect(x, -6.5, 3, 13);
  }
  // the screw goes down here
  ctx.fillStyle = '#8C6420';
  ctx.fill(ellipse(0, 0, 9, 9));
  ctx.fillStyle = '#E2B85A';
  ctx.fill(ellipse(0, 0, 7.6, 7.6));
  ctx.fillStyle = '#FFE7A8';
  ctx.fill(ellipse(-2, -2.4, 3, 1.8, -0.7));
  ctx.strokeStyle = '#8C6420';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-3.6, 0);
  ctx.lineTo(3.6, 0);
  ctx.stroke();
  ctx.restore();
}
