// The side of the head, close up: hair, one big ear, and what does not belong in it.
// Ear space is about 400 x 520 units, the ear stands in the middle. The face is on the right.

import { circle, ellipse, smoothClosed, smoothOpen, type Pt } from './geom';
import { px, ribbon, type Look } from './face';
import { darken, lighten, luminance, mix, rgba } from '../game/color';
import { makeRng, range, type Rng } from '../game/rng';

/** where the hole is */
export const CANAL: Pt = [226, 273];
/** where the earring goes through */
const HOLE: Pt = [184, 412];

const OUTLINE: Pt[] = [
  [262, 178], [270, 130], [250, 86], [204, 61], [150, 66], [105, 100], [80, 158], [77, 225], [90, 288],
  [108, 340], [124, 390], [150, 430], [188, 444], [222, 426], [238, 386], [243, 345], [260, 312], [266, 262], [262, 215],
];
/** everything inside the rolled rim */
const INSIDE: Pt[] = [
  [247, 184], [250, 138], [230, 104], [193, 89], [150, 97], [119, 129], [103, 180], [102, 236], [113, 290],
  [130, 330], [156, 354], [192, 364], [226, 356], [246, 326], [250, 262], [248, 215],
];
const BOWL: Pt[] = [[174, 200], [210, 184], [242, 194], [252, 240], [247, 300], [226, 342], [194, 342], [166, 314], [155, 268], [160, 228]];
const TRAGUS: Pt[] = [[276, 226], [254, 234], [241, 250], [237, 273], [242, 296], [257, 311], [276, 312], [284, 268]];

/** Path2D exists only in the browser, the tests load the game too. */
const lazy = (make: () => Path2D): (() => Path2D) => {
  let path: Path2D | null = null;
  return () => (path ??= make());
};
const outline = lazy(() => smoothClosed(OUTLINE));
export const inside = lazy(() => smoothClosed(INSIDE));
const bowl = lazy(() => smoothClosed(BOWL));
const ridge = lazy(() => {
  const p = ribbon([[180, 350], [150, 314], [139, 264], [143, 216], [160, 180], [192, 161], [240, 164]], [26, 34, 36, 34, 32, 24, 12]);
  p.addPath(ribbon([[152, 200], [164, 162], [184, 130], [208, 110]], [30, 26, 21, 8]));
  return p;
});

function paper(ctx: CanvasRenderingContext2D, shape: Path2D, fill: string, dark: string, dx: number, dy: number): void {
  ctx.fillStyle = dark;
  ctx.fill(shape);
  ctx.save();
  ctx.clip(shape);
  ctx.translate(dx, dy);
  ctx.fillStyle = fill;
  ctx.fill(shape);
  ctx.restore();
}

