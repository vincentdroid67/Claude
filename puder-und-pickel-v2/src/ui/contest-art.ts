// Pictures for the contests: the cup, and those who run the other salons. All SVG, all made here.

import type { RivalId } from '../data/contests';
import { SHAPES, type StarShape } from '../data/star-shapes';
import { CUP } from '../render/cup';

const INK = '#2A1A24';
const LIPS = '#C2182F';

const wrap = (box: string, body: string): string => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${body}</svg>`;
const line = (d: string, color: string, width: number): string => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;

export function cupSvg(shape: StarShape): string {
  const { path, fill, edge } = SHAPES[shape];
  const { x, y, scale } = CUP.star;
  return wrap(
    '4 0 92 90',
    `${line(CUP.handles, '#7A5418', 9)}${line(CUP.handles, '#E2B24A', 5)}
    <path d="${CUP.stem}" fill="#C08A2A" stroke="#7A5418" stroke-width="2"/><path d="${CUP.bowl}" fill="#EDC25A" stroke="#7A5418" stroke-width="2.500" stroke-linejoin="round"/><path d="${CUP.foot}" fill="#5A2A1C" stroke="#3A170E" stroke-width="2"/>
    ${line(CUP.shine, 'rgba(255,255,255,.8)', 4)}<path d="M66 8c1 20-4 34-14 41 14-6 22-20 21-41z" fill="#A8741E" opacity=".45"/>
    <g transform="translate(${x} ${y}) scale(${scale})"><path d="${path}" fill="${fill}" stroke="${edge}" stroke-width="1.300" stroke-linejoin="round"/></g>`,
  );
}

const eye = (x: number, y: number, r: number): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.200"/><circle cx="${x}" cy="${y + r * 0.15}" r="${r * 0.5}" fill="${INK}"/><circle cx="${x - r * 0.2}" cy="${y - r * 0.15}" r="${r * 0.17}" fill="#fff"/>`;
const lashes = (x: number, y: number, side: number): string => line(`M${x + side * 7} ${y - 4}l${side * 5}-4M${x + side * 4} ${y - 7}l${side * 3}-5`, INK, 2.2);

