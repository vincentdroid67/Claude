// The music of the salon, written down. Every place has its own tune, and so has the night.
//
// A step is half a beat. A melody is written like this: "E5/3 -/1 G5/4 | …"
// is the note E in the fifth octave for three steps, one step of silence, G for four steps. "|" ends a bar.
// What plays along is a pattern for one bar: "x" is a note, "X" a loud one, "." is nothing.

import type { Instrument } from '../music/instruments';
import type { PlaceId } from './places';

export type TuneId = PlaceId | 'nacht';

interface Along {
  by: Instrument;
  /** one bar after the other, then from the start again */
  bars: readonly string[];
  loud: number;
}

export interface Tune {
  /** beats in a minute */
  tempo: number;
  /** steps in a bar */
  bar: 6 | 8;
  /** how much of a beat its first step gets: 0.5 is even, more swings */
  swing: number;
  /** they take turns with the melody. `up`: so many half tones higher than written */
  leads: readonly { by: Instrument; up: number; loud: number }[];
  /** `around`: the notes of a chord are as close to this one as they can be. `hold`: they ring for so many steps at most */
  chords: Along & { around: number; hold: number };
  /** "1", "3", "5": notes of the chord, "n": the first one of the next bar, "l": just below it */
  bass: Along & { around: number };
  /** what has no note */
  beat: readonly Along[];
  /** the sea, the wind, an owl: once in so many bars, for the first time in this one */
  air: readonly { by: Instrument; every: number; from: number; loud: number }[];
  /** one chord for every bar, and the melody */
  themes: readonly { chords: string; line: string; bass?: string }[];
  /** what the band plays while the melody takes a breath */
  between: { chords: string; bass?: string };
}

/** At home: a bossa nova, as in the bar of a good hotel. */
const salon: Tune = {
  tempo: 100,
  bar: 8,
  swing: 0.5,
  leads: [
    { by: 'vibes', up: 0, loud: 0.4 },
    { by: 'guitar', up: -12, loud: 0.56 },
  ],
  chords: { by: 'guitar', around: 64, hold: 2, bars: ['X..x..x.', '..X..x..'], loud: 0.25 },
  bass: { by: 'bass', around: 43, bars: ['1..55..n'], loud: 0.45 },
  beat: [{ by: 'shaker', bars: ['xxXxxxXx'], loud: 0.15 }],
  air: [],
  themes: [
    {
      chords: `
        Cmaj7 A7   Dm7 G7  Em7 A7 Dm7 G7
        Cmaj7 A7   Dm7 G7  Dm7 G7 C6  C7
        Fmaj7 Fm6  Em7 A7  Am7 D7 Dm7 G7
        Cmaj7 A7   Dm7 G7  Dm7 G7 C6  C6`,
      line: `
        E5/3 G5/3 B5/2 | A5/5 -/1 G5/2      | F5/3 A5/3 C6/2      | B5/5 -/1 A5/2       |
        G5/3 E5/3 D5/2 | C#5/5 -/1 D5/1 E5/1 | F5/3 E5/3 D5/2      | E5/5 -/3            |
        E5/3 G5/3 B5/2 | A5/5 -/1 G5/2      | F5/3 A5/3 C6/2      | B5/3 D6/3 B5/2      |
        A5/3 F5/3 D5/2 | E5/3 F5/1 D5/2 B4/2 | C5/6 -/2            | -/4 G5/2 Bb5/2      |
        A5/5 -/1 G5/1 F5/1 | Ab5/5 -/1 G5/1 F5/1 | G5/5 -/1 F#5/1 E5/1 | C#6/3 B5/1 A5/2 G5/2 |
        E5/3 G5/3 C6/2 | B5/3 A5/1 F#5/4    | F5/3 A5/3 D6/2      | C6/2 B5/2 G5/2 F5/2 |
        E5/3 G5/3 B5/2 | A5/5 -/1 G5/2      | F5/3 A5/3 C6/2      | B5/3 D6/3 B5/2      |
        A5/3 F5/3 D5/2 | E5/3 F5/1 D5/2 B4/2 | C5/6 -/2            | -/8`,
    },
    {
      chords: `
        Fmaj7 Em7 Dm7 Cmaj7  Fmaj7 Em7 Dm7 G7
        Fmaj7 Em7 Dm7 Cmaj7  Fmaj7 Fm6 C6  C6`,
      line: `
        C6/2 A5/2 E5/4 | B5/2 G5/2 D5/4 | A5/2 F5/2 C5/4           | G5/2 E5/2 B4/4 |
        A5/3 C6/3 E6/2 | D6/3 B5/3 G5/2 | F5/2 G5/2 A5/2 C6/2      | B5/6 -/2       |
        C6/2 A5/2 E5/4 | B5/2 G5/2 D5/4 | A5/2 F5/2 C5/4           | G5/2 E5/2 B4/4 |
        A5/3 C6/3 E6/2 | D6/3 C6/3 Ab5/2 | G5/5 -/1 A5/1 G5/1      | E5/6 -/2`,
    },
  ],
  between: { chords: 'Cmaj7 A7 Dm7 G7  Em7 A7 Dm7 G7' },
};

