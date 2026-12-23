// Eyebrow types. Pure numbers: the face, the little pictures on the table and the tests share them.

import type { Pt } from '../render/geom';
import type { Text } from '../i18n';

export type BrowType = 'natur' | 'gerade' | 'rund' | 'bogen' | 'eckig' | 'schmal' | 'buschig' | 'schlitz' | 'zusammen';

export interface BrowInfo {
  id: BrowType;
  name: Text;
  /** on the order note: "Brauen: …" */
  order: Text;
}

export const BROW_TYPES: BrowInfo[] = [
  { id: 'natur', name: 'Natürlich', order: 'natürlich' },
  { id: 'gerade', name: 'Gerade', order: 'gerade' },
  { id: 'rund', name: 'Rund', order: 'rund' },
  { id: 'bogen', name: 'Hoher Bogen', order: 'hoher Bogen' },
  { id: 'eckig', name: 'Eckig', order: 'eckig' },
  { id: 'schmal', name: 'Dünn', order: 'dünn' },
  { id: 'buschig', name: 'Buschig', order: 'buschig' },
  { id: 'schlitz', name: 'Mit Schlitz', order: 'mit Schlitz' },
  { id: 'zusammen', name: 'Monobraue', order: 'Monobraue#Auftrag' },
];

export const isBrowType = (id: unknown): id is BrowType => BROW_TYPES.some((b) => b.id === id);
export const browInfo = (id: BrowType): BrowInfo => BROW_TYPES.find((b) => b.id === id)!;

/** Thick brows with hairs sticking out. */
export const isBushy = (t: BrowType): boolean => t === 'buschig' || t === 'zusammen';

/** Where the shaved line sits, as a share of the length. */
export const SLIT: [number, number] = [0.66, 0.74];

const STEPS = 12;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Width at the inner end, a bit past the middle and at the tail. */
const taper = (a: number, b: number, c: number, at = 0.55) => (t: number) => (t < at ? mix(a, b, t / at) : mix(b, c, (t - at) / (1 - at)));

/** Bushy brows start narrow and round, are full in the middle and end blunt. */
const full = (start: number, mid: number, end: number) => (t: number) => (t < 0.22 ? mix(start, mid, Math.sin((t / 0.22) * (Math.PI / 2))) : t < 0.55 ? mid : mix(mid, end, (t - 0.55) / 0.45));

interface Curve {
  /** inner end and tail, sideways from the middle of the eye */
  from: number;
  to: number;
  /** height: negative is up */
  y: (t: number) => number;
  width: (t: number) => number;
}

function curve(type: Exclude<BrowType, 'natur'>, w: number, arch: number): Curve {
  const inner = -w / 2 - 4;
  const tail = w / 2 + 13;
  const lift = arch * 1.6;
  switch (type) {
    case 'gerade':
      return { from: inner - 2, to: tail - 4, y: (t) => -34 - Math.sin(Math.PI * t) * 1.8 + t * 0.8, width: taper(8.4, 7.8, 3) };
    case 'rund':
      return { from: inner + 1, to: tail - 1, y: (t) => -29 - lift * 0.5 - Math.sin(Math.PI * t) ** 0.85 * 13.5, width: taper(6.6, 6.2, 1.8) };
    case 'bogen': {
      const top = -48 - lift;
      return { from: inner + 1, to: tail, y: (t) => (t < 0.62 ? mix(-28.5, top, 1 - (1 - t / 0.62) ** 1.7) : mix(top, -31, ((t - 0.62) / 0.38) ** 1.7)), width: taper(6.8, 5.4, 1.3) };
    }
    case 'eckig': {
      const top = -46 - lift;
      return { from: inner, to: tail - 1, y: (t) => (t < 0.64 ? mix(-29, top, t / 0.64) : mix(top, -30.5, (t - 0.64) / 0.36)), width: taper(8.6, 7.4, 1.2, 0.64) };
    }
    case 'schmal':
      return { from: inner + 2, to: tail + 1, y: (t) => -30 - lift - Math.sin(Math.PI * t * 0.96) * 12.5, width: taper(3.4, 2.7, 1, 0.6) };
    case 'schlitz':
      return { from: inner, to: tail, y: (t) => (t < 0.62 ? mix(-30, -43.5 - lift, 1 - (1 - t / 0.62) ** 1.4) : mix(-43.5 - lift, -31, ((t - 0.62) / 0.38) ** 1.3)), width: taper(8.8, 7, 1.6, 0.6) };
    case 'buschig':
      return { from: inner - 1, to: tail, y: (t) => -34 - lift * 0.5 - Math.sin(Math.PI * t) * 6, width: full(7.5, 12.4, 5) };
    case 'zusammen':
      return { from: inner - 6, to: tail - 1, y: (t) => -32 - lift * 0.4 - Math.sin(Math.PI * t) * 7, width: full(8, 11.6, 5) };
  }
}

export interface BrowShape {
  /** centre line from the inner end to the tail, from the middle of the eye (outwards, down) */
  line: Pt[];
  widths: number[];
}

/** The pieces of a brow: two when a line is shaved in. */
export function browParts(type: BrowType, s: BrowShape): BrowShape[] {
  if (type !== 'schlitz') return [s];
  const last = s.line.length - 1;
  return [cut(s, 0, SLIT[0] * last), cut(s, SLIT[1] * last, last)];
}

/** The part between two places of the line (in steps, fractions allowed). */
function cut(s: BrowShape, a: number, b: number): BrowShape {
  const out: BrowShape = { line: [], widths: [] };
  for (let i = 0; i <= 8; i++) {
    const at = a + ((b - a) * i) / 8;
    const k = Math.min(s.line.length - 2, Math.floor(at));
    const u = at - k;
    out.line.push([mix(s.line[k][0], s.line[k + 1][0], u), mix(s.line[k][1], s.line[k + 1][1], u)]);
    out.widths.push(mix(s.widths[k], s.widths[k + 1], u));
  }
  return out;
}

/** w: width of the eye. thick (0.7..1.3) and arch (0..1.5) make every face a bit different. */
export function browShape(type: BrowType, w: number, thick = 1, arch = 0.7): BrowShape {
  const at = Array.from({ length: STEPS + 1 }, (_, i) => i / STEPS);
  if (type === 'natur') {
    const a: Pt = [-w / 2 - 4, -31];
    const c: Pt = [w * 0.05, -44 - arch * 5];
    const b: Pt = [w / 2 + 13, -33 - arch];
    const bez = (t: number, k: 0 | 1) => (1 - t) ** 2 * a[k] + 2 * (1 - t) * t * c[k] + t * t * b[k];
    return { line: at.map((t) => [bez(t, 0), bez(t, 1)]), widths: at.map((t) => thick * taper(8.5, 6.2, 1.6)(t)) };
  }
  const c = curve(type, w, arch);
  const k = 0.55 + 0.45 * thick;
  return { line: at.map((t) => [mix(c.from, c.to, t), c.y(t)]), widths: at.map((t) => k * c.width(t)) };
}
