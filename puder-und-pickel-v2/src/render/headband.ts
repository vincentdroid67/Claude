// Headbands with something on top: for feasts, and for faces you build yourself.
// They sit on the hair. Every ornament is drawn around its own spot on the band, up is -y.

import { circle, ellipse, smoothClosed, type Pt } from './geom';
import { darken, lighten, rgba } from '../game/color';
import { CX, px, type FaceGeo } from './face';
import type { HairStyle } from './hair';
import type { Text } from '../i18n';

export type BandId = 'geweih' | 'muetze' | 'schein' | 'sterne' | 'herzen' | 'krone' | 'katze' | 'hase' | 'blumen' | 'hexe' | 'teufel';

type Ctx = CanvasRenderingContext2D;
/** Goes to a spot on the band (0 = top, degrees to the right) and draws there. */
type Spot = (deg: number, draw: () => void) => void;

interface Band {
  name: Text;
  color: string;
  draw: (ctx: Ctx, spot: Spot) => void;
}

/** How far the hair lifts the band off the skull: at the top, at the sides. */
const SEAT: Record<HairStyle, [number, number]> = {
  dutt: [13, 4],
  zopf: [13, 4],
  bob: [20, 22],
  lang: [19, 20],
  wellen: [19, 18],
  zoepfe: [23, 26],
  afro: [10, 16],
  locken: [26, 14],
  pixie: [17, 10],
  kurz: [26, 0],
  kopftuch: [26, 26],
  glatze: [3, 0],
};

const GOLD = '#EDBE4A';
const RED = '#C9182F';
const both = (draw: (side: -1 | 1) => void): void => {
  draw(-1);
  draw(1);
};

function fill(ctx: Ctx, p: Path2D, color: string): void {
  ctx.fillStyle = color;
  ctx.fill(p);
}

function stroke(ctx: Ctx, p: Path2D, color: string, width: number): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(p);
}

/** A little spring that something wobbles on. */
function spring(ctx: Ctx, len: number): void {
  const p = new Path2D();
  p.moveTo(0, 0);
  for (let i = 1; i <= 7; i++) p.lineTo(i === 7 ? 0 : i % 2 ? 4 : -4, (-i * len) / 7);
  stroke(ctx, p, '#C7CCD8', 2);
}

function starPath(r: number): Path2D {
  const p = new Path2D();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * 0.48 : r;
    p.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  p.closePath();
  return p;
}

function heartPath(r: number): Path2D {
  const p = new Path2D();
  p.moveTo(0, r);
  p.bezierCurveTo(-r * 1.7, -r * 0.1, -r * 0.9, -r * 1.3, 0, -r * 0.4);
  p.bezierCurveTo(r * 0.9, -r * 1.3, r * 1.7, -r * 0.1, 0, r);
  return p;
}

/** Something on a spring at both sides. */
function wobblers(ctx: Ctx, spot: Spot, shape: Path2D, color: string): void {
  both((side) =>
    spot(side * 27, () => {
      spring(ctx, 20);
      ctx.translate(0, -31);
      ctx.rotate(side * 0.12);
      stroke(ctx, shape, darken(color, 0.22), 5);
      fill(ctx, shape, color);
      fill(ctx, ellipse(-4, -4, 3.4, 2.2, -0.6), rgba('#FFFFFF', 0.7));
    }),
  );
}

