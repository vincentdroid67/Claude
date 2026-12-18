// Flat paper-cut drawings for everything on the table. All SVG, all made here.

import type { Drawing } from '../data/catalog';
import { darken, mix } from '../game/color';

const INK = '#2A1A24';
const BRASS = '#B8862B';
const BRASS_D = '#8C6420';
const BRASS_L = '#E2B85A';
const CHERRY = '#B3123B';

const shadow = (cx = 50, w = 30) => `<ellipse cx="${cx}" cy="93" rx="${w}" ry="4.2" fill="rgba(42,26,36,.2)"/>`;

function wrap(body: string, label = ''): string {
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
      .map(([col], i) => {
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
  zoomOut: wrap(`
    <circle cx="42" cy="42" r="23" fill="#CFE3E2" stroke="${INK}" stroke-width="8"/>
    <path d="M31 42h22" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M59 59l20 20" stroke="${BRASS}" stroke-width="12" stroke-linecap="round"/>`),
};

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

/** Bulb for the mirror frame. */
export function bulbSvg(): string {
  return `<svg viewBox="0 0 20 20" aria-hidden="true" focusable="false"><circle cx="10" cy="10" r="8" fill="#FFF4D6"/><circle cx="7.5" cy="7.5" r="2.6" fill="#fff"/></svg>`;
}

/** Random terrazzo chips as a tiling SVG background. */
export function terrazzo(seed = 3): string {
  let s = seed;
  const r = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const colors = [
    [CHERRY, 7],
    [BRASS, 6],
    ['#1F4743', 6],
    ['#FBF1EA', 14],
    ['#C98E7E', 14],
    ['#F2D7CB', 12],
    [INK, 2],
  ] as const;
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
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" fill="#E8C4B6"/>${chips}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

