// All sounds are made on the fly with Web Audio: no sound files to download.

type Ctx = AudioContext;

let ctx: Ctx | null = null;
let master: GainNode | null = null;
/** where the music goes in: past the switch of the sounds, but through the same end */
let music: GainNode | null = null;
let noise: AudioBuffer | null = null;
let enabled = true;
let squish: { src: AudioBufferSourceNode; gain: GainNode; filter: BiquadFilterNode; lfo: OscillatorNode } | null = null;
let lastWipe = 0;

export function setSoundEnabled(on: boolean): void {
  enabled = on;
  if (!on) stopSquish();
  if (master && ctx) master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.02);
}

/** Must be called from a tap: browsers only allow sound after the user touched the page. */
export function unlockAudio(): void {
  try {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = enabled ? 0.9 : 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      master.connect(comp).connect(ctx.destination);
      music = ctx.createGain();
      music.connect(comp);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0);
      // brown-ish noise: wetter than white noise
      let last = 0;
      for (let i = 0; i < d.length; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.06 * w) / 1.06;
        d[i] = last * 3.2 + w * 0.12;
      }
    }
    wakeAudio();
  } catch {
    ctx = null;
  }
}

/** Nobody looks at the game: it is silent, and the phone can rest. */
export function restAudio(): void {
  ctx?.suspend().catch(() => undefined);
}

/** Goes on where it stopped: after a rest, or after a phone call. Before the first touch there is nothing to wake. */
export function wakeAudio(): void {
  ctx?.resume().catch(() => undefined);
}

/** Where the music goes in. Before the first touch there is no such place. */
export const musicOut = (): { ctx: AudioContext; out: AudioNode } | null => (ctx && music ? { ctx, out: music } : null);

/** The best sounds are wet and quiet. While you hear them the music steps back: how far, how fast, how long, and how fast it returns. */
const ROOM = { volume: 0.4, quick: 0.05, stay: 0.4, slow: 0.5 };
function makeRoom(t: number): void {
  if (!music) return;
  music.gain.cancelScheduledValues(t);
  music.gain.setTargetAtTime(ROOM.volume, t, ROOM.quick);
  music.gain.setTargetAtTime(1, t + ROOM.stay, ROOM.slow);
}

function ready(): Ctx | null {
  if (!enabled || !ctx || !master || ctx.state !== 'running') return null;
  return ctx;
}

function env(g: GainNode, t: number, peak: number, attack: number, decay: number): void {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function noiseBurst(c: Ctx, t: number, opts: { type: BiquadFilterType; freq: number; q: number; peak: number; attack: number; decay: number; sweepTo?: number; out?: AudioNode }): void {
  const src = c.createBufferSource();
  src.buffer = noise;
  src.playbackRate.value = 0.8 + Math.random() * 0.4;
  const f = c.createBiquadFilter();
  f.type = opts.type;
  f.frequency.setValueAtTime(opts.freq, t);
  if (opts.sweepTo) f.frequency.exponentialRampToValueAtTime(opts.sweepTo, t + opts.attack + opts.decay);
  f.Q.value = opts.q;
  const g = c.createGain();
  env(g, t, opts.peak, opts.attack, opts.decay);
  src.connect(f).connect(g).connect(opts.out ?? master!);
  src.start(t, Math.random() * 1.5);
  src.stop(t + opts.attack + opts.decay + 0.05);
  makeRoom(t);
}

function tone(c: Ctx, t: number, freq: number, opts: { type?: OscillatorType; peak: number; attack: number; decay: number; to?: number; out?: AudioNode }): void {
  const o = c.createOscillator();
  o.type = opts.type ?? 'sine';
  o.frequency.setValueAtTime(freq, t);
  if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t + opts.attack + opts.decay);
  const g = c.createGain();
  env(g, t, opts.peak, opts.attack, opts.decay);
  o.connect(g).connect(opts.out ?? master!);
  o.start(t);
  o.stop(t + opts.attack + opts.decay + 0.05);
}

// ------------------------------------------------------------------ sounds

export function sfxClick(): void {
  const c = ready();
  if (!c) return;
  tone(c, c.currentTime, 1800, { type: 'triangle', peak: 0.08, attack: 0.002, decay: 0.04, to: 900 });
}

