// The instruments of the band. Every sound is calculated on the phone: there is nothing to download.
// A string, a bar or a bell rings in many tones at once. Which ones, how loud and how long: that makes the instrument.

import { makeRng, type Rng } from '../game/rng';

/** So many values make one second. Enough for soft instruments. */
export const RATE = 24000;

/** One tone in a sound: how many times as high as the note, how loud, and after how many seconds a third of it is left. */
type Tone = readonly [times: number, loud: number, lasts: number];

interface Voice {
  /** the lowest and the highest note */
  from: number;
  to: number;
  /** it has notes. A rattle has none */
  tuned: boolean;
  /** nobody stops it: it rings as long as it likes */
  rings: boolean;
  make(freq: number): Float32Array;
}

/** What has no note is always played with this one. */
export const NO_NOTE = 60;
/** One sound is good for so many half tones up and down: it is only played a little faster or slower. */
export const SPREAD = 1;

const TAU = Math.PI * 2;
/** Tones above this would come back as wrong, low ones. */
const TOO_HIGH = RATE * 0.44;
/** After so many times its length nobody hears a tone any more. */
const GONE = 7;
/** What changes slowly is only asked for every so many values. That saves nearly all of the work. */
const STEP = 16;

const silence = (seconds: number): Float32Array => new Float32Array(Math.ceil(seconds * RATE));

/** Fades in and out, so that nothing clicks. */
function soft(x: Float32Array, attack: number, end = 0.04): Float32Array {
  const [a, e] = [Math.ceil(attack * RATE), Math.ceil(end * RATE)];
  for (let i = 0; i < a; i++) x[i] *= i / a;
  for (let i = 0; i < e; i++) x[x.length - 1 - i] *= i / e;
  return x;
}

/** Adds tones that start loud and fade away. */
function ring(x: Float32Array, freq: number, tones: readonly Tone[], volume = 1): Float32Array {
  const all = tones.reduce((sum, [, loud]) => sum + loud, 0);
  for (const [times, loud, lasts] of tones) {
    if (freq * times > TOO_HIGH) continue;
    const w = (TAU * freq * times) / RATE;
    const fade = Math.exp(-1 / (lasts * RATE));
    // every value follows from the two before it: much faster than asking for a sine each time
    const turn = 2 * fade * Math.cos(w);
    const shrink = fade * fade;
    let before = 0;
    let now = ((volume * loud) / all) * fade * Math.sin(w);
    const n = Math.min(x.length, Math.ceil(lasts * RATE * GONE));
    for (let i = 1; i < n; i++) {
      x[i] += now;
      const next = turn * now - shrink * before;
      before = now;
      now = next;
    }
  }
  return x;
}

/** As loud as it may be. Nobody knows before how loud a noise gets. */
function level(x: Float32Array, top = 0.8): Float32Array {
  const peak = x.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  return x.map((v) => (v / peak) * top);
}

type Curve = (seconds: number) => number;

/** Adds noise around one pitch, like wind in a bottle. Pitch and loudness may change with the time. Narrow: 0.9 .. 0.999 */
function blow(x: Float32Array, r: Rng, narrow: number, at: Curve, loud: Curve): Float32Array {
  let [a, b] = [0, 0];
  for (let i = 0; i < x.length; i += STEP) {
    const turn = 2 * narrow * Math.cos((TAU * at(i / RATE)) / RATE);
    const now = loud(i / RATE);
    const rise = (loud((i + STEP) / RATE) - now) / STEP;
    for (let k = 0; k < STEP && i + k < x.length; k++) {
      const next = r() * 2 - 1 + turn * a - narrow * narrow * b;
      b = a;
      a = next;
      x[i + k] += next * (now + rise * k);
    }
  }
  return x;
}

/** Adds a voice: one tone, and softly the two above it. */
function sing(x: Float32Array, at: Curve, loud: Curve): Float32Array {
  let phase = 0;
  for (let i = 0; i < x.length; i += STEP) {
    const turn = (TAU * at(i / RATE)) / RATE;
    const now = loud(i / RATE);
    const rise = (loud((i + STEP) / RATE) - now) / STEP;
    for (let k = 0; k < STEP && i + k < x.length; k++) {
      phase += turn;
      const s = Math.sin(phase);
      x[i + k] += (0.8 * s + 0.13 * (1 - 2 * s * s) + 0.05 * s * (3 - 4 * s * s)) * (now + rise * k);
    }
  }
  return x;
}

