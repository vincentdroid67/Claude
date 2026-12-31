// The frame of the mirror and the table below it: bulbs, the golden crest, every table top.
// In a file of its own, because the title page needs only this and none of the other drawings.

import { rgba } from '../game/color';

const INK = '#2A1A24';
const BRASS = '#B8862B';
const CHERRY = '#B3123B';

/** Sits on top of the golden mirror. */
export const CREST = `<svg viewBox="0 0 96 40" aria-hidden="true" focusable="false">
  <path d="M48 36C34 38 24 34 16 27 10 22 5 24 6 29c1 4 6 4 7 1M48 36c14 2 24-2 32-9 6-5 11-3 10 2-1 4-6 4-7 1" fill="none" stroke="#8C6420" stroke-width="6.5" stroke-linecap="round"/>
  <path d="M48 36C34 38 24 34 16 27 10 22 5 24 6 29c1 4 6 4 7 1M48 36c14 2 24-2 32-9 6-5 11-3 10 2-1 4-6 4-7 1" fill="none" stroke="#FFDC73" stroke-width="3.6" stroke-linecap="round"/>
  <path d="M31 31L28 11l10 8L48 4l10 15 10-8-3 20c-10 3-24 3-34 0z" fill="#F6C64B" stroke="#8C6420" stroke-width="2.2" stroke-linejoin="round"/>
  <path d="M32.5 27.5c9 2.6 22 2.6 31 0" fill="none" stroke="#8C6420" stroke-width="1.8"/>
  <circle cx="28" cy="10" r="2.8" fill="#FFF1BE" stroke="#8C6420" stroke-width="1.4"/><circle cx="48" cy="4.2" r="3" fill="#FFF1BE" stroke="#8C6420" stroke-width="1.4"/><circle cx="68" cy="10" r="2.8" fill="#FFF1BE" stroke="#8C6420" stroke-width="1.4"/>
  <circle cx="48" cy="21.5" r="3.8" fill="${CHERRY}" stroke="#8C6420" stroke-width="1.2"/><circle cx="46.8" cy="20.2" r="1.1" fill="#fff" opacity=".8"/>
</svg>`;

/** Bulb for the mirror frame. */
export function bulbSvg(color = '#FFF4D6'): string {
  return `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8" fill="${color}"/><circle cx="7.5" cy="7.5" r="2.6" fill="#fff"/></svg>`;
}

/** The glow around a mirror bulb. */
export const bulbGlow = (color: string): string => `0 0 6px 2px ${rgba(color, 0.9)}, 0 0 18px 6px ${rgba(color, 0.35)}`;

type Chips = readonly (readonly [string, number])[];

const ROSA_CHIPS: Chips = [
  [CHERRY, 7],
  [BRASS, 6],
  ['#1F4743', 6],
  ['#FBF1EA', 14],
  ['#C98E7E', 14],
  ['#F2D7CB', 12],
  [INK, 2],
];

const MINT_CHIPS: Chips = [
  ['#1F4743', 7],
  [BRASS, 5],
  ['#FBF1EA', 14],
  ['#6FB08C', 14],
  ['#E8C4B6', 10],
  [CHERRY, 3],
  [INK, 2],
];

/** The table top as CSS: base colour plus a tiling picture. All bases stay light, so dark text is easy to read. */
export function tableTop(id: string): { color: string; image: string; size: string } {
  switch (id) {
    case 'tisch-mint':
      return { color: '#CBE5D6', image: terrazzo(11, '#CBE5D6', MINT_CHIPS), size: '260px 260px' };
    case 'tisch-holz':
      return { color: '#E8C99A', image: wood(), size: '260px 260px' };
    case 'tisch-marmor':
      return { color: '#F2EEE9', image: marble(), size: '520px 420px' };
    case 'tisch-strand':
      return { color: '#E9DABD', image: driftwood(), size: '300px 300px' };
    case 'tisch-schloss':
      return { color: '#D8D2E2', image: flagstones(), size: '320px 320px' };
    default:
      return { color: '#E8C4B6', image: terrazzo(5), size: '260px 260px' };
  }
}

const svgUrl = (svg: string) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