/** An old van: it honks, starts, and putters away. */
export function sfxDrive(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  for (const at of [0, 0.17]) for (const f of [392, 494]) tone(c, t + at, f, { type: 'square', peak: 0.035, attack: 0.012, decay: 0.11 });
  for (let i = 0; i < 22; i++) noiseBurst(c, t + 0.34 + i * 0.068, { type: 'lowpass', freq: 150 + i * 5, q: 3, peak: 0.24 * (1 - i / 26), attack: 0.008, decay: 0.05 });
}

/** The wet squelch while squeezing. pressure 0..1, 0 stops it. */
export function sfxSquish(pressure: number): void {
  const c = ready();
  if (!c || pressure < 0.03) {
    stopSquish();
    return;
  }
  if (!squish) {
    const src = c.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 7;
    filter.frequency.value = 300;
    const lfo = c.createOscillator();
    lfo.frequency.value = 7;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(filter.frequency);
    const gain = c.createGain();
    gain.gain.value = 0;
    src.connect(filter).connect(gain).connect(master!);
    src.start();
    lfo.start();
    squish = { src, gain, filter, lfo };
  }
  const t = c.currentTime;
  squish.gain.gain.setTargetAtTime(0.05 + pressure * 0.32, t, 0.05);
  squish.filter.frequency.setTargetAtTime(220 + pressure * 520, t, 0.08);
  squish.lfo.frequency.setTargetAtTime(5 + pressure * 9, t, 0.1);
  makeRoom(t);
}

function stopSquish(): void {
  if (!squish || !ctx) return;
  const s = squish;
  squish = null;
  s.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
  setTimeout(() => {
    try {
      s.src.stop();
      s.lfo.stop();
    } catch {
      /* already stopped */
    }
  }, 200);
}

export function sfxPop(big: boolean): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  // the "plopp": a falling thump plus a wet click
  tone(c, t, big ? 210 : 320, { peak: big ? 0.7 : 0.5, attack: 0.003, decay: big ? 0.22 : 0.12, to: 55 });
  noiseBurst(c, t, { type: 'bandpass', freq: 1400, q: 1.2, peak: 0.45, attack: 0.002, decay: 0.08, sweepTo: 400 });
  noiseBurst(c, t + 0.03, { type: 'lowpass', freq: 900, q: 3, peak: big ? 0.5 : 0.3, attack: 0.01, decay: 0.25, sweepTo: 180 });
}

/** what you hear while a pimple swells up. It is cut off when it bursts */
let swelling: GainNode | null = null;

/** A perfect one swells up: a heart beats louder and louder, and the skin creaks like a balloon. */
export function sfxSwell(seconds: number): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  const out = (swelling = c.createGain());
  out.connect(master!);
  for (const [i, at] of [0, 0.38, 0.7].entries()) {
    const peak = 0.45 + i * 0.15;
    tone(c, t + at * seconds, 70, { peak, attack: 0.01, decay: 0.14, to: 42, out });
    tone(c, t + at * seconds + 0.15, 60, { peak: peak * 0.7, attack: 0.01, decay: 0.16, to: 38, out });
  }
  noiseBurst(c, t, { type: 'bandpass', freq: 180, q: 6, peak: 0.3, attack: seconds * 0.9, decay: 0.2, sweepTo: 900, out });
  for (let i = 0; i < 7; i++) tone(c, t + seconds * (0.3 + i * 0.1), 520 + i * 95, { type: 'triangle', peak: 0.03, attack: 0.02, decay: 0.05, to: 600 + i * 120, out });
}

/** … and bursts in slow motion: one deep blow, and then it rains. */
export function sfxBurst(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  swelling?.gain.setTargetAtTime(0, t, 0.02);
  swelling = null;
  tone(c, t, 170, { peak: 0.95, attack: 0.004, decay: 1, to: 27 });
  noiseBurst(c, t, { type: 'bandpass', freq: 1100, q: 1, peak: 0.6, attack: 0.002, decay: 0.16, sweepTo: 260 });
  noiseBurst(c, t + 0.02, { type: 'lowpass', freq: 800, q: 4, peak: 0.65, attack: 0.02, decay: 1.2, sweepTo: 70 });
  for (let i = 0; i < 9; i++) noiseBurst(c, t + 0.25 + i * 0.13 + Math.random() * 0.08, { type: 'bandpass', freq: 300 + Math.random() * 420, q: 6, peak: 0.26, attack: 0.03, decay: 0.16, sweepTo: 140 });
}