/** They look like a photo of the boss: head and shoulders. */
export const RIVAL_ART: Record<RivalId, string> = {
  // a flea with a bow and far too much lipstick
  sandfloh: wrap(
    '0 0 100 100',
    `${line('M22 100c-10-14-10-30 4-40M78 100c10-14 10-30-4-40M34 100l-6-22M66 100l6-22', INK, 5)}${line('M22 100c-10-14-10-30 4-40M78 100c10-14 10-30-4-40M34 100l-6-22M66 100l6-22', '#A86F3C', 2.2)}
    <path d="M26 100c-4-22 6-38 24-38s28 16 24 38z" fill="#C98A4E" stroke="${INK}" stroke-width="3"/>${line('M30 80c12 5 28 5 40 0M27 91c14 6 32 6 46 0', '#8E5A2C', 3)}
    ${line('M40 22c-4-9-11-12-17-11M60 22c4-9 11-12 17-11', INK, 3)}<circle cx="22" cy="11" r="3.500" fill="${INK}"/><circle cx="78" cy="11" r="3.500" fill="${INK}"/>
    <path d="M50 18c17 0 26 11 26 25S66 70 50 70 24 57 24 43s9-25 26-25z" fill="#DDA264" stroke="${INK}" stroke-width="3"/>
    ${eye(39, 41, 8)}${eye(61, 41, 8)}${lashes(39, 41, -1)}${lashes(61, 41, 1)}<circle cx="30" cy="54" r="5" fill="#E8678A" opacity=".65"/><circle cx="70" cy="54" r="5" fill="#E8678A" opacity=".65"/>
    <path d="M50 56c-3-4-8-4-12 1 4 7 8 9 12 9s8-2 12-9c-4-5-9-5-12-1z" fill="${LIPS}" stroke="${INK}" stroke-width="2"/>${line('M40 58c6 2 14 2 20 0', INK, 1.8)}
    <path d="M50 19c-5-7-14-9-17-4-2 5 5 10 17 7 12 3 19-2 17-7-3-5-12-3-17 4z" fill="#E0508A" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/><circle cx="50" cy="20" r="4" fill="#F7A8C6" stroke="${INK}" stroke-width="2.200"/>`,
  ),
  // a shark with a quiff, and a comb stuck in it
  haarhai: wrap(
    '0 0 100 100',
    `<path d="M14 100c0-16 8-24 20-28h32c12 4 20 12 20 28z" fill="#6E93A8" stroke="${INK}" stroke-width="3"/><path d="M34 100c0-12 6-20 16-20s16 8 16 20z" fill="#EAF3F5"/>${line('M22 88l-9-7M24 82l-8-8M78 88l9-7M76 82l8-8', INK, 2.6)}
    <path d="M50 18c18 0 28 14 28 32S66 84 50 84 22 68 22 50s10-32 28-32z" fill="#7FA6BB" stroke="${INK}" stroke-width="3"/>
    <path d="M50 46c14 0 22 6 22 15S62 83 50 83 28 70 28 61s8-15 22-15z" fill="#F2F8F8"/>
    <path d="M30 58c12 7 28 7 40 0 0 12-9 20-20 20s-20-8-20-20z" fill="#7A1A28" stroke="${INK}" stroke-width="2.600" stroke-linejoin="round"/><path d="M32 60l4.500 7 4.500-5 4.500 6.500 4.500-6 4.500 6 4.500-6.500 4.500 5 4.500-7c-11 5-25 5-36 0zM40 76l4-6 6 5 6-5 4 6c-6 3-14 3-20 0z" fill="#fff" stroke="${INK}" stroke-width="1.200" stroke-linejoin="round"/>
    ${eye(37, 43, 6.5)}${eye(63, 43, 6.5)}${line('M29 34l12 4M71 34l-12 4', INK, 3.4)}
    <path d="M26 32c-9-15 2-29 18-25 9-9 31-7 34 7 2 9-4 15-9 17-2-6-8-9-14-6-8-5-20-4-29 7z" fill="#F0A83A" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${line('M33 24c3-7 9-10 17-8M52 17c6-5 14-4 18 1', '#B87420', 2.6)}
    <g transform="rotate(28 76 14)"><path d="M66 6h22v6H66z" fill="${LIPS}" stroke="${INK}" stroke-width="2.200"/>${line('M69 12v7M73 12v7M77 12v7M81 12v7M85 12v7', INK, 2.2)}</g>`,
  ),
  // a skeleton lady with a beehive that cobwebs hold together
  sarg: wrap(
    '0 0 100 100',
    `<path d="M20 100c0-13 9-20 22-22h16c13 2 22 9 22 22z" fill="#4A2F66" stroke="${INK}" stroke-width="3"/>${line('M50 76v24M39 86c7 4 15 4 22 0M36 94c9 5 19 5 28 0', '#EFE8D8', 4)}
    <path d="M27 38C20 14 34 3 50 3s30 11 23 35z" fill="#8C5AA6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${line('M31 26c10-7 28-7 38 0M32 16c10-7 26-7 36 0', '#5E3A78', 2.6)}${line('M58 5l12 20M69 12L55 23M62 11l5 3M59 17l8 4', '#EFE8F4', 1.2)}
    <path d="M50 26c17 0 26 10 26 24 0 9-4 14-9 17v8c0 4-3 6-7 6H40c-4 0-7-2-7-6v-8c-5-3-9-8-9-17 0-14 9-24 26-24z" fill="#F7F1E3" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <ellipse cx="38" cy="50" rx="8.500" ry="9" fill="${INK}"/><ellipse cx="62" cy="50" rx="8.500" ry="9" fill="${INK}"/><circle cx="39" cy="51" r="3" fill="#B8F27A"/><circle cx="61" cy="51" r="3" fill="#B8F27A"/>${line('M29 41l-6-4M33 38l-4-5M71 41l6-4M67 38l4-5', INK, 2.4)}
    <circle cx="29" cy="63" r="4.500" fill="#E8678A" opacity=".55"/><circle cx="71" cy="63" r="4.500" fill="#E8678A" opacity=".55"/><path d="M50 57l-3.400 6h6.800z" fill="${INK}"/>
    <path d="M37 70c4-4 9-3 13-1 4-2 9-3 13 1-3 6-8 8-13 8s-10-2-13-8z" fill="${LIPS}" stroke="${INK}" stroke-width="2"/><path d="M41 70.500h18v3.500H41z" fill="#fff" stroke="${INK}" stroke-width="1.400"/>${line('M45.500 70.500V74M50 70.500V74M54.500 70.500V74', INK, 1.4)}
    <circle cx="24" cy="70" r="3.500" fill="#F2CF5B" stroke="${INK}" stroke-width="2"/><circle cx="76" cy="70" r="3.500" fill="#F2CF5B" stroke="${INK}" stroke-width="2"/>`,
  ),
  // a ghost who never takes the curlers out
  gruft: wrap(
    '0 0 100 100',
    `<path d="M50 15c21 0 31 15 31 36 0 18 3 32 9 49H10c6-17 9-31 9-49 0-21 10-36 31-36z" fill="#E6F0F6" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M69 24c9 9 10 20 10 31 0 16 3 30 8 45H68c5-24 9-49 1-76z" fill="#AFC6D8" opacity=".6"/>
    ${[[-30, 24, 23], [-10, 40, 14], [10, 60, 14], [30, 76, 23]].map(([turn, x, y]) => `<g transform="rotate(${turn} ${x} ${y})"><rect x="${x - 9}" y="${y - 6}" width="18" height="12" rx="5" fill="#F08AA8" stroke="${INK}" stroke-width="2.400"/>${line(`M${x - 4} ${y - 5}v10M${x} ${y - 5}v10M${x + 4} ${y - 5}v10`, '#B24A70', 1.6)}</g>`).join('')}
    ${eye(38, 47, 8)}${eye(62, 47, 8)}${lashes(38, 47, -1)}${lashes(62, 47, 1)}${line('M29 34c4-4 10-4 14-1M71 34c-4-4-10-4-14-1', INK, 3)}<circle cx="27" cy="59" r="5" fill="#E8678A" opacity=".5"/><circle cx="73" cy="59" r="5" fill="#E8678A" opacity=".5"/>
    <path d="M50 62c-3-4-9-3-12 2 2 8 7 12 12 12s10-4 12-12c-3-5-9-6-12-2z" fill="${LIPS}" stroke="${INK}" stroke-width="2.200"/><path d="M42 66c5 2 11 2 16 0-1 4-4 6-8 6s-7-2-8-6z" fill="#4A0E1E"/>
    ${line('M30 82c6 6 13 8 20 8s14-2 20-8', '#C58B2C', 2)}<circle cx="30" cy="82" r="3" fill="#FFF3D0" stroke="${INK}" stroke-width="1.600"/><circle cx="40" cy="88" r="3" fill="#FFF3D0" stroke="${INK}" stroke-width="1.600"/><circle cx="50" cy="90" r="3.600" fill="#FFF3D0" stroke="${INK}" stroke-width="1.600"/><circle cx="60" cy="88" r="3" fill="#FFF3D0" stroke="${INK}" stroke-width="1.600"/><circle cx="70" cy="82" r="3" fill="#FFF3D0" stroke="${INK}" stroke-width="1.600"/>`,
  ),
};
