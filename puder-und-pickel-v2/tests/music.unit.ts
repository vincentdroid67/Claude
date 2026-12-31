import { describe, expect, it } from 'vitest';
import { TUNES, type TuneId } from '../src/data/tunes';
import { makeRng } from '../src/game/rng';
import { follow, perform, tuneFor, type Note, type Passage } from '../src/music/compose';
import { INSTRUMENTS, RATE, sample, soundFor, type Instrument } from '../src/music/instruments';
import { chordsOf, readLine, voicing } from '../src/music/notes';

const IDS = Object.keys(TUNES) as TuneId[];
const EVERY = Object.keys(INSTRUMENTS) as Instrument[];
const rounds = (id: TuneId, n: number, seed = 1): Passage[] => {
  const r = makeRng(seed);
  const out: Passage[] = [];
  for (let i = 0; i < n; i++) out.push(follow(TUNES[id], out.at(-1) ?? null, r));
  return out;
};

describe('the written tunes', () => {
  it.each(IDS)('%s: every bar is full and has a chord', (id) => {
    const { bar, themes, between } = TUNES[id];
    for (const [i, { chords, line, bass }] of themes.entries()) {
      for (const written of [line, bass].filter((x): x is string => !!x)) {
        const bars = written.trim().split('|');
        expect(bars.length, `theme ${i}`).toBe(chordsOf(chords).length);
        bars.forEach((b, n) => {
          const long = b.trim().split(/\s+/).map((t) => Number(t.split('/')[1]));
          expect(long.reduce((s, x) => s + x, 0), `theme ${i}, bar ${n + 1}: ${b.trim()}`).toBe(bar);
        });
      }
    }
    expect(chordsOf(between.chords).length % 4).toBe(0);
  });

  it.each(IDS)('%s: long notes fit the chord and never rub against it', (id) => {
    const { bar, themes, chords: by } = TUNES[id];
    // besides the notes of the chord: the ninth, and what is usual above each kind
    const colors: Record<string, number[]> = { '': [2, 9], '6': [2], maj7: [2, 9], '7': [2, 9], m: [2, 5], m6: [2, 5], m7: [2, 5], m7b5: [5] };
    themes.forEach(({ chords, line }, i) => {
      const list = chordsOf(chords);
      for (const { step, length, pitch } of readLine(line)) {
        if (length < 3) continue;
        const n = Math.floor(step / bar);
        const c = list[n];
        const above = (pitch - c.root + 120) % 12;
        expect([...c.tones, ...colors[c.kind]], `theme ${i}, bar ${n + 1}, step ${step % bar}`).toContain(above);
        for (const low of voicing(c, by.around)) if (low < pitch) expect((pitch - low) % 12, `theme ${i}, bar ${n + 1}`).not.toBe(1);
      }
    });
  });

  it.each(IDS)('%s: the melody stays where a phone can play it and a finger can sing it', (id) => {
    for (const { line } of TUNES[id].themes) {
      const notes = readLine(line);
      for (const n of notes) expect(n.pitch).toSatisfy((p: number) => p >= 71 && p <= 89);
      // no jumps wider than an octave
      notes.slice(1).forEach((n, i) => expect(Math.abs(n.pitch - notes[i].pitch)).toBeLessThanOrEqual(12));
    }
  });
});