export function sfxSplat(size: number): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + Math.random() * 0.02;
  const k = Math.min(1, size / 60);
  noiseBurst(c, t, { type: 'lowpass', freq: 1700, q: 4, peak: 0.12 + k * 0.3, attack: 0.004, decay: 0.12 + k * 0.15, sweepTo: 240 });
  tone(c, t, 160 + Math.random() * 60, { peak: 0.08 + k * 0.18, attack: 0.003, decay: 0.09, to: 70 });
}

export function sfxDrip(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  tone(c, t, 900 + Math.random() * 400, { peak: 0.06, attack: 0.002, decay: 0.07, to: 1900 });
}

export function sfxWipe(): void {
  const c = ready();
  if (!c) return;
  const now = performance.now();
  if (now - lastWipe < 110) return;
  lastWipe = now;
  noiseBurst(c, c.currentTime, { type: 'highpass', freq: 2200, q: 0.7, peak: 0.07, attack: 0.03, decay: 0.12 });
}

let lastFly = 0;

/** A fly takes off: a short fat buzz, up and away. */
export function sfxFly(): void {
  const c = ready();
  if (!c) return;
  const now = performance.now();
  if (now - lastFly < 350) return;
  lastFly = now;
  const t = c.currentTime;
  const f = 185 + Math.random() * 50;
  tone(c, t, f, { type: 'sawtooth', peak: 0.05, attack: 0.05, decay: 0.75, to: f * 1.22 });
  tone(c, t, f * 2.02, { type: 'square', peak: 0.014, attack: 0.05, decay: 0.7, to: f * 2.5 });
  noiseBurst(c, t, { type: 'bandpass', freq: f * 4, q: 2, peak: 0.05, attack: 0.05, decay: 0.6, sweepTo: f * 5 });
}

/** A tiny trunk in something thick. */
export function sfxSip(): void {
  const c = ready();
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 500 + Math.random() * 300, q: 9, peak: 0.16, attack: 0.06, decay: 0.07, sweepTo: 1700 });
}

let lastSlime = 0;

/** Something slimy sticks to the tissue and comes off the skin. */
export function sfxSlime(): void {
  const c = ready();
  if (!c) return;
  const now = performance.now();
  if (now - lastSlime < 110) return;
  lastSlime = now;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 420 + Math.random() * 380, q: 5, peak: 0.34, attack: 0.025, decay: 0.12, sweepTo: 1500 });
}

export function sfxOuch(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  // a short sharp breath in through the teeth
  noiseBurst(c, t, { type: 'bandpass', freq: 3800, q: 2.5, peak: 0.14, attack: 0.05, decay: 0.18, sweepTo: 5200 });
}

export function sfxBell(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  const f = 1520;
  tone(c, t, f, { peak: 0.32, attack: 0.002, decay: 1.6 });
  tone(c, t, f * 2.76, { peak: 0.12, attack: 0.002, decay: 0.9 });
  tone(c, t, f * 5.4, { peak: 0.05, attack: 0.002, decay: 0.4 });
  noiseBurst(c, t, { type: 'highpass', freq: 5000, q: 0.7, peak: 0.12, attack: 0.001, decay: 0.03 });
}

export function sfxCoins(n = 3): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  for (let i = 0; i < n; i++) {
    const at = t + i * 0.09 + Math.random() * 0.02;
    tone(c, at, 2400 + Math.random() * 500, { type: 'triangle', peak: 0.1, attack: 0.002, decay: 0.16 });
    tone(c, at, 3900 + Math.random() * 300, { peak: 0.05, attack: 0.002, decay: 0.1 });
  }
}

