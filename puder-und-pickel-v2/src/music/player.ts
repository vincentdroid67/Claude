// Plays the tunes. The notes go to the phone a good second before they sound, so nothing stutters while the game is busy.

import { musicOut } from '../audio';
import { TUNES, type TuneId } from '../data/tunes';
import { makeRng, type Rng } from '../game/rng';
import { follow, perform, type Note, type Passage } from './compose';
import { RATE, sample, soundFor, type Instrument } from './instruments';

/** The music stays behind the sounds of the game. */
const VOLUME = 0.13;
/** Every so many milliseconds somebody looks after the notes. One new sound is calculated at a time: all at once would make the game stutter. */
const EVERY = 90;

// all of these in seconds
/** a note goes to the phone so long before its time */
const AHEAD = 1.5;
/** then it cannot wait any longer for its sound */
const URGENT = 0.25;
/** so long the phone may calculate before the first note */
const INTRO = 0.9;
/** the next part is written so early */
const WRITE = 6;
/** so fast a string falls silent when somebody stops it … */
const STOP = 0.05;
/** … and so fast the whole band does */
const FADE = 0.25;

/** With headphones: who sits on the left (-1) and on the right (1). */
const SEATS: Partial<Record<Instrument, number>> = { vibes: 0.2, steelpan: 0.2, marimba: -0.15, musicbox: 0.2, pizzicato: 0.25, ukulele: -0.3, harpsichord: -0.3, shaker: 0.4, snap: 0.3, waves: -0.3, wind: 0.4, owl: -0.6, bell: -0.4 };

interface Concert {
  tune: TuneId;
  ctx: AudioContext;
  bus: GainNode;
  seats: Map<Instrument, AudioNode>;
  sounds: Map<string, AudioBuffer>;
  /** sounds that will be needed soon */
  missing: { by: Instrument; pitch: number }[];
  /** what is not handed over yet. `at` is a time on the clock of `ctx` */
  notes: Note[];
  passage: Passage | null;
  /** when the next part begins */
  next: number;
  dice: Rng;
}

let enabled = true;
let wanted: TuneId | null = null;
let concert: Concert | null = null;
let clock: ReturnType<typeof setInterval> | undefined;

/** The switch in the settings. */
export function setMusicEnabled(on: boolean): void {
  enabled = on;
  updateMusic();
}

/** What belongs to this place. */
export function playTune(tune: TuneId): void {
  wanted = tune;
  updateMusic();
}

/** Starts, changes or ends the music. Before the first touch there is no sound at all, so this is called again after it. */
export function updateMusic(): void {
  const end = enabled && wanted ? musicOut() : null;
  if (concert && concert.tune === wanted && end) return;
  if (concert) endConcert(concert);
  concert = end && wanted ? newConcert(wanted, end.ctx, end.out) : null;
  clearInterval(clock);
  if (concert) clock = setInterval(tick, EVERY);
}

function newConcert(tune: TuneId, ctx: AudioContext, out: AudioNode): Concert {
  const bus = ctx.createGain();
  bus.gain.value = VOLUME;
  bus.connect(out);
  return { tune, ctx, bus, seats: new Map(), sounds: new Map(), missing: [], notes: [], passage: null, next: ctx.currentTime + INTRO, dice: makeRng(Date.now()) };
}

function endConcert({ ctx, bus }: Concert): void {
  bus.gain.setTargetAtTime(0, ctx.currentTime, FADE);
  setTimeout(() => bus.disconnect(), FADE * 8000);
}

function tick(): void {
  const c = concert;
  if (!c || c.ctx.state !== 'running') return;
  const now = c.ctx.currentTime;
  if (c.next < now + WRITE) write(c, now);
  const first = c.missing.shift();
  if (first) soundOf(c, first.by, first.pitch);
  while (c.notes.length && c.notes[0].at < now + AHEAD) {
    const note = c.notes[0];
    if (!c.sounds.has(keyOf(note)) && note.at > now + URGENT) return;
    c.notes.shift();
    // the game was busy for too long: better leave a note out than play it late
    if (note.at >= now) strike(c, note);
  }
}

/** Writes the next part. */
function write(c: Concert, now: number): void {
  const start = Math.max(c.next, now + URGENT);
  c.passage = follow(TUNES[c.tune], c.passage, c.dice);
  const { notes, seconds } = perform(TUNES[c.tune], c.passage, c.dice);
  c.next = start + seconds;
  c.notes.push(...notes.map((n) => ({ ...n, at: n.at + start })));
  const known = new Set(c.sounds.keys());
  for (const n of notes) {
    const key = keyOf(n);
    if (!known.has(key)) c.missing.push({ by: n.by, pitch: soundFor(n.by, n.pitch).pitch });
    known.add(key);
  }
}

const keyOf = ({ by, pitch }: Pick<Note, 'by' | 'pitch'>): string => by + soundFor(by, pitch).pitch;

function soundOf(c: Concert, by: Instrument, pitch: number): AudioBuffer {
  const key = keyOf({ by, pitch });
  const have = c.sounds.get(key);
  if (have) return have;
  const wave = sample(by, pitch);
  const buffer = c.ctx.createBuffer(1, wave.length, RATE);
  buffer.getChannelData(0).set(wave);
  c.sounds.set(key, buffer);
  return buffer;
}

function seatOf(c: Concert, by: Instrument): AudioNode {
  const have = c.seats.get(by);
  if (have) return have;
  const side = SEATS[by];
  // old iPhones cannot do that
  if (!side || !c.ctx.createStereoPanner) return c.bus;
  const seat = c.ctx.createStereoPanner();
  seat.pan.value = side;
  seat.connect(c.bus);
  c.seats.set(by, seat);
  return seat;
}

function strike(c: Concert, { at, by, pitch, loud, hold }: Note): void {
  const own = soundFor(by, pitch);
  const source = c.ctx.createBufferSource();
  source.buffer = soundOf(c, by, own.pitch);
  source.playbackRate.value = own.speed;
  const volume = c.ctx.createGain();
  volume.gain.value = loud;
  source.connect(volume).connect(seatOf(c, by));
  source.start(at);
  if (hold === undefined) return;
  volume.gain.setTargetAtTime(0, at + hold, STOP);
  source.stop(at + hold + STOP * 8);
}
