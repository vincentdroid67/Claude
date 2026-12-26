// Headbands with something on top: for feasts, and for faces you build yourself.
// They sit on the hair. Every ornament is drawn around its own spot on the band, up is -y.

import { circle, ellipse, smoothClosed, type Pt } from './geom';
import { darken, lighten, rgba } from '../game/color';
import { CX, px, type FaceGeo } from './face';
import type { HairStyle } from './hair';
import type { Text } from '../i18n';

export type BandId = 'geweih' | 'muetze' | 'schein' | 'sterne' | 'herzen' | 'krone' | 'katze' | 'hase' | 'blumen' | 'hexe' | 'teufel' | 'strohhut' | 'sonnenbrille' | 'muscheln' | 'pirat' | 'kapitaen' | 'schleier' | 'fledermaus';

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

/** Five round arms. */
export function starfishPath(r: number): Path2D {
  const p = new Path2D();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
    const at = (turn: number, d: number): Pt => [Math.cos(a + turn) * d * r, Math.sin(a + turn) * d * r];
    if (!i) p.moveTo(...at(-Math.PI / 5, 0.42));
    p.bezierCurveTo(...at(-0.32, 0.62), ...at(-0.24, 1.04), ...at(0, 1.04));
    p.bezierCurveTo(...at(0.24, 1.04), ...at(0.32, 0.62), ...at(Math.PI / 5, 0.42));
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

/** A scallop, open towards the top. */
function shell(ctx: Ctx, r: number, color: string): void {
  const fan = new Path2D();
  const ribs = new Path2D();
  fan.moveTo(-r * 0.28, r * 0.5);
  for (let i = 0; i <= 6; i++) {
    const a = ((i / 6) * 2 - 1) * 1.25;
    const [x, y] = [Math.sin(a) * r, r * 0.4 - Math.cos(a) * r * 1.35];
    if (i) fan.quadraticCurveTo(Math.sin(a - 0.21) * r * 1.16, r * 0.4 - Math.cos(a - 0.21) * r * 1.52, x, y);
    else fan.lineTo(x, y);
    ribs.moveTo(0, r * 0.5);
    ribs.lineTo(x * 0.93, r * 0.4 + (y - r * 0.4) * 0.93);
  }
  fan.lineTo(r * 0.28, r * 0.5);
  fan.closePath();
  stroke(ctx, fan, darken(color, 0.3), 2.4);
  fill(ctx, fan, color);
  stroke(ctx, ribs, rgba(darken(color, 0.3), 0.55), 1.4);
  fill(ctx, ellipse(-r * 0.4, -r * 0.35, r * 0.16, r * 0.4, 0.5), rgba('#FFFFFF', 0.55));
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
  strohhut: {
    name: 'Strohhut',
    color: '#C79B52',
    draw(ctx, spot) {
      const straw = '#E9CB8A';
      spot(0, () => {
        const crown = new Path2D();
        crown.moveTo(-56, 12);
        crown.bezierCurveTo(-58, -20, -47, -42, -27, -43);
        crown.bezierCurveTo(-12, -44, -9, -38, 0, -38);
        crown.bezierCurveTo(9, -38, 12, -44, 27, -43);
        crown.bezierCurveTo(47, -42, 58, -20, 56, 12);
        crown.closePath();
        fill(ctx, crown, straw);
        ctx.save();
        ctx.clip(crown);
        const weave = new Path2D();
        for (let i = 0; i < 9; i++) {
          weave.moveTo(-60, -42 + i * 6);
          weave.quadraticCurveTo(0, -48 + i * 6, 60, -42 + i * 6);
        }
        stroke(ctx, weave, rgba('#A87B35', 0.45), 1.2);
        fill(ctx, ellipse(46, -14, 22, 44, 0.12), rgba('#8A5F25', 0.35));
        fill(ctx, ellipse(-32, -26, 8, 15, 0.4), rgba('#FFFFFF', 0.45));
        const ribbon = new Path2D();
        ribbon.moveTo(-60, -8);
        ribbon.quadraticCurveTo(0, -20, 60, -8);
        ribbon.lineTo(60, 8);
        ribbon.quadraticCurveTo(0, -4, -60, 8);
        ribbon.closePath();
        fill(ctx, ribbon, '#D6455B');
        ctx.restore();
        // the brim comes towards you
        const brim = new Path2D();
        brim.moveTo(-104, 20);
        brim.bezierCurveTo(-74, -6, -40, -4, 0, -4);
        brim.bezierCurveTo(40, -4, 74, -6, 104, 20);
        brim.bezierCurveTo(70, 23, 40, 17, 0, 17);
        brim.bezierCurveTo(-40, 17, -70, 23, -104, 20);
        brim.closePath();
        ctx.save();
        ctx.shadowColor = 'rgba(40,20,5,0.5)';
        ctx.shadowBlur = px(7);
        ctx.shadowOffsetY = px(4);
        fill(ctx, brim, straw);
        ctx.restore();
        ctx.clip(brim);
        const rings = new Path2D();
        for (let i = 0; i < 4; i++) {
          rings.moveTo(-104, 17 + i * 4);
          rings.bezierCurveTo(-60, -1 + i * 5, 60, -1 + i * 5, 104, 17 + i * 4);
        }
        stroke(ctx, rings, rgba('#A87B35', 0.45), 1.2);
        fill(ctx, ellipse(70, 10, 40, 7, 0.2), rgba('#8A5F25', 0.25));
      });
    },
  },
  sonnenbrille: {
    name: 'Sonnenbrille',
    color: '#C22A54',
    draw(ctx, spot) {
      spot(0, () => {
        both((side) => {
          const lens = smoothClosed([[side * 7, -9], [side * 30, -15], [side * 52, -7], [side * 50, 8], [side * 32, 15], [side * 12, 9]]);
          stroke(ctx, lens, '#8E1739', 7.5);
          stroke(ctx, lens, '#E5406D', 4.5);
          fill(ctx, lens, '#2A2036');
          ctx.save();
          ctx.clip(lens);
          fill(ctx, ellipse(side * 30 - 8, -9, 16, 6, -0.35), rgba('#9BD3EE', 0.55));
          fill(ctx, ellipse(side * 30 + 12, 9, 14, 5, -0.35), rgba('#F2A65E', 0.5));
          ctx.restore();
        });
        const bridge = new Path2D();
        bridge.moveTo(-8, -5);
        bridge.quadraticCurveTo(0, -11, 8, -5);
        stroke(ctx, bridge, '#E5406D', 4.5);
      });
    },
  },
  muscheln: {
    name: 'Muscheln',
    color: '#3E8F86',
    draw(ctx, spot) {
      for (const deg of [-50, -36, -24, 24, 36, 50]) spot(deg, () => fill(ctx, circle(0, -2, 4.6), '#F7F1E6'));
      for (const deg of [-50, -36, -24, 24, 36, 50]) spot(deg, () => fill(ctx, circle(-1.4, -3.6, 1.5), '#FFFFFF'));
      spot(-43, () => shell(ctx, 11, '#F3B7A0'));
      spot(43, () => shell(ctx, 11, '#F3B7A0'));
      spot(-16, () => shell(ctx, 14, '#C9B4E4'));
      spot(16, () => shell(ctx, 14, '#C9B4E4'));
      spot(0, () => {
        ctx.translate(0, -9);
        ctx.rotate(0.16);
        const fish = starfishPath(21);
        stroke(ctx, fish, '#A8481F', 3);
        fill(ctx, fish, '#F08A3C');
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
          for (const d of [5, 9.5, 14]) fill(ctx, circle(Math.cos(a) * d, Math.sin(a) * d, 1.5), '#FFD9A6');
        }
      });
    },
  },
  pirat: {
    name: 'Piratin',
    color: '#8E1B2C',
    draw(ctx, spot) {
      const black = '#241E29';
      spot(0, () => {
        const hat = new Path2D();
        hat.moveTo(-92, 14);
        hat.bezierCurveTo(-96, -8, -74, -18, -52, -26);
        hat.bezierCurveTo(-34, -33, -26, -56, 0, -56);
        hat.bezierCurveTo(26, -56, 34, -33, 52, -26);
        hat.bezierCurveTo(74, -18, 96, -8, 92, 14);
        hat.bezierCurveTo(60, -4, 30, -3, 0, -3);
        hat.bezierCurveTo(-30, -3, -60, -4, -92, 14);
        hat.closePath();
        ctx.save();
        ctx.shadowColor = 'rgba(20,5,10,0.5)';
        ctx.shadowBlur = px(6);
        ctx.shadowOffsetY = px(4);
        fill(ctx, hat, black);
        ctx.restore();
        stroke(ctx, hat, '#D9B45A', 3);
        ctx.save();
        ctx.clip(hat);
        fill(ctx, ellipse(-38, -24, 26, 9, -0.5), rgba('#FFFFFF', 0.13));
        ctx.restore();
        const bones = new Path2D();
        bones.moveTo(-17, -14);
        bones.lineTo(17, -30);
        bones.moveTo(17, -14);
        bones.lineTo(-17, -30);
        stroke(ctx, bones, '#F1EADC', 4.2);
        both((side) => {
          for (const y of [-12, -16]) fill(ctx, circle(side * 18, y, 3), '#F1EADC');
          for (const y of [-28, -32]) fill(ctx, circle(side * 18, y, 3), '#F1EADC');
        });
        fill(ctx, circle(0, -29, 11.5), '#F1EADC');
        fill(ctx, ellipse(0, -19.5, 7, 5.5), '#F1EADC');
        both((side) => fill(ctx, ellipse(side * 4.6, -28.5, 3.3, 3.8), black));
        fill(ctx, ellipse(0, -23.4, 1.5, 2.2), black);
        const teeth = new Path2D();
        for (const x of [-2.6, 0, 2.6]) {
          teeth.moveTo(x, -19);
          teeth.lineTo(x, -15);
        }
        stroke(ctx, teeth, black, 1.1);
      });
    },
  },
  kapitaen: {
    name: 'Kapitänin',
    color: '#18233F',
    draw(ctx, spot) {
      spot(0, () => {
        const top = new Path2D();
        top.moveTo(-60, -10);
        top.bezierCurveTo(-86, -22, -82, -46, -52, -50);
        top.bezierCurveTo(-24, -54, 24, -54, 52, -50);
        top.bezierCurveTo(82, -46, 86, -22, 60, -10);
        top.closePath();
        ctx.save();
        ctx.shadowColor = 'rgba(20,10,20,0.45)';
        ctx.shadowBlur = px(6);
        ctx.shadowOffsetY = px(3);
        fill(ctx, top, '#F6F2EA');
        ctx.restore();
        ctx.save();
        ctx.clip(top);
        fill(ctx, ellipse(58, -24, 34, 22, 0.2), rgba('#8D93A8', 0.45));
        fill(ctx, ellipse(-36, -40, 26, 7, -0.1), '#FFFFFF');
        ctx.restore();
        const round = new Path2D();
        round.moveTo(-62, -14);
        round.quadraticCurveTo(0, -24, 62, -14);
        round.lineTo(60, 6);
        round.quadraticCurveTo(0, -4, -60, 6);
        round.closePath();
        fill(ctx, round, '#1D2B50');
        const cord = new Path2D();
        cord.moveTo(-60, 2);
        cord.quadraticCurveTo(0, -8, 60, 2);
        stroke(ctx, cord, GOLD, 2.6);
        const peak = new Path2D();
        peak.moveTo(-58, 4);
        peak.quadraticCurveTo(0, -6, 58, 4);
        peak.bezierCurveTo(48, 20, 24, 22, 0, 22);
        peak.bezierCurveTo(-24, 22, -48, 20, -58, 4);
        peak.closePath();
        fill(ctx, peak, '#14161F');
        fill(ctx, ellipse(-22, 9, 20, 3.4, -0.06), rgba('#FFFFFF', 0.4));
        // the anchor
        ctx.translate(0, -20);
        const anchor = new Path2D();
        anchor.moveTo(0, -10);
        anchor.lineTo(0, 11);
        anchor.moveTo(-6, -5);
        anchor.lineTo(6, -5);
        anchor.moveTo(-10, 3);
        anchor.quadraticCurveTo(-8, 12, 0, 12);
        anchor.quadraticCurveTo(8, 12, 10, 3);
        stroke(ctx, anchor, darken(GOLD, 0.35), 5.2);
        stroke(ctx, anchor, GOLD, 3.2);
        stroke(ctx, circle(0, -13, 3), GOLD, 2.4);
      });
    },
  },
  schleier: {
    name: 'Schleier',
    color: '#4A3A52',
    draw(ctx, spot) {
      // old lace falls down on both sides, with moth holes and torn ends
      both((side) =>
        spot(side * 52, () => {
          ctx.rotate(side * -0.68);
          ctx.scale(side, 1);
          const lace = new Path2D();
          lace.moveTo(-26, -12);
          lace.bezierCurveTo(4, -18, 36, -8, 45, 26);
          lace.bezierCurveTo(55, 70, 51, 130, 66, 196);
          for (const [x, y] of [[59, 186], [54, 202], [48, 188], [41, 207], [37, 187], [29, 195]] as Pt[]) lace.lineTo(x, y);
          lace.bezierCurveTo(35, 140, 31, 80, 13, 30);
          lace.bezierCurveTo(5, 8, -12, -4, -26, -12);
          lace.closePath();
          for (const [x, y, r] of [[37, 58, 3.6], [45, 104, 4.8], [38, 130, 3], [50, 160, 3.6], [24, 22, 2.4]]) lace.addPath(circle(x, y, r));
          ctx.fillStyle = 'rgba(238,232,240,0.62)';
          ctx.fill(lace, 'evenodd');
          stroke(ctx, lace, 'rgba(255,252,255,0.7)', 1.1);
          ctx.save();
          ctx.clip(lace, 'evenodd');
          const net = new Path2D();
          for (let i = -8; i < 32; i++) {
            net.moveTo(-34, i * 7);
            net.lineTo(76, i * 7 + 46);
            net.moveTo(76, i * 7);
            net.lineTo(-34, i * 7 + 46);
          }
          stroke(ctx, net, 'rgba(120,104,130,0.36)', 0.6);
          ctx.restore();
        }),
      );
      const rose = (r: number): void => {
        fill(ctx, circle(0, 0, r), '#4A0E1E');
        for (let i = 0; i < 5; i++) {
          const a = i * 1.257 + 0.4;
          fill(ctx, ellipse(Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, r * 0.62, r * 0.46, a + 1.2), i % 2 ? '#7C1730' : '#64122A');
        }
        fill(ctx, circle(0, 0, r * 0.42), '#93203C');
        const turn = new Path2D();
        turn.arc(0, 0, r * 0.24, 0.4, 5.2);
        stroke(ctx, turn, '#3A0A16', r * 0.13);
        fill(ctx, ellipse(-r * 0.36, -r * 0.46, r * 0.22, r * 0.12, -0.7), rgba('#FFFFFF', 0.4));
      };
      for (const deg of [-46, -25, -9, 9, 25, 46]) spot(deg, () => fill(ctx, ellipse(0, -1, 11, 4.4, deg / 60), '#39422F'));
      for (const [deg, r] of [[-37, 8.5], [37, 8.5], [-18, 11], [18, 11], [0, 13]]) spot(deg, () => rose(r));
    },
  },
  fledermaus: {
    name: 'Fledermaus',
    color: '#2B2233',
    draw(ctx, spot) {
      const dark = '#3B2E48';
      // big wings with bones, thin skin between them
      both((side) =>
        spot(side * 24, () => {
          ctx.scale(side, 1);
          const wing = new Path2D();
          wing.moveTo(-8, 3);
          wing.bezierCurveTo(-8, -18, -2, -32, 10, -46);
          wing.bezierCurveTo(24, -43, 42, -36, 58, -20);
          wing.quadraticCurveTo(46, -21, 41, -9);
          wing.quadraticCurveTo(31, -17, 24, -3);
          wing.quadraticCurveTo(15, -9, 8, 3);
          wing.closePath();
          stroke(ctx, wing, '#17101D', 3.4);
          fill(ctx, wing, dark);
          ctx.save();
          ctx.clip(wing);
          fill(ctx, ellipse(30, -34, 26, 12, 0.45), rgba('#8E6FA8', 0.55));
          fill(ctx, ellipse(14, -2, 24, 11, -0.3), rgba('#0F0914', 0.45));
          ctx.restore();
          const bones = new Path2D();
          for (const [x, y] of [[57, -20], [41, -10], [24, -4]]) {
            bones.moveTo(10, -45);
            bones.quadraticCurveTo(x * 0.7, y * 0.72 - 13, x, y);
          }
          bones.moveTo(10, -45);
          bones.quadraticCurveTo(-3, -28, -4, 1);
          stroke(ctx, bones, '#17101D', 1.9);
          fill(ctx, ellipse(10, -48.5, 1.7, 4, 0.2), '#E7DDEB');
        }),
      );
      // she looks at you, too
      spot(0, () => {
        both((side) => {
          const ear = new Path2D();
          ear.moveTo(side * 2, -17);
          ear.lineTo(side * 11, -31);
          ear.lineTo(side * 14, -13);
          ear.closePath();
          stroke(ctx, ear, '#17101D', 3);
          fill(ctx, ear, dark);
          fill(ctx, ellipse(side * 9.6, -20, 1.9, 5, side * 0.3), '#C77C93');
        });
        stroke(ctx, circle(0, -9, 14), '#17101D', 3);
        fill(ctx, circle(0, -9, 14), dark);
        fill(ctx, ellipse(-4, -16, 6, 3.4, -0.4), rgba('#8E6FA8', 0.6));
        both((side) => {
          fill(ctx, circle(side * 5.4, -10.5, 4), '#FFE27A');
          fill(ctx, ellipse(side * 5, -10, 1.4, 2.7), '#17101D');
          const fang = new Path2D();
          fang.moveTo(side * 1.4, -2.6);
          fang.lineTo(side * 2.9, 1.8);
          fang.lineTo(side * 4.3, -3);
          fang.closePath();
          fill(ctx, fang, '#FFFFFF');
        });
        const mouth = new Path2D();
        mouth.moveTo(-6, -3.6);
        mouth.quadraticCurveTo(0, -1, 6, -3.6);
        stroke(ctx, mouth, '#17101D', 1.6);
      });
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