export function sfxKiss(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  // "mwah": lips pressing, then a smack
  tone(c, t, 240, { type: 'triangle', peak: 0.1, attack: 0.04, decay: 0.12, to: 420 });
  noiseBurst(c, t + 0.15, { type: 'bandpass', freq: 2600, q: 1.5, peak: 0.25, attack: 0.002, decay: 0.05 });
}

export function sfxPaper(): void {
  const c = ready();
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 3000, q: 0.8, peak: 0.1, attack: 0.01, decay: 0.16, sweepTo: 1800 });
}

/** A new star for the salon: ta-daa! */
export function sfxStar(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  for (const [at, f, len] of [[0, 784, 0.16], [0.13, 784, 0.12], [0.24, 1047, 1.3], [0.24, 1319, 1.3], [0.24, 1568, 1.3]]) {
    tone(c, t + at, f, { type: 'triangle', peak: 0.15, attack: 0.01, decay: len });
    tone(c, t + at, f * 2, { peak: 0.05, attack: 0.01, decay: len * 0.7 });
  }
  noiseBurst(c, t + 0.24, { type: 'highpass', freq: 6000, q: 0.7, peak: 0.08, attack: 0.005, decay: 0.7 });
}

/** The people clap: the more points, the more hands. */
export function sfxClap(points: number): void {
  const c = ready();
  if (!c) return;
  for (let i = 0; i < 6 + points * 4; i++) {
    const at = Math.random() * (0.35 + points * 0.07);
    noiseBurst(c, c.currentTime + at, { type: 'bandpass', freq: 900 + Math.random() * 1500, q: 1.6, peak: 0.05 + points * 0.007, attack: 0.002, decay: 0.05 + Math.random() * 0.03 });
  }
}

/** A drum roll that gets louder, and one hit at the end. */
export function sfxDrum(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  for (let i = 0; i < 26; i++) noiseBurst(c, t + i * 0.032, { type: 'bandpass', freq: 320, q: 1.1, peak: 0.06 + i * 0.007, attack: 0.002, decay: 0.045 });
  tone(c, t + 0.86, 150, { peak: 0.45, attack: 0.003, decay: 0.32, to: 55 });
}

/** Not the first one: a trumpet lets its head hang. */
export function sfxWomp(): void {
  const c = ready();
  if (!c) return;
  for (const [at, f, len] of [[0, 294, 0.26], [0.3, 277, 0.26], [0.6, 262, 0.7]]) tone(c, c.currentTime + at, f, { type: 'sawtooth', peak: 0.07, attack: 0.03, decay: len, to: f * 0.93 });
}

/** A neon letter buzzes, and flickers on or out. */
export function sfxNeon(out: boolean): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + (out ? 0.45 : 0.1);
  const flicker = out ? [[0, 0.3], [0.42, 0.07], [0.62, 0.2], [0.95, 0.05]] : [[0, 0.05], [0.18, 0.08], [0.38, 0.9]];
  for (const [at, len] of flicker) {
    tone(c, t + at, 100, { type: 'sawtooth', peak: 0.06, attack: 0.004, decay: len });
    tone(c, t + at, 200, { type: 'square', peak: 0.025, attack: 0.004, decay: len });
    noiseBurst(c, t + at, { type: 'highpass', freq: 5200, q: 0.8, peak: 0.12, attack: 0.001, decay: 0.03 });
  }
  if (out) noiseBurst(c, t + 1.06, { type: 'bandpass', freq: 2600, q: 1.2, peak: 0.3, attack: 0.001, decay: 0.14, sweepTo: 500 });
}

/** Hoo, hoo-hoo: the night shift begins. */
export function sfxOwl(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + 0.15;
  for (const [at, f, len] of [[0, 392, 0.42], [0.62, 370, 0.16], [0.86, 392, 0.62]]) {
    tone(c, t + at, f, { peak: 0.24, attack: 0.07, decay: len, to: f * 0.9 });
    tone(c, t + at, f * 2, { type: 'triangle', peak: 0.03, attack: 0.07, decay: len * 0.7, to: f * 1.8 });
    noiseBurst(c, t + at, { type: 'bandpass', freq: f * 2, q: 2.5, peak: 0.035, attack: 0.06, decay: len * 0.7 });
  }
}