/** The head from the side with the ear, everything that lies behind the wax. */
export function drawSide(ctx: CanvasRenderingContext2D, look: Look): void {
  const s = look.skin;
  const r = makeRng((look.seed ^ 0xea5) >>> 0);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // cheek and neck fill the whole mirror
  ctx.fillStyle = s.base;
  ctx.fillRect(-600, -400, 1600, 1400);
  const glow = ctx.createRadialGradient(350, 190, 20, 350, 190, 230);
  glow.addColorStop(0, rgba(s.light, 0.55));
  glow.addColorStop(1, rgba(s.light, 0));
  ctx.fillStyle = glow;
  ctx.fillRect(-600, -400, 1600, 1400);
  const neck = smoothClosed([[236, 430], [292, 474], [380, 506], [620, 560], [620, 1000], [-600, 1000], [-600, 380], [90, 380]]);
  ctx.save();
  ctx.shadowColor = rgba(darken(s.shade, 0.3), 0.55);
  ctx.shadowBlur = px(16);
  ctx.fillStyle = mix(s.base, s.shade, 0.62);
  ctx.fill(neck);
  ctx.restore();

  drawHair(ctx, look, r);
  if (look.earrings === 'creolen') hoop(ctx, look.earringColor, 0, Math.PI * 2);

  // the ear throws its shadow back on the hair and the neck, not on the cheek it grows out of
  ctx.save();
  ctx.clip(sidePath([[-600, -400], [330, -400], [292, 110], [264, 180], [262, 215], [266, 262], [260, 312], [243, 345], [240, 386], [262, 440], [262, 1000], [-600, 1000]]));
  ctx.shadowColor = 'rgba(35,12,8,0.5)';
  ctx.shadowBlur = px(15);
  ctx.shadowOffsetX = px(-3);
  ctx.shadowOffsetY = px(9);
  ctx.fillStyle = s.base;
  ctx.fill(outline());
  ctx.restore();
  ctx.fillStyle = s.base;
  ctx.fill(outline());

  // inside the rim: it throws a shadow into the fold
  const deep = darken(s.shade, 0.2);
  paper(ctx, inside(), mix(s.base, s.shade, 0.75), deep, 9, 10);
  ctx.save();
  ctx.clip(inside());
  // the ridge
  ctx.save();
  ctx.translate(5, 6);
  ctx.fillStyle = darken(s.shade, 0.12);
  ctx.fill(ridge());
  ctx.restore();
  ctx.fillStyle = mix(s.base, s.shade, 0.12);
  ctx.fill(ridge());
  shine(ctx, s.light, [[141, 322], [130, 266], [134, 216], [152, 176], [178, 158]], 7);
  // the bowl goes down to the hole
  const hollow = ctx.createRadialGradient(CANAL[0], CANAL[1], 14, CANAL[0] - 14, CANAL[1] - 8, 96);
  hollow.addColorStop(0, darken(s.shade, 0.55));
  hollow.addColorStop(0.45, darken(s.shade, 0.24));
  hollow.addColorStop(1, darken(s.shade, 0.06));
  ctx.fillStyle = hollow;
  ctx.fill(bowl());
  ctx.save();
  ctx.clip(bowl());
  ctx.strokeStyle = rgba(darken(s.shade, 0.4), 0.55);
  ctx.lineWidth = 9;
  ctx.stroke(smoothOpen([[158, 300], [150, 262], [158, 222], [178, 196], [212, 180]]));
  ctx.restore();
  ctx.restore();
  // the rim runs down into the bowl
  const root = ribbon([[258, 178], [240, 203], [214, 222], [184, 232]], [24, 22, 16, 5]);
  ctx.save();
  ctx.clip(inside());
  ctx.translate(2, 6);
  ctx.fillStyle = rgba(darken(s.shade, 0.35), 0.7);
  ctx.fill(root);
  ctx.restore();
  ctx.fillStyle = s.base;
  ctx.fill(root);
  shine(ctx, s.light, [[250, 188], [228, 209], [200, 223]], 5);
  // the hole
  ctx.fillStyle = '#1B0906';
  ctx.fill(ellipse(CANAL[0], CANAL[1], 20, 26, 0.12));

  // the bump at the bottom of the bowl, flat towards the lobe
  const bump = smoothClosed([[140, 352], [162, 343], [186, 331], [208, 334], [226, 348], [238, 372], [190, 392], [142, 378]]);
  ctx.save();
  ctx.clip(inside());
  ctx.shadowColor = rgba(darken(s.shade, 0.5), 0.7);
  ctx.shadowBlur = px(7);
  ctx.shadowOffsetY = px(-3);
  ctx.fillStyle = s.base;
  ctx.fill(bump);
  ctx.restore();
  ctx.fillStyle = s.base;
  ctx.fill(bump);
  shine(ctx, s.light, [[168, 348], [188, 339], [207, 342]], 6);

  // the rim is a bit red, and darker towards the neck
  ctx.save();
  ctx.clip(outline());
  const edge = ctx.createRadialGradient(196, 236, 96, 188, 240, 200);
  edge.addColorStop(0, rgba(s.blush, 0));
  edge.addColorStop(1, rgba(s.blush, 0.5));
  ctx.fillStyle = edge;
  ctx.fill(sidePath([[40, 40], [238, 40], [262, 178], [262, 300], [243, 345], [240, 460], [40, 460]]));
  ctx.strokeStyle = rgba(s.shade, 0.8);
  ctx.lineWidth = 15;
  ctx.stroke(smoothOpen([[70, 200], [82, 290], [100, 342], [116, 394], [146, 440], [190, 452], [232, 430], [250, 372]]));
  ctx.restore();
  shine(ctx, s.light, [[94, 232], [95, 164], [118, 112], [156, 80], [204, 75], [242, 98]], 8);
  ctx.fillStyle = rgba(s.light, 0.55);
  ctx.fill(ellipse(156, 396, 9, 19, -0.28));

  drawEarring(ctx, look);
}

