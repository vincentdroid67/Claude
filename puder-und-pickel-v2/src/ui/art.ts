// Flat paper-cut drawings for everything on the table. All SVG, all made here.

import type { Drawing } from '../data/catalog';
import type { Decor } from '../data/decor';
import type { Glyph } from '../game/stickers';
import { darken, lighten, mix, rgba } from '../game/color';
import { browParts, browShape, type BrowType } from '../data/brows';
import { LETTERS, PETRA_SIGN, TUBES } from '../data/petra';
import { AWAY_GLYPHS } from './away-glyphs';

const INK = '#2A1A24';
const BRASS = '#B8862B';
const BRASS_D = '#8C6420';
const BRASS_L = '#E2B85A';
const CHERRY = '#B3123B';

export const shadow = (cx = 50, w = 30): string => `<ellipse cx="${cx}" cy="93" rx="${w}" ry="4.2" fill="rgba(42,26,36,.2)"/>`;

export function wrap(body: string, label = ''): string {
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">${body}</svg>${label}`;
}

function bottle(c: string[]): string {
  const liquid = c[0];
  return wrap(`${shadow(50, 26)}
    <rect x="27" y="33" width="46" height="59" rx="10" fill="${darken(liquid, 0.25)}"/>
    <rect x="29" y="35" width="42" height="55" rx="9" fill="${liquid}"/>
    <rect x="29" y="35" width="42" height="12" rx="6" fill="rgba(255,255,255,.35)"/>
    <rect x="34" y="50" width="5" height="33" rx="2.5" fill="rgba(255,255,255,.45)"/>
    <rect x="41" y="23" width="18" height="12" rx="2" fill="${INK}"/>
    <rect x="47" y="12" width="6" height="12" fill="${INK}"/>
    <path d="M38 7h22a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H38z" fill="${INK}"/>
    <rect x="43" y="25" width="3" height="8" rx="1.5" fill="rgba(255,255,255,.25)"/>`);
}

function stick(c: string[]): string {
  return wrap(`${shadow(50, 16)}
    <path d="M40 30h20v58a4 4 0 0 1-4 4H44a4 4 0 0 1-4-4z" fill="${BRASS_D}"/>
    <path d="M41 30h18v57a3 3 0 0 1-3 3H44a3 3 0 0 1-3-3z" fill="${BRASS}"/>
    <rect x="44" y="34" width="3" height="50" rx="1.5" fill="${BRASS_L}"/>
    <path d="M43 30V16c0-4 3-7 7-7s7 3 7 7v14z" fill="${darken(c[0], 0.15)}"/>
    <path d="M44 30V16c0-3 2.5-6 6-6s6 3 6 6v14z" fill="${c[0]}"/>
    <rect x="46" y="13" width="2.5" height="14" rx="1.2" fill="rgba(255,255,255,.4)"/>
    <rect x="39" y="28" width="22" height="5" rx="1" fill="${INK}"/>`);
}

function compact(c: string[]): string {
  const n = c.length;
  let pan = '';
  if (n === 1) pan = `<circle cx="50" cy="66" r="21" fill="${c[0]}"/>`;
  else {
    // one stripe per shade, like a blush trio
    const w = 42 / n;
    pan = `<clipPath id="pan${n}"><circle cx="50" cy="66" r="21"/></clipPath><g clip-path="url(#pan${n})">${c
      .map((col, i) => `<rect x="${29 + i * w}" y="45" width="${w + 0.5}" height="42" fill="${col}"/>`)
      .join('')}</g>`;
  }
  return wrap(`${shadow(50, 30)}
    <ellipse cx="50" cy="34" rx="27" ry="22" fill="${INK}"/>
    <ellipse cx="50" cy="34" rx="21" ry="16.5" fill="#CFE3E2"/>
    <path d="M33 30c5-8 16-11 26-7" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/>
    <circle cx="50" cy="66" r="28" fill="${darken(INK, 0.2)}"/>
    <circle cx="50" cy="65" r="27" fill="${INK}"/>
    <circle cx="50" cy="66" r="22.5" fill="${BRASS}"/>
    ${pan}
    <path d="M36 58c4-5 10-7 16-7" stroke="rgba(255,255,255,.5)" stroke-width="3" fill="none" stroke-linecap="round"/>`);
}

function palette(c: string[]): string {
  const pans = c.slice(0, 4);
  const pos: [number, number][] = [
    [22, 36],
    [52, 36],
    [22, 62],
    [52, 62],
  ];
  return wrap(`${shadow(50, 38)}
    <rect x="11" y="25" width="78" height="66" rx="8" fill="${darken(INK, 0.2)}"/>
    <rect x="11" y="23" width="78" height="66" rx="8" fill="${INK}"/>
    ${pans
      .map((col, i) => {
        const [x, y] = pos[i];
        return `<rect x="${x}" y="${y}" width="26" height="22" rx="4" fill="${darken(c[i], 0.25)}"/>
          <rect x="${x + 1.5}" y="${y + 1.5}" width="23" height="19" rx="3" fill="${col}"/>
          <path d="M${x + 5} ${y + 7}q5-4 11-2" stroke="rgba(255,255,255,.45)" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
      })
      .join('')}
    <rect x="44" y="27" width="12" height="3" rx="1.5" fill="${BRASS}"/>`);
}

function pencil(c: string[]): string {
  const body = c[0] === '#141012' || c[0] === '#33211A' ? '#3A2733' : darken(c[0], 0.05);
  return wrap(`${shadow(52, 36)}
    <g transform="rotate(-38 50 55)">
      <rect x="18" y="48" width="56" height="13" rx="2" fill="${darken(body, 0.25)}"/>
      <rect x="18" y="48" width="56" height="10" rx="2" fill="${body}"/>
      <rect x="22" y="50" width="48" height="2.4" rx="1.2" fill="rgba(255,255,255,.3)"/>
      <rect x="12" y="48" width="8" height="13" rx="2" fill="${BRASS}"/>
      <path d="M74 48l14 6.5L74 61z" fill="#E8C9A0"/>
      <path d="M83 51.6l6 2.9-6 2.9z" fill="${c[0]}"/>
    </g>`);
}

function wand(c: string[]): string {
  return wrap(`${shadow(50, 34)}
    <g transform="rotate(-30 50 55)">
      <rect x="14" y="44" width="46" height="16" rx="7" fill="${darken(CHERRY, 0.3)}"/>
      <rect x="14" y="43" width="46" height="14" rx="7" fill="${CHERRY}"/>
      <rect x="20" y="46" width="30" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
      <rect x="58" y="44" width="10" height="14" rx="2" fill="${INK}"/>
    </g>
    <g transform="rotate(-30 50 55) translate(0 22)">
      <rect x="40" y="48" width="32" height="3" rx="1.5" fill="${INK}"/>
      <rect x="70" y="44.5" width="16" height="10" rx="5" fill="${c[0]}"/>
      ${Array.from({ length: 7 }, (_, i) => `<rect x="${71 + i * 2.2}" y="42.5" width="1.1" height="14" fill="${c[0]}"/>`).join('')}
    </g>`);
}

function tube(c: string[]): string {
  return wrap(`${shadow(50, 17)}
    <rect x="37" y="50" width="26" height="42" rx="3" fill="${BRASS_D}"/>
    <rect x="37" y="50" width="26" height="40" rx="3" fill="${BRASS}"/>
    <rect x="41" y="53" width="4" height="34" rx="2" fill="${BRASS_L}"/>
    <rect x="40" y="40" width="20" height="12" rx="1.5" fill="${INK}"/>
    <path d="M42 41V22c0-6 4-11 9-14 4 2 7 6 7 11v22z" fill="${darken(c[0], 0.22)}"/>
    <path d="M43 41V22c0-5 3.5-9.5 8-12.5 3 1.8 6 5 6 9.5v22z" fill="${c[0]}"/>
    <path d="M46 38V22c0-3 1.5-6 3.5-8" stroke="rgba(255,255,255,.45)" stroke-width="2.4" fill="none" stroke-linecap="round"/>`);
}

function gloss(c: string[]): string {
  const liquid = c[0] === '#F7E7EC' ? '#F3BCCB' : c[0];
  return wrap(`${shadow(50, 16)}
    <rect x="38" y="38" width="24" height="54" rx="8" fill="${mix(liquid, '#ffffff', 0.15)}" opacity=".95"/>
    <rect x="41" y="44" width="18" height="44" rx="6" fill="${liquid}"/>
    <rect x="43" y="46" width="4" height="38" rx="2" fill="rgba(255,255,255,.6)"/>
    <rect x="40" y="8" width="20" height="32" rx="4" fill="${INK}"/>
    <rect x="43" y="11" width="3" height="25" rx="1.5" fill="rgba(255,255,255,.25)"/>`);
}

function jar(c: string[]): string {
  const dots = Array.from({ length: 16 }, (_, i) => {
    const x = 33 + ((i * 37) % 34);
    const y = 56 + ((i * 23) % 28);
    return `<circle cx="${x}" cy="${y}" r="${1 + (i % 3) * 0.7}" fill="${i % 4 === 0 ? '#ffffff' : c[i % c.length]}"/>`;
  }).join('');
  return wrap(`${shadow(50, 25)}
    <rect x="26" y="46" width="48" height="46" rx="10" fill="${mix(c[0], INK, 0.35)}"/>
    <rect x="28" y="48" width="44" height="42" rx="9" fill="${c[0]}"/>
    ${dots}
    <rect x="32" y="52" width="4" height="30" rx="2" fill="rgba(255,255,255,.4)"/>
    <rect x="24" y="34" width="52" height="15" rx="4" fill="${INK}"/>
    <rect x="28" y="37" width="44" height="3" rx="1.5" fill="rgba(255,255,255,.2)"/>`);
}

function pot(c: string[]): string {
  const gem = (x: number, y: number, s: number, col: string) =>
    `<path d="M${x} ${y - s}l${s * 0.9} ${s * 0.6}v${s * 0.9}L${x} ${y + s}l${-s * 0.9} ${-s * 0.5}v${-s * 0.9}z" fill="${col}"/>
     <path d="M${x} ${y - s}l${s * 0.9} ${s * 0.6}L${x} ${y}z" fill="rgba(255,255,255,.6)"/>`;
  return wrap(`${shadow(50, 32)}
    <ellipse cx="50" cy="72" rx="32" ry="18" fill="${BRASS_D}"/>
    <ellipse cx="50" cy="68" rx="32" ry="17" fill="${BRASS}"/>
    <ellipse cx="50" cy="66" rx="27" ry="13" fill="${INK}"/>
    ${gem(40, 64, 6, c[0])}${gem(55, 62, 7, c[c.length - 1])}${gem(48, 70, 5, c[0])}${gem(62, 69, 4.5, c[0])}${gem(34, 70, 4, c[c.length - 1])}`);
}

/** A pair of false lashes on their paper card. */
function lashes(c: string[]): string {
  const fringe = (cx: number, flip: number) =>
    Array.from({ length: 9 }, (_, i) => {
      const t = i / 8;
      const x = cx + (t - 0.5) * 26 * flip;
      const y = 60 - Math.sin(t * Math.PI) * 5;
      const len = 9 + Math.sin(t * Math.PI) * 9;
      return `<path d="M${x.toFixed(1)} ${y.toFixed(1)}q${(2 * flip).toFixed(1)} ${(-len * 0.6).toFixed(1)} ${(5 * flip * (t - 0.2)).toFixed(1)} ${(-len).toFixed(1)}" stroke="${c[0]}" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    }).join('');
  return wrap(`${shadow(50, 34)}
    <rect x="14" y="40" width="72" height="46" rx="6" fill="#E9DED3"/>
    <rect x="14" y="38" width="72" height="46" rx="6" fill="#FBF6EE"/>
    <rect x="14" y="74" width="72" height="10" rx="0" fill="${CHERRY}"/>
    <path d="M18 61q14-8 28 0M54 61q14-8 28 0" stroke="${c[0]}" stroke-width="3.2" fill="none" stroke-linecap="round"/>
    ${fringe(32, -1)}${fringe(68, 1)}`);
}

