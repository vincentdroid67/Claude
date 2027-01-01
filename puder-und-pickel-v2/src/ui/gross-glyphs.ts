// The pictures on the stickers about the grossest things.

import type { GrossGlyph } from '../game/stickers';

const INK = '#2A1A24';

/** a splash with `n` points around (50, 50) */
const splash = (n: number, far: number, near: number): string =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (i / (n * 2)) * Math.PI * 2 - Math.PI / 2;
    const d = i % 2 ? near : far * (i % 4 ? 0.84 : 1);
    return `${i ? 'L' : 'M'}${(50 + Math.cos(a) * d).toFixed(1)} ${(50 + Math.sin(a) * d).toFixed(1)}`;
  }).join('') + 'z';

const stroke = (d: string, color: string, w: number): string => `<path d="${d}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const ball = (x: number, y: number, r: number, fill: string, w = 2.4): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${INK}" stroke-width="${w}"/>`;

export const GROSS_GLYPHS: Record<GrossGlyph, string> = {
  burst: `<path d="${splash(9, 33, 19)}" fill="#FFF3B8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="${splash(9, 22, 13)}" fill="#D9CF6A"/>
    ${ball(50, 50, 9, '#D9506F', 2.6)}<circle cx="47" cy="47" r="2.600" fill="#fff"/>${ball(24, 29, 3.4, '#D9CF6A')}${ball(77, 31, 2.8, '#D9CF6A')}${ball(73, 74, 3.4, '#D9CF6A')}`,
  fly: `${stroke('M40 44l-12-7-3-8M39 54l-15 1-5 6M42 64l-10 9v6M60 44l12-7 3-8M61 54l15 1 5 6M58 64l10 9v6', INK, 3)}
    <g fill="#DDEBF2" stroke="${INK}" stroke-width="2.600"><ellipse cx="35" cy="62" rx="8" ry="17" transform="rotate(32 35 62)"/><ellipse cx="65" cy="62" rx="8" ry="17" transform="rotate(-32 65 62)"/></g>
    <ellipse cx="50" cy="59" rx="11" ry="18" fill="#2F6F63" stroke="${INK}" stroke-width="3"/>${stroke('M41 57h18M42 65h16M45 72h10', INK, 2.4)}<ellipse cx="50" cy="42" rx="11" ry="8" fill="#3E4A52" stroke="${INK}" stroke-width="3"/>
    <circle cx="50" cy="30" r="8" fill="#3E4A52" stroke="${INK}" stroke-width="3"/><g fill="#D9506F" stroke="${INK}" stroke-width="2"><ellipse cx="43.500" cy="27" rx="4.600" ry="5.600"/><ellipse cx="56.500" cy="27" rx="4.600" ry="5.600"/></g>`,
  scab: `<ellipse cx="50" cy="68" rx="28" ry="9" fill="#E58A84" stroke="${INK}" stroke-width="3"/>${stroke('M36 66c1-5 3-9 6-12M46 68c0-6 2-10 4-14M57 67c1-5 2-8 5-11', '#B93A36', 2.6)}
    <path d="M25 49c2-9 9-10 15-15 7-5 15-9 24-6 8 2 15 8 13 16-2 9-9 9-14 13-7 4-13 2-19 3-9 2-21-1-19-11z" fill="#8A4A24" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M30 47c3-6 10-7 15-11 6-4 12-7 19-5" stroke="#C98A4E" stroke-width="4" fill="none" stroke-linecap="round"/>${stroke('M42 41l5 6-4 6M58 34l-1 7 7 4M52 50l7 1', '#4A2410', 2.4)}`,
  blister: `<path d="M17 72c10-5 56-5 66 0-8 8-58 8-66 0z" fill="#F2C3A4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M25 70c-3-22 10-37 25-37s28 15 25 37c-12-4-38-4-50 0z" fill="#CDEAF2" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${stroke('M33 60c0-9 5-16 12-18', '#fff', 4.5)}${stroke('M84 21L63 42', '#8A939D', 3.6)}<path d="M79 18c3-4 9 1 6 5" stroke="#8A939D" stroke-width="2.800" fill="none"/>
    <g fill="#8CC9DC" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"><path d="M55 30c-3-4-3-6 0-11 3 5 3 7 0 11zM70 51c5-1 7 0 10 4-5 2-8 0-10-4z"/></g>`,
  toenail: `<path d="M31 78c-5-13-7-27-1-38 5-10 21-11 27-2 6 10 6 26 3 40z" fill="#F2C3A4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M33 48c0-9 5-14 11-14s11 5 11 14c-6 3-16 3-22 0z" fill="#FBEBD6" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/>
    <path d="M55 47c5 2 6 8 3 13" stroke="#D9506F" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M61 47c8-9 12-17 13-29 7 10 5 23-7 34z" fill="#F0E0A8" stroke="${INK}" stroke-width="2.800" stroke-linejoin="round"/><path d="M61 47c2 1 4 3 6 5" stroke="#B3123B" stroke-width="4.500" stroke-linecap="round"/>
    <circle cx="68" cy="62" r="2.800" fill="#B3123B"/><circle cx="72" cy="71" r="2" fill="#B3123B"/>`,
  throat: `<path d="M20 46c5-17 18-23 30-23s25 6 30 23c-2 20-14 30-30 30S22 66 20 46z" fill="#C4435A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M27 47c4-11 13-15 23-15s19 4 23 15c-3 10-10 13-23 13s-20-3-23-13z" fill="#5A0E1E"/>
    <path d="M46 32h8c0 7 2 9 1 13-1 5-9 5-10 0-1-4 1-6 1-13z" fill="#E88AA0" stroke="${INK}" stroke-width="2.200"/><path d="M31 61c2-9 11-12 19-9 8-3 17 0 19 9-5 9-12 12-19 12s-14-3-19-12z" fill="#F08AA0" stroke="${INK}" stroke-width="2.600"/>${stroke('M50 57v9', '#B9506A', 2.4)}
    ${ball(34, 44, 4, '#F3E9A0', 2)}${ball(66, 43, 4.6, '#F3E9A0', 2)}${ball(39, 50, 2.8, '#F3E9A0', 2)}`,
  popcorn: `<path d="M29 43h42l-6 36H35z" fill="#FFF8EE" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M36 44l3.500 34M50 44v34M64 44l-3.500 34" stroke="#D9304F" stroke-width="6.500"/><path d="M29 43h42l-6 36H35z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    ${[[33, 38, 7], [67, 38, 7], [42, 31, 8], [58, 31, 8], [50, 38, 8], [50, 23, 7]].map(([x, y, r]) => ball(x, y, r, '#F6E7A6', 2.6)).join('')}<g fill="#D9B94A"><circle cx="43" cy="33" r="2.600"/><circle cx="60" cy="29" r="2.400"/><circle cx="50" cy="40" r="2.800"/><circle cx="34" cy="40" r="2"/><circle cx="51" cy="21" r="2"/></g>`,
  sweater: `<path d="M38 27c3 5 21 5 24 0l9 4c6 7 10 19 12 30l-10 4-7-15v25H34V50l-7 15-10-4c2-11 6-23 12-30z" fill="#4F86C6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${stroke('M38 27c3 7 21 7 24 0', '#2B5B96', 4)}
    ${stroke('M36 51l4.700-5 4.700 5 4.700-5 4.700 5 4.700-5 4.700 5', '#FFF8EE', 3.4)}${stroke('M35 69h30', '#2B5B96', 3.6)}${stroke('M64 74c6 4 10-1 7-4s-8 2-4 6 9 1 8-3', '#B3123B', 2.8)}`,
  ring: `<circle cx="50" cy="61" r="17" fill="none" stroke="${INK}" stroke-width="10.500"/><circle cx="50" cy="61" r="17" fill="none" stroke="#E2B85A" stroke-width="5"/>${stroke('M37 55c3-5 7-8 13-8', '#FFF0B8', 2.4)}
    <path d="M36 23h28l9 12-23 21-23-21z" fill="#2B2228" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M36 23l6 12-15 0zM64 23l-6 12h15z" fill="#6A5A64"/><path d="M42 35h16l-8 21z" fill="#4A3C44"/><path d="M36 23h28l-6 12H42z" fill="#8C7A86"/>${stroke('M41 27h8', '#fff', 2.8)}
    ${stroke('M76 23.500v7M72.500 27h7M24 48v7M20.500 51.500h7', '#fff', 2.6)}`,
};