describe('playing them', () => {
  const concert = (id: TuneId, seed = 3): { notes: Note[]; seconds: number }[] => rounds(id, 6, seed).map((p, i) => perform(TUNES[id], p, makeRng(seed + i)));

  it.each(IDS)('%s: every note has its time, its instrument and a sensible loudness', (id) => {
    for (const { notes, seconds } of concert(id)) {
      expect(seconds).toSatisfy((s: number) => s > 10 && s < 90);
      expect(notes.length).toBeGreaterThan(30);
      notes.forEach((n, i) => {
        expect(n.at).toSatisfy((t: number) => t >= 0 && t < seconds);
        if (i) expect(n.at).toBeGreaterThanOrEqual(notes[i - 1].at);
        expect(EVERY).toContain(n.by);
        expect(n.loud).toSatisfy((l: number) => l > 0 && l <= 1);
        expect(n.pitch).toSatisfy((p: number) => Number.isInteger(p) && p > 30 && p < 100);
      });
    }
  });

  it.each(IDS)('%s: is not too much for a phone', (id) => {
    for (const { notes } of concert(id)) {
      // so many notes may start within one second
      notes.forEach((n, i) => expect(notes.slice(i).findIndex((m) => m.at > n.at + 1)).toBeLessThan(34));
    }
  });

  it('plays the same with the same dice', () => {
    expect(perform(TUNES.salon, { theme: 0, lead: 0, breath: false }, makeRng(5))).toEqual(perform(TUNES.salon, { theme: 0, lead: 0, breath: false }, makeRng(5)));
  });

  it.each(IDS)('%s: starts with a theme, takes a breath after each, and changes themes and instruments', (id) => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const list = rounds(id, 24, seed);
      list.forEach((p, i) => expect(p.breath).toBe(i % 2 === 1));
      const themes = list.filter((p) => !p.breath);
      themes.slice(1).forEach((p, i) => expect(p.theme).not.toBe(themes[i].theme));
      for (const key of ['theme', 'lead'] as const) expect(new Set(themes.map((p) => p[key])).size).toBe(2);
    }
  });

  it('knows which tune belongs to a place, and the night has its own', () => {
    expect(tuneFor({ place: 'salon', night: null })).toBe('salon');
    expect(tuneFor({ place: 'strand', night: null })).toBe('strand');
    expect(tuneFor({ place: 'schloss', night: null })).toBe('schloss');
    expect(tuneFor({ place: 'strand', night: 'sommer' })).toBe('nacht');
  });
});

describe('the instruments', () => {
  /** how loud this frequency is in the sound */
  const power = (x: Float32Array, freq: number, n = Math.min(x.length, RATE * 0.35)): number => {
    let [a, b] = [0, 0];
    for (let i = 0; i < n; i++) {
      const w = (2 * Math.PI * freq * i) / RATE;
      a += x[i] * Math.cos(w);
      b += x[i] * Math.sin(w);
    }
    return Math.hypot(a, b) / n;
  };

  it.each(EVERY)('%s: starts and ends softly, is never too loud, and is over at some time', (by) => {
    const { from, to } = INSTRUMENTS[by];
    for (const pitch of [from, Math.round((from + to) / 2), to]) {
      const x = sample(by, pitch);
      const peak = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
      expect(x.every(Number.isFinite)).toBe(true);
      expect(peak).toSatisfy((p: number) => p > 0.1 && p <= 1);
      expect(Math.abs(x[0])).toBeLessThan(0.02);
      expect(Math.max(...x.slice(-20).map(Math.abs))).toBeLessThan(0.002);
      expect(x.length / RATE).toBeLessThan(7);
    }
  });

  it('are in tune', () => {
    for (const by of EVERY.filter((i) => INSTRUMENTS[i].tuned)) {
      const { from, to } = INSTRUMENTS[by];
      for (const pitch of [from, to]) {
        const f = 440 * 2 ** ((pitch - 69) / 12);
        const x = sample(by, pitch);
        const right = power(x, f);
        for (const cents of [-70, 70]) expect(right, `${by} ${pitch}`).toBeGreaterThan(power(x, f * 2 ** (cents / 1200)) * 1.5);
      }
    }
  });

  it.each(IDS)('%s: every note is one that its instrument can play', (id) => {
    for (const p of rounds(id, 8)) {
      for (const n of perform(TUNES[id], p, makeRng(9)).notes) {
        const { from, to } = INSTRUMENTS[n.by];
        expect(n.pitch, n.by).toSatisfy((x: number) => x >= from && x <= to);
        const { pitch, speed } = soundFor(n.by, n.pitch);
        expect(speed).toBeCloseTo(2 ** ((n.pitch - pitch) / 12), 10);
        expect(Math.abs(n.pitch - pitch)).toBeLessThanOrEqual(1);
      }
    }
  });
});