/** One brow as an SVG path, seen from the front, inner end on the left. */
function browPath(type: BrowType): string {
  return browParts(type, browShape(type, 52, 1.1, 0.8))
    .map(({ line, widths }) => {
      const side = (k: 1 | -1) =>
        line.map(([x, y], i) => {
          const [ax, ay] = line[Math.max(0, i - 1)];
          const [bx, by] = line[Math.min(line.length - 1, i + 1)];
          const len = Math.hypot(bx - ax, by - ay) || 1;
          const w = (widths[i] / 2) * k;
          return `${(x + (-(by - ay) / len) * w).toFixed(1)} ${(y + ((bx - ax) / len) * w).toFixed(1)}`;
        });
      return `M${[...side(1), ...side(-1).reverse()].join('L')}Z`;
    })
    .join('');
}

/** A brow type for the buttons. The monobrow needs both sides to be recognised. */
export function browArt(type: BrowType, color = '#3B2417'): string {
  const d = browPath(type);
  if (type !== 'zusammen') return `<svg viewBox="-36 -58 82 36" aria-hidden="true" focusable="false"><path d="${d}" fill="${color}" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/></svg>`;
  return `<svg viewBox="-92 -76 184 80" aria-hidden="true" focusable="false"><g fill="${color}" stroke="${color}" stroke-width="3" stroke-linejoin="round"><path d="${d}" transform="translate(46 0)"/><path d="${d}" transform="translate(-46 0) scale(-1 1)"/><path d="M-13-32h26" stroke-width="7"/></g></svg>`;
}

/** A see-through card with two brows cut out. */
function stencil(c: string[]): string {
  const cut = (y: number, type: BrowType) => `<path d="${browPath(type)}" transform="translate(47 ${y}) scale(.78)" fill="${c[0]}"/>`;
  return wrap(`${shadow(50, 34)}
    <rect x="12" y="30" width="76" height="60" rx="8" fill="#7FB3C4"/>
    <rect x="12" y="27" width="76" height="60" rx="8" fill="#BFE3EA"/>
    <path d="M20 79L62 31h12L32 79z" fill="#fff" opacity=".4"/>
    ${cut(80, 'bogen')}${cut(106, 'gerade')}
    <circle cx="50" cy="33" r="3" fill="#5E94A6"/>`);
}

const DRAW: Record<Drawing, (c: string[]) => string> = {
  bottle,
  stick,
  compact,
  palette,
  pencil,
  wand,
  tube,
  gloss,
  jar,
  pot,
  lashes,
  stencil,
};

export function productArt(d: Drawing, colors: string[]): string {
  return DRAW[d](colors.length ? colors : ['#cccccc']);
}

// ------------------------------------------------------------------ tools