/** At the beach: a calypso with a steel drum, and the sea behind it. */
const strand: Tune = {
  tempo: 108,
  bar: 8,
  swing: 0.5,
  leads: [
    { by: 'steelpan', up: 0, loud: 0.6 },
    { by: 'marimba', up: 0, loud: 0.55 },
  ],
  chords: { by: 'ukulele', around: 67, hold: 2, bars: ['X.xX.xXx'], loud: 0.2 },
  bass: { by: 'bass', around: 43, bars: ['1..5..1.', '1..5..n.'], loud: 0.5 },
  beat: [{ by: 'shaker', bars: ['xxXxxxXx'], loud: 0.16 }],
  air: [{ by: 'waves', every: 4, from: 0, loud: 0.2 }],
  themes: [
    {
      chords: `
        G C D7 G  Em Am7 D7 G
        G C D7 G  Em Am7 D7 G
        C G D7 G  C  G   A7 D7
        G C D7 G  Em Am7 D7 G`,
      line: `
        D5/1 G5/2 B5/2 D6/3 | C6/2 B5/1 A5/2 G5/3 | A5/3 F#5/3 D5/2          | B5/2 A5/1 G5/3 -/2 |
        E5/1 G5/2 B5/2 E6/3 | D6/2 C6/1 A5/2 G5/3 | F#5/2 A5/1 C6/2 B5/1 A5/2 | G5/5 -/3          |
        D5/1 G5/2 B5/2 D6/3 | C6/2 B5/1 A5/2 G5/3 | A5/3 F#5/3 D5/2          | B5/2 A5/1 G5/3 -/2 |
        E6/2 D6/1 B5/2 G5/3 | C6/2 A5/1 G5/2 E5/3 | F#5/2 A5/1 C6/2 A5/1 F#5/2 | G5/5 -/3         |
        E6/3 C6/3 G5/2      | D6/3 B5/3 G5/2      | C6/2 A5/1 F#5/2 A5/3     | B5/5 -/3           |
        E6/3 C6/3 G5/2      | D6/3 B5/3 D6/2      | C#6/3 A5/2 B5/1 C#6/2    | D6/5 -/3           |
        D5/1 G5/2 B5/2 D6/3 | C6/2 B5/1 A5/2 G5/3 | A5/3 F#5/3 D5/2          | B5/2 A5/1 G5/3 -/2 |
        E6/2 D6/1 B5/2 G5/3 | C6/2 A5/1 G5/2 E5/3 | F#5/2 A5/1 C6/2 A5/1 F#5/2 | G5/5 -/3`,
    },
    {
      chords: `
        G G C D7  G Em C D7
        G G C D7  C D7 G G`,
      line: `
        -/1 B5/1 -/1 B5/1 A5/1 G5/1 D5/2 | -/1 B5/1 -/1 B5/1 A5/1 G5/3 | -/1 C6/1 -/1 C6/1 B5/1 A5/1 E5/2 | -/1 A5/1 -/1 A5/1 C6/1 A5/1 F#5/2 |
        -/1 B5/1 -/1 B5/1 A5/1 G5/1 D5/2 | -/1 B5/1 -/1 B5/1 D6/1 B5/3 | E6/2 D6/1 C6/2 A5/1 G5/2         | A5/2 B5/1 A5/2 F#5/1 D5/2         |
        -/1 B5/1 -/1 B5/1 A5/1 G5/1 D5/2 | -/1 B5/1 -/1 B5/1 A5/1 G5/3 | -/1 C6/1 -/1 C6/1 B5/1 A5/1 E5/2 | -/1 A5/1 -/1 A5/1 C6/1 A5/1 F#5/2 |
        E6/2 D6/1 C6/2 A5/1 G5/2         | F#5/2 A5/1 C6/2 B5/1 A5/2   | G5/3 B5/3 D6/2                   | G5/4 -/4`,
    },
  ],
  between: { chords: 'G C G D7  G C D7 G' },
};