export const BANDS: Record<BandId, Band> = {
  geweih: {
    name: 'Rentier',
    color: '#6B4127',
    draw(ctx, spot) {
      both((side) => {
        spot(side * 43, () => {
          fill(ctx, ellipse(side * 6, -5, 14, 7.5, side * -0.35), '#8A5A35');
          fill(ctx, ellipse(side * 7, -4.5, 9, 4, side * -0.35), '#E3A39B');
        });
        spot(side * 24, () => {
          const p = new Path2D();
          p.moveTo(0, 2);
          p.bezierCurveTo(side * 1, -14, side * 13, -20, side * 15, -44);
          p.moveTo(side * 5, -15);
          p.quadraticCurveTo(side * -6, -22, side * -6, -34);
          p.moveTo(side * 12, -24);
          p.quadraticCurveTo(side * 24, -25, side * 28, -36);
          stroke(ctx, p, '#7A4B2A', 8);
          ctx.translate(-1.4, -0.8);
          stroke(ctx, p, '#A9743F', 3);
        });
      });
    },
  },
  muetze: {
    name: 'Weihnachten',
    color: RED,
    draw(ctx, spot) {
      spot(-23, () => {
        ctx.scale(-1, 1); // the tip falls outwards
        const p = new Path2D();
        p.moveTo(-20, -6);
        p.bezierCurveTo(-17, -36, 0, -52, 15, -49);
        p.bezierCurveTo(29, -46, 36, -36, 35, -24);
        p.bezierCurveTo(29, -32, 22, -32, 21, -25);
        p.bezierCurveTo(19, -18, 20, -12, 20, -6);
        p.closePath();
        fill(ctx, p, RED);
        ctx.save();
        ctx.clip(p);
        fill(ctx, ellipse(20, -20, 9, 30, 0.3), rgba(darken(RED, 0.35), 0.55));
        ctx.restore();
        fill(ctx, circle(36, -20, 8.5), '#F6EFE6');
        fill(ctx, circle(34, -22.5, 3.4), '#FFFFFF');
        for (let i = 0; i < 6; i++) fill(ctx, circle(-20 + i * 8, -3 - Math.sin((i / 5) * Math.PI) * 2.5, 7.4), i % 2 ? '#FFFFFF' : '#F1E8DE');
      });
    },
  },
  schein: {
    name: 'Engel',
    color: GOLD,
    draw(ctx, spot) {
      spot(0, () => {
        const wire = new Path2D();
        wire.moveTo(-16, 1);
        wire.lineTo(-22, -27);
        wire.moveTo(16, 1);
        wire.lineTo(22, -27);
        stroke(ctx, wire, '#D9CFB8', 1.8);
        const ring = ellipse(0, -31, 40, 9.5);
        ctx.shadowColor = '#FFE27A';
        ctx.shadowBlur = px(12);
        stroke(ctx, ring, GOLD, 6.5);
        ctx.shadowColor = 'transparent';
        ctx.translate(0, -1.2);
        stroke(ctx, ring, '#FFF3BF', 2.2);
      });
    },
  },
  sterne: { name: 'Sterne', color: '#2B2740', draw: (ctx, spot) => wobblers(ctx, spot, starPath(15), '#F6CB4C') },
  herzen: { name: 'Herzen', color: '#F3E9E4', draw: (ctx, spot) => wobblers(ctx, spot, heartPath(12), '#E0294F') },
  krone: {
    name: 'Krone',
    color: GOLD,
    draw(ctx, spot) {
      spot(0, () => {
        const p = new Path2D();
        p.moveTo(-40, 10);
        for (const [x, y] of [[-37, -9], [-27, 0], [-18, -22], [-9, -5], [0, -34], [9, -5], [18, -22], [27, 0], [37, -9], [40, 10]] as Pt[]) p.lineTo(x, y);
        p.quadraticCurveTo(0, -2, -40, 10);
        p.closePath();
        stroke(ctx, p, darken(GOLD, 0.3), 3);
        fill(ctx, p, GOLD);
        for (const [x, y, r] of [[-37, -10, 3], [-18, -24, 3.4], [0, -36, 4.2], [18, -24, 3.4], [37, -10, 3]]) fill(ctx, circle(x, y, r), '#FFF7E8');
        fill(ctx, ellipse(0, -10, 4.6, 6), RED);
        fill(ctx, circle(-18, -7, 3.4), '#3E74C9');
        fill(ctx, circle(18, -7, 3.4), '#3E74C9');
        fill(ctx, circle(-1.4, -12, 1.5), rgba('#FFFFFF', 0.8));
      });
    },
  },
  katze: {
    name: 'Katze',
    color: '#2A2230',
    draw(ctx, spot) {
      both((side) =>
        spot(side * 31, () => {
          const ear = (k: number) => {
            const p = new Path2D();
            p.moveTo(-19 * k, 3);
            p.quadraticCurveTo((side * 3 - 12) * k, -22 * k, side * 5 * k, -38 * k);
            p.quadraticCurveTo((side * 3 + 14) * k, -22 * k, 19 * k, 3);
            p.closePath();
            return p;
          };
          stroke(ctx, ear(1), '#2A2230', 4);
          fill(ctx, ear(1), '#3A3042');
          fill(ctx, ear(0.6), '#E79AB0');
        }),
      );
    },
  },
  hase: {
    name: 'Hase',
    color: '#EDE4DA',
    draw(ctx, spot) {
      const ear = (len: number, w: number) => smoothClosed([[-w * 0.7, 3], [-w, -len * 0.45], [-w * 0.55, -len * 0.88], [0, -len], [w * 0.55, -len * 0.88], [w, -len * 0.45], [w * 0.7, 3]]);
      spot(-17, () => {
        fill(ctx, ear(52, 12), '#F6F0E8');
        fill(ctx, ear(42, 6), '#EFA9B6');
      });
      // the other ear has a kink
      spot(19, () => {
        fill(ctx, ear(34, 12), '#F6F0E8');
        fill(ctx, ear(30, 6), '#EFA9B6');
        ctx.translate(2, -27);
        ctx.rotate(1.95);
        fill(ctx, ear(30, 12), '#E9E0D6');
      });
    },
  },
  blumen: {
    name: 'Blumen',
    color: '#4E8A4B',
    draw(ctx, spot) {
      const colors = ['#F08AA8', '#FFF6EA', '#F4C44F', '#7FA2E0', '#F08AA8'];
      for (let i = 0; i <= 8; i++)
        spot(-68 + i * 17 + 8.5, () => {
          fill(ctx, ellipse(-3, -3, 10, 4, -0.7), '#5F9C57');
          fill(ctx, ellipse(4, 2, 9, 3.6, 0.6), '#3F7A42');
        });
      for (let i = 0; i <= 8; i++)
        spot(-68 + i * 17, () => {
          const r = i % 2 ? 9.5 : 12.5;
          const c = colors[i % colors.length];
          for (let k = 0; k < 5; k++) {
            const a = (k / 5) * Math.PI * 2 + i;
            fill(ctx, circle(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55 - 2, r * 0.52), k % 2 ? c : darken(c, 0.08));
          }
          fill(ctx, circle(0, -2, r * 0.32), c === '#F4C44F' ? '#9A5B2C' : '#F4C44F');
        });
    },
  },
  hexe: {
    name: 'Hexe',
    color: '#3A2A4E',
    draw(ctx, spot) {
      spot(-23, () => {
        const c = '#3A2A4E';
        fill(ctx, ellipse(0, -3, 31, 8.5), darken(c, 0.25));
        const p = new Path2D();
        p.moveTo(-17, -5);
        p.bezierCurveTo(-13, -24, -10, -34, -13, -46);
        p.quadraticCurveTo(-16, -52, -24, -52);
        p.quadraticCurveTo(-6, -58, 1, -44);
        p.bezierCurveTo(8, -30, 13, -18, 17, -5);
        p.closePath();
        fill(ctx, p, c);
        ctx.save();
        ctx.clip(p);
        ctx.fillStyle = '#E0792B';
        ctx.fillRect(-24, -15, 48, 8);
        fill(ctx, ellipse(12, -26, 6, 26, -0.35), rgba('#120A1C', 0.35));
        ctx.restore();
        fill(ctx, ellipse(0, -3.5, 17, 3), rgba(darken(c, 0.5), 0.6));
        ctx.strokeStyle = '#F4D35E';
        ctx.lineWidth = 2.6;
        ctx.strokeRect(-5, -15, 10, 8);
      });
    },
  },
  teufel: {
    name: 'Teufel',
    color: '#5C0C19',
    draw(ctx, spot) {
      both((side) =>
        spot(side * 27, () => {
          ctx.scale(side, 1);
          const p = new Path2D();
          p.moveTo(-10, 3);
          p.bezierCurveTo(-13, -14, -4, -28, 14, -40);
          p.bezierCurveTo(8, -24, 12, -12, 11, 3);
          p.closePath();
          stroke(ctx, p, darken(RED, 0.4), 3);
          fill(ctx, p, RED);
          const ridge = new Path2D();
          for (const [y, w] of [[-5, 9], [-13, 8], [-21, 6]]) {
            ridge.moveTo(-w, y);
            ridge.quadraticCurveTo(0, y + 3, w * 0.95, y - 1);
          }
          stroke(ctx, ridge, rgba(darken(RED, 0.5), 0.5), 1.8);
          fill(ctx, ellipse(-4, -14, 2, 7, 0.35), rgba('#FFFFFF', 0.4));
        }),
      );
    },
  },
};
export const BAND_IDS = Object.keys(BANDS) as BandId[];

export function drawHeadband(ctx: Ctx, g: FaceGeo): void {
  if (!g.look.band) return;
  const band = BANDS[g.look.band];
  const [up, out] = SEAT[g.look.hair];
  const rx = g.hwT + out;
  const ry = 70 + up;
  const cy = g.T + 70;
  const spot: Spot = (deg, draw) => {
    const a = (deg * Math.PI) / 180;
    ctx.save();
    ctx.translate(CX + Math.sin(a) * rx, cy - Math.cos(a) * ry);
    ctx.rotate(a * 0.75);
    draw();
    ctx.restore();
  };
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const arc = new Path2D();
  arc.ellipse(CX, cy, rx, ry, 0, Math.PI * 1.1, Math.PI * 1.9);
  // shadow on the hair
  ctx.save();
  ctx.shadowColor = 'rgba(30,10,15,0.45)';
  ctx.shadowBlur = px(5);
  ctx.shadowOffsetY = px(4);
  stroke(ctx, arc, band.color, 7);
  ctx.restore();
  ctx.save();
  ctx.translate(0, -1.6);
  stroke(ctx, arc, rgba(lighten(band.color, 0.45), 0.7), 2);
  ctx.restore();
  band.draw(ctx, spot);
  ctx.restore();
}