export const ICONS = {
  /** two fingertips with cherry nails, squeezing */
  finger: wrap(`
    <g transform="translate(50 52)">
      <g transform="rotate(-18) translate(-34 0)">
        <path d="M-14-12h22c8 0 13 5 13 12s-5 12-13 12h-22z" fill="#C98E72"/>
        <path d="M-14-11h21c7 0 12 4.5 12 11S14 11 7 11h-21z" fill="#E7B496"/>
        <path d="M2-7h6c4 0 7 3 7 7s-3 7-7 7H2z" fill="${CHERRY}"/>
        <ellipse cx="9" cy="-3.5" rx="3.5" ry="1.2" fill="rgba(255,255,255,.6)"/>
      </g>
      <g transform="rotate(18) scale(-1 1) translate(-34 0)">
        <path d="M-14-12h22c8 0 13 5 13 12s-5 12-13 12h-22z" fill="#C98E72"/>
        <path d="M-14-11h21c7 0 12 4.5 12 11S14 11 7 11h-21z" fill="#E7B496"/>
        <path d="M2-7h6c4 0 7 3 7 7s-3 7-7 7H2z" fill="${CHERRY}"/>
        <ellipse cx="9" cy="-3.5" rx="3.5" ry="1.2" fill="rgba(255,255,255,.6)"/>
      </g>
      <circle cx="0" cy="0" r="6" fill="#E9D98C"/>
      <circle cx="-1.5" cy="-1.8" r="2" fill="#FFF6D6"/>
    </g>`),
  /** two fingertips that pull on a loose corner of something thin */
  peel: wrap(`
    <path d="M10 88c-4-18 2-34 16-42 12-7 30-6 40 4 10 11 10 28 4 40z" fill="#E9857A"/>
    <path d="M10 88c-4-18 2-34 16-42l28 44z" fill="#F3B4A6"/>
    <path d="M26 46c10-10 28-16 42-12 4 12-2 30-14 42z" fill="#C98A78"/>
    <path d="M26 46C38 30 56 22 72 24c4 16-4 38-18 52C46 62 38 52 26 46z" fill="#FFF1E6" stroke="#D9AE9C" stroke-width="2" stroke-linejoin="round"/>
    <path d="M40 46h.1M48 40h.1M56 36h.1M50 52h.1M58 46h.1M54 62h.1M62 54h.1M64 40h.1" stroke="#E3B4A2" stroke-width="4" stroke-linecap="round"/>
    <path d="M27 48l-3 7M32 53l-4 6M38 59l-4 6M44 66l-5 5" stroke="#FFF6EE" stroke-width="2" stroke-linecap="round"/>
    <g transform="translate(76 22) rotate(-52)">
      <path d="M-6-15h22c8 0 13 5 13 11S24 8 16 8H-6z" transform="translate(0 -5) scale(-1 1) translate(-8 0)" fill="#C98E72"/>
      <path d="M-4-14h20c7 0 12 4 12 10S23 6 16 6H-4z" transform="translate(0 -5) scale(-1 1) translate(-8 0)" fill="#E7B496"/>
      <path d="M6-9h7c4 0 7 2.500 7 6s-3 6-7 6H6z" transform="translate(0 -6) scale(-1 1) translate(-3 0)" fill="${CHERRY}"/>
      <ellipse cx="-9" cy="-12" rx="3.500" ry="1.200" fill="rgba(255,255,255,.6)"/>
    </g>
    <g transform="translate(80 30) rotate(-20)">
      <path d="M-13 0c0-6 4-10 10-10h20v20H-3c-6 0-10-4-10-10z" fill="#C98E72" transform="translate(0 6)"/>
      <path d="M-12 0c0-5.500 4-9 9-9h20V9H-3c-5 0-9-3.500-9-9z" fill="#E7B496" transform="translate(0 5)"/>
    </g>`),
  /** a leaf of aloe, cut open and dripping */
  aloe: wrap(`${shadow(46, 28)}
    <path d="M22 62C40 58 72 40 90 10 92 44 72 76 44 88z" fill="#2C6A34"/>
    <path d="M20 60C40 55 70 38 88 8c2 34-18 64-46 77z" fill="#4F9A45"/>
    <path d="M22 60C42 54 70 38 86 12 80 40 58 62 30 72z" fill="#8CC46A"/>
    <path d="M44 48l-3-5 7 2zM56 40l-2-6 7 3zM68 30l-1-6 6 3zM56 80l3 5 2-8zM68 68l4 4 1-7zM78 53l5 3 0-7z" fill="#C6E39A"/>
    <ellipse cx="31" cy="73" rx="17" ry="11" transform="rotate(50 31 73)" fill="#2F6E36"/>
    <ellipse cx="30" cy="72" rx="15" ry="9" transform="rotate(50 30 72)" fill="#A9E4C6"/>
    <path d="M22 80c0 5-1 8-1 11a4.500 4.500 0 0 0 9 0c0-4-2-6-2-10z" fill="#A9E4C6"/>
    <ellipse cx="27" cy="67" rx="5" ry="2.400" transform="rotate(50 27 67)" fill="#F4FFF6"/>
    <path d="M23.500 90v3" stroke="#F4FFF6" stroke-width="2" stroke-linecap="round"/>`),
  /** a steel blade on a red handle, one shell comes off */
  scraper: wrap(`${shadow(54, 26)}
    <g transform="rotate(40 50 50)">
      <rect x="42" y="50" width="17" height="46" rx="8" fill="#7C0A28"/>
      <rect x="42" y="50" width="14" height="45" rx="7" fill="${CHERRY}"/>
      <rect x="45" y="58" width="3.500" height="28" rx="1.750" fill="rgba(255,255,255,.4)"/>
      <rect x="45" y="38" width="10" height="15" rx="2" fill="#7C828C"/>
      <path d="M26 6h48l-4 10-14 25H44L30 16z" fill="#7C828C"/>
      <path d="M26 6h46l-4 9-14 25h-9L30 15z" fill="#DCE0E6"/>
      <path d="M26 6h46" stroke="#fff" stroke-width="3"/>
    </g>
    <path d="M8 84c0-12 4-22 9-27l12-1c6 6 10 16 10 28-8 5-23 5-31 0z" fill="#8C8172"/>
    <path d="M8 81c0-12 4-21 9-26l12-1c6 6 10 16 10 27-8 5-23 5-31 0z" fill="#E9E1D3"/>
    <path d="M17 58l-3 24M23 57v28M30 57l3 25" stroke="#A79C8C" stroke-width="2.400" stroke-linecap="round"/>
    <path d="M16 56l7-3 7 3-7 4z" fill="#3A2C2A"/>`),
  /** a spray bottle of vinegar */
  vinegar: wrap(`${shadow(56, 24)}
    <path d="M6 22l22-8v18z" fill="#F6F1CC" opacity=".9"/>
    <circle cx="8" cy="16" r="2" fill="#E3D58A"/><circle cx="5" cy="25" r="2.400" fill="#E3D58A"/><circle cx="12" cy="31" r="2" fill="#E3D58A"/>
    <path d="M38 30l-9 18 6 2 9-18z" fill="#7C0A28"/>
    <path d="M28 14h34a7 7 0 0 1 7 7v11H40l-3-8h-9z" fill="#7C0A28"/>
    <path d="M28 12h33a7 7 0 0 1 7 7v10H41l-3-7H28z" fill="${CHERRY}"/>
    <rect x="46" y="30" width="19" height="11" rx="2" fill="#EFE7DC"/>
    <path d="M46 40h19c10 3 14 9 14 18v28a5 5 0 0 1-5 5H37a5 5 0 0 1-5-5V58c0-9 4-15 14-18z" fill="#B8A054"/>
    <path d="M46 39h19c9 3 12 9 12 18v27a5 5 0 0 1-5 5H37a5 5 0 0 1-5-5V57c0-9 4-15 14-18z" fill="#EFE3A6"/>
    <rect x="32" y="58" width="45" height="22" fill="#FFFDF4"/>
    <ellipse cx="49" cy="66" rx="7" ry="3.400" transform="rotate(-28 49 66)" fill="#5E9A3C"/>
    <ellipse cx="60" cy="66" rx="7" ry="3.400" transform="rotate(28 60 66)" fill="#5E9A3C"/>
    <circle cx="54.500" cy="71" r="5" fill="#C8323C"/>
    <path d="M39 50v34" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".8"/>`),
  tissue: wrap(`${shadow(50, 32)}
    <rect x="18" y="50" width="64" height="40" rx="5" fill="#2F6B64"/>
    <rect x="18" y="48" width="64" height="38" rx="5" fill="#3F857C"/>
    <path d="M18 62h64" stroke="#E8C4B6" stroke-width="3"/>
    <ellipse cx="50" cy="50" rx="16" ry="4" fill="#24504B"/>
    <path d="M36 50c-2-12 4-26 13-30 2 6 8 8 13 5-1 10-4 19-10 25z" fill="#E9E4DE"/>
    <path d="M38 50c-1-10 4-22 11-26 2 5 7 7 11 5-1 8-4 15-9 21z" fill="#FBF8F4"/>`),
  cloth: wrap(`${shadow(50, 34)}
    <path d="M16 70l30-30 38 12-26 34z" fill="#88A9C9"/>
    <path d="M16 70l30-30 38 12-26 34z" fill="none" stroke="#6A8DB0" stroke-width="2" stroke-dasharray="3 3"/>
    <path d="M46 40l38 12-6 7-38-12z" fill="#A9C4DE"/>
    <path d="M24 72l26-26M32 78l26-26M40 84l26-26" stroke="#6A8DB0" stroke-width="1.6" opacity=".6"/>`),
  eraser: wrap(`${shadow(50, 30)}
    <ellipse cx="50" cy="66" rx="31" ry="21" fill="#E7E1DA"/>
    <ellipse cx="50" cy="63" rx="31" ry="21" fill="#FFFDFA"/>
    <ellipse cx="50" cy="63" rx="24" ry="15" fill="none" stroke="#EDE6DF" stroke-width="2"/>
    <path d="M40 60c5 4 14 5 20 2" stroke="#D36C84" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>
    <path d="M36 52c4-2 10-3 15-2" stroke="#7A5644" stroke-width="3" fill="none" stroke-linecap="round" opacity=".4"/>`),
  undo: wrap(`
    <path d="M30 40h30c12 0 20 8 20 19s-8 19-20 19H40" stroke="${INK}" stroke-width="9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M38 24L20 40l18 16z" fill="${INK}"/>`),
  zoom: wrap(`
    <circle cx="42" cy="42" r="23" fill="#CFE3E2" stroke="${INK}" stroke-width="8"/>
    <path d="M33 34c3-4 8-6 13-5" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M59 59l20 20" stroke="${BRASS}" stroke-width="12" stroke-linecap="round"/>`),
  /** steel tweezers, tips together */
  tweezers: wrap(`${shadow(50, 26)}
    <path d="M22 84L71 16l5 4-45 66z" fill="#7C828C"/>
    <path d="M22 84L71 16l3 2-46 64z" fill="#D9DCE2"/>
    <path d="M30 88L80 23l4 4-48 63z" fill="#6F7580"/>
    <path d="M30 88L80 23l2 2-49 62z" fill="#C3C7CF"/>
    <path d="M70 17l12 9" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <rect x="40" y="52" width="16" height="7" rx="2" transform="rotate(-53 48 55)" fill="${CHERRY}"/>`),
  /** a hot rolled towel, steaming */
  steam: wrap(`${shadow(50, 32)}
    <path d="M34 34c-4-6 4-10 0-16M50 30c-4-6 4-10 0-16M66 34c-4-6 4-10 0-16" stroke="#9FB8B4" stroke-width="4" fill="none" stroke-linecap="round"/>
    <rect x="16" y="52" width="68" height="34" rx="17" fill="#C9B9AE"/>
    <rect x="16" y="50" width="68" height="32" rx="16" fill="#F4ECE4"/>
    <ellipse cx="68" cy="66" rx="12" ry="16" fill="#E2D4C8"/>
    <path d="M68 54c-6 0-8 6-8 12s3 11 8 11" stroke="#C9B9AE" stroke-width="3" fill="none"/>
    <path d="M26 60h30M26 70h30" stroke="#8CC7A1" stroke-width="3" stroke-linecap="round"/>`),
  /** an open jar of green cream with a flat brush in it */
  mask: wrap(`${shadow(50, 32)}
    <path d="M20 52h56l-4 34a5 5 0 0 1-5 4H29a5 5 0 0 1-5-4z" fill="#DDE9E2"/>
    <path d="M23 60h50l-3 25a4 4 0 0 1-4 3H30a4 4 0 0 1-4-3z" fill="#9ACB66"/>
    <path d="M28 64l2 20" stroke="#D3EDA8" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="48" cy="52" rx="29" ry="9" fill="#F7FBF8"/>
    <ellipse cx="48" cy="52" rx="24" ry="6.5" fill="#83B457"/>
    <path d="M30 51c6-5 13 3 19-1s11-1 16 1" stroke="#D3EDA8" stroke-width="3" fill="none" stroke-linecap="round"/>
    <g transform="rotate(32 62 40)">
      <rect x="57" y="4" width="10" height="26" rx="4" fill="${CHERRY}"/>
      <rect x="55" y="28" width="14" height="8" rx="2" fill="${BRASS}"/>
      <path d="M55 36h14l1 10c-4 5-12 5-16 0z" fill="#F0DCC0"/>
      <path d="M54.5 42h15l.5 5c-4 5-12 5-16 0z" fill="#9ACB66"/>
    </g>`),
  /** a nose strip, seen from the side that sticks: full of blackheads */
  strip: wrap(`${shadow(50, 34)}
    <path d="M50 46c8-7 20-9 31-5 6 2 8 7 8 13s-3 11-9 13c-10 3-21 1-30-5-9 6-20 8-30 5-6-2-9-7-9-13s2-11 8-13c11-4 23-2 31 5z" fill="#C6D2CB" transform="translate(0 4)"/>
    <path d="M50 46c8-7 20-9 31-5 6 2 8 7 8 13s-3 11-9 13c-10 3-21 1-30-5-9 6-20 8-30 5-6-2-9-7-9-13s2-11 8-13c11-4 23-2 31 5z" fill="#F7F7F2" stroke="#8CC7A1" stroke-width="3"/>
    ${[[24, 52], [33, 58], [40, 50], [50, 56], [59, 50], [67, 58], [76, 52], [29, 46], [71, 46]].map(([x, y]) => `<path d="M${x - 2.6} ${y}q1-9 3.4-13q1.6 5 1.8 13z" fill="#E4D18F" stroke="#A9975A" stroke-width="1"/><ellipse cx="${x}" cy="${y}" rx="2.8" ry="1.6" fill="#4A3524"/>`).join('')}`),
  /** a cloth strip full of wax and hair, one corner comes loose */
  wax: wrap(`${shadow(50, 32)}
    <path d="M18 60L58 24a6 6 0 0 1 9 1l14 21a6 6 0 0 1-1 8L42 87a6 6 0 0 1-9-1L17 68a6 6 0 0 1 1-8z" fill="#9C5F14"/>
    <path d="M18 56L58 20a6 6 0 0 1 9 1l14 21a6 6 0 0 1-1 8L42 83a6 6 0 0 1-9-1L17 64a6 6 0 0 1 1-8z" fill="#DE9A35"/>
    <path d="M26 57l32-29a4 4 0 0 1 6 1l3 5-34 31z" fill="#F8D07A" opacity=".85"/>
    <path d="M30 70c3-6 1-10 6-13M38 74c-1-7 4-9 3-15M44 66c4-4 2-9 7-12M47 74c0-6 6-7 6-13M54 61c4-3 2-9 6-11M58 66c1-5 6-6 7-12M36 63c-4-1-5-5-9-4M62 54c4-2 4-6 9-7M50 50c-2-4 1-7-1-11M57 44c-1-4 3-6 2-10M42 57c-4-2-3-6-6-8M64 45c1-4 5-4 6-8" stroke="#3B2418" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <path d="M67 21l14 21c-8 3-17-1-20-8-2-6 1-12 6-13z" fill="#FFF9EC" stroke="#D9C6A4" stroke-width="2" stroke-linejoin="round"/>`),
  /** a tattoo machine and a drop of ink */
  needle: wrap(`${shadow(48, 28)}
    <path d="M78 26c10 2 6 12 14 13" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <g transform="rotate(45 50 50)">
      <path d="M49 97h2l3-19h-8z" fill="#9AA2AC"/>
      <rect x="40" y="50" width="20" height="29" rx="6" fill="${INK}"/>
      <path d="M40 57h20M40 64h20M40 71h20" stroke="#8C7B86" stroke-width="2.4"/>
      <rect x="35" y="10" width="34" height="42" rx="7" fill="${CHERRY}"/>
      <path d="M41 14v34" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".35"/>
      <rect x="42" y="18" width="10" height="25" rx="2" fill="#D98A4E"/>
      <rect x="55" y="18" width="10" height="25" rx="2" fill="#D98A4E"/>
      <path d="M42 23h10M42 28h10M42 33h10M42 38h10M55 23h10M55 28h10M55 33h10M55 38h10" stroke="#8A4A1E" stroke-width="1.8"/>
    </g>
    <path d="M17 71c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="#5B3FA0"/>
    <path d="M14 85a3 3 0 0 0 2 3" stroke="#C9B4FF" stroke-width="2.4" fill="none" stroke-linecap="round"/>`),
  /** a wooden toothpick with a bit of spinach on it */
  toothpick: wrap(`${shadow(50, 26)}
    <path d="M27 83l52-61 4 3-50 62z" fill="#A8793F"/>
    <path d="M22 88L79 20l3 3-54 63z" fill="#EAC68C"/>
    <path d="M71 34l4 3M67 39l4 3M75 29l4 3" stroke="#A8793F" stroke-width="2" stroke-linecap="round"/>
    <path d="M20 74c4-7 9-4 12-9 3-5 9-3 12 1 4 4-1 8-1 12 0 5-7 4-10 7-4 4-8 0-10-2-4-3-5-6-3-9z" fill="#2B5A1E"/>
    <path d="M20 72c4-7 9-4 12-9 3-5 9-3 12 1 4 4-1 8-1 12 0 5-7 4-10 7-4 4-8 0-10-2-4-3-5-6-3-9z" fill="#4C8F34"/>
    <path d="M22 80c6-3 13-8 19-15M31 74l-3-7M34 72l5 3" stroke="#A9CF76" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  /** the steel hook of a dentist */
  scaler: wrap(`${shadow(50, 26)}
    <path d="M24 88c-9-7-3-15 5-15 5 0 8-3 11-7" stroke="#6F7580" stroke-width="5.5" fill="none" stroke-linecap="round"/>
    <path d="M24 87c-8-7-3-14 5-14 5 0 8-3 11-7" stroke="#D9DCE2" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M36 66l6 6 41-46-9-9z" fill="#7C828C"/>
    <path d="M36 66l3 3 41-49-6-3z" fill="#DCE0E6"/>
    <path d="M47 57l6 6M51 52l6 6M55 47l6 6" stroke="#7C828C" stroke-width="2.4"/>
    <path d="M61 39l7 7 5-5-7-7z" fill="${CHERRY}"/>`),
  toothbrush: wrap(`${shadow(50, 30)}
    <path d="M42 62l40-40a5 5 0 0 1 7 7L48 69z" fill="#7C0A28"/>
    <path d="M40 60l40-40a5 5 0 0 1 7 6L46 67z" fill="${CHERRY}"/>
    <path d="M60 46l16-16" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>
    <g transform="rotate(-45 32 72)">
      <rect x="12" y="55" width="38" height="13" rx="3" fill="#DDEFF4"/>
      <path d="M17 55v12M23 55v12M29 55v12M35 55v12M41 55v12" stroke="#8FBBCB" stroke-width="2"/>
      <rect x="10" y="66" width="44" height="11" rx="5.5" fill="${CHERRY}"/>
      <path d="M14 56c-1-8 8-9 11-5 2-6 11-5 12 0 6-3 10 1 8 6-9 3-22 3-31-1z" fill="#fff" stroke="#BFD9DF" stroke-width="1.5"/>
      <path d="M19 54c7 2 14 2 21 0" stroke="#7FC7C0" stroke-width="3" fill="none" stroke-linecap="round"/>
    </g>`),
  water: wrap(`${shadow(50, 24)}
    <path d="M28 20h44l-6 66a5 5 0 0 1-5 4H39a5 5 0 0 1-5-4z" fill="rgba(255,255,255,.55)" stroke="#8FB4BC" stroke-width="3" stroke-linejoin="round"/>
    <path d="M31.5 38h37l-4.5 46a4 4 0 0 1-4 3H40a4 4 0 0 1-4-3z" fill="#9ED3DE"/>
    <ellipse cx="50" cy="38" rx="18.5" ry="4" fill="#C9EBF1"/>
    <path d="M37 46l2.5 28" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"/>
    <circle cx="56" cy="60" r="3" fill="#E7F7FA"/><circle cx="50" cy="72" r="2.2" fill="#E7F7FA"/><circle cx="58" cy="76" r="1.8" fill="#E7F7FA"/>`),
  /** a ring of blue light for whiter teeth */
  lamp: wrap(`${shadow(56, 24)}
    <circle cx="40" cy="42" r="31" fill="#7FB4FF" opacity=".35"/>
    <path d="M57 60l24 26a6 6 0 0 0 9-8L65 53z" fill="#B9B2AB"/>
    <path d="M56 58l24 26a6 6 0 0 0 9-7L64 51z" fill="#F7F4F0"/>
    <circle cx="74" cy="71" r="2.8" fill="${CHERRY}"/>
    <circle cx="40" cy="42" r="21" fill="#DCEBFF"/>
    <circle cx="40" cy="42" r="21" fill="none" stroke="#C4BDB6" stroke-width="11"/>
    <circle cx="40" cy="41" r="21" fill="none" stroke="#FBF9F6" stroke-width="9"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<circle cx="${(40 + Math.cos(i * 0.785) * 21).toFixed(1)}" cy="${(41 + Math.sin(i * 0.785) * 21).toFixed(1)}" r="3" fill="#4C8DFF"/>`).join('')}`),
  /** a tiny steel spoon for deep ears */
  earHook: wrap(`${shadow(50, 26)}
    <path d="M44 62L32 74" stroke="#6F7580" stroke-width="6" stroke-linecap="round"/>
    <ellipse cx="25" cy="80" rx="8.5" ry="11.5" transform="rotate(45 25 80)" fill="#8F5510" stroke="#6F7580" stroke-width="6"/>
    <path d="M18 80c1-6 5-9 9-8 5 1 7 6 5 10s-6 6-9 4-6-2-5-6z" fill="#DD962A"/>
    <ellipse cx="23" cy="77" rx="3.4" ry="1.8" transform="rotate(-40 23 77)" fill="#FFF0C2"/>
    <path d="M44 61L32 73" stroke="#D9DCE2" stroke-width="3" stroke-linecap="round"/>
    <ellipse cx="25" cy="79" rx="8.5" ry="11.5" transform="rotate(45 25 79)" fill="none" stroke="#D9DCE2" stroke-width="2.8"/>
    <path d="M38 60l6 6 43-46-9-9z" fill="#7C828C"/>
    <path d="M38 60l3 3 43-49-6-3z" fill="#DCE0E6"/>
    <path d="M49 51l6 6M53 46l6 6M57 41l6 6" stroke="#7C828C" stroke-width="2.4"/>
    <path d="M63 34l7 7 5-5-7-7z" fill="${BRASS}"/>`),
  /** both ends are cotton, one of them is already brown */
  swab: wrap(`${shadow(50, 30)}
    <path d="M32 75L72 31" stroke="#B9778E" stroke-width="7" stroke-linecap="round"/>
    <path d="M31 73.5L71 29.5" stroke="#F7C9D6" stroke-width="5" stroke-linecap="round"/>
    <g transform="rotate(42 78 24)"><ellipse cx="78.6" cy="25" rx="9" ry="15" fill="#CFC4B8"/><ellipse cx="78" cy="24" rx="8.4" ry="14.4" fill="#fff"/><path d="M71.5 18c4-3 9-3 13 0M70.5 26c5-3 10-3 15 0" stroke="#DDD3C8" stroke-width="1.8" fill="none"/></g>
    <g transform="rotate(42 25 82)"><ellipse cx="25.6" cy="81" rx="9.4" ry="14" fill="#7C4212"/><ellipse cx="25" cy="80" rx="8.6" ry="13.4" fill="#DD962A"/><path d="M18.5 73c4-3 9-3 13 0M17.5 81c5-3 10-3 15 0" stroke="#A9661A" stroke-width="1.8" fill="none"/><ellipse cx="22" cy="77" rx="2" ry="5" fill="#FFE9AE"/></g>
    <circle cx="20" cy="86" r="1.8" fill="#5A2E0C"/><circle cx="29" cy="78" r="1.4" fill="#5A2E0C"/>`),
  /** a small grater on a red handle, with yellow skin on it */
  grater: wrap(`${shadow(50, 26)}
    <g transform="rotate(38 50 50)">
      <rect x="43" y="52" width="15" height="42" rx="7" fill="#7C0A28"/>
      <rect x="43" y="52" width="12" height="41" rx="6" fill="${CHERRY}"/>
      <rect x="46" y="62" width="3" height="24" rx="1.5" fill="rgba(255,255,255,.4)"/>
      <rect x="31" y="4" width="39" height="56" rx="14" fill="#7C0A28"/>
      <rect x="31" y="4" width="36" height="55" rx="14" fill="${CHERRY}"/>
      <rect x="35" y="8" width="28" height="47" rx="11" fill="#7C828C"/>
      <rect x="35" y="8" width="26" height="46" rx="11" fill="#DCE0E6"/>
      ${[16, 25, 34, 43].map((y, j) => [41, 49, 57].map((x) => `<ellipse cx="${x - (j % 2) * 3}" cy="${y}" rx="2.8" ry="2" fill="#4C545E"/><path d="M${x - 2.6 - (j % 2) * 3} ${y + 1.6}h5.2" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>`).join('')).join('')}
    </g>
    <path d="M14 82c5-5 11-3 13 1M24 90c4-6 10-5 13-1M10 70c3-4 7-4 9-1" stroke="#A97C35" stroke-width="5" fill="none" stroke-linecap="round"/>
    <path d="M14 81c5-5 11-3 13 1M24 89c4-6 10-5 13-1M10 69c3-4 7-4 9-1" stroke="#F3E2B0" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  /** for wine, and for corns */
  corkscrew: wrap(`${shadow(50, 22)}
    <rect x="16" y="13" width="68" height="17" rx="8.5" fill="#7C0A28"/>
    <rect x="16" y="11" width="68" height="16" rx="8" fill="${CHERRY}"/>
    <rect x="22" y="14" width="22" height="3.4" rx="1.7" fill="rgba(255,255,255,.45)"/>
    <rect x="26" y="11" width="4" height="16" fill="${BRASS_L}"/><rect x="70" y="11" width="4" height="16" fill="${BRASS_L}"/>
    <rect x="43" y="25" width="14" height="13" rx="3" fill="${BRASS_D}"/><rect x="43" y="25" width="11" height="13" rx="3" fill="${BRASS}"/>
    <path d="M50 38v6c0 5 11 3 11 8s-22 4-22 10 21 3 21 9-18 3-18 9 9 3 8 9" stroke="#6F7580" stroke-width="6.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M49.4 37v6c0 5 11 3 11 8s-22 4-22 10 21 3 21 9-18 3-18 9 9 3 8 9" stroke="#DCE0E6" stroke-width="3.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  /** a wooden stick with a piece of cheese on it */
  spatula: wrap(`${shadow(50, 26)}
    <path d="M33 78L79 19" stroke="#A8793F" stroke-width="15" stroke-linecap="round"/>
    <path d="M32 76.500L78 17.500" stroke="#EAC68C" stroke-width="12" stroke-linecap="round"/>
    <path d="M40 68L74 24M46 70L78 28" stroke="#C99A5B" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M12 76c-2-8 5-14 12-13 4-6 14-5 17 1 7 2 9 9 5 14 0 7-7 11-13 9-6 5-14 2-15-3-4-1-6-4-6-8z" fill="#8F7426"/>
    <path d="M12 74c-2-8 5-14 12-13 4-6 14-5 17 1 7 2 9 9 5 14 0 7-7 11-13 9-6 5-14 2-15-3-4-1-6-4-6-8z" fill="#E3C95E"/>
    <path d="M17 71c1-4 5-6 9-5 3-4 9-3 11 0" stroke="#FBF1B4" stroke-width="4" fill="none" stroke-linecap="round"/>
    <ellipse cx="24" cy="76" rx="3.4" ry="2.8" fill="#A98B33"/><ellipse cx="35" cy="73" rx="2.6" ry="2.2" fill="#A98B33"/><ellipse cx="31" cy="82" rx="2.2" ry="1.8" fill="#A98B33"/>
    <circle cx="41" cy="79" r="2.4" fill="#6E9A52"/><circle cx="37" cy="83" r="1.6" fill="#6E9A52"/>
    <path d="M17 82c-6 3-9 0-8-4" stroke="#3E6FB8" stroke-width="2" fill="none" stroke-linecap="round"/>`),
  /** an open bottle, the brush next to it */
  polish: wrap(`${shadow(46, 32)}
    <rect x="13" y="47" width="42" height="44" rx="11" fill="${darken(CHERRY, 0.3)}"/>
    <rect x="13" y="45" width="42" height="43" rx="11" fill="${CHERRY}"/>
    <path d="M21 58v18" stroke="rgba(255,255,255,.55)" stroke-width="5" stroke-linecap="round"/>
    <rect x="25" y="34" width="18" height="13" rx="3" fill="#E9D8DE"/><rect x="25" y="38" width="18" height="3" fill="${CHERRY}"/>
    <g transform="rotate(24 74 46)">
      <rect x="66" y="6" width="16" height="42" rx="5" fill="${INK}"/><rect x="69" y="10" width="3.400" height="32" rx="1.700" fill="rgba(255,255,255,.35)"/>
      <rect x="66" y="41" width="16" height="4" fill="${BRASS_L}"/>
      <rect x="72" y="48" width="4" height="16" fill="#9AA0AA"/>
      <path d="M71 62h6c2 6 3 12-3 19-6-7-5-13-3-19z" fill="${CHERRY}"/>
      <path d="M73 66c-1 3-1 6 0 9" stroke="rgba(255,255,255,.6)" stroke-width="1.800" fill="none" stroke-linecap="round"/>
    </g>`),
  zoomOut: wrap(`
    <circle cx="42" cy="42" r="23" fill="#CFE3E2" stroke="${INK}" stroke-width="8"/>
    <path d="M31 42h22" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M59 59l20 20" stroke="${BRASS}" stroke-width="12" stroke-linecap="round"/>`),
};

/** One colour of nail polish, as a little bottle. */
export function polishArt(color: string): string {
  return `<svg viewBox="0 0 40 60" aria-hidden="true" focusable="false">
    <ellipse cx="20" cy="56.500" rx="14" ry="2.600" fill="rgba(42,26,36,.22)"/>
    <rect x="5" y="28" width="30" height="28" rx="8" fill="${darken(color, 0.32)}"/>
    <rect x="5" y="27" width="30" height="27" rx="8" fill="${color}"/>
    <rect x="9" y="32" width="4" height="15" rx="2" fill="rgba(255,255,255,.6)"/>
    <rect x="14" y="22" width="12" height="6" rx="1" fill="#E9E0DC"/>
    <rect x="12" y="3" width="16" height="21" rx="4" fill="${INK}"/>
    <rect x="15" y="6" width="3" height="14" rx="1.500" fill="rgba(255,255,255,.35)"/>
    <rect x="12" y="19" width="16" height="2.600" fill="${BRASS_L}"/>
  </svg>`;
}

/** The jar for everything you squeeze out. Levels from 0 to 1: before and now. */
export function jarArt(before: number, now: number): string {
  const y = (level: number) => `${((1 - level) * 53).toFixed(1)}px`;
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    ${shadow(50, 27)}
    <clipPath id="jar-inside"><path d="M31 24h38c5 3 8 7 8 13v44a9 9 0 0 1-9 9H32a9 9 0 0 1-9-9V37c0-6 3-10 8-13z"/></clipPath>
    <path d="M30 22h40c6 3 9 8 9 14v45a11 11 0 0 1-11 11H32a11 11 0 0 1-11-11V36c0-6 3-11 9-14z" fill="rgba(255,255,255,.62)"/>
    <g clip-path="url(#jar-inside)"><g class="jar-fill" style="--from:${y(before)};--to:${y(now)}">
      <path d="M15 40c10-6 16 4 26 0s16-5 25 0 12 3 20 0v110H15z" fill="#A99645"/>
      <path d="M15 43c10-6 16 4 26 0s16-5 25 0 12 3 20 0v110H15z" fill="#E4D27E"/>
      <path d="M24 56c9-6 14 5 24 0s14 6 25-1M27 74c8 5 14-5 22 0s13-4 22 1" stroke="#8C1120" stroke-width="3.4" fill="none" stroke-linecap="round" opacity=".8"/>
      <path d="M30 63c7-3 11 3 18 0" stroke="#B4BC4C" stroke-width="6" fill="none" stroke-linecap="round"/>
      ${[[33, 50, 3.4], [58, 52, 2.6], [66, 66, 4], [40, 82, 4.2], [57, 80, 3], [30, 72, 2.4]].map(([cx, cy, r]) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#A99645"/><circle cx="${cx - r * 0.3}" cy="${cy - r * 0.35}" r="${(r * 0.32).toFixed(1)}" fill="#FAF1C8"/>`).join('')}
    </g></g>
    <path d="M30 22h40c6 3 9 8 9 14v45a11 11 0 0 1-11 11H32a11 11 0 0 1-11-11V36c0-6 3-11 9-14z" fill="none" stroke="#7FA5AC" stroke-width="3.4" stroke-linejoin="round"/>
    <rect x="27" y="10" width="46" height="13" rx="4" fill="rgba(255,255,255,.7)" stroke="#7FA5AC" stroke-width="3"/>
    <path d="M30 17h40" stroke="#7FA5AC" stroke-width="2"/>
    <path d="M29 41v36" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>
  </svg>`;
}

/** The brass desk bell: ring it when you are done. */
export const BELL = `<svg viewBox="0 0 120 100" aria-hidden="true" focusable="false">
  <ellipse cx="60" cy="92" rx="50" ry="6" fill="rgba(42,26,36,.22)"/>
  <rect x="12" y="74" width="96" height="16" rx="5" fill="${INK}"/>
  <rect x="12" y="72" width="96" height="12" rx="5" fill="#3C2834"/>
  <path d="M20 74a40 40 0 0 1 80 0z" fill="${BRASS_D}"/>
  <path d="M22 72a38 37 0 0 1 76 0z" fill="${BRASS}"/>
  <path d="M34 60c4-12 14-20 26-21" stroke="${BRASS_L}" stroke-width="6" fill="none" stroke-linecap="round"/>
  <rect x="56" y="22" width="8" height="14" rx="2" fill="${INK}"/>
  <ellipse class="bell-knob" cx="60" cy="21" rx="12" ry="5" fill="${INK}"/>
</svg>`;

/** A lipstick kiss: the "stars" of this game. */
export function kissSvg(filled: boolean): string {
  const c = filled ? CHERRY : 'none';
  const s = filled ? 'none' : 'rgba(42,26,36,.35)';
  return `<svg viewBox="0 0 60 40" aria-hidden="true" focusable="false" class="kiss${filled ? ' on' : ''}">
    <path d="M30 13c-4-7-11-10-17-7C7 9 3 15 2 20c6 2 18 1 28-1 10 2 22 3 28 1-1-5-5-11-11-14-6-3-13 0-17 7z" fill="${c}" stroke="${s}" stroke-width="2" stroke-dasharray="${filled ? '' : '3 3'}"/>
    <path d="M2 21c5 9 15 15 28 15s23-6 28-15c-6 3-18 4-28 2-10 2-22 1-28-2z" fill="${c}" stroke="${s}" stroke-width="2" stroke-dasharray="${filled ? '' : '3 3'}"/>
    ${filled ? '<path d="M8 20h44M14 26l3 4M22 28l1 5M30 29v5M38 28l-1 5M46 26l-3 4M18 12l2 4M27 10l1 5M34 10l-1 5M42 12l-2 4" stroke="rgba(255,255,255,.28)" stroke-width="1.4" stroke-linecap="round"/>' : ''}
  </svg>`;
}

const GLYPHS: Record<Glyph, string> = {
  ...AWAY_GLYPHS,
  pimple: `<ellipse cx="50" cy="60" rx="25" ry="12" fill="#E7A79A"/><circle cx="50" cy="52" r="14" fill="#D9506F"/><circle cx="50" cy="48" r="7" fill="#FFF6D6"/>`,
  giant: `<ellipse cx="50" cy="64" rx="30" ry="12" fill="#E7A79A"/><circle cx="50" cy="50" r="21" fill="#D9506F"/><path d="M33 44c4 2 6 6 5 10M66 42c-4 3-5 7-3 11M44 66c2-3 6-4 10-3" stroke="#9E2A44" stroke-width="2.2" fill="none" stroke-linecap="round"/><circle cx="50" cy="44" r="10" fill="#FFF6D6"/>`,
  drop: `<path d="M50 22c11 17 19 27 19 38a19 19 0 0 1-38 0c0-11 8-21 19-38z" fill="#F3E6A6" stroke="${INK}" stroke-width="3"/><ellipse cx="43" cy="58" rx="4" ry="7" fill="#fff" opacity=".7"/>`,
  hair: `<path d="M28 72c10-4 14-12 10-20s4-14 12-12 12-4 10-12 8-10 14-8" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="28" cy="72" r="4" fill="#D9506F"/>`,
  steam: `<path d="M34 72c-8-8 8-14 0-24s8-14 0-22M50 72c-8-8 8-14 0-24s8-14 0-22M66 72c-8-8 8-14 0-24s8-14 0-22" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  kiss: `<path d="M50 43c-4-7-11-10-17-7-6 3-10 9-11 14 6 2 18 1 28-1 10 2 22 3 28 1-1-5-5-11-11-14-6-3-13 0-17 7z" fill="${CHERRY}"/><path d="M22 51c5 9 15 15 28 15s23-6 28-15c-6 3-18 4-28 2-10 2-22 1-28-2z" fill="${CHERRY}"/>`,
  star: `<path d="M50 22l8 18 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2z" fill="#FFF6D6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  heart: `<path d="M50 74C34 62 24 54 24 42a13 13 0 0 1 26-3 13 13 0 0 1 26 3c0 12-10 20-26 32z" fill="${CHERRY}"/><ellipse cx="37" cy="42" rx="4" ry="6" fill="#fff" opacity=".45"/>`,
  coin: `<circle cx="50" cy="50" r="23" fill="${BRASS_L}" stroke="${BRASS_D}" stroke-width="4"/><text x="50" y="60" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="28" fill="${BRASS_D}">€</text>`,
  calendar: `<rect x="27" y="28" width="46" height="44" rx="5" fill="#FFF6D6" stroke="${INK}" stroke-width="3"/><rect x="27" y="28" width="46" height="12" rx="5" fill="${CHERRY}"/><text x="50" y="66" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="22" fill="${INK}">7</text>`,
  sparkle: `<path d="M44 26l5 14 14 5-14 5-5 14-5-14-14-5 14-5zM66 52l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#FFF6D6" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`,
  mirror: `<ellipse cx="50" cy="48" rx="17" ry="22" fill="#CFE3E2" stroke="${BRASS_D}" stroke-width="5"/><path d="M42 38c3-5 7-7 11-7" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M50 70v8M42 78h16" stroke="${BRASS_D}" stroke-width="5" stroke-linecap="round"/>`,
  crown: `<path d="M26 66l-2-28 14 12 12-18 12 18 14-12-2 28z" fill="${BRASS_L}" stroke="${BRASS_D}" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="54" r="4" fill="${CHERRY}"/>`,
  clock: `<circle cx="50" cy="52" r="22" fill="#FFF6D6" stroke="${INK}" stroke-width="4"/><path d="M50 52V38M50 52l10 6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M44 24h12" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  house: `<path d="M26 50l24-22 24 22v24H26z" fill="#FFF6D6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M50 66c-7-5-10-8-10-12a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 4-3 7-10 12z" fill="${CHERRY}"/>`,
  list: `<rect x="30" y="24" width="40" height="52" rx="4" fill="#FFF6D6" stroke="${INK}" stroke-width="3"/><path d="M37 40l4 4 7-8M37 54l4 4 7-8M53 42h10M53 56h10" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
  mask: `<path d="M27 40c0-14 10-20 23-20s23 6 23 20c0 18-10 36-23 36S27 58 27 40z" fill="#9ACB66" stroke="${INK}" stroke-width="3"/><path d="M41 63c5 4 13 4 18 0-5-3-13-3-18 0z" fill="#E88A9A" stroke="${INK}" stroke-width="2"/>${[39, 61].map((x) => `<circle cx="${x}" cy="44" r="9" fill="#CFE8A6" stroke="#3F7A34" stroke-width="3"/><circle cx="${x}" cy="44" r="3" fill="#F7FBE6"/>`).join('')}`,
  strip: `<path d="M50 48c7-6 16-8 25-5 7 3 7 19 0 22-9 3-18 1-25-4-7 5-16 7-25 4-7-3-7-19 0-22 9-3 18-1 25 5z" fill="#F7F7F2" stroke="${INK}" stroke-width="3"/>${[30, 40, 50, 60, 70].map((x, i) => `<path d="M${x - 3} ${54 + (i % 2) * 4}q1-14 3.5-20q2 7 2.5 20z" fill="#EBD991" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`).join('')}`,
  tooth: `<path d="M50 32c-6-6-21-8-24 5-3 12 4 17 6 26 1 7 2 14 7 14 6 0 4-17 11-17s5 17 11 17c5 0 6-7 7-14 2-9 9-14 6-26-3-13-18-11-24-5z" fill="#FFFDF8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M33 39c1-4 4-5 8-5" stroke="#CFE0E8" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M71 17l2.5 7 7 2.5-7 2.5-2.5 7-2.5-7-7-2.5 7-2.5z" fill="${BRASS_L}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  leaf: `<path d="M24 62c2-24 22-36 52-34-2 26-16 44-40 42-6 0-12-2-12-8z" fill="#5E9C41" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M22 74c12-14 26-26 42-36M40 56l-3-13M50 48l14 1" stroke="#DDEDB9" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
  sieve: `<ellipse cx="50" cy="66" rx="31" ry="11" fill="#E7A79A"/><circle cx="50" cy="50" r="25" fill="#D9506F"/>${[[50, 50], [38, 44], [60, 40], [47, 34], [64, 54], [54, 64], [40, 59], [31, 53], [57, 28]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${4.6 + (i % 3) * 0.7}" fill="#7A1A28"/><circle cx="${x}" cy="${y - 0.6}" r="${3 + (i % 3) * 0.6}" fill="#FFF0B8"/>`).join('')}`,
  maggot: `<path d="M27 64c4-18 16-4 24-16s16-18 23-15" stroke="${INK}" stroke-width="21" fill="none" stroke-linecap="round"/><path d="M27 64c4-18 16-4 24-16s16-18 23-15" stroke="#F3E6C2" stroke-width="15" fill="none" stroke-linecap="round"/><path d="M26 58c4-15 16-3 23-14s15-17 22-15" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".8"/><path d="M33 47l5 13M43 46l6 12M50 39l11 8M57 30l9 10" stroke="#A8864F" stroke-width="2.4" stroke-linecap="round"/><circle cx="75" cy="32" r="3" fill="${INK}"/>`,
  nose: `<path d="M55 20c-1 13-9 22-15 32-5 8 0 15 8 14 3 4 11 4 14-1 7 1 11-5 8-12-3-9-6-18-6-33z" fill="#E7B496" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="48" cy="63" rx="4" ry="2.4" fill="${INK}"/><ellipse cx="62" cy="62" rx="3.4" ry="2.2" fill="${INK}"/><path d="M45 64c0 5-1 7-1 11a5 5 0 0 0 10 0c0-4-2-6-2-11z" fill="#B4BC4C" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/><ellipse cx="47" cy="74" rx="1.5" ry="2.4" fill="#fff"/>`,
  ear: `<path d="M60 22c-16-4-29 6-29 24 0 14 5 18 7 27 2 8 12 9 16 2 3-6 2-9 7-14 7-7 11-13 11-21 0-10-5-16-12-18z" fill="#E7B496" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M41 50c-1-10 6-17 14-16 7 1 9 8 5 13-4 4-9 4-9 10" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M56 53c5 1 7 6 5 10-2 5-9 5-11 1-2-5 1-10 6-11z" fill="#DD962A" stroke="${INK}" stroke-width="2.4"/><path d="M55 65v11" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M55 65v11" stroke="#DD962A" stroke-width="3.4" stroke-linecap="round"/>`,
  candle: `<path d="M50 19c6 6 8 10 8 14a8 8 0 0 1-16 0c0-4 2-8 8-14z" fill="#F7A072" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><path d="M50 28c2.6 3 3.4 5 3.4 7a3.4 3.4 0 0 1-6.8 0c0-2 .8-4 3.4-7z" fill="#FFF6D6"/><path d="M50 40v7" stroke="${INK}" stroke-width="3"/><path d="M38 47h24v26a4 4 0 0 1-4 4H42a4 4 0 0 1-4-4z" fill="#DD962A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M38 47h24v6c-2 8-6 6-6 1-2-3-5-2-5 1 0 9-6 9-6 1-1-4-6-2-7-6z" fill="#FBD77E"/><path d="M43 66c2 2 5 2 7 0M53 71h4" stroke="#7C4212" stroke-width="2.4" stroke-linecap="round" fill="none"/>`,
  bug: `<path d="M40 40l-13-7M39 48l-15 1M41 56l-13 9M60 40l13-7M61 48l15 1M59 56l13 9M46 29c-1-6-5-9-10-10M54 29c1-6 5-9 10-10" stroke="${INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M46 70c-8 3-8 12-1 13M54 70c8 3 8 12 1 13" stroke="#8A3A18" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M50 26c8 0 11 8 11 20s-3 26-11 26-11-14-11-26 3-20 11-20z" fill="#8A3A18" stroke="${INK}" stroke-width="3"/><path d="M40 52h20M41 60h18M50 37v12" stroke="${INK}" stroke-width="2.4"/><ellipse cx="45.5" cy="41" rx="1.8" ry="5" fill="#fff" opacity=".6"/><circle cx="46" cy="31" r="1.7" fill="${INK}"/><circle cx="54" cy="31" r="1.7" fill="${INK}"/>`,
  owl: `<path d="M29 24c5 6 12 7 21 7s16-1 21-7c3 9 3 16 1 23 3 17-6 31-22 31S25 64 28 47c-2-7-2-14 1-23z" fill="#7A5C48" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M39 57c3-3 7-4 11-4s8 1 11 4c1 9-4 16-11 16s-12-7-11-16z" fill="#E9D3B0"/><path d="M44 60l3 3 3-3 3 3 3-3M46 67l4 3 4-3" stroke="#7A5C48" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${[40, 60].map((x) => `<circle cx="${x}" cy="42" r="9.5" fill="#F6C945" stroke="${INK}" stroke-width="2.6"/><circle cx="${x}" cy="42" r="4.4" fill="${INK}"/><circle cx="${x - 1.6}" cy="40" r="1.5" fill="#fff"/>`).join('')}<path d="M46 48h8l-4 8z" fill="#F08A2C" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
  bat: `<path d="M50 40c5-10 16-15 33-13-7 6-10 13-9 22-6-3-11-2-14 4-2 4-6 6-10 13-4-7-8-9-10-13-3-6-8-7-14-4 1-9-2-16-9-22 17-2 28 3 33 13z" fill="#4A3A66" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M42 38l1-12 5 6h4l5-6 1 12a8.4 8.4 0 0 1-16 0z" fill="#4A3A66" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="46.6" cy="38" r="2" fill="#F6C945"/><circle cx="53.4" cy="38" r="2" fill="#F6C945"/><path d="M47 44l1.4 4 1.6-3.4 1.6 3.4L53 44" fill="#fff" stroke="#fff" stroke-width="1" stroke-linejoin="round"/>`,
  jar: `<path d="M34 32h32v7c4 2 6 5 6 10v20a7 7 0 0 1-7 7H35a7 7 0 0 1-7-7V49c0-5 2-8 6-10z" fill="#F3FBFB"/><path d="M28 50c8-4 14 3 22 0s14-3 22 0v19a7 7 0 0 1-7 7H35a7 7 0 0 1-7-7z" fill="#E4D27E"/><path d="M36 60c5-4 9 2 14-1s8 3 13 0" stroke="#8C1120" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="40" cy="68" r="3" fill="#A99645"/><circle cx="58" cy="69" r="2.4" fill="#A99645"/><path d="M34 32h32v7c4 2 6 5 6 10v20a7 7 0 0 1-7 7H35a7 7 0 0 1-7-7V49c0-5 2-8 6-10z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="31" y="23" width="38" height="10" rx="3" fill="${CHERRY}" stroke="${INK}" stroke-width="3"/>`,
  brow: `<path d="M22 52c8-14 28-22 56-8-20-6-40-2-52 14z" fill="${INK}"/><path d="M34 40l-3-7M44 36l0-8M56 35l4-7" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><path d="M34 66c10-7 22-7 32 0" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/><path d="M36 70l-4 5M46 72l-1 6M56 71l2 6M64 68l5 5" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
  face: `<path d="M29 46c0-14 9-22 21-22s21 8 21 22c0 16-9 29-21 29S29 62 29 46z" fill="#E7B496" stroke="${INK}" stroke-width="3"/><path d="M27 48c-2-18 8-28 23-28s25 10 23 28c-5-6-7-12-9-15-9 4-20 4-28 0-2 4-4 9-9 15z" fill="#5B3A2B" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="42" cy="49" r="2.6" fill="${INK}"/><circle cx="58" cy="49" r="2.6" fill="${INK}"/><path d="M42 61c5 5 11 5 16 0" stroke="${CHERRY}" stroke-width="4" fill="none" stroke-linecap="round"/>`,
  rocket: `<path d="M50 20l4.6 13.4L68 38l-13.4 4.6L50 56l-4.6-13.4L32 38l13.4-4.6z" fill="#FFF6D6" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M50 62v17M30 52l-7 7M70 52l7 7M28 28l-6-5M72 28l6-5" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><circle cx="50" cy="38" r="4" fill="${CHERRY}"/>`,
  book: `<path d="M50 34c-8-6-18-7-26-5v40c8-2 18-1 26 5 8-6 18-7 26-5V29c-8-2-18-1-26 5z" fill="#FFF6D6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M50 34v40" stroke="${INK}" stroke-width="3"/><path d="M50 62c-5-4-7-6-7-9a3.5 3.5 0 0 1 7-1 3.5 3.5 0 0 1 7 1c0 3-2 5-7 9z" fill="${CHERRY}" transform="translate(-13 -6)"/>`,
  back: `<path d="M41 18h18v9c0 4 4 5 11 7 8 2 11 8 10 17l-3 27H23l-3-27c-1-9 2-15 10-17 7-2 11-3 11-7z" fill="#E7B496" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M50 38v24M34 45c1 6 4 9 9 11M66 45c-1 6-4 9-9 11" stroke="#C98B6E" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    ${[[33, 63, 3.4], [43, 66, 2.6], [59, 65, 3.6], [68, 60, 2.8], [57, 44, 2.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#D9506F"/><circle cx="${x}" cy="${y - 0.6}" r="${r * 0.45}" fill="#FFF6D6"/>`).join('')}
    <path d="M22 70h56l1 10H21z" fill="#FFFDF8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  wax: `<g transform="rotate(-24 50 50)">${[31, 38, 45, 52, 59, 66].map((x, i) => `<path d="M${x} 62c${i % 2 ? 3 : -3} 5 1 9 ${i % 2 ? -2 : 3} 13" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`).join('')}
    <rect x="24" y="34" width="52" height="29" rx="6" fill="#FBF6EE" stroke="${INK}" stroke-width="3"/><path d="M30 63v-6c0-9 40-9 40 0v6z" fill="#E88AA0"/><path d="M32 41h24" stroke="#DAD3C4" stroke-width="3" stroke-linecap="round"/></g>
    <path d="M72 20l5-7M80 29l8-3M62 16l1-8" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  volcano: `<path d="M22 74c8-4 12-14 16-25h24c4 11 8 21 16 25-8 5-48 5-56 0z" fill="#E88A7E" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="50" cy="49" rx="12.5" ry="4.5" fill="#7A1A28" stroke="${INK}" stroke-width="2.6"/>
    <path d="M41 49c-1-7-9-10-6-17 2-5 8-4 10-1 0-6 3-10 7-10s7 5 6 10c4-3 9-1 10 4 1 6-8 8-9 14-3 3-14 3-18 0z" fill="#D9CF6A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M46 38c1-4 3-6 5-6" stroke="#FFF6D6" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <circle cx="28" cy="24" r="3.6" fill="#D9CF6A" stroke="${INK}" stroke-width="2.4"/><circle cx="73" cy="22" r="3" fill="#D9CF6A" stroke="${INK}" stroke-width="2.4"/>`,
  needle: `<path d="M27 74L44 57" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/><g transform="rotate(45 50 50)"><path d="M45 50h10l-2 11h-6z" fill="#C3C7CF" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><rect x="42" y="18" width="16" height="33" rx="5" fill="${CHERRY}" stroke="${INK}" stroke-width="3"/><path d="M42 27h16M42 42h16" stroke="${BRASS_L}" stroke-width="3"/></g>
    <path d="M25 63c-3-4-9-1-7 4 1 3 5 6 8 7M30 80c4 3 8 0 7-4" stroke="#5B3FA0" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
  foot: `<g transform="translate(9.5 10) scale(.83)"><path d="M37 78c-7-2-9-11-7-20 2-8 0-14 3-20 4-7 26-9 32 0 4 7-1 14-3 22-2 9-3 20-12 21-5 0-9-2-13-3z" fill="#F2C3A4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${[[34, 27, 7.5], [46.5, 21.5, 5.2], [56, 22.5, 4.6], [64, 27, 4.1], [70, 33.5, 3.6]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#F2C3A4" stroke="${INK}" stroke-width="2.6"/>`).join('')}
    <path d="M41 66c4 4 9 4 12 0M42 45c5-2 11-2 15 0" stroke="#C98B6E" stroke-width="2.6" fill="none" stroke-linecap="round"/></g>`,
  corn: `<path d="M34 46c2 18 9 26 15 33 7-8 14-17 17-33z" fill="#F6E7B6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M43 58c1 6 3 10 5 13M56 57c-1 5-2 8-4 11" stroke="#C0463F" stroke-width="2" fill="none" stroke-linecap="round"/>
    <ellipse cx="50" cy="41" rx="22" ry="14" fill="#E9C878" stroke="${INK}" stroke-width="3"/><ellipse cx="50" cy="40" rx="13" ry="8" fill="#F8EBC2"/><ellipse cx="50" cy="40" rx="6.5" ry="4.2" fill="#6A4420"/><ellipse cx="47.5" cy="38.6" rx="2" ry="1.2" fill="#fff"/>`,
  cheese: `<path d="M22 56L64 28c9 3 14 11 14 20v6z" fill="#FBE9A0" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M22 56h56v17H22z" fill="#F0C94A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <circle cx="36" cy="65" r="4.5" fill="#C9962C"/><circle cx="54" cy="68" r="3" fill="#C9962C"/><circle cx="66" cy="62" r="5" fill="#C9962C"/><ellipse cx="62" cy="43" rx="5.5" ry="4" fill="#DDBB55"/>
    <path d="M34 47c5-5 9 3 13-2" stroke="#4F7FC0" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  plaster: `${[45, -45].map((a) => `<g transform="rotate(${a} 50 50)"><rect x="20" y="40" width="60" height="20" rx="10" fill="#EDB98E" stroke="${INK}" stroke-width="3"/><rect x="39" y="41.5" width="22" height="17" fill="#FBEBD6"/><g fill="#B97F55"><circle cx="28" cy="46" r="1.5"/><circle cx="28" cy="54" r="1.5"/><circle cx="33.5" cy="50" r="1.5"/><circle cx="72" cy="46" r="1.5"/><circle cx="72" cy="54" r="1.5"/><circle cx="66.5" cy="50" r="1.5"/></g></g>`).join('')}
    <path d="M44 47l4 4M56 47l-4 4M44 56c4-3 8-3 12 0" stroke="${INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
  paper: `<path d="M27 26h40v44c0 5 8 5 8 0V38h-8" fill="#DAD3C4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M27 26h40v45c0 3 2 5 4 5H33c-4 0-6-2-6-6z" fill="#FBF6EE" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M33 34h28" stroke="${INK}" stroke-width="4.5"/><path d="M49 45h12M49 52h12M33 61h28M33 68h22" stroke="${INK}" stroke-width="2.4" opacity=".55"/>
    <path d="M40 41.5l2.3 4.9 5.300.6-3.9 3.7 1 5.3-4.7-2.6-4.7 2.6 1-5.3-3.9-3.7 5.3-.6z" fill="${BRASS_L}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`,
  pad: `<circle cx="50" cy="50" r="25" fill="#FFFDF8" stroke="${INK}" stroke-width="3"/>
    <path d="M33 47c4-10 15-14 23-9 6 4 1 10-6 11s-14 7-17-2z" fill="#F08A34"/><path d="M44 60c4-6 14-8 21-5 4 2 0 9-7 11s-18 0-14-6z" fill="#EE3D78"/><ellipse cx="62" cy="44" rx="6" ry="4.5" fill="#2C79EA" transform="rotate(-24 62 44)"/><path d="M34 56c2 3 4 5 7 6" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <circle cx="50" cy="50" r="20.5" fill="none" stroke="#C9B8B0" stroke-width="2" stroke-dasharray="3 3.4"/>`,
  sofa: `<path d="M33 74l-2 7M67 74l2 7" stroke="${BRASS_D}" stroke-width="4.5" stroke-linecap="round"/><path d="M29 60c-4-18 0-28 9-30 5-1 7-6 12-6s7 5 12 6c9 2 13 12 9 30z" fill="#C4627A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M40 34l10 10 10-10M34 44l8 8 8-8 8 8 8-8" fill="none" stroke="#873A50" stroke-width="1.8"/><path d="M31 74V62c0-7 5-8 9-8h20c4 0 9 1 9 8v12z" fill="#DD8799" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M23 75V57c0-8 12-8 12 0v18zM65 75V57c0-8 12-8 12 0v18z" fill="#A54A61" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
};

/** A round sticker for the album: in colour when you have it, grey when not. */
export function stickerArt(glyph: Glyph, color: string, on: boolean): string {
  return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
    <circle cx="50" cy="52" r="44" fill="rgba(42,26,36,.18)"/>
    <circle cx="50" cy="49" r="44" fill="#fff"/>
    <circle cx="50" cy="49" r="38" fill="${on ? color : '#E4DCD6'}"/>
    <g opacity="${on ? 1 : 0.25}" ${on ? '' : 'style="filter:grayscale(1)"'}>${GLYPHS[glyph]}</g>
    ${on ? '<path d="M24 30c6-8 14-12 22-13" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".55"/>' : ''}
  </svg>`;
}

