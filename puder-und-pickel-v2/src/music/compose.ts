// Turns a written tune into notes with a time. Every round is a little different: other instruments, other themes, and small breaks.

import type { Tune, TuneId } from '../data/tunes';
import type { SaveData } from '../game/save';
import { chance, int, pick, range, type Rng } from '../game/rng';
import { INSTRUMENTS, NO_NOTE, type Instrument } from './instruments';
import { chordsOf, ladder, near, readLine, voicing, type Chord, type Sung } from './notes';

/** One part of the music: a theme, or the band alone after it. */
export interface Passage {
  theme: number;
  /** who plays the melody */
  lead: number;
  breath: boolean;
}

export interface Note {
  /** seconds from the start of the passage */
  at: number;
  by: Instrument;
  pitch: number;
  /** 0 .. 1 */
  loud: number;
  /** after so many seconds it is stopped */
  hold?: number;
}

/** Nobody plays exactly on time, or two notes equally loud. */
const LATE = 0.007;
const SOFTER = 0.18;
/** What is on the beat is played with more weight. */
const WEIGHT = { half: 1, beat: 0.9, between: 0.8 };
/** The strings of a chord are not touched all at once. */
const STRUM = 0.013;
/** The melody comes back once, from the other end of the room. */
const ECHO = { after: 3, loud: 0.2 };
/** Between the themes somebody plays a few notes from the chord. */
const FILL = { from: 71, to: 88 };

/** Every place has its own music. The night has the same everywhere. */
export const tuneFor = ({ place, night }: Pick<SaveData, 'place' | 'night'>): TuneId => (night ? 'nacht' : place);

/** What comes next: after a theme the band alone, then another theme. */
export function follow({ themes, leads }: Tune, before: Passage | null, r: Rng): Passage {
  if (before && !before.breath) return { ...before, lead: (before.lead + 1) % leads.length, breath: true };
  const others = themes.map((_, i) => i).filter((i) => i !== before?.theme);
  return { theme: before ? pick(r, others) : 0, lead: before ? int(r, 0, leads.length - 1) : 0, breath: false };
}

/** While the melody takes a breath: the same small figure in every other bar, always from the chord. */
function fills(chords: readonly Chord[], bar: number, r: Rng): Sung[] {
  const [start, n, gap, way] = [int(r, 1, 3), int(r, 2, 4), int(r, 1, 2), chance(r, 0.6) ? -1 : 1];
  return chords.flatMap((chord, b) => {
    if (b % 2) return [];
    const steps = ladder(chord, FILL.from, FILL.to);
    const first = way > 0 ? int(r, 0, steps.length - n) : int(r, n - 1, steps.length - 1);
    return Array.from({ length: n }, (_, i): Sung => ({ step: b * bar + start + i * gap, length: i === n - 1 ? 3 : gap, pitch: steps[first + i * way] }));
  });
}

/** Where the bass goes for one letter of its pattern. */
function bassNote(letter: string, chord: Chord, next: Chord, around: number): number {
  const root = near(chord.root, around);
  if (letter === 'n') return near(next.root, around);
  if (letter === 'l') return near(next.root, around) - 1;
  if (letter === '3') return root + chord.tones[1];
  if (letter === '5') return root + chord.tones[2] - (root > around ? 12 : 0);
  return root;
}

export function perform(tune: Tune, { theme, lead, breath }: Passage, r: Rng): { notes: Note[]; seconds: number } {
  const { bar, swing, leads, chords: comp, bass, beat, air, themes, between } = tune;
  const written = breath ? between : themes[theme];
  const chords = chordsOf(written.chords);
  const melody = breath ? fills(chords, bar, r) : readLine(themes[theme].line);
  const second = 60 / tune.tempo;
  const time = (step: number) => (Math.floor(step / 2) + (step % 2 ? swing : 0)) * second;
  const seconds = time(chords.length * bar);
  const notes: Note[] = [];

  const play = (by: Instrument, step: number, length: number, pitch: number, loud: number, late = 0) => {
    const at = Math.max(0, time(step) + range(r, -LATE, LATE) + late);
    if (at >= seconds) return;
    const hold = INSTRUMENTS[by].rings ? undefined : (length * second) / 2;
    const weight = step % 2 ? WEIGHT.between : step % 4 ? WEIGHT.beat : WEIGHT.half;
    notes.push({ at, by, pitch, loud: loud * weight * range(r, 1 - SOFTER, 1), ...(hold ? { hold } : {}) });
  };
  /** every hit of a pattern: its step, how long until the next one, its letter, and the bar */
  const hits = (bars: readonly string[], hit: (step: number, length: number, letter: string, b: number) => void) =>
    chords.forEach((_, b) => {
      const letters = [...bars[b % bars.length]];
      letters.forEach((letter, i) => {
        if (letter === '.') return;
        const next = letters.findIndex((l, k) => k > i && l !== '.');
        hit(b * bar + i, (next < 0 ? bar : next) - i, letter, b);
      });
    });

  const { by, up, loud } = leads[lead];
  for (const { step, length, pitch } of melody) {
    play(by, step, length, pitch + up, loud);
    play(by, step + ECHO.after, length, pitch + up, loud * ECHO.loud);
  }
  hits(comp.bars, (step, length, letter, b) => {
    const strings = voicing(chords[b], comp.around);
    // up and down
    (step % 2 ? strings.reverse() : strings).forEach((pitch, i) => play(comp.by, step, Math.min(length, comp.hold), pitch, comp.loud * (letter === 'X' ? 1 : 0.7), i * STRUM));
  });
  if (written.bass) for (const { step, length, pitch } of readLine(written.bass)) play(bass.by, step, length, pitch, bass.loud);
  else hits(bass.bars, (step, length, letter, b) => play(bass.by, step, length, bassNote(letter, chords[b], chords[(b + 1) % chords.length], bass.around), bass.loud));
  for (const part of beat) hits(part.bars, (step, length, letter) => play(part.by, step, length, NO_NOTE, part.loud * (letter === 'X' ? 1 : 0.6)));
  for (const part of air) for (let b = part.from; b < chords.length; b += part.every) play(part.by, b * bar, bar, NO_NOTE, part.loud);

  return { notes: notes.sort((a, b) => a.at - b.at), seconds };
}
