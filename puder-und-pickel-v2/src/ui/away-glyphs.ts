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
const pumpkin = SHAPES.kuerbis;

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
  castle: `<path d="M22 80V46h7v-6h6v6h4V32h-3l14-17 14 17h-3v14h4v-6h6v6h7v34z" fill="#6A5A7E" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M36 32l14-17 14 17z" fill="#3F2A5A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M43 80V66c0-9 14-9 14 0v14z" fill="${INK}"/>
    <path d="M46.500 49v-5c0-5 7-5 7 0v5zM27.500 60v-4c0-4 6-4 6 0v4zM66.500 60v-4c0-4 6-4 6 0v4z" fill="#FFD75E"/>${line('M64 24c3-4 6-4 7 0 1-4 4-4 7 0', INK, 2.6)}`,
  pumpkin: `<g transform="translate(17.600 17) scale(2.700)"><path d="${pumpkin.path}" fill="${pumpkin.fill}" stroke="${pumpkin.edge}" stroke-width="1.200" stroke-linejoin="round"/>${pumpkin.detail}</g>`,
  mummy: `<path d="M50 20c16 0 24 12 24 30S66 81 50 81 26 68 26 50s8-30 24-30z" fill="#EFE3C8" stroke="${INK}" stroke-width="3"/><path d="M27 43c14 7 32 7 46 0v13c-14 6-32 6-46 0z" fill="#3A2436"/>
    <circle cx="40" cy="50" r="6" fill="#fff"/><circle cx="60" cy="50" r="6" fill="#fff"/><circle cx="41" cy="51" r="2.600" fill="${INK}"/><circle cx="59" cy="51" r="2.600" fill="${INK}"/>${line('M31 32c12 5 27 3 37-3M28 40c13 5 31 5 44-1M29 65c13 4 29 2 42-5M35 76c11 2 21-1 32-9', '#A8916A', 2.4)}<path d="M70 66c9 2 12 8 9 17l-7-3c1-6-1-9-6-10z" fill="#EFE3C8" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/>`,
  spider: `${line('M50 14v22', '#7C8798', 2.4)}${line('M38 48L24 38l-5 8M36 55l-16-2-4 9M38 62l-14 6-1 10M62 48l14-10 5 8M64 55l16-2 4 9M62 62l14 6 1 10', INK, 4)}<circle cx="50" cy="55" r="18" fill="#5B3F78" stroke="${INK}" stroke-width="3"/><path d="M42 41c-5 3-8 8-8 13" stroke="#A58AC2" stroke-width="3" fill="none" stroke-linecap="round"/>
    <circle cx="43" cy="53" r="5" fill="#fff"/><circle cx="57" cy="53" r="5" fill="#fff"/><circle cx="44" cy="54" r="2.200" fill="${INK}"/><circle cx="56" cy="54" r="2.200" fill="${INK}"/>${line('M44 64c4 3 8 3 12 0', INK, 2.6)}<path d="M46 65l1.500 4 1.500-3.600zM51 65.400l1.500 3.600 1.500-4z" fill="#fff"/>`,
  wart: `<path d="M24 34l6-9 36-4 11 8v41l-9 8-37 2-7-9z" fill="#A9DDF2" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M24 34l8 5 36-3 9-7M32 39l-1 41M68 36v42" fill="none" stroke="#5E9DBB" stroke-width="2.400" stroke-linejoin="round"/>
    <path d="M37 64c-2-9 4-17 13-17s15 8 13 17c-2 7-24 7-26 0z" fill="#8C9A45" stroke="${INK}" stroke-width="2.600"/>${line('M44 48c-1-5-4-6-3-10M51 47c0-5 2-6 1-11M57 49c1-4 4-5 4-9', INK, 2)}<circle cx="50" cy="59" r="5.500" fill="#fff" stroke="${INK}" stroke-width="1.800"/><circle cx="50" cy="60" r="2.400" fill="${INK}"/>${line('M35 29l14-2M37 73l6 0', '#fff', 3)}`,
  ghost: `<path d="M50 19c15 0 23 11 23 27v32l-8-6-7 7-8-7-8 7-7-7-8 6V46c0-16 8-27 23-27z" fill="#C9F2C4" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><ellipse cx="41" cy="43" rx="4" ry="5.500" fill="${INK}"/><ellipse cx="59" cy="43" rx="4" ry="5.500" fill="${INK}"/><path d="M45 52c-2 4-1 6 5 6s7-2 5-6z" fill="#E5677E" stroke="${INK}" stroke-width="2.200"/>
    <path d="M48 58c-1 7-5 8-4 13 1 4 6 4 7 0 1-5-3-6 0-13z" fill="#7FD23F" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/>${line('M34 34c3-6 8-8 13-8', '#fff', 3)}`,
  mic: `${tube('M46 56L31 76', '#3F3A4A', 7)}<circle cx="57" cy="41" r="17" fill="#C9CDD6" stroke="${INK}" stroke-width="3"/>${line('M46 33l20 20M52 27l19 19M43 41l14 15M69 35L51 53M62 29L45 46M71 43L58 56', '#7F8794', 1.800)}<path d="M43.500 52l12 9.500-7 6-9.500-7.500z" fill="${CHERRY}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`,
  ten: `<path d="M50 62v20" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M50 62v20" stroke="#D9A45E" stroke-width="4.600" stroke-linecap="round"/><g transform="rotate(-6 50 42)"><rect x="26" y="21" width="48" height="42" rx="6" fill="#FFFDF8" stroke="${INK}" stroke-width="3"/><path d="M36.500 34l5.500-4v24M52 42c0-8 2.500-12 7-12s7 4 7 12-2.500 12-7 12-7-4-7-12z" stroke="${CHERRY}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  cup: `${tube('M34 32c-12-2-12 16 3 18M66 32c12-2 12 16-3 18', BRASS_L, 3)}<path d="M33 25h34c1 18-3 31-17 33-14-2-18-15-17-33z" fill="${BRASS_L}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M46 58h8v9h-8z" fill="${BRASS_D}" stroke="${INK}" stroke-width="3"/><path d="M35 67h30v9H35z" fill="${CHERRY}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M50 32l2.600 5.400 5.900.8-4.300 4.100 1.100 5.900-5.300-2.900-5.300 2.900 1.100-5.900-4.300-4.100 5.900-.8z" fill="#FFF6D6"/>`,
};