/** Light maple boards with soft grain. */
function wood(): string {
  const size = 260;
  let lines = '';
  for (let b = 0; b < 4; b++) {
    const y0 = b * 65;
    lines += `<rect y="${y0}" width="${size}" height="65" fill="${['#E8C99A', '#E3C08C', '#ECCFA3', '#E0BD8A'][b]}"/>`;
    lines += `<path d="M0 ${y0 + 0.5}H${size}" stroke="#B98E5A" stroke-width="1.5" opacity=".55"/>`;
    for (let i = 0; i < 6; i++) {
      const y = y0 + 8 + i * 9.5;
      const a = 2 + ((b * 7 + i * 3) % 5);
      lines += `<path d="M0 ${y}C60 ${y - a} 120 ${y + a} 180 ${y}S240 ${y - a} 260 ${y}" stroke="#C99D66" stroke-width="${i % 2 ? 0.8 : 1.3}" fill="none" opacity=".45"/>`;
    }
    const kx = 40 + ((b * 97) % 180);
    lines += `<ellipse cx="${kx}" cy="${y0 + 33}" rx="9" ry="4" fill="none" stroke="#B98E5A" stroke-width="1.2" opacity=".5"/>`;
  }
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${lines}</svg>`);
}

/** Boards from the sea, bleached by the sun. Sand and small shells lie in the gaps. */
function driftwood(): string {
  const size = 300;
  let seed = 41;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const n = (v: number) => v.toFixed(1);
  let body = '';
  for (let b = 0; b < 4; b++) {
    const y0 = b * 75;
    body += `<rect y="${y0}" width="${size}" height="75" fill="${['#E9DABD', '#E2D1B1', '#EDE0C6', '#E5D5B7'][b]}"/>`;
    for (let i = 0; i < 7; i++) {
      const y = y0 + 9 + i * 9.6;
      const a = 2 + r() * 5;
      body += `<path d="M0 ${n(y)}C75 ${n(y - a)} 150 ${n(y + a)} 225 ${n(y)}S285 ${n(y - a)} ${size} ${n(y)}" stroke="#B9A17C" stroke-width="${i % 2 ? 0.7 : 1.1}" fill="none" opacity=".3"/>`;
    }
    const kx = 40 + r() * 200;
    body += `<ellipse cx="${n(kx)}" cy="${y0 + 38}" rx="11" ry="4.5" fill="#D8C5A2" stroke="#B59C76" stroke-width="1" opacity=".5"/>`;
    body += `<path d="M0 ${y0}H${size}" stroke="#A08860" stroke-width="2" opacity=".45"/>`;
    for (const x of [14, 286]) body += `<circle cx="${x}" cy="${y0 + 38}" r="2.4" fill="#8A7354" opacity=".65"/>`;
    for (let i = 0; i < 46; i++) body += `<circle cx="${n(r() * size)}" cy="${n(y0 + (r() - 0.5) * (r() < 0.6 ? 7 : 26) + 1)}" r="${n(0.7 + r() * 0.9)}" fill="${r() < 0.5 ? '#C99F5E' : '#F6E8C6'}" opacity=".85"/>`;
  }
  const shell = (x: number, y: number, s: number, turn: number, color: string) =>
    `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})"><path d="M-2.5 6C-9 2-10-6 0-9 10-6 9 2 2.500 6z" fill="${color}" stroke="#A9785F" stroke-width="1"/><path d="M0 5V-8M-1.500 5L-6-4M1.500 5L6-4" stroke="#A9785F" stroke-width=".8" fill="none" opacity=".7"/></g>`;
  body += shell(22, 77, 0.9, -20, '#F3C2AE') + shell(271, 226, 0.8, 35, '#E3D2EE');
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`);
}

/** Old stones from the castle: cracks, moss in the gaps, and drops of red wax. */
function flagstones(): string {
  const size = 320;
  let seed = 87;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const n = (v: number) => v.toFixed(1);
  // the gaps are pale: text lies on them
  let body = `<rect width="${size}" height="${size}" fill="#C3BBD1"/>`;
  const rows = [[0, 104, [0, 118, 214]], [104, 112, [62, 176, 268]], [216, 104, [30, 132, 238]]] as const;
  rows.forEach(([y, high, cuts], j) =>
    cuts.forEach((x, i) => {
      const wide = (cuts[i + 1] ?? cuts[0] + size) - x;
      // a stone that leaves the picture on the right comes in again on the left
      for (const dx of x + wide > size ? [0, -size] : [0]) {
        body += `<rect x="${x + dx + 2}" y="${y + 2}" width="${wide - 4}" height="${high - 4}" rx="7" fill="${['#D8D2E2', '#DED9E7', '#D2CBDD', '#DAD4E0'][(i + j * 2) % 4]}"/>`;
        body += `<path d="M${x + dx + 8} ${y + 3.5}H${x + dx + wide - 9}" stroke="#fff" stroke-width="1.600" opacity=".6"/><path d="M${x + dx + 8} ${y + high - 3.5}H${x + dx + wide - 9}" stroke="#8F86A2" stroke-width="1.400" opacity=".25"/>`;
      }
    }),
  );
  for (let i = 0; i < 90; i++) body += `<circle cx="${n(r() * size)}" cy="${n(r() * size)}" r="${n(0.6 + r() * 1.1)}" fill="${r() < 0.5 ? '#B9B0C8' : '#EFEBF4'}" opacity=".8"/>`;
  for (const [x, y] of [[84, 26], [196, 142], [292, 240], [60, 262]]) body += `<path d="M${x} ${y}l9 13-5 10 11 15M${x + 9} ${y + 13}l11 3 6 9" stroke="#8C829E" stroke-width="1.100" fill="none" opacity=".38" stroke-linejoin="round"/>`;
  for (const [x, y] of [[118, 104], [176, 110], [62, 214], [238, 217], [214, 101], [132, 219]]) for (let i = 0; i < 7; i++) body += `<circle cx="${n(x + (r() - 0.5) * 22)}" cy="${n(y + (r() - 0.5) * 5)}" r="${n(1.2 + r() * 1.7)}" fill="${r() < 0.5 ? '#8DA46E' : '#A9BC87'}" opacity=".75"/>`;
  for (const [x, y, k] of [[256, 62, 1], [24, 160, 0.7], [152, 286, 0.85]]) body += `<ellipse cx="${x}" cy="${y}" rx="${n(6.5 * k)}" ry="${n(5 * k)}" fill="#B8455C" opacity=".45"/><ellipse cx="${n(x + 9 * k)}" cy="${n(y + 4 * k)}" rx="${n(2.6 * k)}" ry="${n(2 * k)}" fill="#B8455C" opacity=".45"/><ellipse cx="${n(x - 2 * k)}" cy="${n(y - 1.6 * k)}" rx="${n(2.4 * k)}" ry="${n(1.2 * k)}" fill="#F3C3CC" opacity=".9"/>`;
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${body}</svg>`);
}