/** In the castle: a waltz on an old music box, and sometimes a ghost sings along. */
const schloss: Tune = {
  tempo: 120,
  bar: 6,
  swing: 0.5,
  leads: [
    { by: 'musicbox', up: 0, loud: 0.36 },
    { by: 'ghost', up: 0, loud: 0.22 },
  ],
  chords: { by: 'harpsichord', around: 65, hold: 1.4, bars: ['..X.x.'], loud: 0.36 },
  bass: { by: 'bass', around: 43, bars: ['1.....', '5.....'], loud: 0.5 },
  beat: [],
  air: [
    { by: 'wind', every: 8, from: 2, loud: 0.3 },
    { by: 'bell', every: 16, from: 0, loud: 0.3 },
  ],
  themes: [
    {
      chords: `
        Dm Dm Gm Gm  Em7b5 A7 Dm A7
        Dm Dm Gm Gm  Bb    Gm A7 Dm
        F  C7 F  D7  Gm Em7b5 A7 A7
        Dm Bb Gm Em7b5  A7 A7 Dm Dm`,
      line: `
        D5/2 F5/2 A5/2 | G#5/1 A5/3 F5/2 | G5/2 Bb5/2 D6/2 | C#6/1 D6/3 Bb5/2 |
        E6/2 D6/2 Bb5/2 | C#6/4 A5/2     | D6/2 A5/2 F5/2  | E5/4 -/2         |
        D5/2 F5/2 A5/2 | G#5/1 A5/3 F5/2 | G5/2 Bb5/2 D6/2 | C#6/1 D6/3 Bb5/2 |
        F6/3 D6/1 Bb5/2 | Bb5/2 A5/1 G5/3 | F5/1 E5/3 C#5/2 | D5/4 -/2        |
        C6/3 A5/1 F5/2 | E5/2 G5/2 Bb5/2 | A5/3 C6/1 A5/2  | F#5/2 A5/2 C6/2  |
        Bb5/3 A5/1 G5/2 | E5/2 G5/2 Bb5/2 | A5/2 C#6/2 E6/2 | G5/1 F5/1 E5/1 D5/1 C#5/2 |
        D5/2 F5/2 A5/2 | D6/4 Bb5/2      | G5/2 Bb5/2 D6/2 | E6/4 D6/2        |
        C#6/2 E6/2 C#6/2 | A5/2 G5/2 E5/2 | F5/3 A5/1 F5/2 | D5/4 -/2`,
    },
    {
      chords: `
        Dm A7 Dm D7  Gm Dm Em7b5 A7
        Dm A7 Dm D7  Gm A7 Dm    Dm`,
      line: `
        A5/6 | G5/3 E5/3  | F5/6      | A5/3 C6/3  | Bb5/6     | A5/3 F5/3  | G5/3 Bb5/3 | A5/5 -/1 |
        D6/6 | C#6/3 A5/3 | A5/3 F5/3 | F#5/3 C6/3 | Bb5/3 D6/3 | G5/3 C#5/3 | D5/6      | -/6`,
    },
  ],
  between: { chords: 'Dm A7 Dm A7  Gm Dm A7 Dm' },
};