let lastSteam = 0;

/** Soft hiss while the hot towel steams the skin. */
export function sfxSteam(): void {
  const c = ready();
  if (!c) return;
  const now = performance.now();
  if (now - lastSteam < 260) return;
  lastSteam = now;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 5200, q: 0.6, peak: 0.05, attack: 0.08, decay: 0.3, sweepTo: 3800 });
}

/** A hair comes out (or snaps). */
/** Ha … haaa … */
export function sfxSniff(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'bandpass', freq: 700, q: 1.4, peak: 0.16, attack: 0.16, decay: 0.08, sweepTo: 1700 });
  noiseBurst(c, t + 0.3, { type: 'bandpass', freq: 800, q: 1.4, peak: 0.24, attack: 0.22, decay: 0.08, sweepTo: 2300 });
}

/** … tschi! */
export function sfxSneeze(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'highpass', freq: 3200, q: 0.7, peak: 0.4, attack: 0.008, decay: 0.07 });
  tone(c, t + 0.03, 420, { type: 'sawtooth', peak: 0.12, attack: 0.01, decay: 0.24, to: 190 });
  noiseBurst(c, t + 0.05, { type: 'bandpass', freq: 2100, q: 0.6, peak: 0.75, attack: 0.012, decay: 0.34, sweepTo: 500 });
  noiseBurst(c, t + 0.2, { type: 'lowpass', freq: 900, q: 3, peak: 0.4, attack: 0.02, decay: 0.3, sweepTo: 200 });
}

/** Something soft under your finger bursts. */
export function sfxSquash(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'highpass', freq: 2400, q: 1, peak: 0.3, attack: 0.002, decay: 0.05 });
  noiseBurst(c, t + 0.02, { type: 'lowpass', freq: 1500, q: 4, peak: 0.65, attack: 0.006, decay: 0.24, sweepTo: 160 });
  tone(c, t, 240, { peak: 0.3, attack: 0.003, decay: 0.14, to: 60 });
}

export function sfxPluck(snapped = false): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'highpass', freq: 3000, q: 1, peak: 0.08, attack: 0.002, decay: 0.05 });
  tone(c, t, snapped ? 300 : 700, { peak: 0.08, attack: 0.002, decay: 0.12, to: snapped ? 140 : 1500 });
}

let lastPeel = 0;

/** A mask or a strip comes loose bit by bit: small sticky crackles. */
export function sfxPeel(): void {
  const c = ready();
  if (!c) return;
  const now = performance.now();
  if (now - lastPeel < 55) return;
  lastPeel = now;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 1800 + Math.random() * 1600, q: 2.2, peak: 0.16, attack: 0.002, decay: 0.045 });
}

/** The last bit comes off: rrratsch. */
export function sfxRip(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'bandpass', freq: 1300, q: 0.9, peak: 0.5, attack: 0.01, decay: 0.24, sweepTo: 4600 });
  for (let i = 0; i < 5; i++) noiseBurst(c, t + i * 0.035, { type: 'highpass', freq: 3200, q: 1, peak: 0.14, attack: 0.001, decay: 0.03 });
}

let lastCream = 0;

/** Cold cream under a soft brush. */
export function sfxCream(): void {
  const c = ready();
  if (!c) return;
  const now = performance.now();
  if (now - lastCream < 150) return;
  lastCream = now;
  noiseBurst(c, c.currentTime, { type: 'lowpass', freq: 700, q: 2.5, peak: 0.16, attack: 0.05, decay: 0.14, sweepTo: 420 });
}

// ------------------------------------------------------------------ at the mouth

/** Runs at most every `gap` ms: these sounds follow the finger. */
const lastAt: Record<string, number> = {};
function often(id: string, gap: number): Ctx | null {
  const c = ready();
  const now = performance.now();
  if (!c || now - (lastAt[id] ?? 0) < gap) return null;
  lastAt[id] = now;
  makeRoom(c.currentTime);
  return c;
}

/** Bad breath: a long, foul puff. */
export function sfxBreath(): void {
  const c = ready();
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 380, q: 1.2, peak: 0.3, attack: 0.35, decay: 1.1, sweepTo: 900 });
}