/** The tones of a string: where it is plucked, how soft the finger is, and how long it sounds. */
const string = (n: number, where: number, finger: number, lasts: number, quick: number): Tone[] =>
  Array.from({ length: n }, (_, i) => [i + 1, (Math.abs(Math.sin((i + 1) * Math.PI * where)) / (i + 1)) * Math.exp(-i / finger), lasts / (1 + quick * i)]);

/** The knock of a finger or a stick on wood. */
const knock = (x: Float32Array, freq: number, loud: number): Float32Array => ring(x, freq, [[1, 1, 0.02], [2.1, 0.6, 0.012], [3.7, 0.3, 0.007]], loud);

/** Low strings ring longer than high ones. */
const longer = (freq: number, at: number, lasts: number): number => lasts * Math.min(1.6, Math.sqrt(at / freq));

const tuned = (from: number, to: number, make: Voice['make'], rings = false): Voice => ({ from, to, tuned: true, rings, make });
const noise = (make: (r: Rng) => Float32Array): Voice => ({ from: NO_NOTE, to: NO_NOTE, tuned: false, rings: true, make: () => level(make(makeRng(77))) });

const hill = (t: number, top: number, end: number): number => (t < top ? Math.sin((t / top) * (Math.PI / 2)) ** 2 : Math.cos((Math.min(1, (t - top) / (end - top)) * Math.PI) / 2) ** 2);