/** On the night shift: somebody walks on tiptoe and snaps their fingers. */
const nacht: Tune = {
  tempo: 92,
  bar: 8,
  swing: 0.64,
  leads: [
    { by: 'pizzicato', up: 0, loud: 0.85 },
    { by: 'vibes', up: 0, loud: 0.38 },
  ],
  chords: { by: 'guitar', around: 64, hold: 0.7, bars: ['...x...x'], loud: 0.3 },
  bass: { by: 'bass', around: 43, bars: ['1.3.5.l.'], loud: 0.55 },
  beat: [
    { by: 'snap', bars: ['..X...X.'], loud: 0.3 },
    { by: 'shaker', bars: ['x.xxx.xx'], loud: 0.11 },
  ],
  air: [{ by: 'owl', every: 12, from: 11, loud: 0.16 }],
  themes: [
    {
      chords: 'Em Em Em Em  Am Am Em Em  C7 B7 Em B7',
      line: `
        -/1 E5/1 G5/1 A5/1 Bb5/2 A5/1 G5/1 | E5/2 -/6 | -/1 E5/1 G5/1 A5/1 Bb5/2 A5/1 G5/1 | A5/1 G5/1 E5/2 -/4      |
        -/1 E5/1 A5/1 B5/1 C6/2 B5/1 A5/1  | E5/2 -/6 | -/1 E5/1 G5/1 A5/1 Bb5/2 A5/1 G5/1 | E5/2 -/2 B4/1 D5/1 E5/2 |
        -/1 G5/1 C6/1 Bb5/1 G5/2 E5/2 | F#5/1 A5/1 D#5/2 -/2 B4/1 D#5/1 | E5/2 -/2 G5/1 F#5/1 E5/2 | -/8`,
      bass: `
        E2/2 G2/2 A2/2 Bb2/2 | B2/2 Bb2/2 A2/2 G2/2 | E2/2 G2/2 A2/2 Bb2/2 | B2/2 A2/2 G2/2 G#2/2 |
        A2/2 C3/2 D3/2 Eb3/2 | E3/2 Eb3/2 D3/2 C3/2 | B2/2 Bb2/2 A2/2 G2/2 | E2/2 G2/2 B2/2 D3/2  |
        C3/2 E3/2 G2/2 Bb2/2 | B2/2 A2/2 F#2/2 D#2/2 | E2/2 G2/2 A2/2 Bb2/2 | B2/2 A2/2 F#2/2 D#2/2`,
    },
    {
      chords: 'Em7 Em7 Em7 Em7  Am7 Am7 Em7 Em7  C7 B7 Em7 B7',
      line: `
        B5/3 G5/1 F#5/4 | -/2 E5/2 F#5/2 G5/2 | B5/3 D6/1 B5/4  | -/2 G5/2 F#5/2 E5/2 |
        C6/3 A5/1 G5/4  | -/2 E5/2 G5/2 A5/2  | B5/3 G5/1 F#5/4 | -/2 D5/2 E5/2 G5/2  |
        Bb5/3 G5/1 E5/4 | A5/3 F#5/1 D#5/4    | E5/6 -/2        | -/8`,
    },
  ],
  between: {
    chords: 'Em Em Am Em  Em Em B7 Em',
    bass: `
      E2/2 G2/2 A2/2 Bb2/2 | B2/2 Bb2/2 A2/2 G#2/2 | A2/2 C3/2 D3/2 Eb3/2 | E3/2 D3/2 B2/2 G2/2 |
      E2/2 G2/2 A2/2 Bb2/2 | B2/2 Bb2/2 A2/2 G2/2  | B2/2 A2/2 F#2/2 D#2/2 | E2/4 -/4`,
  },
};

export const TUNES: Record<TuneId, Tune> = { salon, strand, schloss, nacht };
