// Hairs around the brows, for customers who want them plucked. Pure numbers, so the tests can use them.

import { browShape } from '../data/brows';
import type { Look } from '../render/face';
import type { Stray } from './customer';
import { chance, range, type Rng } from './rng';
import { underHair } from './spots';

const CX = 200;
const EYE_Y = 252;
const DEG = Math.PI / 180;

/** Scattered under and over both brows. */
function around(look: Look, r: Rng): Stray[] {
  const w = 52 * look.eyeSize;
  const s = browShape(look.brow, w, look.browThick, look.browArch);
  const out: Stray[] = [];
  for (const side of [-1, 1] as const) {
    const cx = CX + side * 49 * look.eyeGap;
    const n = chance(r, 0.5) ? 4 : 3;
    for (let i = 0; i < n; i++) {
      const t = 0.12 + ((i + range(r, 0.15, 0.85)) / n) * 0.82;
      const k = Math.min(s.line.length - 1, Math.round(t * (s.line.length - 1)));
      const [dx, dy] = s.line[k];
      // mostly below: that is where brows get plucked
      const below = i % 3 !== 2;
      const off = s.widths[k] / 2 + range(r, 3.2, 6.5);
      const slope = range(r, 12, 58) * DEG * (below ? 1 : -1);
      out.push({ x: cx + side * dx, y: EYE_Y + dy + (below ? off : -off), angle: side === 1 ? slope : Math.PI - slope, len: range(r, 6.5, 9.5), width: range(r, 1.2, 1.6) });
    }
  }
  return out;
}

/** The hairs over the nose that make one brow out of two. */
function between(look: Look, r: Rng): Stray[] {
  const gap = 49 * look.eyeGap - 26 * look.eyeSize - 3;
  const n = 11;
  return Array.from({ length: n }, (_, i) => {
    const t = (i + range(r, 0.2, 0.8)) / n;
    // they part to both sides
    const lean = (t - 0.5) * 70 + range(r, -12, 12);
    return { x: CX - gap + 2 * gap * t, y: EYE_Y - 31 + range(r, -3.5, 4.5), angle: (-90 + lean) * DEG, len: range(r, 8, 11.5), width: range(r, 1.9, 2.6) };
  });
}

/** What there is to pluck. Null when the fringe hides the brows. */
export function strayHairs(look: Look, r: Rng): { look: Look; strays: Stray[] } | null {
  const mono = look.brow === 'zusammen';
  const strays = (mono ? between(look, r) : around(look, r)).filter((s) => !underHair(look, s.x, s.y));
  if (strays.length < 5) return null;
  // pluck the middle of a monobrow and two bushy brows are left
  return { look: mono ? { ...look, brow: 'buschig' } : look, strays };
}