/** A heart: how much a regular likes you. */
export function heartSvg(filled: boolean): string {
  return `<svg viewBox="0 0 24 22" aria-hidden="true" focusable="false" class="heart${filled ? ' on' : ''}"><path d="M12 21C5 15.5 1 12 1 7a5.5 5.5 0 0 1 11-1 5.5 5.5 0 0 1 11 1c0 5-4 8.5-11 14z" fill="${filled ? CHERRY : 'none'}" stroke="${filled ? CHERRY : 'rgba(42,26,36,.4)'}" stroke-width="2"/></svg>`;
}

/** On the button of the night shift. */
export const MOON = `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M15.5 2.5a10 10 0 1 0 6 13.6A8.6 8.6 0 0 1 15.5 2.5z" fill="#F7E7B4"/><circle cx="8" cy="13" r="1.7" fill="#D9BF7E"/><circle cx="11.5" cy="18" r="1.2" fill="#D9BF7E"/></svg>`;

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

/** Small pictures of the salon decor for the shop. */
export function decorArt(d: Decor): string {
  switch (d.slot) {
    case 'wall': {
      const [c, dark, light] = d.colors;
      return wrap(`${shadow(50, 30)}
        <rect x="18" y="14" width="64" height="76" rx="4" fill="${dark}"/>
        <rect x="18" y="12" width="64" height="74" rx="4" fill="${c}"/>
        <path d="M26 12v74M42 12v74M58 12v74M74 12v74" stroke="${light}" stroke-width="7" opacity=".35"/>
        <rect x="18" y="12" width="64" height="74" rx="4" fill="none" stroke="${INK}" stroke-width="2.5"/>`);
    }
    case 'bulbs': {
      const cols = [0, 1, 2].map((i) => d.colors[i % d.colors.length]);
      return wrap(
        `${shadow(50, 34)}<rect x="10" y="44" width="80" height="14" rx="7" fill="${BRASS}"/><rect x="10" y="44" width="80" height="5" rx="2.5" fill="${BRASS_L}"/>` +
          cols.map((c, i) => `<circle cx="${25 + i * 25}" cy="51" r="15" fill="${rgba(c, 0.55)}"/><circle cx="${25 + i * 25}" cy="51" r="9.5" fill="${lighten(c, 0.5)}"/><circle cx="${22 + i * 25}" cy="48" r="3" fill="#fff"/>`).join(''),
      );
    }
    case 'table':
      return '';
    case 'item':
      return ITEM_ART[d.id] ?? '';
  }
}