/** Light on a raised edge, thin at both ends. */
function shine(ctx: CanvasRenderingContext2D, light: string, pts: Pt[], w: number): void {
  ctx.fillStyle = rgba(light, 0.75);
  ctx.fill(ribbon(pts, pts.map((_, i) => (i && i < pts.length - 1 ? w : 1))));
}

const sidePath = (pts: Pt[]): Path2D => {
  const p = new Path2D();
  pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
};

/** The flap in front of the hole. It lies over everything that comes out. */
export function drawTragus(ctx: CanvasRenderingContext2D, look: Look): void {
  const s = look.skin;
  const flap = smoothClosed(TRAGUS);
  // only its free edge throws a shadow
  ctx.save();
  ctx.clip(inside());
  ctx.shadowColor = 'rgba(20,4,2,0.75)';
  ctx.shadowBlur = px(9);
  ctx.shadowOffsetX = px(-4);
  ctx.shadowOffsetY = px(4);
  ctx.fillStyle = s.base;
  ctx.fill(flap);
  ctx.restore();
  const soft = ctx.createLinearGradient(236, 0, 280, 0);
  soft.addColorStop(0, s.base);
  soft.addColorStop(0.6, s.base);
  soft.addColorStop(1, rgba(s.base, 0));
  ctx.fillStyle = soft;
  ctx.fill(flap);
  ctx.fillStyle = rgba(s.shade, 0.75);
  ctx.fill(ribbon([[240, 284], [246, 299], [258, 308], [272, 309]], [1, 4, 3, 0.5]));
  shine(ctx, s.light, [[260, 239], [248, 252], [244, 274]], 6);
  // hairs that nobody talks about
  const r = makeRng((look.seed ^ 0x4a1) >>> 0);
  const natural = luminance(look.browColor) > 0.5 ? darken(look.browColor, 0.3) : look.browColor;
  ctx.strokeStyle = rgba(natural, 0.85);
  ctx.lineWidth = 1.3;
  for (let i = 0; i < (look.age > 45 ? 13 : 6); i++) {
    const y = range(r, 254, 300);
    const l = range(r, 9, 17);
    const x = 241 + Math.abs(y - 274) * 0.12;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - l * 0.6, y + range(r, -3, 4), x - l, y + range(r, 1, 9));
    ctx.stroke();
  }
}

function hoop(ctx: CanvasRenderingContext2D, metal: string, from: number, to: number): void {
  const [x, y] = HOLE;
  const arc = (color: string, w: number, a: number, b: number, dx = 0) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.ellipse(x + dx, y + 48, 33, 48, 0, a, b);
    ctx.stroke();
  };
  ctx.save();
  ctx.shadowColor = 'rgba(30,10,8,0.45)';
  ctx.shadowBlur = px(5);
  ctx.shadowOffsetY = px(3);
  arc(darken(metal, 0.35), 8.5, from, to);
  ctx.restore();
  arc(metal, 6, from, to);
  arc(rgba(lighten(metal, 0.7), 0.9), 1.8, Math.max(from, -Math.PI * 0.42), Math.min(to, Math.PI * 0.2), -1);
}

