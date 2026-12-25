// Tattoos for the end: first a pale stencil on the skin, then the needle brings the colours.

import { plate, type Box } from './closeup';
import type { Pt } from './geom';
import type { Motif } from '../data/motifs';

/** One piece of a picture around (0, 0), as an SVG path. */
interface Shape {
  d: string;
  /** none: only a line */
  fill?: string;
  /** how thick the dark line around it is */
  line?: number;
  /** once more on the other side */
  twice?: true;
}

const INK = '#1F1522';
const LINE = 2.4;

const round = (n: number) => Math.round(n * 10) / 10;

const dot = (x: number, y: number, r: number): string => `M${round(x - r)} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const star = (x: number, y: number, r: number, turn = 0): string =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const a = turn - Math.PI / 2 + (i / 10) * Math.PI * 2;
    const d = i % 2 ? r * 0.45 : r;
    return `${round(x + Math.cos(a) * d)} ${round(y + Math.sin(a) * d)}`;
  }).join('L')}Z`;

/** A ring of round petals. */
const petals = (x: number, y: number, r: number, n: number): string =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return dot(round(x + Math.cos(a) * r), round(y + Math.sin(a) * r), round(r * 0.52));
  }).join('');

/** A little rose: three turns of petals. */
const rosette = (x: number, y: number, r: number): Shape[] => [
  { d: petals(x, y, r * 0.72, 6), fill: '#C2123F' },
  { d: dot(x, y, round(r * 0.74)), fill: '#E33B62', line: 1.6 },
  { d: `M${round(x - r * 0.4)} ${y}c0 ${round(-r * 0.6)} ${round(r * 0.8)} ${round(-r * 0.6)} ${round(r * 0.8)} 0c0 ${round(r * 0.45)} ${round(-r * 0.55)} ${round(r * 0.45)} ${round(-r * 0.55)} ${round(r * 0.05)}`, line: 1.6 },
];

