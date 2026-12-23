// How the monsters of the night shift look: on top of a normal face, so squeezing and make-up work the same.

import { darken, rgba } from '../game/color';
import type { MonsterId } from '../data/monsters';
import { CX, ribbon, type FaceGeo } from './face';
import { circle, ellipse, polygonPath, smoothClosed, smoothOpen, type Pt } from './geom';
import { withShadow } from './hair';
import {
  at, bandage, bat, blotch, both, brain, buckTeeth, collar, confetti, crow, cut, cutOver, dent, fangs, fern, fill, flake, flower, fly, furBody, furFace, iceBlock, icicle, inside,
  leaf, line, moss, mushroom, rocket, sackcloth, scales, scarab, seam, snail, snout, snowOn, sparks, spider, star, strawHat, tired, tulip, twinkle, wart, whiskers, widowsPeak, witchHat,
  type Ctx,
} from './monster-parts';

type Draw = (ctx: Ctx, g: FaceGeo) => void;

export interface Art {
  /** over the shoulders, behind the head */
  back?: Draw;
  /** on the bare skin: pimples and make-up come on top */
  skin?: Draw;
  /** over the nose, still under the make-up */
  nose?: Draw;
  /** over the hair and the make-up */
  front?: Draw;
  /** 'links': the other one has fallen off */
  ears?: 'spitz' | 'keine' | 'links';
  eye?: { white?: string; slit?: boolean; veins?: boolean };
  /** wears a hat: the hair ends at the brim */
  hat?: boolean;
  /** where the picture has to begin, so that everything on the head fits in */
  top: number;
}

