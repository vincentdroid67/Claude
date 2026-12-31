// Reads music that is written with letters: "Bb5" is a note, "Dm7" is a chord. A pitch is a number: 60 is the C in the middle of a piano.

const LETTERS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SIGNS: Record<string, number> = { '#': 1, b: -1 };

/** So many half tones above C, 0 .. 11. */
const above = (name: string): number => (LETTERS[name[0]] + (SIGNS[name[1]] ?? 0) + 12) % 12;

/** What belongs to a chord, in half tones above its first note. */
const KINDS = {
  '': [0, 4, 7],
  '6': [0, 4, 7, 9],
  '7': [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  m: [0, 3, 7],
  m6: [0, 3, 7, 9],
  m7: [0, 3, 7, 10],
  m7b5: [0, 3, 6, 10],
} as const satisfies Record<string, readonly number[]>;

export interface Chord {
  kind: keyof typeof KINDS;
  /** 0 .. 11 */
  root: number;
  tones: readonly number[];
}

/** "Cmaj7 A7 Dm7": one after the other. */
export const chordsOf = (names: string): Chord[] =>
  names
    .trim()
    .split(/\s+/)
    .map((name) => {
      const [, letter, kind] = /^([A-G][#b]?)(.*)$/.exec(name)!;
      return { kind: kind as Chord['kind'], root: above(letter), tones: KINDS[kind as Chord['kind']] };
    });

export interface Sung {
  /** counted from the first bar */
  step: number;
  length: number;
  pitch: number;
}

/** "E5/3 -/1 G5/4 | …" */
export function readLine(line: string): Sung[] {
  const out: Sung[] = [];
  let step = 0;
  for (const [, letter, octave, steps] of line.matchAll(/(-|[A-G][#b]?)(\d?)\/(\d+)/g)) {
    const length = Number(steps);
    if (letter !== '-') out.push({ step, length, pitch: 12 * (Number(octave) + 1) + LETTERS[letter[0]] + (SIGNS[letter[1]] ?? 0) });
    step += length;
  }
  return out;
}

/** The pitch of this tone that is closest to another one. */
export const near = (tone: number, around: number): number => {
  const up = (((tone - around) % 12) + 12) % 12;
  return around + (up > 5 ? up - 12 : up);
};

/** The notes of a chord close together, from low to high. With four of them the bass has the first one. */
export const voicing = ({ root, tones }: Chord, around: number): number[] => (tones.length > 3 ? tones.slice(1) : tones).map((t) => near(root + t, around)).sort((a, b) => a - b);

/** Every note of a chord from here to there. */
export function ladder({ root, tones }: Chord, from: number, to: number): number[] {
  const out: number[] = [];
  for (let p = from; p <= to; p++) if (tones.some((t) => (root + t - p) % 12 === 0)) out.push(p);
  return out;
}