/** Steel on tartar. */
export function sfxScrape(): void {
  const c = often('scrape', 70);
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 3200 + Math.random() * 1400, q: 6, peak: 0.26, attack: 0.006, decay: 0.06, sweepTo: 2200 });
}

/** A crust breaks off: crack, and the crumbs rattle. */
export function sfxCrumble(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'bandpass', freq: 1500, q: 1.4, peak: 0.6, attack: 0.002, decay: 0.07 });
  for (let i = 0; i < 5; i++) tone(c, t + 0.05 + i * 0.035 + Math.random() * 0.02, 1300 + Math.random() * 1700, { type: 'triangle', peak: 0.05, attack: 0.001, decay: 0.03 });
}

/** A dry crust comes loose bit by bit, and under it is something wet. */
export function sfxCrackle(): void {
  const c = often('crackle', 45);
  if (!c) return;
  const t = c.currentTime;
  for (let i = 0; i < 3; i++) noiseBurst(c, t + i * 0.022 * Math.random(), { type: 'bandpass', freq: 1400 + Math.random() * 2600, q: 5, peak: 0.34, attack: 0.001, decay: 0.022 });
  noiseBurst(c, t, { type: 'bandpass', freq: 420 + Math.random() * 200, q: 6, peak: 0.16, attack: 0.02, decay: 0.07, sweepTo: 760 });
}

/** Scrubbing with foam. */
export function sfxBrush(): void {
  const c = often('brush', 85);
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 2300 + Math.random() * 700, q: 0.8, peak: 0.2, attack: 0.02, decay: 0.07, sweepTo: 1500 });
}

/** Water runs out of the glass. */
export function sfxPour(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'bandpass', freq: 900, q: 1.5, peak: 0.24, attack: 0.05, decay: 0.55, sweepTo: 1900 });
  for (let i = 0; i < 7; i++) tone(c, t + i * 0.08, 500 + Math.random() * 500, { peak: 0.06, attack: 0.004, decay: 0.06, to: 1100 });
}

/** Grrlglgl. */
export function sfxGargle(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  for (let i = 0; i < 22; i++) {
    const at = t + i * 0.062 + Math.random() * 0.02;
    tone(c, at, 150 + Math.random() * 130, { peak: 0.2, attack: 0.008, decay: 0.05, to: 380 + Math.random() * 260 });
    if (i % 2) noiseBurst(c, at, { type: 'bandpass', freq: 600 + Math.random() * 500, q: 3, peak: 0.16, attack: 0.008, decay: 0.05 });
  }
}

export function sfxSpit(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'bandpass', freq: 2600, q: 0.8, peak: 0.55, attack: 0.01, decay: 0.22, sweepTo: 700 });
  noiseBurst(c, t + 0.12, { type: 'lowpass', freq: 1100, q: 3, peak: 0.5, attack: 0.01, decay: 0.3, sweepTo: 220 });
}

/** A blister runs out: it trickles. */
export function sfxTrickle(): void {
  const c = often('trickle', 95);
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'bandpass', freq: 2100 + Math.random() * 900, q: 1.4, peak: 0.13, attack: 0.02, decay: 0.09, sweepTo: 1200 });
  tone(c, t + Math.random() * 0.05, 620 + Math.random() * 700, { peak: 0.05, attack: 0.003, decay: 0.05, to: 1500 });
}

/** The lamp hums softly. */
export function sfxHum(): void {
  const c = often('hum', 210);
  if (!c) return;
  tone(c, c.currentTime, 220, { type: 'triangle', peak: 0.045, attack: 0.08, decay: 0.2 });
  tone(c, c.currentTime, 442, { peak: 0.02, attack: 0.08, decay: 0.2 });
}

/** White teeth: pling! */
export function sfxPling(): void {
  const c = ready();
  if (!c) return;
  [1568, 2093, 2637, 3136].forEach((f, i) => {
    tone(c, c.currentTime + i * 0.075, f, { peak: 0.14, attack: 0.002, decay: 0.5 });
    tone(c, c.currentTime + i * 0.075, f * 2, { peak: 0.05, attack: 0.002, decay: 0.3 });
  });
}