function drawEarring(ctx: CanvasRenderingContext2D, look: Look): void {
  const [x, y] = HOLE;
  const metal = look.earringColor;
  ctx.fillStyle = rgba(darken(look.skin.shade, 0.35), 0.9);
  ctx.fill(ellipse(x, y, 3.4, 4.2));
  if (look.earrings === 'keine') return;
  ctx.save();
  ctx.shadowColor = 'rgba(30,10,8,0.45)';
  ctx.shadowBlur = px(5);
  ctx.shadowOffsetY = px(3);
  const ball = (cx: number, cy: number, r: number) => {
    const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, 0.5, cx, cy, r);
    g.addColorStop(0, lighten(metal, 0.75));
    g.addColorStop(0.5, metal);
    g.addColorStop(1, darken(metal, 0.45));
    ctx.fillStyle = g;
    ctx.fill(circle(cx, cy, r));
  };
  if (look.earrings === 'stecker') ball(x, y, 11);
  else if (look.earrings === 'creolen') {
    // only the front half lies on the lobe
    ctx.restore();
    ctx.save();
    hoop(ctx, metal, -Math.PI / 2, Math.PI * 0.5);
  } else {
    const drop = smoothClosed([[x, y + 14], [x + 13, y + 46], [x + 15, y + 60], [x, y + 76], [x - 15, y + 60], [x - 13, y + 46]]);
    const g = ctx.createLinearGradient(x - 15, 0, x + 15, 0);
    g.addColorStop(0, lighten(metal, 0.5));
    g.addColorStop(0.5, metal);
    g.addColorStop(1, darken(metal, 0.45));
    ctx.fillStyle = g;
    ctx.fill(drop);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill(ellipse(x - 5, y + 50, 2.4, 9, 0.15));
    ball(x, y, 7);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ hair

type Tuft = 'kurz' | 'lang' | 'locken' | 'zopf' | 'braids';

/** How the hair lies around the ear. Whoever hides her ears has tucked it back now. */
const TUFT: Record<Look['hair'], Tuft | null> = {
  glatze: null,
  kurz: 'kurz',
  pixie: 'kurz',
  afro: 'locken',
  locken: 'locken',
  dutt: 'zopf',
  zopf: 'zopf',
  kopftuch: 'zopf',
  zoepfe: 'braids',
  bob: 'lang',
  lang: 'lang',
  wellen: 'lang',
};

function drawHair(ctx: CanvasRenderingContext2D, look: Look, r: Rng): void {
  const tuft = TUFT[look.hair];
  const base = look.hairColor;
  const bright = luminance(base) > 0.3;
  const dark = darken(base, bright ? 0.24 : 0.36);
  const light = luminance(base) < 0.03 ? mix(base, '#8a8fa8', 0.35) : lighten(base, bright ? 0.18 : 0.28);
  if (!tuft) {
    // shaved: a shadow of stubble
    ctx.fillStyle = rgba(mix(look.skin.shade, '#4a4550', 0.55), 0.4);
    ctx.fill(smoothClosed([[-600, -400], [700, -400], [420, 40], [330, 92], [286, 150], [230, 120], [90, 180], [62, 330], [-600, 520]]));
    ctx.fillStyle = rgba(look.browColor, 0.5);
    for (let i = 0; i < 420; i++) {
      const [x, y] = [range(r, -140, 420), range(r, -150, 400)];
      if (x > 285 && y > 120 - (x - 285) * 0.7) continue;
      ctx.fill(circle(x, y, 1));
    }
    return;
  }
  const short = tuft === 'kurz';
  const falls = tuft === 'lang' || tuft === 'braids';
  // the hairline: over the temple, behind the ear, then down to the neck
  const line: Pt[] = [[640, -60], [470, 34], [378, 84], [318, 104], [292, 148], [288, 196], [276, 170], [240, 130], [150, 120], [84, 210], [88, 330]];
  const end: Pt[] = falls ? [[116, 430], [128, 560], [120, 1000], [-600, 1000]] : short ? [[84, 372], [40, 412], [-60, 430], [-600, 430]] : [[92, 400], [70, 452], [-20, 470], [-600, 470]];
  const shape = smoothClosed([[-600, -400], [640, -400], ...line, ...end], 0.7);
  ctx.save();
  ctx.shadowColor = 'rgba(40,14,10,0.42)';
  ctx.shadowBlur = px(12);
  ctx.shadowOffsetY = px(5);
  ctx.fillStyle = base;
  ctx.fill(shape);
  ctx.restore();
  const strand = (pts: Pt[], color: string, w: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.stroke(smoothOpen(pts));
  };
  if (tuft === 'locken') {
    for (let i = 0; i < 210; i++) {
      const a = i < 90 ? line[1 + (i % (line.length - 2))] : null;
      // curls along the hairline, then everywhere behind it
      const x = a ? a[0] + range(r, -26, 8) : range(r, -150, 380);
      const y = a ? a[1] + range(r, -24, 6) : range(r, -170, 440);
      if (!a && (x > 292 ? y > 88 - (x - 292) * 0.45 : x > 84 && y > 116)) continue;
      const size = range(r, 7, 15);
      ctx.fillStyle = rgba(base, 1);
      ctx.fill(circle(x, y, size * 0.95));
      ctx.strokeStyle = i % 3 ? rgba(dark, 0.75) : rgba(light, 0.7);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      const from = r() * 6;
      ctx.arc(x, y, size * 0.72, from, from + 4.2);
      ctx.stroke();
    }
    return;
  }
  ctx.save();
  if (!short) ctx.clip(shape);
  if (tuft === 'braids') {
    for (let i = 0; i < 9; i++) {
      const k = i * 30;
      const way = sample([[430 - k * 0.2, 30 - k], [300, 60 - k], [150 - k * 0.3, 70 - k * 0.9], [58 - k * 0.8, 170 - k * 0.4], [44 - k * 0.9, 330], [66 - k, 470], [60 - k, 700]], 46);
      strand(way, dark, 25);
      strand(way, base, 20);
      ctx.strokeStyle = rgba(light, 0.55);
      ctx.lineWidth = 3;
      way.forEach(([x, y], j) => {
        if (!j || j >= way.length) return;
        const [ax, ay] = way[j - 1];
        const d = Math.hypot(x - ax, y - ay) || 1;
        const [nx, ny] = [(-(y - ay) / d) * 8, ((x - ax) / d) * 8];
        const side = j % 2 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(x + nx * side, y + ny * side);
        ctx.quadraticCurveTo(x + (x - ax) * 0.4, y + (y - ay) * 0.4, x - nx * side * 0.3, y - ny * side * 0.3);
        ctx.stroke();
      });
    }
    ctx.restore();
    return;
  }
  const n = short ? 420 : 60;
  for (let i = 0; i < n; i++) {
    const color = i % 3 === 0 ? rgba(light, 0.5) : rgba(dark, 0.6);
    const u = r();
    if (short) {
      // short hairs, all pointing back and down, a few over the edge
      const k = 1 + Math.floor(u * (line.length - 2));
      const t = r();
      const deep = i < 90 ? 0 : range(r, 0, 260);
      const x = line[k][0] * (1 - t) + line[k + 1 < line.length ? k + 1 : k][0] * t - deep;
      const y = line[k][1] * (1 - t) + line[k + 1 < line.length ? k + 1 : k][1] * t - deep * range(r, -0.3, 0.8);
      if (y > 405 || (x > 96 && y > 150 && x < 280)) continue;
      const l = range(r, 16, 32);
      strand([[x, y], [x - l * 0.55, y + l * 0.18], [x - l, y + l * 0.6]], i < 90 ? base : color, 2.6);
      continue;
    }
    const k = u * 190;
    const wave = look.hair === 'wellen' ? 13 : 3;
    const back: Pt[] = falls
      ? [[60 - k * 0.8, 200 - k * 0.2], [66 - k * 0.8 + wave, 320], [88 - k - wave, 440], [84 - k + wave, 560], [90 - k, 760]]
      : [[40 - k * 0.7, 130 - k * 0.55], [-70 - k * 0.3, 190 - k * 0.4], [-260, 210 - k * 0.3]];
    strand([[400 + u * 40, 66 - k * 1.05], [318, 96 - k], [230 - k * 0.1, 104 - k], [130 - k * 0.3, 118 - k * 0.8], ...back], color, range(r, 1.4, 3.6));
  }
  if (tuft === 'zopf')
    for (let i = 0; i < 26; i++) {
      // from the neck up to the back
      const u = i / 26;
      strand([[88 - u * 30, 400 - u * 90 + 46], [40 - u * 40, 380 - u * 150], [-120, 270 - u * 150], [-300, 220 - u * 130]], i % 3 ? rgba(dark, 0.6) : rgba(light, 0.45), 2);
    }
  ctx.restore();
  // baby hair at the temple
  for (let i = 0; i < 14; i++) {
    const y = range(r, 112, 200);
    strand([[288 + range(r, -4, 5), y], [294 + range(r, 0, 8), y + 10], [290 + range(r, -4, 8), y + range(r, 16, 28)]], rgba(base, 0.75), 1.5);
  }
}

function sample(pts: Pt[], n: number): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * (pts.length - 1);
    const k = Math.min(pts.length - 2, Math.floor(t));
    const f = t - k;
    const p = (j: number) => pts[Math.max(0, Math.min(pts.length - 1, j))];
    const [a, b, c, d] = [p(k - 1), p(k), p(k + 1), p(k + 2)];
    const at = (m: 0 | 1) => 0.5 * (2 * b[m] + (c[m] - a[m]) * f + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * f * f + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * f * f * f);
    out.push([at(0), at(1)]);
  }
  return out;
}