export const INSTRUMENTS = {
  /** metal bars and soft mallets, with a slowly turning motor */
  vibes: tuned(71, 91, (f) => {
    const x = ring(silence(2.6), f, [[1, 1, longer(f, 660, 0.75)], [2, 0.03, 0.4], [4, 0.13, 0.22], [10, 0.03, 0.04]]);
    for (let i = 0; i < x.length; i++) x[i] *= 0.86 + 0.14 * Math.cos((TAU * 4.6 * i) / RATE);
    return soft(x, 0.004);
  }),
  /** nylon strings */
  guitar: tuned(57, 80, (f) => soft(knock(ring(silence(1.9), f, string(14, 0.21, 4.5, longer(f, 330, 0.55), 0.3), 0.95), 196, 0.07), 0.003)),
  /** small, bright and short */
  ukulele: tuned(60, 74, (f) => soft(knock(ring(silence(1), f, string(12, 0.29, 5, longer(f, 440, 0.26), 0.3), 0.95), 330, 0.06), 0.002)),
  /** a double bass. A phone cannot play its lowest tones, so the ones above are strong */
  bass: tuned(36, 54, (f) => soft(knock(ring(silence(1.7), f, [[1, 1, 0.55], [2, 0.95, 0.48], [3, 0.6, 0.36], [4, 0.42, 0.27], [5, 0.26, 0.2], [6, 0.16, 0.15], [7, 0.1, 0.12], [8, 0.06, 0.1]], 0.95), 130, 0.05), 0.006)),
  /** wooden bars */
  marimba: tuned(71, 91, (f) => soft(knock(ring(silence(1.1), f, [[1, 1, longer(f, 600, 0.2)], [4, 0.24, 0.05], [9.9, 0.07, 0.014]], 0.9), 380, 0.1), 0.002), true),
  /** an oil barrel that learned to sing: the second tone is nearly as loud as the first */
  steelpan: tuned(71, 91, (f) => soft(ring(silence(1.7), f, [[1, 1, 0.34], [1.004, 0.3, 0.42], [2, 0.6, 0.26], [2.007, 0.2, 0.3], [3, 0.2, 0.15], [4.02, 0.16, 0.1], [5.1, 0.05, 0.05]]), 0.003), true),
  /** small steel tongues */
  musicbox: tuned(71, 91, (f) => soft(ring(silence(2.6), f, [[1, 1, longer(f, 700, 0.6)], [2, 0.12, 0.3], [3.01, 0.06, 0.18], [5.4, 0.1, 0.07], [8.9, 0.05, 0.03]]), 0.002), true),
  /** plucked with a feather: every tone is there up to the highest */
  harpsichord: tuned(57, 74, (f) => soft(ring(silence(1.6), f, Array.from({ length: 18 }, (_, i): Tone => [i + 1, (Math.abs(Math.sin((i + 1) * Math.PI * 0.13)) / (i + 1) ** 0.75) * Math.exp(-i / 11), 0.42 / (1 + 0.1 * i)])), 0.002)),
  /** a violin without its bow */
  pizzicato: tuned(65, 91, (f) => soft(knock(ring(silence(0.9), f, string(10, 0.17, 3.2, longer(f, 600, 0.13), 0.22), 0.92), 290, 0.08), 0.003), true),
  /** somebody sings through the wall */
  ghost: tuned(71, 91, (f) => {
    // slides up to the note, and then it trembles
    const at: Curve = (t) => f * (1 - 0.03 * Math.exp(-t / 0.05) + 0.011 * Math.min(1, t / 0.5) * Math.sin(TAU * 5.4 * t));
    return soft(sing(silence(2.6), at, (t) => 0.9 * hill(t, 0.16, 4)), 0.02, 0.3);
  }),
  shaker: noise((r) => {
    const x = silence(0.16);
    let [a, b] = [0, 0];
    for (let i = 0; i < x.length; i++) {
      const v = r() * 2 - 1;
      // only the high part of the noise
      x[i] = (v - 2 * a + b) * hill(i / RATE, 0.02, 0.15) ** 1.5;
      b = a;
      a = v;
    }
    return x;
  }),
  /** two fingers: they slip twice, then they hit the hand */
  snap: noise((r) => {
    const x = silence(0.22);
    const hit = (from: number, loud: number, lasts: number) => blow(x, r, 0.93, () => 2100, (t) => (t < from ? 0 : loud * Math.min(1, (t - from) / 0.001) * Math.exp(-(t - from) / lasts)));
    hit(0, 0.2, 0.004);
    hit(0.011, 0.35, 0.005);
    hit(0.024, 1, 0.022);
    return soft(ring(x, 1750, [[1, 1, 0.012]], 1.2), 0.001);
  }),
  /** one wave: it comes, breaks, and runs back */
  waves: noise((r) => soft(blow(silence(6.5), r, 0.9, (t) => 420 + 900 * hill(t, 2.4, 6.5), (t) => hill(t, 2.4, 6.5) ** 1.4), 0.2, 0.4)),
  /** around the tower */
  wind: noise((r) => soft(blow(silence(6.5), r, 0.9965, (t) => 430 + 150 * Math.sin(t * 1.5) + 60 * Math.sin(t * 3.7), (t) => hill(t, 3, 6.5)), 0.2, 0.4)),
  /** the clock of the tower. A bell is never quite in tune */
  bell: noise(() => soft(ring(silence(5), 293.7, [[0.5, 0.5, 1.9], [1, 0.6, 1.4], [1.19, 0.6, 1.1], [1.5, 0.25, 0.7], [2, 0.9, 0.9], [2.52, 0.2, 0.45], [3.01, 0.35, 0.35], [4.1, 0.2, 0.2]]), 0.004, 0.3)),
  /** hoo, hoo-hoo: the same owl that calls at the start of the night shift */
  owl: noise(() => {
    const x = silence(2.2);
    for (const [from, long, loud] of [[0, 0.5, 1], [0.66, 0.22, 0.6], [0.92, 0.7, 1]]) {
      sing(x.subarray(from * RATE, (from + long) * RATE), (t) => 370 * (1 - (0.09 * t) / long), (t) => loud * hill(t, long * 0.2, long));
    }
    return soft(x, 0.01);
  }),
} as const satisfies Record<string, Voice>;

export type Instrument = keyof typeof INSTRUMENTS;

/** One note, ready to play. */
export const sample = (by: Instrument, pitch: number): Float32Array => INSTRUMENTS[by].make(440 * 2 ** ((pitch - 69) / 12));

/** Which sound is there for a note, and how much faster it has to be played. */
export function soundFor(by: Instrument, pitch: number): { pitch: number; speed: number } {
  const { from, tuned: hasNotes } = INSTRUMENTS[by];
  if (!hasNotes) return { pitch: NO_NOTE, speed: 1 };
  const own = from + SPREAD + Math.round((pitch - from - SPREAD) / (2 * SPREAD + 1)) * (2 * SPREAD + 1);
  return { pitch: own, speed: 2 ** ((pitch - own) / 12) };
}