// ------------------------------------------------------------------ in the ear

/** The plug comes out: plopp! */
export function sfxCork(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  tone(c, t, 160, { peak: 0.75, attack: 0.004, decay: 0.13, to: 720 });
  noiseBurst(c, t + 0.02, { type: 'lowpass', freq: 900, q: 4, peak: 0.5, attack: 0.004, decay: 0.22, sweepTo: 240 });
}

// ------------------------------------------------------------------ at the feet

/** Hard skin on a grater: dry and rough. */
export function sfxRasp(): void {
  const c = often('rasp', 75);
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 1300 + Math.random() * 900, q: 1.6, peak: 0.42, attack: 0.008, decay: 0.075, sweepTo: 900 });
}

/** The corkscrew turns in something hard. The further out, the higher. out: 0 .. 1 */
export function sfxCreak(out: number): void {
  const c = ready();
  if (!c) return;
  tone(c, c.currentTime, 190 + out * 210 + Math.random() * 40, { type: 'sawtooth', peak: 0.07, attack: 0.012, decay: 0.07, to: 260 + out * 260 });
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 700 + out * 500, q: 4, peak: 0.2, attack: 0.01, decay: 0.07 });
}

/** A wet little brush on a nail. */
export function sfxPolish(): void {
  const c = often('polish', 130);
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 1500 + Math.random() * 500, q: 1.5, peak: 0.13, attack: 0.03, decay: 0.1, sweepTo: 2300 });
}

/** Six little legs on glass. */
export function sfxSkitter(): void {
  const c = often('skitter', 150);
  if (!c) return;
  for (let i = 0; i < 4; i++) tone(c, c.currentTime + i * 0.034 + Math.random() * 0.01, 2600 + Math.random() * 1900, { type: 'square', peak: 0.03, attack: 0.001, decay: 0.012 });
}

// ------------------------------------------------------------------ at the beach

/** The spray bottle: pfft. */
export function sfxSpray(): void {
  const c = often('spray', 230);
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'highpass', freq: 2600, q: 0.7, peak: 0.26, attack: 0.02, decay: 0.16, sweepTo: 4200 });
}

/** Vinegar on lime: it foams and crackles. */
export function sfxFizz(): void {
  const c = often('fizz', 120);
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'highpass', freq: 5200, q: 0.5, peak: 0.07, attack: 0.03, decay: 0.2 });
  for (let i = 0; i < 3; i++) tone(c, c.currentTime + Math.random() * 0.12, 1500 + Math.random() * 2600, { peak: 0.035, attack: 0.001, decay: 0.02 });
}

/** A sucker lets go: plopp. */
export function sfxSuck(): void {
  const c = often('suck', 60);
  if (!c) return;
  tone(c, c.currentTime, 210 + Math.random() * 90, { peak: 0.36, attack: 0.004, decay: 0.07, to: 760 + Math.random() * 260 });
}

// ------------------------------------------------------------------ at the castle

/** Threads around a stick: soft, and it sticks a little. */
export function sfxWind(): void {
  const c = often('wind', 95);
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 900 + Math.random() * 500, q: 1.1, peak: 0.15, attack: 0.03, decay: 0.09, sweepTo: 1700 });
  noiseBurst(c, c.currentTime + 0.03, { type: 'highpass', freq: 4200, q: 1, peak: 0.05, attack: 0.001, decay: 0.02 });
}

/** Something wet freezes: it creaks, very high and thin. */
export function sfxFrost(): void {
  const c = often('frost', 90);
  if (!c) return;
  for (let i = 0; i < 2; i++) tone(c, c.currentTime + Math.random() * 0.08, 3200 + Math.random() * 3000, { type: 'triangle', peak: 0.028, attack: 0.001, decay: 0.025 });
}

/** Now it is ice: pling, like a small glass. */
export function sfxFrozen(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  for (const [f, peak] of [[2093, 0.16], [3140, 0.09], [5274, 0.05]]) tone(c, t, f, { peak, attack: 0.002, decay: 0.42 });
}