export const MONSTER_ART: Record<MonsterId, Art> = {
  // ---------------------------------------------------------------- winter
  eishexe: {
    top: -14,
    hat: true,
    ears: 'spitz',
    skin(ctx, g) {
      // frost grows in from the sides
      both((side) => {
        const x = CX + side * (g.hwC + 2);
        for (const [y, a, len] of [[214, 0.35, 34], [246, 0.1, 42], [286, -0.12, 46], [318, -0.5, 34]]) fern(ctx, x - side * 2, y, side > 0 ? Math.PI - a : a, len, rgba('#FFFFFF', 0.85), 1.5);
        fill(ctx, ellipse(x, 266, 26, 74), rgba('#FFFFFF', 0.28));
      });
      fern(ctx, CX - 58, g.T + 58, 1.1, 30, rgba('#FFFFFF', 0.7), 1.4);
      fern(ctx, CX + 64, g.T + 54, 2.1, 30, rgba('#FFFFFF', 0.7), 1.4);
    },
    front(ctx, g) {
      const hat = witchHat(ctx, g, '#2C4C86', '#9BD4EE', null);
      // icicles below the brim, snow on top of it
      hat.edge.slice(0, -1).forEach(([x, y], i) => {
        const [x2, y2] = hat.edge[i + 1];
        for (const [t, len, w] of [[0.15, 17, 7], [0.42, 27, 9], [0.7, 13, 6]]) {
          const mid = Math.abs(x + (x2 - x) * t - CX) < 82 ? 0.62 : 1;
          icicle(ctx, x + (x2 - x) * t, y + (y2 - y) * t - 2, len * mid * (i % 2 ? 1.2 : 0.9), w * mid);
        }
      });
      snowOn(ctx, [[CX - 176, g.T + 22], [CX - 150, g.T + 4], [CX - 122, g.T - 2], [CX - 98, g.T + 4]], 11, 3);
      snowOn(ctx, [[CX + 98, g.T + 2], [CX + 126, g.T - 6], [CX + 154, g.T - 5], [CX + 178, g.T + 12]], 11, 8);
      snowOn(ctx, [[CX + 2, g.T - 82], [CX + 26, g.T - 86], [CX + 52, g.T - 82], [CX + 76, g.T - 66]], 8, 5);
      const [bx, by] = hat.band;
      fill(ctx, circle(bx, by, 17), '#1E3766');
      flake(ctx, bx, by, 15, '#F4FBFF', 2.4);
    },
  },
  frostzombie: {
    top: 30,
    eye: { white: '#DCE9E6', veins: true },
    skin(ctx, g) {
      const s = g.look.skin;
      tired(ctx, g, '#2E4A66', 0.62);
      blotch(ctx, CX - 88, 214, 24, rgba('#4F7C8E', 0.4), 5);
      blotch(ctx, CX + 84, 340, 26, rgba('#4F7C8E', 0.38), 9);
      blotch(ctx, CX - 34, 382, 16, rgba('#4F7C8E', 0.35), 12);
      seam(ctx, [[CX - 104, 288], [CX - 84, 296], [CX - 64, 310], [CX - 52, 330]], 5, s.base);
      seam(ctx, [[CX + 22, g.T + 40], [CX + 34, g.T + 62], [CX + 58, g.T + 78]], 4, s.base);
      both((side) => fern(ctx, CX + side * (g.hwC + 1), 250, side > 0 ? Math.PI : 0, 28, rgba('#FFFFFF', 0.75), 1.4));
    },
    front(ctx, g) {
      const { T } = g;
      // still half in the ice
      iceBlock(
        ctx,
        [[CX + 8, T - 34], [CX + 44, T - 54], [CX + 92, T - 40], [CX + 134, T + 6], [CX + 146, T + 62], [CX + 128, T + 112], [CX + 104, T + 96], [CX + 90, T + 52], [CX + 52, T + 28], [CX + 20, T + 22]],
        [[[CX + 50, T - 50], [CX + 66, T - 12], [CX + 56, T + 24]], [[CX + 66, T - 12], [CX + 102, T + 8], [CX + 140, T + 40]], [[CX + 102, T + 8], [CX + 112, T + 60], [CX + 120, T + 104]]],
      );
      for (const [x, y, len, w] of [[96, 92, 22, 8], [108, 100, 34, 10], [122, 108, 20, 8]]) icicle(ctx, CX + x, T + y, len, w);
      both((side) => {
        for (const [dx, len] of [[-6, 8], [4, 12], [14, 7]]) icicle(ctx, CX + side * (g.eyes[1].brow.line[2][0] - CX + dx), g.eyes[1].brow.line[2][1] + 4, len, 4.4);
      });
      for (const [x, y, len] of [[-116, 292, 22], [-110, 296, 14]]) icicle(ctx, CX + x, y, len, 6);
    },
  },
  yeti: {
    top: 4,
    ears: 'keine',
    back: (ctx, g) => furBody(ctx, g, '#EAF1F8'),
    skin(ctx, g) {
      tired(ctx, g, '#4C6C96', 0.4);
      dent(ctx, CX, 352, 70, 46, '#C9DCF0', 0.45);
    },
    front(ctx, g) {
      const { T } = g;
      both((side) => {
        const X = (dx: number) => CX + side * dx;
        const horn = new Path2D();
        horn.moveTo(X(50), T + 6);
        horn.bezierCurveTo(X(52), T - 22, X(72), T - 38, X(104), T - 40);
        horn.bezierCurveTo(X(122), T - 42, X(130), T - 58, X(126), T - 78);
        horn.bezierCurveTo(X(150), T - 50, X(146), T - 16, X(114), T - 8);
        horn.bezierCurveTo(X(98), T - 4, X(92), T + 4, X(90), T + 16);
        horn.closePath();
        cutOver(ctx, horn, '#E2D3B4', -2, -3);
        inside(ctx, horn, () => {
          for (const [x, y, x2, y2] of [[62, -26, 88, 0], [78, -40, 100, -10], [98, -48, 116, -14], [114, -54, 138, -28], [120, -64, 146, -46]]) line(ctx, smoothOpen([[X(x), T + y], [X((x + x2) / 2 + 5), T + (y + y2) / 2 - 2], [X(x2), T + y2]]), 'rgba(110,80,40,0.55)', 2.2);
        });
      });
      furFace(ctx, g, '#EAF1F8', 26);
      fangs(ctx, g, { up: true, wide: 17, len: 14 });
    },
  },
  schneevampir: {
    top: 6,
    ears: 'spitz',
    back: (ctx) => {
      collar(ctx, '#1C2C52', '#7FB4DC');
    },
    skin(ctx, g) {
      tired(ctx, g, '#5B3E78', 0.42);
      both((side) => dent(ctx, CX + side * 82, 330, 30, 48, '#7C86BC', 0.4));
    },
    front(ctx, g) {
      widowsPeak(ctx, g);
      for (const [x, y, r] of [[-70, g.T + 14, 9], [-44, g.T - 12, 6.5], [66, g.T + 4, 8], [92, g.T + 34, 6], [30, g.T - 20, 5]]) flake(ctx, CX + x, y, r, '#FFFFFF', 1.5);
      fangs(ctx, g);
    },
  },

  // ---------------------------------------------------------------- New Year's Eve
  knallhexe: {
    top: -26,
    hat: true,
    ears: 'spitz',
    skin(ctx, g) {
      // soot from the bang
      dent(ctx, CX + 70, 306, 52, 46, '#241522', 0.72);
      dent(ctx, CX + 22, 300, 24, 18, '#241522', 0.55);
      dent(ctx, CX - 60, g.T + 60, 30, 20, '#241522', 0.4);
      for (const [x, y, r] of [[94, 262, 5], [44, 338, 6], [100, 344, 4], [-84, 164, 4], [30, 318, 3]]) blotch(ctx, CX + x, y, r, rgba('#241522', 0.6), x + 200);
    },
    front(ctx, g) {
      const hat = witchHat(ctx, g, '#3C2478', '#EDBE4A', null);
      const [bx, by] = hat.band;
      rocket(ctx, bx - 62, by - 6, -0.42, 1.08, '#E8364F');
      rocket(ctx, bx - 36, by - 2, -0.14, 0.94, '#2FA8D8');
      for (const [x, y, r] of [[-10, -44, 8], [18, -70, 6], [38, -30, 7], [-128, 6, 6], [120, 2, 7], [152, -8, 5], [-98, 16, 4.5]]) star(ctx, bx + x, by + y, r, '#FFD75A', x);
      sparks(ctx, hat.tip[0] + 6, hat.tip[1] + 2, 30, 4);
    },
  },
  partyzombie: {
    top: -22,
    eye: { white: '#EFE7B4', veins: true },
    skin(ctx, g) {
      tired(ctx, g, '#4A3A5A', 0.68);
      seam(ctx, [[CX - 72, g.T + 52], [CX - 46, g.T + 60], [CX - 26, g.T + 78]], 4, g.look.skin.base);
      blotch(ctx, CX + 92, 326, 20, rgba('#6E7A42', 0.45), 3);
      // somebody has kissed this cheek
      ctx.save();
      ctx.translate(CX - 74, 326);
      ctx.rotate(-0.3);
      ctx.scale(0.5, 0.5);
      ctx.translate(-CX, -g.lips.y);
      ctx.globalAlpha = 0.72;
      fill(ctx, g.lips.upper, '#D4145A');
      fill(ctx, g.lips.lower, '#D4145A');
      ctx.restore();
    },
    front(ctx, g) {
      const { T } = g;
      // paper streamers from the last party, and the one before
      for (const [x0, y0, color, k] of [[-132, 150, '#FFD23F', 1], [128, 176, '#4CC3F0', -1], [-118, 330, '#FF6FA5', -1]] as const) {
        const p = new Path2D();
        p.moveTo(CX + x0, y0);
        for (let i = 0; i < 6; i++) {
          const y = y0 + i * 25;
          p.bezierCurveTo(CX + x0 + k * 26, y + 2, CX + x0 + k * 24, y + 20, CX + x0, y + 15);
          p.bezierCurveTo(CX + x0 - k * 20, y + 10, CX + x0 - k * 16, y + 24, CX + x0 + k * 2, y + 25);
        }
        ctx.save();
        ctx.translate(1.4, 2.4);
        line(ctx, p, 'rgba(30,20,30,0.35)', 6);
        ctx.restore();
        line(ctx, p, darken(color, 0.25), 6);
        ctx.save();
        ctx.translate(-0.8, -0.8);
        line(ctx, p, color, 3.6);
        ctx.restore();
      }
      // the rubber band, and the hat on it
      for (const side of [-1, 1]) line(ctx, smoothOpen([[CX - 20 + side * 62, T + 8], [CX + side * (g.hwC + 1), 262], [CX + side * (g.hwJ - 8), 352]]), 'rgba(250,250,250,0.8)', 1.6);
      at(ctx, CX - 22, T + 16, -0.2, 1, () => {
        const cone = smoothClosed([[-54, 2], [-27, -50], [0, -104], [2, -104], [29, -50], [54, 2], [28, 11], [0, 14], [-28, 11]], 0.28);
        cutOver(ctx, cone, '#E8337F', -5, -3);
        inside(ctx, cone, () => {
          for (const y of [-6, -36, -66, -96]) {
            line(ctx, smoothOpen([[-60, y - 6], [0, y + 6], [60, y - 6]]), '#FFD23F', 9);
            line(ctx, smoothOpen([[-60, y + 9], [0, y + 21], [60, y + 9]]), '#4CC3F0', 5);
          }
          fill(ctx, ellipse(44, -20, 18, 80, -0.45), 'rgba(60,5,40,0.35)');
          fill(ctx, ellipse(-22, -40, 5, 46, 0.45), 'rgba(255,255,255,0.35)');
        });
        for (let i = 0; i < 16; i++) line(ctx, smoothOpen([[1, -103], [1 + Math.cos(i * 0.4) * 17, -103 + Math.sin(i * 0.4) * 17]]), ['#FFD23F', '#FF9AC4', '#FFFFFF'][i % 3], 3);
        for (let i = -5; i <= 5; i++) line(ctx, smoothOpen([[i * 10.4, 11 - i * i * 0.34], [i * 11, 21 - i * i * 0.34]]), '#FFFFFF', 4);
      });
      confetti(ctx, [[-92, 128], [-104, 190], [-122, 236], [84, 118], [104, 158], [118, 214], [126, 280], [40, 104], [-126, 292], [62, 134], [112, 330], [-66, 122]].map(([x, y]): Pt => [CX + x, y]), 5);
    },
  },
  glitzervampir: {
    top: 0,
    ears: 'spitz',
    back: (ctx) => collar(ctx, '#17131C', '#D9A530'),
    skin(ctx, g) {
      tired(ctx, g, '#4A2F55', 0.42);
      both((side) => dent(ctx, CX + side * 82, 330, 30, 48, '#8C6A78', 0.34));
    },
    front(ctx, g) {
      widowsPeak(ctx, g);
      // a crown out of stars
      both((side) => {
        for (const [x, y, r] of [[27, 22, 11], [52, 34, 9], [74, 52, 7.5]]) star(ctx, CX + side * x, g.T + y - 8, r, '#F6C843', side * x * 0.01);
      });
      star(ctx, CX, g.T + 8, 14.5, '#FFD75A');
      both((side) => {
        for (const [x, y, r] of [[84, 286, 4.4], [95, 300, 3], [78, 302, 2.6], [92, 272, 3]]) twinkle(ctx, CX + side * x, y, r, '#FFE48A');
      });
      twinkle(ctx, CX - 4, g.T, 5, '#FFFFFF');
      fangs(ctx, g, { gold: 1 });
      twinkle(ctx, CX + 17, g.lips.y + 5, 5, '#FFFFFF');
    },
  },

  // ---------------------------------------------------------------- spring
  mooshexe: {
    top: -22,
    hat: true,
    ears: 'spitz',
    skin(ctx, g) {
      moss(ctx, [[CX - 112, 306, 17], [CX - 100, 336, 14], [CX + 112, 210, 14], [CX - 74, 378, 10]], 7);
      for (const [x, y] of [[-88, 318], [-78, 356], [94, 224]]) fill(ctx, circle(CX + x, y, 1.8), rgba('#6E9A3C', 0.7));
      void g;
    },
    front(ctx, g) {
      const hat = witchHat(ctx, g, '#5E7A3E', '#8A5A34', null);
      const [bx, by] = hat.band;
      moss(ctx, [[bx - 140, by - 2, 16], [bx - 112, by - 8, 13], [bx + 150, by - 14, 15], [bx - 16, by - 88, 11]], 3);
      for (const [x, y, turn] of [[-58, -4, -2.6], [-30, 4, -0.5], [54, -2, -0.4], [28, 8, 0.7], [-50, 4, 2.2], [66, -10, -1.4]]) leaf(ctx, bx + x, by + y, 19, turn, '#7FAE4A');
      flower(ctx, bx - 44, by - 3, 15, '#F7A8C8');
      flower(ctx, bx - 17, by + 2, 12, '#FFFFFF');
      flower(ctx, bx + 40, by - 2, 14, '#B98BE0');
      flower(ctx, bx + 14, by + 3, 10, '#FFD75A', '#E8862E', 5);
      snail(ctx, bx + 112, by - 18, 1.02);
      mushroom(ctx, bx - 92, by - 10, 0.9, -0.2, '#C8783A');
      mushroom(ctx, bx - 78, by - 12, 0.62, 0.15, '#C8783A');
    },
  },
  blumenzombie: {
    top: -36,
    eye: { white: '#EEF0D8', veins: true },
    skin(ctx, g) {
      tired(ctx, g, '#4E5B3A', 0.55);
      for (const [x, y, r] of [[-86, 300, 17], [90, 344, 19], [-22, 388, 12], [66, 178, 13]]) blotch(ctx, CX + x, y, r, rgba('#5C4128', 0.5), x + 300);
      for (const [x, y, r] of [[-66, 312, 3.4], [-92, 326, 2.6], [70, 352, 3.4], [100, 322, 2.4], [48, 186, 2.6], [-6, 396, 2.6]]) fill(ctx, circle(CX + x, y, r), rgba('#5C4128', 0.55));
      seam(ctx, [[CX + 52, 296], [CX + 72, 306], [CX + 96, 304]], 4, g.look.skin.base);
    },
    front(ctx, g) {
      const { T } = g;
      // a bed of earth right on the head
      tulip(ctx, CX - 48, T + 2, 66, -16, '#F7B52E');
      tulip(ctx, CX + 6, T - 4, 82, 5, '#E8364F');
      tulip(ctx, CX + 56, T + 4, 62, 22, '#C45BC4');
      const bed = smoothClosed([[CX - 88, T + 22], [CX - 74, T - 2], [CX - 40, T - 14], [CX, T - 18], [CX + 42, T - 13], [CX + 76, T], [CX + 90, T + 22], [CX + 58, T + 14], [CX + 22, T + 20], [CX - 14, T + 13], [CX - 50, T + 21]], 0.9);
      cutOver(ctx, bed, '#6B4830', -2, -4);
      inside(ctx, bed, () => {
        for (let i = 0; i < 60; i++) fill(ctx, circle(CX - 90 + ((i * 47) % 180), T - 18 + ((i * 29) % 42), 1.2 + (i % 3) * 0.8), i % 2 ? '#8A6242' : '#4A2F1E');
      });
      for (const [x, y, turn] of [[-70, 8, -2.4], [-22, -2, -1], [28, 0, -2], [74, 10, -0.6]]) leaf(ctx, CX + x, T + y, 20, turn, '#74A84C');
      // somebody lives in there
      const worm = smoothOpen([[CX - 34, T + 14], [CX - 30, T + 28], [CX - 40, T + 38], [CX - 34, T + 50]]);
      line(ctx, worm, '#8E4552', 8);
      line(ctx, worm, '#E59AA0', 5.6);
      for (const [x, y] of [[-31.5, 24], [-35, 33], [-38, 42]]) line(ctx, smoothOpen([[CX + x - 2.6, T + y], [CX + x + 2.6, T + y + 1]]), 'rgba(142,69,82,0.7)', 1);
      fill(ctx, circle(CX - 35.4, T + 49, 0.9), '#2A1A24');
      fill(ctx, circle(CX - 32.4, T + 49.6, 0.9), '#2A1A24');
      flower(ctx, CX - 92, T + 66, 11, '#FFFFFF');
      flower(ctx, CX + 100, T + 88, 10, '#F7A8C8');
    },
  },
  werhase: {
    top: -34,
    ears: 'keine',
    back: (ctx, g) => furBody(ctx, g, '#C99F74'),
    skin(ctx, g) {
      dent(ctx, CX, 344, 62, 42, '#FFF3E4', 0.75);
      void g;
    },
    nose(ctx, g) {
      snout(ctx, g, '#D9707E');
      whiskers(ctx, g);
    },
    front(ctx, g) {
      const { T } = g;
      // one ear up, one ear down
      const ear = (p: Pt[], inner: Pt[]) => {
        const shape = smoothClosed(p, 0.95);
        cutOver(ctx, shape, '#C99F74', -3, -3);
        fill(ctx, smoothClosed(inner, 0.95), '#EBA9A6');
      };
      ear([[CX - 74, T + 24], [CX - 88, T - 34], [CX - 84, T - 92], [CX - 64, T - 122], [CX - 44, T - 94], [CX - 34, T - 36], [CX - 32, T + 14]], [[CX - 62, T + 4], [CX - 73, T - 40], [CX - 70, T - 84], [CX - 62, T - 102], [CX - 53, T - 84], [CX - 46, T - 36], [CX - 46, T + 2]]);
      ear([[CX + 30, T + 12], [CX + 34, T - 40], [CX + 52, T - 74], [CX + 84, T - 74], [CX + 118, T - 38], [CX + 132, T + 12], [CX + 116, T + 20], [CX + 92, T - 14], [CX + 74, T - 30], [CX + 70, T + 16]], [[CX + 46, T], [CX + 48, T - 34], [CX + 62, T - 58], [CX + 78, T - 58], [CX + 70, T - 42], [CX + 60, T - 30], [CX + 58, T + 2]]);
      furFace(ctx, g, '#C99F74', 20);
      buckTeeth(ctx, g);
    },
  },

  // ---------------------------------------------------------------- summer
  meerhexe: {
    top: -8,
    ears: 'keine',
    eye: { slit: true },
    skin(ctx, g) {
      both((side) => {
        const X = (dx: number) => CX + side * dx;
        const cheek = smoothClosed([[X(124), 236], [X(94), 250], [X(84), 286], [X(92), 330], [X(112), 356], [X(130), 300]]);
        scales(ctx, cheek, [Math.min(X(80), X(130)), 230, Math.max(X(80), X(130)), 360], 13, '#3FA3A0');
        const brow = smoothClosed([[X(116), 160], [X(84), 146], [X(54), 132], [X(70), 100], [X(116), 110]]);
        scales(ctx, brow, [Math.min(X(50), X(120)), 98, Math.max(X(50), X(120)), 162], 12, '#3FA3A0');
        // gills
        for (let i = 0; i < 3; i++) line(ctx, smoothOpen([[X(30 + i * 9), 414 + i * 2], [X(35 + i * 9), 424], [X(32 + i * 9), 438 - i * 2]]), '#3E7F80', 2.6);
      });
      void g;
    },
    front(ctx, g) {
      const { T } = g;
      // seaweed grows between the hair
      for (const [x, y, len, k, c] of [[-112, 130, 250, 1, '#4E9A5A'], [-128, 180, 210, -1, '#7DB04E'], [114, 130, 250, -1, '#4E9A5A'], [130, 190, 200, 1, '#7DB04E']] as const) {
        const pts = Array.from({ length: 9 }, (_, i): Pt => [CX + x + k * Math.sin(i * 1.25) * 7, y + (i / 8) * len]);
        const shape = ribbon(pts, pts.map((_, i) => (i === 8 ? 1 : 11 + (i % 2) * 5)));
        cutOver(ctx, shape, c, -1.6, -1.6);
        line(ctx, smoothOpen(pts), rgba(darken(c, 0.4), 0.5), 1.2);
      }
      // a crown of coral
      const branch = (x: number, y: number, a: number, len: number, w: number, into: [Pt[], number][]): void => {
        const end: Pt = [x + Math.cos(a) * len, y + Math.sin(a) * len];
        into.push([[[x, y], end], w]);
        if (w < 4) return;
        branch(...end, a - 0.5, len * 0.72, w * 0.7, into);
        branch(...end, a + 0.42, len * 0.66, w * 0.7, into);
      };
      const twigs: [Pt[], number][] = [];
      for (const [x, y, a, len] of [[-70, 24, -2.1, 26], [-40, 8, -1.8, 30], [0, 2, -1.57, 34], [40, 8, -1.34, 30], [70, 24, -1.04, 26]]) branch(CX + x, T + y, a, len, 9, twigs);
      for (const [p, w] of twigs) line(ctx, smoothOpen(p), '#A5332F', w + 2.4);
      for (const [p, w] of twigs) line(ctx, smoothOpen(p.map(([x, y]) => [x - 0.8, y - 1])), '#F0665A', w);
      for (const [p] of twigs) fill(ctx, circle(p[1][0] - 1.4, p[1][1] - 1.6, 1.3), 'rgba(255,220,210,0.9)');
      const band = smoothOpen([[CX - 96, T + 46], [CX - 62, T + 20], [CX, T + 6], [CX + 62, T + 20], [CX + 96, T + 46]]);
      line(ctx, band, '#A5332F', 12);
      line(ctx, band, '#F0665A', 9);
      for (const [x, y, r] of [[-66, 22, 5], [-36, 12, 6], [36, 12, 6], [66, 22, 5]]) {
        fill(ctx, circle(CX + x + 0.6, T + y + 1.4, r + 0.8), 'rgba(80,20,20,0.5)');
        fill(ctx, circle(CX + x, T + y, r), '#FBF3E8');
        fill(ctx, circle(CX + x - r * 0.3, T + y - r * 0.35, r * 0.3), '#FFFFFF');
      }
      // a shell in the middle, a starfish at the side
      const shell = smoothClosed([[CX - 17, T + 2], [CX - 13, T - 13], [CX, T - 19], [CX + 13, T - 13], [CX + 17, T + 2], [CX + 5, T + 19], [CX - 5, T + 19]], 0.9);
      cutOver(ctx, shell, '#FFD9B8', -1.6, -2);
      for (const x of [-10, -5, 0, 5, 10]) line(ctx, smoothOpen([[CX + x * 0.25, T + 17], [CX + x * 1.15, T - 13 + Math.abs(x) * 0.7]]), 'rgba(190,110,80,0.6)', 1.4);
      ctx.save();
      ctx.lineJoin = 'round';
      star(ctx, CX + 104, T + 72, 21, '#F5A03C', 0.3);
      ctx.restore();
      for (let i = 0; i < 5; i++) for (const d of [5, 10, 14]) fill(ctx, circle(CX + 102.6 + Math.cos(-Math.PI / 2 + 0.3 + (i * Math.PI * 2) / 5) * d, T + 70.6 + Math.sin(-Math.PI / 2 + 0.3 + (i * Math.PI * 2) / 5) * d, 1.2), '#FFE3B0');
    },
  },
  mumie: {
    top: 34,
    ears: 'keine',
    skin(ctx, g) {
      tired(ctx, g, '#4A3018', 0.5);
      // skin like an old leather bag
      for (const [x, y, w] of [[-62, 292, 26], [62, 296, 26], [-66, 304, 20], [66, 308, 20], [-30, 178, 30], [32, 182, 28], [-28, 188, 24]]) line(ctx, smoothOpen([[CX + x - w / 2, y], [CX + x, y + 3], [CX + x + w / 2, y - 1]]), rgba('#7E5F3A', 0.55), 1.5);
      void g;
    },
    front(ctx, g) {
      const { T } = g;
      const wrap = (points: Pt[], w: number, seed: number) => bandage(ctx, points.map(([x, y]): Pt => [CX + x, y]), w, seed);
      wrap([[-128, 214], [-124, 268], [-112, 330], [-88, 384], [-50, 420]], 34, 2);
      wrap([[128, 214], [124, 268], [112, 330], [88, 384], [50, 420]], 34, 3);
      wrap([[-96, 366], [-48, 408], [0, 420], [50, 410], [98, 362]], 28, 4);
      wrap([[-124, 236], [-112, 190], [-84, 154], [-60, 122]], 34, 9);
      wrap([[124, 236], [114, 190], [88, 154], [62, 122]], 34, 10);
      wrap([[-66, T - 6], [-20, T - 24], [30, T - 22], [76, T + 4]], 30, 5);
      wrap([[-100, T + 28], [-50, T], [10, T - 6], [64, T + 6], [106, T + 38]], 30, 6);
      wrap([[-120, T + 74], [-88, T + 34], [-28, T + 18], [44, T + 20], [116, T + 62]], 30, 7);
      wrap([[-124, T + 58], [-60, T + 48], [10, T + 34], [70, T + 22], [112, T + 12]], 25, 8);
      // a loose end
      wrap([[108, T + 60], [130, T + 100], [122, T + 150], [138, T + 196], [128, T + 236]], 20, 12);
      scarab(ctx, CX - 2, T + 22, 1.12);
    },
  },
  sonnenvampir: {
    top: -4,
    hat: true,
    ears: 'spitz',
    back: (ctx) => collar(ctx, '#17131C', '#A3182C'),
    skin(ctx, g) {
      // where the sunglasses were
      const pale = '#F7E3E2';
      for (const e of g.eyes) fill(ctx, ellipse(e.cx, e.cy + 3, 39, 30, e.cx < CX ? -0.06 : 0.06), pale);
      line(ctx, smoothOpen([[CX - 18, 246], [CX, 241], [CX + 18, 246]]), pale, 8);
      both((side) => line(ctx, smoothOpen([[CX + side * 84, 248], [CX + side * 122, 242]]), pale, 7));
      dent(ctx, CX - 74, 322, 40, 34, '#D42A2A', 0.38);
      dent(ctx, CX + 74, 322, 40, 34, '#D42A2A', 0.38);
      dent(ctx, CX, 172, 60, 30, '#D42A2A', 0.3);
      // the skin comes off
      for (const [x, y, r, s] of [[-60, 350, 13, 2], [92, 312, 11, 5], [46, 174, 12, 8], [-86, 306, 9, 11], [24, 386, 9, 14]]) {
        blotch(ctx, CX + x + 1, y + 1.6, r * 1.12, 'rgba(140,40,30,0.4)', s);
        blotch(ctx, CX + x, y, r, '#F9C9BC', s);
        blotch(ctx, CX + x + 1, y + 1, r * 0.72, '#E0705F', s);
      }
    },
    nose(ctx, g) {
      // too late for that
      const y = g.nose.tipY;
      const blob = smoothClosed([[CX - 17, y - 4], [CX - 11, y - 28], [CX - 2, y - 48], [CX + 8, y - 30], [CX + 16, y - 4], [CX + 5, y + 2], [CX - 7, y + 1]], 0.9);
      cut(ctx, blob, '#FFFFFF', -1.4, -1.6, '#D3C6CC');
      line(ctx, smoothOpen([[CX - 8, y - 10], [CX - 1, y - 16], [CX + 7, y - 11]]), '#DCD0D6', 2);
    },
    front(ctx, g) {
      strawHat(ctx, g, '#C9182F', false);
      const y = g.T + 12;
      flower(ctx, CX - 52, y - 10, 19, '#FF6F8E', '#FFD75A', 5);
      leaf(ctx, CX - 34, y - 6, 24, 0.3, '#5E9A44');
      leaf(ctx, CX - 70, y - 8, 24, 2.7, '#5E9A44');
      bat(ctx, CX + 44, y - 10, 0.9, '#17131C');
      fangs(ctx, g);
    },
  },

  // ---------------------------------------------------------------- autumn
  pilzhexe: {
    top: -12,
    hat: true,
    ears: 'spitz',
    skin(ctx, g) {
      for (const [x, y, r] of [[-92, 330, 3], [-84, 340, 2.2], [-98, 316, 2.4], [90, 300, 2.6], [98, 312, 2]]) fill(ctx, circle(CX + x, y, r), rgba('#8A5A34', 0.55));
      void g;
    },
    front(ctx, g) {
      const k = g.hwT / 108;
      const X = (dx: number) => CX + dx * k;
      const y = g.T + 14;
      // a toadstool is the best hat
      const under = new Path2D();
      under.moveTo(X(-176), y + 2);
      under.bezierCurveTo(X(-120), y + 36, X(120), y + 36, X(176), y + 2);
      under.bezierCurveTo(X(110), y - 20, X(-110), y - 20, X(-176), y + 2);
      under.closePath();
      withShadow(ctx, () => fill(ctx, under, '#A98A5E'));
      cut(ctx, under, '#F1E2C2', 0, -2, '#A98A5E');
      inside(ctx, under, () => {
        for (let i = -24; i <= 24; i++) line(ctx, smoothOpen([[X(i * 3.2), y - 12], [X(i * 7.6), y + 34]]), 'rgba(140,105,60,0.5)', 1.3);
      });
      const cap = new Path2D();
      cap.moveTo(X(-180), y + 6);
      cap.bezierCurveTo(X(-172), y - 62, X(-96), y - 112, X(0), y - 112);
      cap.bezierCurveTo(X(96), y - 112, X(172), y - 62, X(180), y + 6);
      cap.bezierCurveTo(X(120), y + 20, X(-120), y + 20, X(-180), y + 6);
      cap.closePath();
      cutOver(ctx, cap, '#D8302B', -5, -6);
      inside(ctx, cap, () => {
        for (const [a, b, rx, ry, t] of [[-104, -28, 21, 15, -0.5], [-40, -76, 17, 11, -0.2], [30, -48, 23, 17, 0.1], [104, -44, 16, 14, 0.5], [68, -88, 13, 8, 0.4], [-30, -16, 14, 10, 0], [140, -8, 12, 11, 0.7], [-146, -4, 11, 10, -0.7], [78, -8, 13, 9, 0.2], [-84, -78, 10, 7, -0.5]]) {
          fill(ctx, ellipse(X(a) + 1.6, y + b + 2.6, rx, ry, t), 'rgba(110,10,14,0.55)');
          fill(ctx, ellipse(X(a), y + b, rx, ry, t), '#FFF6E8');
          fill(ctx, ellipse(X(a) + rx * 0.2, y + b + ry * 0.3, rx * 0.62, ry * 0.5, t), 'rgba(214,190,160,0.45)');
        }
        fill(ctx, ellipse(X(-90), y - 66, 60, 16, -0.62), 'rgba(255,255,255,0.18)');
      });
      snail(ctx, X(94), y - 84, 0.86);
      // some more grow on her chin
      mushroom(ctx, CX - 84, 374, 1.05, -0.5, '#C8783A');
      mushroom(ctx, CX - 94, 360, 0.72, -0.95, '#C8783A');
      mushroom(ctx, CX - 68, 386, 0.6, -0.1, '#C8783A');
      leaf(ctx, X(-128), y - 40, 30, -0.7, '#E08A2E');
      leaf(ctx, X(-120), y - 36, 24, 0.5, '#B8492A');
    },
  },
  vogelscheuche: {
    top: -30,
    hat: true,
    ears: 'keine',
    skin(ctx, g) {
      const base = g.look.skin.base;
      sackcloth(ctx, g, base);
      // patched with whatever was there
      ctx.save();
      ctx.translate(CX + 78, 322);
      ctx.rotate(0.14);
      const patch = polygonPath([[-23, -20], [22, -23], [24, 20], [-21, 22]]);
      fill(ctx, patch, '#8E9F6A');
      inside(ctx, patch, () => {
        for (let i = -3; i < 4; i++) {
          line(ctx, smoothOpen([[i * 9, -26], [i * 9, 26]]), 'rgba(255,255,235,0.35)', 3);
          line(ctx, smoothOpen([[-26, i * 9], [26, i * 9]]), 'rgba(60,80,30,0.4)', 3);
        }
      });
      for (const [x, y, dx, dy] of [[-23, -10, 6, 0], [-22, 4, 6, 0], [-21, 16, 6, 0], [23, -12, 6, 0], [23, 4, 6, 0], [24, 14, 6, 0], [-12, -21, 0, 6], [4, -22, 0, 6], [16, -22, 0, 6], [-10, 21, 0, 6], [4, 21, 0, 6], [16, 20, 0, 6]]) line(ctx, smoothOpen([[x - dx, y - dy], [x + dx, y + dy]]), '#4A2E1A', 2);
      ctx.restore();
      seam(ctx, [[CX - 70, g.T + 34], [CX - 62, g.T + 60], [CX - 70, g.T + 86]], 5, base, '#4A2E1A');
      // the smile is only sewn on
      both((side) => seam(ctx, [[CX + side * 34, g.lips.y], [CX + side * 50, g.lips.y - 7], [CX + side * 62, g.lips.y - 18]], 3, base, '#4A2E1A'));
      dent(ctx, CX - 66, 318, 22, 20, '#D8633A', 0.4);
    },
    front(ctx, g) {
      strawHat(ctx, g, '#7A3A3A', true);
      // straw at the neck
      const r = [0.1, 0.7, 0.35, 0.9, 0.5, 0.2, 0.8];
      for (let i = 0; i < 22; i++) {
        const x = CX - 74 + i * 7;
        const len = 20 + r[i % 7] * 22;
        const a = Math.PI / 2 + (x - CX) * -0.009 + (r[(i * 3) % 7] - 0.5) * 0.9;
        const p = smoothOpen([[x, 446], [x + Math.cos(a) * len, 446 + Math.sin(a) * len]]);
        line(ctx, p, '#8A6420', 4.4);
        line(ctx, p, i % 3 ? '#E3C162' : '#F2DA92', 2.6);
      }
      crow(ctx, CX + 116, g.T + 6, 1);
    },
  },
  werwolf: {
    top: 2,
    ears: 'keine',
    eye: { white: '#F6E9B8', slit: true },
    back: (ctx, g) => furBody(ctx, g, '#6B5140'),
    skin(ctx, g) {
      tired(ctx, g, '#3A2418', 0.55);
      dent(ctx, CX, 346, 64, 42, '#D9BEA2', 0.55);
      void g;
    },
    nose(ctx, g) {
      snout(ctx, g, '#2A1D1C');
      whiskers(ctx, g);
    },
    front(ctx, g) {
      const { T } = g;
      both((side) => {
        const X = (dx: number) => CX + side * dx;
        const ear = smoothClosed([[X(38), T + 14], [X(58), T - 30], [X(104), T - 78], [X(114), T - 20], [X(112), T + 44]], 0.55);
        cutOver(ctx, ear, '#6B5140', -3, -4);
        fill(ctx, smoothClosed([[X(60), T + 8], [X(72), T - 20], [X(98), T - 54], [X(103), T - 16], [X(100), T + 26]], 0.6), '#A87264');
        for (const [a, b] of [[62, 2], [72, 0], [82, 4], [92, 10]]) line(ctx, smoothOpen([[X(a), T + b + 12], [X(a + 5), T + b - 12], [X(a + 12), T + b - 28]]), '#8C6E58', 2.2);
      });
      furFace(ctx, g, '#6B5140', 24);
      fangs(ctx, g, { len: 14 });
      fangs(ctx, g, { up: true, wide: 22, len: 9 });
    },
  },

  // ---------------------------------------------------------------- Halloween
  hexe: {
    top: -14,
    hat: true,
    ears: 'spitz',
    skin(ctx, g) {
      tired(ctx, g, '#3E5A1E', 0.4);
      both((side) => dent(ctx, CX + side * 84, 326, 32, 48, '#4F7A24', 0.42));
      void g;
    },
    nose(ctx, g) {
      wart(ctx, CX + 14, g.nose.tipY - 9, 5.6, g.look.skin.base);
    },
    front(ctx, g) {
      const hat = witchHat(ctx, g, '#46246A', '#F08A2C', '#F2CF62');
      // a web in the corner of the brim
      const [wx, wy] = [CX - 116, g.T + 30];
      const rays: Pt[] = [[wx - 44, wy + 10], [wx - 32, wy + 38], [wx - 6, wy + 52], [wx + 24, wy + 44]];
      for (const [x, y] of rays) line(ctx, smoothOpen([[wx, wy], [x, y]]), 'rgba(240,240,250,0.8)', 1.1);
      for (const k of [0.35, 0.62, 0.88]) {
        const p = new Path2D();
        rays.forEach(([x, y], i) => {
          const q: Pt = [wx + (x - wx) * k, wy + (y - wy) * k];
          if (!i) return p.moveTo(...q);
          const [px0, py0] = rays[i - 1];
          p.quadraticCurveTo(wx + ((x + px0) / 2 - wx) * k * 0.86, wy + ((y + py0) / 2 - wy) * k * 0.86, ...q);
        });
        line(ctx, p, 'rgba(240,240,250,0.75)', 1);
      }
      spider(ctx, CX + 128, g.T + 30, g.T + 104, 7.5);
      bat(ctx, hat.tip[0] - 4, hat.tip[1] - 26, 0.8, '#241B22');
    },
  },
  zombie: {
    top: 24,
    ears: 'links',
    eye: { white: '#EDE9C6', veins: true },
    skin(ctx, g) {
      tired(ctx, g, '#4A3350', 0.62);
      for (const [x, y, r] of [[-94, 336, 22], [80, 372, 15], [-66, 160, 16], [100, 278, 14]]) blotch(ctx, CX + x, y, r, rgba('#6F7F4E', 0.5), x + 400);
      seam(ctx, [[CX - 98, 284], [CX - 74, 300], [CX - 58, 324]], 5, g.look.skin.base);
      seam(ctx, [[CX + 40, 372], [CX + 60, 356], [CX + 84, 350]], 4, g.look.skin.base);
    },
    front(ctx, g) {
      brain(ctx, CX + 50, g.T + 22, 1.04, g.look.skin.base);
      // this is where the ear was
      const [x, y] = [CX + g.hwC + 3, 268];
      blotch(ctx, x, y, 17, '#5E0D1E', 6);
      blotch(ctx, x - 1, y, 11, '#B4243C', 7);
      fill(ctx, ellipse(x - 1, y + 1, 3.2, 5), '#2A0810');
      for (const [dx, len] of [[-5, 26], [2, 38], [7, 18]]) {
        line(ctx, smoothOpen([[x + dx, y + 11], [x + dx * 0.8, y + 11 + len]]), '#8E1020', 3);
        fill(ctx, circle(x + dx * 0.8, y + 12 + len, 2.4), '#8E1020');
      }
      fly(ctx, CX - 58, g.T - 26, 1);
      fly(ctx, CX - 20, g.T - 44, 0.75);
    },
  },
  vampir: {
    top: 10,
    ears: 'spitz',
    back: (ctx) => collar(ctx, '#17121B', '#A3122A'),
    skin(ctx, g) {
      tired(ctx, g, '#4A2140', 0.5);
      both((side) => dent(ctx, CX + side * 82, 330, 30, 50, '#6E5A7C', 0.42));
    },
    front(ctx, g) {
      widowsPeak(ctx, g);
      bat(ctx, CX - 74, g.T + 22, 0.95, '#6E1026');
      fangs(ctx, g);
      // a little left over from supper
      const [x, y] = [CX - 13, g.lips.y + 11];
      line(ctx, smoothOpen([[x, y], [x + 0.6, y + 16]]), '#A30F22', 2.6);
      fill(ctx, circle(x + 0.6, y + 17, 2.9), '#A30F22');
      fill(ctx, circle(x - 0.2, y + 16, 0.9), 'rgba(255,255,255,0.8)');
      // the brooch that holds the cape
      fill(ctx, circle(CX + 1, 499, 12.5), '#6E4A10');
      fill(ctx, circle(CX, 497.5, 11.5), '#EDBE4A');
      fill(ctx, circle(CX, 497.5, 7.5), '#C0182C');
      fill(ctx, ellipse(CX - 2.4, 495, 2.4, 1.5, -0.6), 'rgba(255,255,255,0.85)');
    },
  },
};