/** White marble with thin grey veins and one gold one. Big enough that a phone never sees it repeat. */
function marble(): string {
  const W = 520;
  const H = 420;
  let seed = 23;
  const r = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const walk = (x: number, y: number, ang: number, steps: number, bend = 0.45) => {
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    for (let i = 0; i < steps; i++) {
      ang += (r() - 0.5) * bend;
      x += Math.cos(ang) * 7;
      y += Math.sin(ang) * 7;
      d += `L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    return d;
  };
  const vein = (d: string, c: string, w: number, o: number) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" opacity="${o}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let body = `<rect width="${W}" height="${H}" fill="#F2EEE9"/>`;
  const main = [walk(-10, 60, 0.35, 90), walk(-10, 300, -0.25, 85), walk(120, 430, -1.2, 60)];
  for (const d of main) body += vein(d, '#D6CEC7', 6, 0.35) + vein(d, '#ABA39C', 1.2, 0.6);
  for (let i = 0; i < 9; i++) body += vein(walk(r() * W, r() * H, r() * Math.PI * 2, 8 + Math.floor(r() * 14), 0.7), '#BDB5AE', 0.7, 0.5);
  body += vein(walk(-10, 190, 0.1, 85, 0.35), '#D9B56A', 0.9, 0.5);
  return svgUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`);
}

/** Random terrazzo chips as a tiling SVG background. */
export function terrazzo(seed = 3, base = '#E8C4B6', chipColors: Chips = ROSA_CHIPS): string {
  let s = seed;
  const r = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const colors = chipColors;
  const pickColor = () => {
    const total = colors.reduce((a, c) => a + c[1], 0);
    let x = r() * total;
    for (const [c, w] of colors) {
      x -= w;
      if (x <= 0) return c;
    }
    return colors[0][0];
  };
  const size = 260;
  let chips = '';
  for (let i = 0; i < 150; i++) {
    const cx = r() * size;
    const cy = r() * size;
    const rad = 1.2 + r() ** 2.2 * 7;
    const n = 5 + Math.floor(r() * 3);
    const pts: string[] = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r() * 0.6;
      const d = rad * (0.6 + r() * 0.5);
      pts.push(`${(cx + Math.cos(a) * d).toFixed(1)},${(cy + Math.sin(a) * d).toFixed(1)}`);
    }
    chips += `<polygon points="${pts.join(' ')}" fill="${pickColor()}"/>`;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="${base}"/>${chips}</svg>`;
  return svgUrl(svg);
}