/** Petra's neon sign, 67 x 16. `goesOut`: the letter after the last one that is on is just dying. */
const petraBoard = (lit: number, goesOut = false): string =>
  `<rect x=".5" y=".5" width="66" height="15" rx="2.5" fill="#1B1220" stroke="#6E5668" stroke-width=".8"/>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round">${TUBES.map((d, i) => {
    const on = i < lit || (goesOut && i === lit);
    return `<g transform="translate(${2.5 + i * 13} 2)"><path d="${d}" stroke="#5A4A58" stroke-width="1.5"/>${on ? `<g class="neon${i === lit ? ' dying' : ''}" style="--i:${i}"><path d="${d}" stroke="#FF3F92" stroke-opacity=".6" stroke-width="4.2"/><path d="${d}" stroke="#FFC3DD" stroke-width="1.5"/></g>` : ''}</g>`;
  }).join('')}</g>`;

export function petraSvg(lit: number, goesOut = false): string {
  return `<svg viewBox="0 0 67 16" aria-hidden="true" focusable="false">${petraBoard(lit, goesOut)}</svg>`;
}

const ITEM_ART: Record<string, string> = {
  pflanze: wrap(`${shadow(50, 22)}
    <path d="M50 64C44 50 30 44 18 46c2 12 14 20 32 18z" fill="#4E9A58"/>
    <path d="M50 64c6-14 20-20 32-18-2 12-14 20-32 18z" fill="#5DAA5F"/>
    <path d="M50 62C46 42 50 22 62 10c8 14 4 36-12 52z" fill="#6DBB66"/>
    <path d="M28 50l8 4M24 54l10 3M70 50l-8 4M74 54l-10 3M58 22l-4 8M62 30l-6 7" stroke="#F4ECE4" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M34 64h32l-4 28H38z" fill="#C46A3E"/>
    <rect x="31" y="61" width="38" height="8" rx="2" fill="#D9824F"/>`),
  poster: wrap(`${shadow(50, 28)}
    <rect x="20" y="10" width="60" height="80" rx="2" fill="${BRASS}"/>
    <rect x="25" y="15" width="50" height="70" fill="#FBE3E3"/>
    <path d="M50 44c-3-5-8-7-12-5-4 2-7 6-8 10 5 2 13 1 20-1 7 2 15 3 20 1-1-4-4-8-8-10-4-2-9 0-12 5z" fill="${CHERRY}"/>
    <path d="M30 50c4 7 11 11 20 11s16-4 20-11c-5 2-13 3-20 1-7 2-15 1-20-1z" fill="${CHERRY}"/>
    <path d="M32 72h36M36 77h28" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" opacity=".5"/>`),
  lichterkette: wrap(`
    <path d="M6 24C28 52 72 52 94 24" stroke="${INK}" stroke-width="2" fill="none"/>
    ${[
      [14, 33, '#FF9DBB'],
      [30, 43, '#FFE28A'],
      [50, 46, '#A6E8C6'],
      [70, 43, '#A9CBFF'],
      [86, 33, '#FF9DBB'],
    ]
      .map(([x, y, c]) => `<circle cx="${x}" cy="${(y as number) + 8}" r="9" fill="${rgba(c as string, 0.35)}"/><rect x="${(x as number) - 2}" y="${(y as number) - 2}" width="4" height="5" fill="${INK}"/><ellipse cx="${x}" cy="${(y as number) + 7}" rx="4.5" ry="6" fill="${c}"/>`)
      .join('')}`),
  neon: wrap(`
    <rect x="8" y="20" width="84" height="60" rx="10" fill="#2A1A24"/>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50 44c-3-6-9-8-14-6-5 2-9 7-10 12 6 2 16 1 24-1 8 2 18 3 24 1-1-5-5-10-10-12-5-2-11 0-14 6zM26 51c5 8 13 13 24 13s19-5 24-13" stroke="#FF5FA2" stroke-width="9" opacity=".35"/>
      <path d="M50 44c-3-6-9-8-14-6-5 2-9 7-10 12 6 2 16 1 24-1 8 2 18 3 24 1-1-5-5-10-10-12-5-2-11 0-14 6zM26 51c5 8 13 13 24 13s19-5 24-13" stroke="#FFC3DD" stroke-width="3"/>
    </g>`),
  diskokugel: wrap(`${shadow(50, 20)}
    <path d="M50 4v18" stroke="${INK}" stroke-width="2.5"/>
    <circle cx="50" cy="52" r="30" fill="#AEB6C2"/>
    <clipPath id="disco-clip"><circle cx="50" cy="52" r="30"/></clipPath>
    <g clip-path="url(#disco-clip)">
      ${Array.from({ length: 36 }, (_, i) => {
        const col = i % 6;
        const row = Math.floor(i / 6);
        const light = ['#F4F6FA', '#D5DBE4', '#8E97A6', '#C9D0DA', '#E9EDF3', '#A3ACBA'][(col * 2 + row * 5) % 6];
        return `<rect x="${20 + col * 10.5}" y="${22 + row * 10.5}" width="9.5" height="9.5" fill="${light}"/>`;
      }).join('')}
    </g>
    <circle cx="50" cy="52" r="30" fill="none" stroke="${INK}" stroke-width="2.5"/>
    <path d="M80 18l3 7 7 3-7 3-3 7-3-7-7-3 7-3zM18 80l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#FFE7A8"/>`),
  papierstern: wrap(`<path d="M50 2v14" stroke="${INK}" stroke-width="2.5"/>
    ${Array.from({ length: 7 }, (_, i) => {
      const at = (turn: number, r: number) => `${(50 + Math.sin(((i + turn) / 7) * Math.PI * 2) * r).toFixed(1)} ${(54 - Math.cos(((i + turn) / 7) * Math.PI * 2) * r).toFixed(1)}`;
      return `<path d="M50 54L${at(0, 40)}L${at(-0.5, 19)}z" fill="#FFD58A"/><path d="M50 54L${at(0, 40)}L${at(0.5, 19)}z" fill="#E8874A"/>`;
    }).join('')}
    <circle cx="50" cy="54" r="9" fill="#FFF3D0" opacity=".7"/>`),
  [PETRA_SIGN]: wrap(`<path d="M20 22v18M80 10v20" stroke="${INK}" stroke-width="2.5"/><circle cx="20" cy="21" r="3" fill="${BRASS}"/><circle cx="80" cy="9" r="3" fill="${BRASS}"/>
    <g transform="translate(50 48) rotate(-9) scale(1.42) translate(-33.5 -8)">${petraBoard(LETTERS)}</g>`),
  christbaum: wrap(`${shadow(50, 24)}
    <rect x="45" y="78" width="10" height="10" fill="#5A3A26"/><path d="M36 82h28l-3 10H39z" fill="${CHERRY}"/>
    <path d="M50 40c5 16 16 28 32 38-20 5-44 5-64 0 16-10 27-22 32-38z" fill="#26603D"/>
    <path d="M50 26c4 14 13 24 25 32-15 4-35 4-50 0 12-8 21-18 25-32z" fill="#2F7049"/>
    <path d="M50 13c3 11 10 19 18 25-11 3-25 3-36 0 8-6 15-14 18-25z" fill="#26603D"/>
    ${[[36, 72, CHERRY], [52, 75, BRASS_L], [66, 71, '#A9CBFF'], [42, 54, BRASS_L], [58, 53, CHERRY], [50, 36, '#A9CBFF']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${c}"/>`).join('')}
    <path d="M50 3l3 7 7 .6-5.400 4.800 1.700 7.200-6.300-3.900-6.300 3.900 1.700-7.200-5.400-4.800 7-.6z" fill="#FFE08A" stroke="${BRASS_D}" stroke-width="1.500"/>`),
  kaffeebar: wrap(`${shadow(50, 36)}
    <path d="M34 15c-4-4 4-6 0-11M46 14c-4-4 4-6 0-11" fill="none" stroke="#C9B9B0" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="20" y="38" width="60" height="46" rx="4" fill="#7E0A29"/>
    <rect x="16" y="30" width="68" height="24" rx="6" fill="${CHERRY}"/><rect x="21" y="34" width="34" height="3.5" rx="1.7" fill="#fff" opacity=".45"/>
    <rect x="18" y="26" width="64" height="4" fill="${BRASS_L}"/>
    ${[27, 42, 57, 72].map((x) => `<path d="M${x - 6} 16h12c0 6-2 10-6 10s-6-4-6-10z" fill="#fff" stroke="#D9CFC6" stroke-width="1.2"/>`).join('')}
    <circle cx="71" cy="42" r="7" fill="${BRASS_L}"/><circle cx="71" cy="42" r="5" fill="#fff"/><path d="M71 42l3-3" stroke="${CHERRY}" stroke-width="1.8" stroke-linecap="round"/>
    <rect x="33" y="54" width="14" height="6" rx="1.5" fill="#C9D0DA"/><rect x="37" y="58" width="24" height="4.5" rx="2.2" fill="${INK}"/>
    <path d="M40 62v8" stroke="#5B3218" stroke-width="2.2"/>
    <path d="M32 69h16c0 8-3 12-8 12s-8-4-8-12z" fill="#fff"/><path d="M48 71c5-1 5 6 0 6" fill="none" stroke="#fff" stroke-width="2.2"/><ellipse cx="40" cy="69.5" rx="7" ry="1.6" fill="#5B3218"/>
    <rect x="10" y="82" width="80" height="8" rx="3" fill="#F2EEE9" stroke="#CFC4BC" stroke-width="1.2"/>`),
  sessel: wrap(`${shadow(50, 38)}
    <path d="M24 84l-3 8M76 84l3 8" stroke="${BRASS_D}" stroke-width="6" stroke-linecap="round"/>
    <path d="M20 66C14 40 20 26 34 24c8-1 10-9 16-9s8 8 16 9c14 2 20 16 14 42z" fill="${BRASS_L}"/>
    <path d="M24 66c-5-24 0-36 12-37.5 7-1 9-8 14-8s7 7 14 8C76 30 81 42 76 66z" fill="#C4627A"/>
    <path d="M36 30l14 14 14-14M27 40l12 13 11-9 11 9 12-13" fill="none" stroke="#873A50" stroke-width="1.6" opacity=".7"/>
    ${[[50, 31], [38, 41], [62, 41], [50, 48], [30, 52], [70, 52]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#873A50"/>`).join('')}
    <path d="M24 74c0-10 4-15 12-15h28c8 0 12 5 12 15z" fill="#DD8799"/>
    <rect x="20" y="72" width="60" height="14" rx="4" fill="#A54A61"/><path d="M22 82h56" stroke="${BRASS_L}" stroke-width="3"/>
    <path d="M12 86V62c0-11 15-11 15 0v24z" fill="#CB6C81" stroke="${BRASS_L}" stroke-width="2.6"/><path d="M73 86V62c0-11 15-11 15 0v24z" fill="#A54A61" stroke="${BRASS_L}" stroke-width="2.6"/>
    <circle cx="19.5" cy="63" r="2.6" fill="#FFE08A"/><circle cx="80.5" cy="63" r="2.6" fill="#FFE08A"/>`),
  aquarium: wrap(`${shadow(50, 36)}
    <rect x="16" y="76" width="68" height="15" rx="2" fill="#6B4330"/><path d="M50 78v12" stroke="#4A2C1E" stroke-width="2"/>
    <rect x="12" y="16" width="76" height="62" rx="4" fill="${INK}"/><rect x="16" y="21" width="68" height="52" fill="#3FA7BE"/><rect x="16" y="21" width="68" height="16" fill="#8FE0E2"/>
    <path d="M24 73c-3-12 5-18 1-32M31 73c3-9-3-14 1-22" fill="none" stroke="#2F8F5B" stroke-width="4" stroke-linecap="round"/>
    <path d="M78 73c3-9-4-13 0-22" fill="none" stroke="#4DB36F" stroke-width="4" stroke-linecap="round"/>
    <path d="M16 70c20-5 44-4 68 0v3H16z" fill="#E3C48C"/>
    <path d="M42 53c-6-7-9-6-10-5 2 3 2 7 0 10 1 1 5 2 10-5z" fill="#D9A94E"/><circle cx="54" cy="53" r="13" fill="#F0CF7C"/><ellipse cx="54" cy="59" rx="9" ry="4.5" fill="#fff" opacity=".35"/>
    ${[[47, 45, 3], [55, 43.5, 2.4], [48, 55, 2.6], [66.5, 53, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#D8475F"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#FFF6D6"/>`).join('')}
    <circle cx="61" cy="49" r="3.4" fill="#fff"/><circle cx="62" cy="49" r="1.8" fill="${INK}"/>
    <path d="M36 31c-4-4-6-3-7-2 1 2 1 4 0 6 1 0 3 0 7-4z" fill="#FFC46B"/><ellipse cx="41" cy="31" rx="7" ry="4.2" fill="#FF9A3D"/><path d="M39 27.2v7.6" stroke="#fff" stroke-width="2"/>
    <g fill="none" stroke="#fff" stroke-width="1.3" opacity=".85"><circle cx="73" cy="44" r="2"/><circle cx="75" cy="36" r="2.6"/><circle cx="72" cy="28" r="1.6"/></g>
    <path d="M20 21h10L22 73h-6V46z" fill="#fff" opacity=".18"/>`),
  kronleuchter: wrap(`<circle cx="50" cy="40" r="42" fill="#FFE7A8" opacity=".55"/>
    <path d="M50 4v30" stroke="${BRASS_D}" stroke-width="3"/>
    ${[[14, 44], [31, 48], [69, 48], [86, 44]].map(([x, y]) => `<path d="M50 58C${50 + (x - 50) * 0.4} 74 ${x} 72 ${x} ${y + 4}" fill="none" stroke="${BRASS}" stroke-width="3.6" stroke-linecap="round"/><path d="M${x - 6} ${y}h12c-1 5-3 7-6 7s-5-2-6-7z" fill="${BRASS_L}"/><rect x="${x - 2.5}" y="${y - 13}" width="5" height="13" fill="#FFF8E8"/><path d="M${x} ${y - 25}c4 5 3 11 0 11s-4-6 0-11z" fill="#FFB84A"/><path d="M${x} ${y - 20}c2 3 1.5 6 0 6s-2-3 0-6z" fill="#FFF6D0"/><path d="M${x} ${y + 9}c4 6 3 10 0 10s-4-4 0-10z" fill="#CDE7EF" stroke="#8FB4C2" stroke-width="1"/>`).join('')}
    <path d="M14 53C20 68 27 68 31 57M69 57c4 11 11 11 17-4M31 57c6 13 32 13 38 0" fill="none" stroke="#9CC3D1" stroke-width="3.4" stroke-linecap="round" stroke-dasharray=".1 5"/>
    <path d="M46 26c-8 9 0 13-5 22 0 8 5 11 9 15 4-4 9-7 9-15-5-9 3-13-5-22z" fill="${BRASS}"/><ellipse cx="47" cy="34" rx="1.6" ry="5" fill="#FFF0BE" opacity=".8"/>
    <path d="M50 66c7 10 5 18 0 18s-7-8 0-18z" fill="#CDE7EF" stroke="#8FB4C2" stroke-width="1.2"/>`),
  goldspiegel: wrap(`${shadow(50, 30)}
    <rect x="18" y="18" width="64" height="73" rx="12" fill="#F2BF42" stroke="#A8761B" stroke-width="2.5"/>
    <rect x="21.5" y="21.5" width="57" height="66" rx="9" fill="none" stroke="#FFE9A6" stroke-width="2"/>
    <rect x="28" y="29" width="44" height="51" rx="4" fill="#BFD9DC" stroke="#A8761B" stroke-width="2"/>
    <path d="M36 80l24-51h8L44 80zM52 80l20-42v9L57 80z" fill="#fff" opacity=".55"/>
    ${[[23.5, 38], [23.5, 55], [23.5, 72], [76.5, 38], [76.5, 55], [76.5, 72], [38, 85.5], [62, 85.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#FFFBE8" stroke="#D9A02E" stroke-width="1"/>`).join('')}
    <path d="M35 27l-5-17 12 7 8-13 8 13 12-7-5 17c-9 3-21 3-30 0z" fill="#F6C64B" stroke="${BRASS_D}" stroke-width="2.2" stroke-linejoin="round"/>
    <circle cx="50" cy="19.5" r="3.6" fill="${CHERRY}"/><circle cx="30" cy="9.5" r="2.4" fill="#FFF1BE" stroke="${BRASS_D}"/><circle cx="50" cy="4.5" r="2.6" fill="#FFF1BE" stroke="${BRASS_D}"/><circle cx="70" cy="9.5" r="2.4" fill="#FFF1BE" stroke="${BRASS_D}"/>`),
};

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