/** The hammer hits ice, and it cracks. */
export function sfxKnock(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  tone(c, t, 420, { peak: 0.4, attack: 0.002, decay: 0.06, to: 190 });
  noiseBurst(c, t, { type: 'bandpass', freq: 2600, q: 1.2, peak: 0.4, attack: 0.001, decay: 0.05 });
  for (let i = 0; i < 4; i++) noiseBurst(c, t + 0.05 + i * 0.022 + Math.random() * 0.012, { type: 'highpass', freq: 3600, q: 2, peak: 0.13, attack: 0.001, decay: 0.018 });
}

/** … and it is gone: a thousand splinters. */
export function sfxShatter(): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime;
  noiseBurst(c, t, { type: 'highpass', freq: 2800, q: 0.7, peak: 0.55, attack: 0.001, decay: 0.16, sweepTo: 5600 });
  tone(c, t, 300, { peak: 0.35, attack: 0.002, decay: 0.08, to: 120 });
  for (let i = 0; i < 11; i++) tone(c, t + 0.03 + Math.random() * 0.4, 2200 + Math.random() * 3800, { type: 'triangle', peak: 0.07 * (1 - i / 14), attack: 0.001, decay: 0.09 });
}

/** The slime sucker: a small motor, as long as you hold it. */
export function sfxVacuum(): void {
  const c = often('vacuum', 90);
  if (!c) return;
  tone(c, c.currentTime, 148 + Math.random() * 8, { type: 'sawtooth', peak: 0.045, attack: 0.03, decay: 0.11 });
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 1200, q: 0.7, peak: 0.11, attack: 0.03, decay: 0.11 });
}

/** It has something in its mouth: schlürf. */
export function sfxSlurp(): void {
  const c = often('slurp', 110);
  if (!c) return;
  noiseBurst(c, c.currentTime, { type: 'bandpass', freq: 420 + Math.random() * 500, q: 5, peak: 0.42, attack: 0.02, decay: 0.12, sweepTo: 900 + Math.random() * 900 });
}

// ------------------------------------------------------------------ in the throat and at the belly button

/** She is ticklish. */
export function sfxGiggle(): void {
  const c = often('giggle', 900);
  if (!c) return;
  for (let i = 0; i < 6; i++) {
    const t = c.currentTime + i * 0.12;
    const f = 620 - i * 34 + (i % 2) * 40;
    tone(c, t, f, { type: 'triangle', peak: 0.12, attack: 0.012, decay: 0.08, to: f * 0.82 });
    noiseBurst(c, t, { type: 'bandpass', freq: 2100, q: 3, peak: 0.05, attack: 0.008, decay: 0.05 });
  }
}

/** She gags three times: a croak from deep down, and something wet. */
export function sfxGag(): void {
  const c = ready();
  if (!c) return;
  for (let i = 0; i < 3; i++) {
    const t = c.currentTime + i * 0.4;
    const loud = 1 - i * 0.25;
    tone(c, t, 205 - i * 20, { type: 'sawtooth', peak: 0.12 * loud, attack: 0.04, decay: 0.24, to: 84 });
    noiseBurst(c, t + 0.03, { type: 'bandpass', freq: 480, q: 4, peak: 0.36 * loud, attack: 0.03, decay: 0.24, sweepTo: 1400 });
  }
}

// ------------------------------------------------------------------ at the back

/** A tattoo needle: it hums like an angry bee, as long as it is on the skin. */
export function sfxNeedle(): void {
  const c = often('needle', 80);
  if (!c) return;
  tone(c, c.currentTime, 112 + Math.random() * 14, { type: 'sawtooth', peak: 0.055, attack: 0.02, decay: 0.1 });
}

/** Deep inside something is about to burst. near: 0 .. 1 */
export function sfxRumble(near: number): void {
  const c = often('rumble', 150);
  if (!c) return;
  tone(c, c.currentTime, 46 + near * 22, { peak: 0.22 + near * 0.25, attack: 0.04, decay: 0.2 });
  noiseBurst(c, c.currentTime, { type: 'lowpass', freq: 110 + near * 130, q: 1, peak: 0.3 + near * 0.5, attack: 0.04, decay: 0.2 });
}
