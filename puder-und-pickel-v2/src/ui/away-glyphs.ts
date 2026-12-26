// The pictures on the stickers for the other places and the contests. In a box of 100, like the ones in art.ts.

import type { AwayGlyph } from '../game/stickers';
import { SHAPES } from '../data/star-shapes';

const INK = '#2A1A24';
const CHERRY = '#B3123B';
const BRASS_D = '#8C6420';
const BRASS_L = '#E2B85A';

const line = (d: string, color: string, width: number): string => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
/** a line with a dark edge */
const tube = (d: string, color: string, width: number): string => line(d, INK, width + 4.4) + line(d, color, width);

const { path, fill, edge, detail } = SHAPES.seestern;

const spines = Array.from({ length: 20 }, (_, i) => {
  const [a, long] = [(i * Math.PI) / 10 + 0.12, i % 2 ? 25 : 30];
  const [x, y] = [Math.cos(a), Math.sin(a)];
  return `M${(50 + x * 12).toFixed(1)} ${(51 + y * 12).toFixed(1)}L${(50 + x * long).toFixed(1)} ${(51 + y * long).toFixed(1)}`;
}).join('');

export const AWAY_GLYPHS: Record<AwayGlyph, string> = {
  postcard: `<g transform="rotate(-9 50 50)"><rect x="20" y="31" width="60" height="40" rx="3" fill="#FFFDF8" stroke="${INK}" stroke-width="3"/><path d="M24 35h26v32H24z" fill="#8FD3E0"/><circle cx="39" cy="45" r="6" fill="#F6C945"/><path d="M24 55c4.300-4 8.700-4 13 0s8.700 4 13 0v12H24z" fill="#2C7A80"/>
    <rect x="65" y="36" width="10" height="12" fill="#F28A3E" stroke="${INK}" stroke-width="2"/>${line('M55 55h20M55 62h14', INK, 2.4)}</g>`,
  starfish: `<g transform="translate(17.6 16.800) scale(2.7)"><path d="${path}" fill="${fill}" stroke="${edge}" stroke-width="1.2" stroke-linejoin="round"/>${detail}</g>`,
  peel: `<path d="M22 60c1-21 13-35 30-35 14 0 25 9 26 23 1 15-10 27-27 29-17 1-30-4-29-17z" fill="#E4574A" stroke="${INK}" stroke-width="3"/><g fill="#B93A36"><circle cx="66" cy="62" r="2"/><circle cx="58" cy="69" r="2"/><circle cx="70" cy="53" r="1.600"/></g>
    <path d="M22 60c1-21 13-35 30-35 5 0 9 1 13 3-15 8-23 22-24 48-12-1-20-5-19-16z" fill="#F7CDB6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M65 28c10 1 14 11 6 17-11 7-18 17-20 32-4 1-8 0-10-1 1-26 9-40 24-48z" fill="#FFF3E6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${line('M66 34c-10 7-17 19-19 36', '#E3B79C', 2.4)}`,
  urchin: `${line(spines, INK, 5.4)}${line(spines, '#7E5AA6', 2)}<circle cx="50" cy="51" r="17" fill="#5A3A7A" stroke="${INK}" stroke-width="3"/><circle cx="43" cy="50" r="5" fill="#fff"/><circle cx="57" cy="50" r="5" fill="#fff"/><circle cx="44" cy="51" r="2.200" fill="${INK}"/><circle cx="56" cy="51" r="2.200" fill="${INK}"/>${line('M37 43l9 4M63 43l-9 4M45 61c3-3 7-3 10 0', INK, 3)}`,
  barnacle: `${tube('M45 42c-1-10-9-12-10-20M50 41c-1-9 1-13 0-22M55 42c1-9 9-11 11-19', '#C98BA0', 2.600)}<path d="M23 72l14-30h26l14 30c-9 7-45 7-54 0z" fill="#EFE8DC" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="50" cy="42" rx="13" ry="5" fill="#5A4450" stroke="${INK}" stroke-width="3"/>${line('M42 49l-6 24M50 50v26M58 49l6 24', '#B4A794', 2.600)}`,
  jellyfish: `${tube('M36 52c-4 8 4 10 0 22M46 53c-3 9 4 12 1 24M56 53c3 9-4 12-1 24M65 52c4 8-4 10 0 22', '#E9A9F0', 3)}<path d="M25 52c-1-18 10-29 25-29s26 11 25 29c-4 4-8 0-12.500 3-4 3-8-1-12.500 1-4.500-2-8.500 2-12.500-1-4.500-3-8.500 1-12.500-3z" fill="#C872D6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${line('M43 44c-6-4-3-11 3-9M57 44c6-4 3-11-3-9', '#FFD3F4', 3)}<ellipse cx="34" cy="38" rx="2.600" ry="6" fill="#fff" opacity=".7" transform="rotate(28 34 38)"/>`,
  mic: `${tube('M46 56L31 76', '#3F3A4A', 7)}<circle cx="57" cy="41" r="17" fill="#C9CDD6" stroke="${INK}" stroke-width="3"/>${line('M46 33l20 20M52 27l19 19M43 41l14 15M69 35L51 53M62 29L45 46M71 43L58 56', '#7F8794', 1.800)}<path d="M43.500 52l12 9.500-7 6-9.500-7.500z" fill="${CHERRY}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  ten: `<path d="M50 62v20" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M50 62v20" stroke="#D9A45E" stroke-width="4.600" stroke-linecap="round"/><g transform="rotate(-6 50 42)"><rect x="26" y="21" width="48" height="42" rx="6" fill="#FFFDF8" stroke="${INK}" stroke-width="3"/><path d="M36.500 34l5.500-4v24M52 42c0-8 2.500-12 7-12s7 4 7 12-2.500 12-7 12-7-4-7-12z" stroke="${CHERRY}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  cup: `${tube('M34 32c-12-2-12 16 3 18M66 32c12-2 12 16-3 18', BRASS_L, 3)}<path d="M33 25h34c1 18-3 31-17 33-14-2-18-15-17-33z" fill="${BRASS_L}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M46 58h8v9h-8z" fill="${BRASS_D}" stroke="${INK}" stroke-width="3"/><path d="M35 67h30v9H35z" fill="${CHERRY}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M50 32l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900-5.300-2.900-5.300 2.900 1.100-5.900-4.300-4.100 5.900-.8z" fill="#FFF6D6"/>`,
};
