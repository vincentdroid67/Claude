// Pictures for the contests: the cup, and the two animals that run the other salons. All SVG, all made here.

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
};