const ART: Record<Motif, Shape[]> = {
  schmetterling: [
    { d: 'M1 -26C5 -44 14 -56 27 -58', twice: true },
    { d: dot(28, -58, 2.6), fill: INK, line: 0, twice: true },
    { d: 'M4 -8C8 -40 36 -74 64 -68C84 -62 80 -24 58 -6C42 6 18 4 4 0Z', fill: '#2F6FD6', twice: true },
    { d: 'M13 -13C20 -38 42 -59 59 -56C71 -51 66 -28 49 -15C36 -6 22 -8 13 -13Z', fill: '#63CFF2', line: 1.6, twice: true },
    { d: 'M22 -16C30 -34 44 -47 55 -46C61 -42 57 -28 45 -20C37 -14 29 -13 22 -16Z', fill: '#FFF3D6', line: 1.2, twice: true },
    { d: dot(70, -52, 3.4) + dot(72, -40, 2.8) + dot(68, -29, 2.4), fill: '#FFF3D6', line: 0, twice: true },
    { d: 'M4 2C26 0 56 10 60 32C62 56 38 70 25 54C15 41 8 22 4 10Z', fill: '#8E3FB8', twice: true },
    { d: 'M13 12C28 11 46 18 49 33C50 48 36 54 28 45C20 35 15 22 13 12Z', fill: '#F28CB1', line: 1.6, twice: true },
    { d: dot(37, 33, 6), fill: '#FFF3D6', line: 1.4, twice: true },
    { d: dot(37, 33, 2.4), fill: INK, line: 0, twice: true },
    { d: 'M0 -30C7 -28 7 -16 4 -10C8 2 5 26 0 44C-5 26 -8 2 -4 -10C-7 -16 -7 -28 0 -30Z', fill: '#3A2540' },
    { d: 'M-4 2C-1 4 1 4 4 2M-4 11C-1 13 1 13 4 11M-3 20C-1 22 1 22 3 20', line: 1.4 },
  ],
  rose: [
    { d: 'M36 34C52 26 74 32 80 50C66 62 46 58 32 46Z', fill: '#3F9460', twice: true },
    { d: 'M38 42C52 42 64 45 76 50', line: 1.4, twice: true },
    { d: 'M-14 48C-18 60 -10 74 2 78C14 70 16 58 12 46Z', fill: '#3F9460' },
    { d: 'M0 50L2 72', line: 1.4 },
    { d: 'M0 -62C34 -72 64 -48 60 -16C72 16 48 48 14 50C-18 60 -56 44 -59 10C-72 -24 -38 -64 0 -62Z', fill: '#A60F35' },
    { d: 'M0 -62C-38 -64 -72 -24 -59 10C-50 -8 -37 -26 -8 -33C10 -37 24 -33 33 -24C34 -44 20 -60 0 -62Z', fill: '#E8486E' },
    { d: 'M14 50C48 48 72 16 60 -16C48 4 30 21 5 26C4 37 8 45 14 50Z', fill: '#C2123F' },
    { d: 'M-59 10C-56 44 -18 60 14 50C2 40 -22 28 -33 2C-44 0 -52 4 -59 10Z', fill: '#D82A55' },
    { d: 'M-33 2C-38 -22 -16 -38 7 -34C31 -29 40 -6 29 12C18 29 -9 29 -22 18C-29 13 -32 8 -33 2Z', fill: '#B3123B' },
    { d: 'M-20 3C-24 -14 -6 -25 10 -21C25 -16 28 2 16 12C4 20 -14 16 -20 3Z', fill: '#F0708F' },
    { d: 'M-13 1C-12 -14 7 -18 15 -8C9 -12 -1 -9 -3 -1C-4 6 4 9 11 5C3 15 -13 13 -13 1Z', fill: '#A60F35', line: 1.6 },
    { d: 'M-46 -20C-42 -36 -28 -48 -12 -51', line: 1.4 },
  ],
  herz: [
    { d: star(-62, -50, 11, 0.2), fill: '#F5C84C', line: 1.8, twice: true },
    { d: 'M0 70C-62 30 -78 -8 -66 -38C-54 -66 -16 -68 0 -38C16 -68 54 -66 66 -38C78 -8 62 30 0 70Z', fill: '#D6203F' },
    { d: 'M0 70C62 30 78 -8 66 -38C62 -48 54 -55 45 -58C60 -30 44 18 0 56Z', fill: '#A60F2E', line: 0 },
    { d: 'M-52 -32C-48 -48 -32 -54 -20 -46C-32 -46 -42 -36 -44 -20C-52 -22 -54 -26 -52 -32Z', fill: '#FFB3C0', line: 0 },
    { d: 'M54 0L80 -4L72 11L82 24L54 26Z', fill: '#E3C486', twice: true },
    { d: 'M-66 -12C-36 -22 36 -22 66 -12L66 18C36 8 -36 8 -66 18Z', fill: '#FFF3D6' },
  ],
  mond: [
    { d: dot(0, 0, 70), fill: '#24347F' },
    { d: dot(4, -6, 54), fill: '#3B52B8', line: 0 },
    { d: 'M22 -56C-18 -58 -50 -30 -48 4C-46 36 -16 56 20 48C-2 40 -14 22 -13 4L-20 -4L-13 -10C-11 -30 0 -46 22 -56Z', fill: '#F7CE55' },
    { d: 'M-37 -6C-33 1 -26 1 -23 -5M-24 15C-20 20 -15 20 -12 17', line: 2 },
    { d: dot(-32, 11, 5.4), fill: '#F29B6B', line: 0 },
    { d: star(28, -4, 21, -0.15), fill: '#FFF3D6' },
    { d: star(44, -38, 8, 0.2) + star(4, 34, 6, 0.1) + star(56, 14, 6), fill: '#FFF3D6', line: 1.4 },
    { d: 'M-67 24C-62 10 -42 12 -38 26C-32 14 -10 14 -5 30C2 18 24 18 29 33C36 24 56 24 62 34C52 58 28 70 0 70C-30 70 -56 52 -67 24Z', fill: '#C9A2E0' },
    { d: 'M-46 44C-38 34 -24 36 -20 46M6 50C14 40 28 42 32 51', line: 1.6 },
  ],
  katze: [
    { d: 'M-34 52C-12 66 12 66 34 52L36 64C12 78 -12 78 -36 64Z', fill: '#C2123F' },
    { d: dot(0, 71, 8), fill: '#F5C84C', line: 2 },
    { d: 'M-56 -66L-24 -46C-9 -53 9 -53 24 -46L56 -66C62 -38 64 -16 62 4C60 38 32 60 0 60C-32 60 -60 38 -62 4C-64 -16 -62 -38 -56 -66Z', fill: '#F2994A' },
    { d: 'M49 -51L31 -38C39 -31 46 -24 51 -15C53 -27 52 -40 49 -51Z', fill: '#F7B7C4', line: 1.6, twice: true },
    { d: 'M0 -50C5 -42 4 -32 0 -25C-4 -32 -5 -42 0 -50Z', fill: '#B55A17', line: 0 },
    { d: 'M14 -47C17 -39 15 -31 11 -27C9 -34 10 -42 14 -47ZM61 -4C53 -4 46 0 43 5C50 6 57 5 62 3ZM59 16C51 15 45 18 42 22C48 24 54 24 57 22Z', fill: '#B55A17', line: 0, twice: true },
    { d: 'M-28 26C-28 9 28 9 28 26C27 48 -27 48 -28 26Z', fill: '#FFF3E0', line: 0 },
    { d: 'M12 -5C18 -21 40 -21 45 -4C37 9 20 9 12 -5Z', fill: '#8EDB8A', twice: true },
    { d: 'M29 -16C34 -8 34 0 29 4C24 0 24 -8 29 -16Z', fill: INK, line: 0, twice: true },
    { d: dot(33, -9, 2.6), fill: '#FFFFFF', line: 0, twice: true },
    { d: 'M-9 12C-4 8 4 8 9 12C7 19 3 21 0 22C-3 21 -7 19 -9 12Z', fill: '#E0567A', line: 1.8 },
    { d: 'M0 22C0 32 14 36 20 27', twice: true },
    { d: 'M34 20L78 11M35 27L80 29M33 34L74 46', line: 1.6, twice: true },
  ],
  schaedel: [
    { d: 'M44 -56C54 -72 72 -68 78 -54C70 -44 56 -44 46 -50Z', fill: '#3F9460', line: 2, twice: true },
    { d: 'M0 -66C46 -66 66 -36 61 -2C60 12 50 18 45 25L41 52C28 62 -28 62 -41 52L-45 25C-50 18 -60 12 -61 -2C-66 -36 -46 -66 0 -66Z', fill: '#FFF6E6' },
    { d: petals(26, -3, 15, 9), fill: '#F0708F', line: 1.4, twice: true },
    { d: dot(26, -3, 13.5), fill: INK, line: 0, twice: true },
    { d: star(26, -3, 6), fill: '#F5C84C', line: 0, twice: true },
    { d: 'M0 13C6 18 9 27 6 30C3 32 1 27 0 24C-1 27 -3 32 -6 30C-9 27 -6 18 0 13Z', fill: INK, line: 0 },
    { d: 'M-31 42C-12 46 12 46 31 42M-20 35L-20 52M-10 36L-10 54M0 37L0 55M10 36L10 54M20 35L20 52', line: 1.8 },
    { d: 'M0 -36C5 -29 11 -26 11 -20C11 -14 3 -14 0 -19C-3 -14 -11 -14 -11 -20C-11 -26 -5 -29 0 -36Z', fill: '#2F9E8F', line: 1.4 },
    { d: dot(46, 20, 2.6) + dot(41, 28, 2.2) + dot(36, 35, 2), fill: '#63CFF2', line: 0, twice: true },
    { d: 'M18 -30C24 -36 34 -36 40 -29', line: 1.8, twice: true },
    ...rosette(-37, -54, 14),
    ...rosette(37, -54, 14),
    ...rosette(0, -65, 17),
  ],
};

/** What stands on the banner of the heart. */
const WORD = { y: 7, size: 25 };

/** Everything fits in here, around (0, 0). */
export const TATTOO: Box = { x: -86, y: -84, w: 172, h: 168 };

type Draw = (path: Path2D, shape: Shape) => void;

function each(ctx: CanvasRenderingContext2D, motif: Motif, draw: Draw): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of ART[motif]) {
    const path = new Path2D(s.d);
    draw(path, s);
    if (!s.twice) continue;
    ctx.save();
    ctx.scale(-1, 1);
    draw(path, s);
    ctx.restore();
  }
}

/** The finished picture around (0, 0). `word` stands on the heart. */
export function drawMotif(ctx: CanvasRenderingContext2D, motif: Motif, word: string): void {
  each(ctx, motif, (path, { fill, line = LINE }) => {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (!line) return;
    ctx.strokeStyle = INK;
    ctx.lineWidth = line;
    ctx.stroke(path);
  });
  if (motif === 'herz') write(ctx, word, INK);
}

/** Only its lines, as if it was pressed on with carbon paper. */
export function drawStencil(ctx: CanvasRenderingContext2D, motif: Motif, word: string, color: string): void {
  each(ctx, motif, (path, { line = LINE }) => {
    if (!line) return;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke(path);
  });
  if (motif === 'herz') write(ctx, word, color);
}

function write(ctx: CanvasRenderingContext2D, word: string, color: string): void {
  ctx.fillStyle = color;
  ctx.font = `800 ${WORD.size}px 'Shantell Sans', 'Comic Sans MS', sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(word, 0, WORD.y);
}

/** The same picture for a button. */
export function motifSvg(motif: Motif, word: string): string {
  const paths = ART[motif].map(({ d, fill, line = LINE, twice }) => {
    const path = `<path d="${d}" fill="${fill ?? 'none'}"${line ? ` stroke="${INK}" stroke-width="${line + 0.8}"` : ''}/>`;
    return twice ? `${path}<g transform="scale(-1 1)">${path}</g>` : path;
  });
  const text = motif === 'herz' ? `<text y="${WORD.y}" font-size="${WORD.size}" text-anchor="middle" fill="${INK}">${word}</text>` : '';
  return `<svg viewBox="${TATTOO.x} ${TATTOO.y} ${TATTOO.w} ${TATTOO.h}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths.join('')}${text}</svg>`;
}

/** pixels per unit of the painted pictures */
const Q = 4;
/** the needle works this wide */
const NIB = 12;
/** So much is enough, the rest comes by itself. */
const ENOUGH = 0.86;

/** One tattoo on its way from the stencil to all its colours. */
export class Tattoo {
  private picture = plate(TATTOO, Q);
  /** what the needle has painted so far */
  private ink = plate(TATTOO, Q);
  private spots: { at: Pt; done: boolean }[] = [];
  done = false;

  constructor(
    readonly motif: Motif,
    private word: string,
  ) {
    drawMotif(this.picture, motif, word);
    const { x, y, w, h } = TATTOO;
    const small = plate(TATTOO, 0.125);
    small.drawImage(this.picture.canvas, x, y, w, h);
    const { data, width } = small.getImageData(0, 0, small.canvas.width, small.canvas.height);
    for (let i = 3; i < data.length; i += 4) {
      const n = (i - 3) / 4;
      if (data[i] > 90) this.spots.push({ at: [x + ((n % width) + 0.5) * 8, y + (Math.floor(n / width) + 0.5) * 8], done: false });
    }
  }

  /** 0 only the stencil .. 1 finished */
  get share(): number {
    return this.done ? 1 : this.spots.filter((s) => s.done).length / this.spots.length;
  }

  /** The needle goes from a to b. Returns whether something new came on the skin. */
  sting(ax: number, ay: number, bx: number, by: number): boolean {
    if (this.done) return false;
    const c = this.ink;
    const { x, y, w, h } = TATTOO;
    c.save();
    c.beginPath();
    const a = Math.atan2(by - ay, bx - ax);
    c.arc(ax, ay, NIB, a + Math.PI / 2, a - Math.PI / 2);
    c.arc(bx, by, NIB, a - Math.PI / 2, a + Math.PI / 2);
    c.closePath();
    c.clip();
    // only once in every place: the edges stay as fine as they are
    c.clearRect(x, y, w, h);
    c.drawImage(this.picture.canvas, x, y, w, h);
    c.restore();
    const long = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    let fresh = false;
    for (const s of this.spots) {
      if (s.done) continue;
      const t = Math.max(0, Math.min(1, ((s.at[0] - ax) * (bx - ax) + (s.at[1] - ay) * (by - ay)) / long));
      if (Math.hypot(ax + (bx - ax) * t - s.at[0], ay + (by - ay) * t - s.at[1]) > NIB) continue;
      s.done = fresh = true;
    }
    if (this.share >= ENOUGH) this.done = true;
    return fresh;
  }

  /** `finish` 0 .. 1: the last bits come by themselves */
  draw(ctx: CanvasRenderingContext2D, stencil: string, finish: number): void {
    const { x, y, w, h } = TATTOO;
    if (finish < 1) {
      drawStencil(ctx, this.motif, this.word, stencil);
      ctx.drawImage(this.ink.canvas, x, y, w, h);
    }
    if (!this.done) return;
    ctx.save();
    ctx.globalAlpha *= finish;
    ctx.drawImage(this.picture.canvas, x, y, w, h);
    ctx.restore();
  }
}
