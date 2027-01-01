// Pimples: drawing, squeezing physics and the gross bits that come out.

import type { PimpleSpec, PimpleKind } from '../game/customer';
import type { Scar } from '../game/save';
import { rgba, mix, darken } from '../game/color';
import { type Pt, circle, clamp, ellipse, lerp } from './geom';
import { ribbon, px } from './face';
import { makeRng } from '../game/rng';
import { GOO_COLORS, slimed, type Goo, type GooKind } from './goo';
import { drawStrand, type Strand } from './pus';
import { drawMaggot, wriggle } from './maggot';
import { drawRunnyNose, drawString } from './snot';
import { drawCrater, drawGiant } from './giant';
import { drawTight } from './swell';
import { Scab, TIGHT, type Crust } from './scab';
import { isPerfect, nextRow, untilShow } from '../game/perfect';

export interface Pimple {
  id: number;
  kind: PimpleKind;
  x: number;
  y: number;
  size: number;
  popped: boolean;
  progress: number; // 0..1 how much is out
  damage: number; // 0..1, from squeezing too hard
  spurtsDone: number;
  redness: number; // after popping
  residue: number; // goo left on the skin, wipe with the tissue
  messy: boolean;
  blood: number; // 1 fresh .. 0 wiped off
  /** goo that runs down the face, and splashes around the pimple */
  runs: Run[];
  dots: { x: number; y: number; r: number; kind: GooKind }[];
  /** a photo of the sausages once they lie still */
  still?: { canvas: HTMLCanvasElement; look: string };
  /** sausages of pus, and how far they have slid down since (0..1) */
  strands: Strand[];
  sag: number;
  /** a maggot on its way out. Let go and it creeps back in */
  coming: boolean;
  wormAngle: number;
  /** hairs: length, whether it grows under a bump (ingrown) and where the tweezers hold it */
  len: number;
  bump: boolean;
  grip: Pt | null;
  /** from the nostril to the lip */
  lip: number;
  /** seconds beside the green, since the finger got there. Null: it was not there yet */
  off: number | null;
  /** squeezed perfectly: it swells up before it bursts. 0 as always .. 1 now! */
  swell: number;
  /** the crust that has to come off */
  scab: Scab | null;
}

/** x and y are measured from the pimple. */
interface Run {
  kind: GooKind;
  x: number;
  y: number;
  len: number;
  max: number;
  w: number;
  bend: number;
  left: number; // 1 fresh .. 0 wiped off
}

interface WormColors {
  base: string;
  light: string;
  dark: string;
  tip: string | null;
}

interface FallingWorm {
  pts: Pt[];
  widths: number[];
  colors: WormColors | 'hair' | 'made' | 'snot' | Crust;
  vy: number;
  vx: number;
  rot: number;
  life: number;
  x: number;
  y: number;
}

export type PimpleEvent =
  | { type: 'spurt'; pimple: Pimple; big: boolean }
  | { type: 'pop'; pimple: Pimple; clean: boolean; perfect?: boolean }
  | { type: 'swell'; pimple: Pimple }
  | { type: 'ouch'; pimple: Pimple }
  | { type: 'ooze'; pimple: Pimple }
  | { type: 'back'; pimple: Pimple }
  | { type: 'tickle'; pimple: Pimple }
  | { type: 'tight'; pimple: Pimple }
  | { type: 'crack'; pimple: Pimple }
  | { type: 'deep'; pimple: Pimple };

export const ZONE_SOFT = 0.35;
export const ZONE_HARD = 0.76;
/** A cyst only comes out when the skin is this soft from the steam. */
export const STEAM_NEEDED = 0.6;
/** Pulling a hair faster than this (face units per second) snaps it. */
const SNAP_SPEED = 230;
/** Snot follows the fingers slowly (share per second). That far ahead of it (face units) and she sneezes. */
const SNOT_SPEED = 0.42;
const SNEEZE_AT = 34;
/** how fast a maggot creeps back when nobody presses */
const CREEP = 0.17;
/** the photo of pus that lies still: how much of the skin is on it, measured from the pimple, and pixels per unit */
const STILL = { x: -46, y: -30, w: 92, h: 130, px: 5 };
/** big enough for all pimples up to this size, a giant needs more */
const STILL_FITS = 17;
/** a maggot, in pimple sizes */
const MAGGOT = { len: 3.7, w: 0.86 };

const RATE: Record<PimpleKind, number> = { pustel: 0.6, mitesser: 0.42, beule: 0.3, riesig: 0.19, zyste: 0.27, haar: 0, sieb: 0.2, made: 0.3, popel: 0, vulkan: 0.13, schorf: 0 };
const SPURTS: Record<PimpleKind, number> = { pustel: 1, mitesser: 0, beule: 3, riesig: 5, zyste: 0, haar: 0, sieb: 6, made: 0, popel: 0, vulkan: 9, schorf: 0 };
/** squeezed as hard as you like, these bleed */
const isBig = (k: PimpleKind) => k === 'beule' || k === 'riesig' || k === 'sieb' || k === 'vulkan';
/** how many streams of pus run down the face */
const RUNS: Record<PimpleKind, number> = { pustel: 1, mitesser: 0, beule: 2, riesig: 3, zyste: 1, haar: 0, sieb: 3, made: 1, popel: 1, vulkan: 5, schorf: 1 };
/** splashes on the skin around it */
const DOTS: Record<PimpleKind, number> = { pustel: 5, mitesser: 0, beule: 11, riesig: 18, zyste: 6, haar: 0, sieb: 14, made: 7, popel: 6, vulkan: 26, schorf: 4 };
/** what is squeezed out: thickness (in pimple sizes) and loops. The first one starts at the middle hole. */
const STRANDS: Partial<Record<PimpleKind, [w: number, turns: number, from: number][]>> = {
  pustel: [[0.5, 4.4, 0.16]],
  beule: [[0.4, 6, 0.1], [0.26, 5, 0.4]],
  riesig: [[0.35, 7, 0.06], [0.24, 6, 0.28], [0.18, 6, 0.5]],
  vulkan: [[0.24, 8, 0.03], [0.17, 7, 0.2], [0.13, 7, 0.42], [0.1, 6, 0.64]],
};
const HOLES = 10;
/** A perfect one swells that long, in seconds of the mirror, and gets that much bigger. The giant on a back is big enough. */
const SWELL_TIME = 0.26;
const swollen = (kind: PimpleKind): number => (kind === 'vulkan' ? 0.3 : 1.25);
/** How hard the fingers hold it then. */
const FIRM = 0.62;
/** A crust cracks so many times until it is off. */
const CRACKS = 18;
/** So long the fingers still hold a crust that is off, before it falls. */
const HELD = 0.4;
/** and so much bigger is the plug of a blackhead */
const HUGE = 1.9;

function strandsOf(kind: PimpleKind, size: number, r: () => number): Strand[] {
  if (kind === 'sieb')
    // like the seeds of a sunflower: a hole everywhere, and something else comes out of each
    return Array.from({ length: HOLES }, (_, i) => {
      const a = i * 2.4 + r() * 0.5;
      const d = size * 0.78 * Math.sqrt((i + 0.4) / HOLES);
      const from = 0.05 + ((i * 7) % HOLES) * 0.055;
      const out = 1.1 + r() * 0.9;
      return {
        x: Math.cos(a) * d,
        y: Math.sin(a) * d * 0.92,
        w: size * (0.14 + r() * 0.08),
        turns: 2.6 + r() * 2,
        angle: r() * Math.PI * 2,
        spin: r() < 0.5 ? 1 : -1,
        drift: [Math.cos(a) * out, Math.sin(a) * out + 0.35],
        loop: 0.75,
        from,
        to: Math.min(1, from + 0.4 + r() * 0.3),
      };
    });
  return (STRANDS[kind] ?? []).map(([w, turns, from], i) => {
    const a = r() * Math.PI * 2;
    const off = i ? size * (0.25 + r() * 0.15) : 0;
    return { x: Math.cos(a) * off, y: Math.sin(a) * off, w: w * size * (0.9 + r() * 0.2), turns: turns * (0.85 + r() * 0.3), angle: r() * Math.PI * 2, spin: r() < 0.5 ? 1 : -1, drift: [0, 0.62], loop: 1.55, from, to: 1 };
  });
}

/** the giant ones are green inside */
const pusOf = (k: PimpleKind): GooKind => (k === 'riesig' || k === 'vulkan' ? 'gruen' : k === 'popel' ? 'rotz' : 'pus');
/** These are pulled out, not squeezed. */
export const isPulled = (k: PimpleKind): boolean => k === 'haar' || k === 'popel' || k === 'schorf';

const sebum = (): WormColors => ({ ...GOO_COLORS.sebum, tip: '#3B2A1C' });
/** What comes out of a cyst: thick, white and cheesy. */
const KERATIN: WormColors = { base: '#F1EAD6', light: '#FFFDF5', dark: '#C4B793', tip: null };
const HAIR = '#2B1E18';

export class PimpleSim {
  pimples: Pimple[];
  active: Pimple | null = null;
  pressure = 0;
  holding = false;
  pinchTarget: number | null = null;
  /** 0..1, from the hot towel. Makes everything come out easier. */
  steam = 0;
  steamed = false;
  ouches = 0;
  zoneSoft = ZONE_SOFT;
  zoneHard = ZONE_HARD;
  /** how much of what squirts reaches the mirror. 1 as always */
  splash = 1;
  /** perfect ones swell up before they burst */
  show = true;
  /** perfect small ones in a row */
  row = 0;
  private worms: FallingWorm[] = [];
  /** slime between the skin and the tissue */
  private strings: { from: Pt; color: string; life: number }[] = [];
  /** where the tissue is */
  private tissue: Pt = [0, 0];
  private t = 0;
  private hardTime = 0;
  private deepWait = 0;
  private pullSpeed = 0;
  /** how far from the nostril the fingers got hold of the snot */
  private grabbed = 1;
  private lastPull: { x: number; y: number; t: number } | null = null;

  constructor(
    specs: PimpleSpec[],
    private goo: Goo,
    readonly scars: Scar[] = [],
    /** for people who asked their phone for less motion: the maggot just falls down */
    private calm = false,
  ) {
    const r = makeRng(specs.length * 31 + Math.round(specs[0]?.x ?? 0));
    this.pimples = specs.map((s, i) => ({
      id: i,
      kind: s.kind,
      x: s.x,
      y: s.y,
      size: s.size,
      popped: false,
      // a chin hair already sticks out a bit
      progress: s.kind === 'haar' && s.bump === false ? 0.3 : 0,
      damage: 0,
      spurtsDone: 0,
      redness: 0,
      residue: 0,
      messy: false,
      blood: 0,
      runs: [],
      dots: [],
      strands: strandsOf(s.kind, s.size, r),
      sag: 0,
      coming: false,
      wormAngle: s.kind === 'haar' ? Math.PI / 2 + (r() - 0.5) * 1.6 : -Math.PI / 2 + (r() - 0.5) * 1.6,
      len: s.len ?? 0,
      bump: s.bump ?? true,
      grip: null,
      lip: s.lip ?? 0,
      off: null,
      swell: 0,
      scab: s.kind === 'schorf' ? new Scab(s.size, Math.round(s.x * 3 + s.y)) : null,
    }));
  }

  /** Something in there moves by itself. */
  get alive(): boolean {
    return this.pimples.some((p) => (p.kind === 'made' || p.kind === 'popel') && !p.popped);
  }

  get left(): number {
    return this.pimples.filter((p) => !p.popped).length;
  }

  get busy(): boolean {
    return this.worms.length > 0 || this.strings.length > 0 || this.pimples.some((p) => (p.popped && p.strands.length > 0 && p.residue > 0 && p.sag < 1) || p.runs.some((r) => r.len < r.max)) || (this.active !== null && (this.holding || this.pressure > 0.01 || this.active.grip !== null));
  }

  /** The skin step is over: worms and hairs still falling are gone, and what runs or sags stays where it is. */
  clearFalling(): void {
    this.worms = [];
    this.strings = [];
    for (const p of this.pimples) {
      if (p.popped) p.sag = 1;
      for (const r of p.runs) r.max = r.len;
    }
  }

  /** What still sticks to the skin and should be wiped off. */
  get sticky(): 'pus' | 'blood' | 'rotz' | null {
    const on = (kind: 'pus' | 'blood' | 'rotz') =>
      this.pimples.some(
        (p) => (kind === 'blood' ? p.blood > 0.25 : p.residue > 0.25 && (p.kind === 'popel') === (kind === 'rotz')) || p.runs.some((r) => (r.kind === 'blood' || r.kind === 'rotz' ? r.kind : 'pus') === kind),
      );
    return on('pus') ? 'pus' : on('blood') ? 'blood' : on('rotz') ? 'rotz' : null;
  }

  hit(x: number, y: number, slop = 16): Pimple | null {
    let best: Pimple | null = null;
    let bd = Infinity;
    for (const p of this.pimples) {
      if (p.popped) continue;
      let d = Math.hypot(p.x - x, p.y - y) - p.size;
      if (isPulled(p.kind)) d = Math.min(d, this.offHair(p, x, y) - 3);
      if (d < slop && d < bd) {
        best = p;
        bd = d;
      }
    }
    return best;
  }

  /** Hot towel over the face. Returns how soft the skin is now. */
  steamFor(dt: number): number {
    this.steam = Math.min(1, this.steam + dt * 0.5);
    this.steamed = true;
    return this.steam;
  }

  /** Squeeze physics. Returns what happened this frame. */
  update(dt: number): PimpleEvent[] {
    this.t += dt;
    const events: PimpleEvent[] = [];
    this.steam = Math.max(0, this.steam - dt * 0.012);
    // pressure follows the finger(s)
    if (this.tight) this.pressure = lerp(this.pressure, FIRM, 1 - Math.exp(-dt * 30));
    else if (this.pinchTarget !== null) this.pressure = lerp(this.pressure, this.pinchTarget, 1 - Math.exp(-dt * 14));
    else if (this.holding) {
      // rises fast to the good zone, slowly through it, then fast again: a calm finger can stay in the green
      const p = this.pressure;
      this.pressure = Math.min(1, p + dt * (p < this.zoneSoft ? 0.65 : p < this.zoneHard ? 0.22 : 0.5));
    } else this.pressure = Math.max(0, this.pressure - dt * 1.6);

    const p = this.active;
    if (p?.kind === 'popel' && !p.popped) events.push(...this.tug(p, dt));
    if (this.tight) events.push(...this.swelling(this.tight, dt));
    else if (p && !p.popped && !isPulled(p.kind)) events.push(...this.squeeze(p, dt));

    for (const q of this.pimples) {
      if (q.kind !== 'made' || q.popped || !q.progress || (q === p && this.pressure >= this.zoneSoft)) continue;
      if (q.coming && q.progress > 0.2) events.push({ type: 'back', pimple: q });
      q.coming = false;
      q.progress = Math.max(0, q.progress - dt * CREEP);
    }

    // falling sebum worms and hairs
    this.worms = this.worms.filter((w) => {
      w.life += dt;
      if (w.life < 0) return true;
      w.vy += 500 * dt;
      w.x += w.vx * dt;
      w.y += w.vy * dt;
      w.rot += dt * 2;
      return w.life < 1.8;
    });
    // slower and slower down the cheek
    for (const q of this.pimples) {
      for (const r of q.runs) r.len = Math.min(r.max, r.len + dt * (3 + 17 * (1 - r.len / r.max)));
      if (q.popped) q.sag = Math.min(1, q.sag + dt * 0.3);
    }
    this.strings = this.strings.filter((x) => (x.life -= dt) > 0 && Math.hypot(x.from[0] - this.tissue[0], x.from[1] - this.tissue[1]) < 70);
    return events;
  }

  /** The fingers press. Returns what comes out. */
  private squeeze(p: Pimple, dt: number): PimpleEvent[] {
    const events: PimpleEvent[] = [];
    const pr = this.pressure;
    this.watch(p, pr, dt);
    const tooDeep = p.kind === 'zyste' && this.steam < STEAM_NEEDED;
    if (pr >= this.zoneSoft) {
      const hard = pr > this.zoneHard;
      if (tooDeep) {
        this.deepWait -= dt;
        if (this.deepWait <= 0) {
          this.deepWait = 1.8;
          events.push({ type: 'deep', pimple: p });
        }
      } else p.progress += dt * RATE[p.kind] * (hard ? 1.5 : 1) * (0.6 + pr * 0.6) * (1 + this.steam * 0.6);
      p.coming = p.kind === 'made';
      if (hard) {
        p.damage = Math.min(tooDeep ? 0.95 : 1, p.damage + dt * 0.55);
        this.hardTime += dt;
        if (this.hardTime > 0.5) {
          this.hardTime = 0;
          this.ouches++;
          events.push({ type: 'ouch', pimple: p });
        }
      }
      if (p.kind === 'pustel' && p.progress > 0.55 && Math.random() < dt * 3) events.push({ type: 'ooze', pimple: p });
    }
    // big ones burst in several squirts
    const need = SPURTS[p.kind];
    if (isBig(p.kind)) {
      const due = Math.floor(p.progress * need + 1e-6);
      while (p.spurtsDone < Math.min(due, need - 1)) {
        p.spurtsDone++;
        // out of a sieve every hole gives a little
        const [hole, n] = p.kind === 'sieb' ? [p.strands[(p.spurtsDone * 3) % HOLES], 5] : [{ x: 0, y: 0 }, p.kind === 'vulkan' ? 13 : p.kind === 'riesig' ? 11 : 8];
        this.goo.spurt(p.x + hole.x, p.y + hole.y, pusOf(p.kind), n, p.kind === 'riesig' || p.kind === 'vulkan' ? 1.1 : p.kind === 'sieb' ? 0.6 : 0.9, 0.45 * this.splash);
        events.push({ type: 'spurt', pimple: p, big: true });
      }
    }
    if (p.damage >= 1 && !p.popped) p.progress = 1;
    return p.progress >= 1 ? [...events, ...this.ripe(p)] : events;
  }

  /** Is the finger still in the green? The giant makes you let go in between: there only the red counts. */
  private watch(p: Pimple, pressure: number, dt: number): void {
    const low = pressure < this.zoneSoft && p.kind !== 'vulkan';
    if (p.off === null) p.off = low ? null : 0;
    else if (low || pressure > this.zoneHard) p.off += dt;
  }

  /** All of it is ready to come out. If it was squeezed perfectly it swells up first. */
  private ripe(p: Pimple): PimpleEvent[] {
    this.row = nextRow(p.kind, this.row, isPerfect({ off: p.off ?? 0 }));
    if (this.calm || !this.show || !this.special(p)) return this.burst(p);
    p.swell = 0.01;
    return [{ type: 'swell', pimple: p }];
  }

  /** This one goes off like never before. */
  private special(p: Pimple): boolean {
    return isPerfect({ off: p.off ?? 0 }) && untilShow(p.kind, this.row) === 0;
  }

  /** So many times bigger it is now than it was. */
  private grown(p: Pimple): number {
    return 1 + swollen(p.kind) * p.swell ** 1.3;
  }

  private swelling(p: Pimple, dt: number): PimpleEvent[] {
    p.swell = Math.min(1, p.swell + dt / SWELL_TIME);
    return p.swell < 1 ? [] : this.burst(p);
  }

  private burst(p: Pimple): PimpleEvent[] {
    const big = this.show && this.special(p);
    this.pop(p);
    if (big) this.goo.burst(p.x, p.y, pusOf(p.kind), clamp(0.55 + p.size / 20, 0.8, 1.6));
    return [{ type: 'pop', pimple: p, clean: !p.messy, perfect: isPerfect({ off: p.off ?? 0 }) }];
  }

  /** It swells up and is about to burst, whether somebody holds it or not. */
  get tight(): Pimple | undefined {
    return this.pimples.find((p) => p.swell && !p.popped);
  }

  /** Nobody waits any longer: what swells up bursts now. */
  finish(): PimpleEvent[] {
    return this.tight ? this.burst(this.tight) : [];
  }

  // ------------------------------------------------------------------ tweezers

  /** Where the hair or the snot ends now: at the fingers, or hanging down. */
  hairTip(p: Pimple): Pt {
    if (p.grip) return p.grip;
    if (p.kind === 'popel') return [p.x + (p.progress > 0 ? Math.sin(this.t * 2.6) * 1.6 : 0), p.y + 1 + p.len * p.progress];
    const out = 3 + p.len * p.progress;
    return [p.x + Math.cos(p.wormAngle) * out, p.y + Math.sin(p.wormAngle) * out];
  }

  /** How far a touch is from the hair or the snot. */
  private offHair(p: Pimple, x: number, y: number): number {
    if (p.scab) return Math.max(0, Math.hypot(p.x - x, p.y - y) - p.size);
    const [tx, ty] = this.hairTip(p);
    // snot hangs down to the lip, and you can grab it anywhere
    if (p.kind === 'popel') return Math.hypot(p.x - x, Math.max(0, p.y - y, y - Math.max(ty, p.y + p.lip)));
    return Math.min(Math.hypot(tx - x, ty - y), Math.hypot(p.x - x, p.y - y));
  }

  /** Tweezers close on the active hair, or two fingers on the booger. Returns false when they miss it. */
  grab(x: number, y: number, now: number): boolean {
    const p = this.active;
    if (!p || !isPulled(p.kind) || p.popped) return false;
    if (p.scab ? !p.scab.grab(x - p.x, y - p.y) : this.offHair(p, x, y) > 16) return false;
    p.grip = [x, y];
    this.grabbed = Math.max(1, Math.hypot(x - p.x, y - p.y) - p.len * p.progress);
    this.lastPull = { x, y, t: now };
    this.pullSpeed = 0;
    return true;
  }

  /** Pull the held hair towards (x, y). Too fast and it snaps. */
  pull(x: number, y: number, now: number): PimpleEvent[] {
    const p = this.active;
    if (!p || !p.grip || p.popped || !this.lastPull) return [];
    const dt = Math.max(0.008, (now - this.lastPull.t) / 1000);
    const speed = Math.hypot(x - this.lastPull.x, y - this.lastPull.y) / dt;
    this.pullSpeed = lerp(this.pullSpeed, speed, 0.35);
    this.lastPull = { x, y, t: now };
    p.grip = [x, y];
    if (p.scab) return this.peel(p, p.scab, dt);
    // snot comes at its own speed, see tug()
    if (p.kind === 'popel') return [];
    const out = clamp((Math.hypot(x - p.x, y - p.y) - 3) / p.len, 0, 1);
    if (out > p.progress) {
      if (this.pullSpeed > SNAP_SPEED && out < 1) {
        p.damage = 1;
        this.ouches++;
        this.pop(p);
        return [{ type: 'ouch', pimple: p }, { type: 'pop', pimple: p, clean: false }];
      }
      p.progress = out;
    }
    if (p.progress >= 1) {
      this.pop(p);
      return [{ type: 'pop', pimple: p, clean: true }];
    }
    return [];
  }

  /** A crust comes off with the finger. Too fast and it tears, then she bleeds and the rest has to come off too. */
  private peel(p: Pimple, scab: Scab, dt: number): PimpleEvent[] {
    const [before, was] = [scab.tight, p.progress];
    const end = scab.pull(p.grip![0] - p.x, p.grip![1] - p.y, dt);
    p.progress = scab.share;
    if (end === 'off') {
      this.pop(p);
      return [{ type: 'pop', pimple: p, clean: !p.messy }];
    }
    if (end === 'tear') {
      this.drop(p, scab.snap());
      p.damage = 1;
      p.grip = null;
      this.ouches++;
      this.goo.spurt(p.x, p.y, 'blood', 5, 0.7, 0);
      for (let i = 0; i < 2; i++) this.run(p, 'blood', 12 + p.size * 1.6, 1.6);
      return [{ type: 'ouch', pimple: p }];
    }
    return [
      ...(Math.floor(p.progress * CRACKS) > Math.floor(was * CRACKS) ? [{ type: 'crack', pimple: p } as const] : []),
      ...(before < TIGHT && scab.tight >= TIGHT ? [{ type: 'tight', pimple: p } as const] : []),
    ];
  }

  private drop(p: Pimple, crust: Crust): void {
    this.worms.push({ pts: [], widths: [], colors: crust, vx: (Math.random() - 0.5) * 40, vy: 0, rot: 0, life: -HELD, x: p.x, y: p.y });
  }

  /** Snot follows the fingers slowly. Too far ahead and it tickles, then she sneezes. */
  private tug(p: Pimple, dt: number): PimpleEvent[] {
    if (!p.grip) {
      p.damage = 0;
      return [];
    }
    const ahead = Math.hypot(p.grip[0] - p.x, p.grip[1] - p.y) - this.grabbed - p.len * p.progress;
    const before = p.damage;
    p.damage = lerp(before, clamp(ahead / SNEEZE_AT, 0, 1), 1 - Math.exp(-dt * 10));
    p.progress = Math.min(1, p.progress + dt * SNOT_SPEED * clamp(ahead / 12, 0, 1));
    const sneeze = p.damage > 0.95;
    if (sneeze || p.progress >= 1) {
      p.damage = sneeze ? 1 : 0;
      if (sneeze) this.ouches++;
      this.pop(p);
      return [{ type: 'pop', pimple: p, clean: !sneeze }];
    }
    return before < 0.55 && p.damage >= 0.55 ? [{ type: 'tickle', pimple: p }] : [];
  }

  /** Tweezers let go: the hair stays half out. */
  release(): void {
    const p = this.active;
    if (p?.grip) {
      const [gx, gy] = p.grip;
      p.wormAngle = Math.atan2(gy - p.y, gx - p.x);
      p.grip = null;
      p.scab?.release();
    }
    this.lastPull = null;
  }

  private pop(p: Pimple): void {
    p.popped = true;
    p.progress = 1;
    p.messy = p.damage > 0.4;
    p.blood = p.kind !== 'popel' && (p.damage > 0.7 || isBig(p.kind)) ? 1 : 0;
    p.redness = p.kind === 'popel' ? 0 : clamp((p.kind === 'haar' ? 0.25 : 0.35) + p.damage * 0.6 + (isBig(p.kind) ? 0.3 : 0), 0, 1);
    p.residue = p.kind === 'mitesser' ? 0.4 : p.kind === 'haar' ? 0 : p.kind === 'riesig' || p.kind === 'vulkan' ? 1.6 : p.kind === 'zyste' ? 1.2 : 1;
    if (p.kind === 'mitesser' || p.kind === 'zyste') {
      // the plug comes out as a long worm and drops
      const colors = p.kind === 'zyste' ? KERATIN : sebum();
      const pts = this.wormPoints(p, p.swell ? HUGE : 1);
      const widths = this.wormWidths(p, pts.length).map((w) => w * (p.swell ? HUGE * 0.8 : 1));
      this.worms.push({ pts, widths, colors, vx: (Math.random() - 0.5) * 40, vy: -60, rot: 0, life: 0, x: 0, y: 0 });
      if (p.kind === 'zyste') this.goo.spurt(p.x, p.y, 'pus', 6, 0.8, 0.5);
    } else if (p.kind === 'haar') {
      const pts = this.hairPoints(p, p.grip ?? this.hairTip(p));
      this.worms.push({ pts, widths: [], colors: 'hair', vx: (Math.random() - 0.5) * 30, vy: -40, rot: 0, life: 0, x: 0, y: 0 });
      p.grip = null;
    } else if (p.kind === 'popel') {
      const tip = this.hairTip(p);
      if (p.messy) {
        // hatschi: out of both nostrils, right onto the mirror
        for (const x of [p.x, 400 - p.x]) this.goo.spurt(x, p.y, 'rotz', 26, 1.5, 0.85, 6);
      } else {
        this.worms.push({ pts: [[p.x, p.y + 2], tip], widths: [], colors: 'snot', vx: (Math.random() - 0.5) * 20, vy: -20, rot: 0, life: 0, x: 0, y: 0 });
        this.goo.spurt(tip[0], tip[1], 'rotz', 6, 0.5, 0.6);
      }
      p.grip = null;
    } else if (p.scab) {
      this.drop(p, p.scab.last);
      this.goo.spurt(p.x, p.y, 'pus', 5, 0.5, 0.4 * this.splash);
      p.grip = null;
    } else if (p.kind === 'pustel') {
      this.goo.spurt(p.x, p.y, 'pus', 6 + Math.round(p.size), 0.8, 0.5 * this.splash);
    } else if (p.kind === 'made') {
      const len = p.size * MAGGOT.len;
      if (p.messy) {
        // burst inside: nothing left of it but mash
        this.goo.spurt(p.x, p.y, 'pus', 14, 1.1, 0.55);
        this.goo.spurt(p.x, p.y, 'sebum', 7, 0.8, 0.5);
      } else {
        this.goo.spurt(p.x, p.y, 'pus', 5, 0.7, 0.5);
        if (this.calm) this.worms.push({ pts: this.maggotPoints(p), widths: [p.size * MAGGOT.w], colors: 'made', vx: (Math.random() - 0.5) * 40, vy: -60, rot: 0, life: 0, x: 0, y: 0 });
        else this.goo.fling(p.x, p.y, len);
      }
    } else if (p.kind === 'riesig') {
      this.goo.spurt(p.x, p.y, 'gruen', 16, 1.25, 0.6);
      this.goo.spurt(p.x, p.y, 'pus', 8, 1.25, 0.6);
    } else if (p.kind === 'vulkan') {
      // in all directions
      this.goo.spurt(p.x, p.y, 'gruen', 30, 1.7, 0.7, 5);
      this.goo.spurt(p.x, p.y, 'pus', 16, 1.6, 0.6, 5);
      this.goo.spurt(p.x, p.y, 'blood', 8, 1.3, 0.8, 5);
    } else {
      this.goo.spurt(p.x, p.y, 'pus', 13, 1, 0.55 * this.splash);
    }
    // blood stays on the skin, so it goes when the face is wiped
    if (p.blood) this.goo.spurt(p.x, p.y, 'blood', p.kind === 'vulkan' ? 14 : p.kind === 'riesig' ? 9 : p.kind === 'beule' ? 6 : 4, 0.7, 0);
    this.spill(p);
    this.active = null;
    this.pressure = Math.min(this.pressure, 0.5);
    this.lastPull = null;
  }

  /** One more stream down the face. */
  private run(p: Pimple, kind: GooKind, len: number, w: number): void {
    const r = Math.random;
    p.runs.push({ kind, x: (r() - 0.5) * p.size * 1.1, y: p.size * 0.3, len: 0, max: len * (0.7 + r() * 0.6), w: w * (0.8 + r() * 0.4), bend: r() * 6, left: 1 });
  }

  /** Pus and blood run down the face and splash around. All of it comes off with the tissue. */
  private spill(p: Pimple): void {
    const r = Math.random;
    if (p.kind === 'popel' && p.messy) {
      // after a sneeze it hangs out of both nostrils
      p.runs.push({ kind: 'rotz', x: 400 - 2 * p.x, y: 1, len: 0, max: p.lip + 6, w: 2.6, bend: 1, left: 1 });
      for (let i = 0; i < 16; i++) p.dots.push({ x: 200 - p.x + (r() - 0.5) * 90, y: (r() ** 1.5 - 0.12) * 62, r: 0.5 + r() * r() * 2.2, kind: 'rotz' });
    }
    for (let i = 0; i < RUNS[p.kind]; i++) this.run(p, pusOf(p.kind), 8 + p.size * 2.6, 1.6 + p.size * 0.12);
    if (p.blood) for (let i = 0; i < (p.kind === 'vulkan' ? 3 : p.kind === 'riesig' ? 2 : 1); i++) this.run(p, 'blood', 10 + p.size * 2.4, 1.3 + p.size * 0.07);
    for (let i = 0; i < DOTS[p.kind]; i++) {
      const a = r() * Math.PI * 2;
      const d = p.size * (1.3 + r() * 1.9);
      p.dots.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, r: 0.5 + r() * r() * 2, kind: p.blood && r() < 0.45 ? 'blood' : pusOf(p.kind) });
    }
  }

  /** Centre line of the sebum worm, curling as it grows. */
  private wormPoints(p: Pimple, grow: number): Pt[] {
    const n = 18;
    const len = (p.kind === 'zyste' ? 28 + p.size * 3.4 : 24 + p.size * 7) * grow;
    const pts: Pt[] = [];
    let a = p.wormAngle;
    let x = p.x;
    let y = p.y;
    for (let i = 0; i <= n; i++) {
      pts.push([x, y]);
      a += (p.kind === 'zyste' ? 0.32 : 0.46) * Math.sin(i * 0.8 + p.id);
      x += Math.cos(a) * (len / n);
      y += Math.sin(a) * (len / n);
    }
    return pts;
  }

  /** The maggot, as far as it is out. When nobody presses it only has a look now and then. */
  private maggotOut(p: Pimple): number {
    const peek = Math.max(0, Math.sin(this.t * 0.8 + p.id * 2)) ** 4 * 0.13;
    return 0.05 + Math.max(this.calm ? 0 : peek, p.progress * 0.95);
  }

  private maggotPoints(p: Pimple): Pt[] {
    return wriggle(p.x, p.y, p.size * MAGGOT.len * this.maggotOut(p), p.wormAngle * 0.5 - Math.PI / 4, this.t);
  }

  private wormWidths(p: Pimple, n: number): number[] {
    const w = p.kind === 'zyste' ? p.size : p.size * 1.15;
    return Array.from({ length: n }, (_, i) => w * lerp(0.9, 0.55, i / (n - 1)));
  }

  /** A curly hair from the root to `tip`: the tighter it is pulled, the straighter. */
  private hairPoints(p: Pimple, tip: Pt): Pt[] {
    const n = 14;
    const dx = tip[0] - p.x;
    const dy = tip[1] - p.y;
    const d = Math.hypot(dx, dy) || 1;
    const nx = -dy / d;
    const ny = dx / d;
    const slack = clamp(1 - d / (p.len + 3), 0, 1);
    const amp = 1 + slack * 3.5;
    const pts: Pt[] = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const wave = Math.sin(t * Math.PI * 3 + p.id) * amp * Math.sin(t * Math.PI);
      pts.push([p.x + dx * t + nx * wave, p.y + dy * t + ny * wave]);
    }
    return pts;
  }

  /** Pulls blackheads out in one go (nose strip). Clean, without any squeezing. */
  pullOut(hits: (p: Pimple) => boolean): Pimple[] {
    const out = this.pimples.filter((p) => !p.popped && p.kind === 'mitesser' && hits(p));
    for (const p of out) {
      p.popped = true;
      p.progress = 1;
      p.redness = 0.15;
    }
    return out;
  }

  /** The skin calms down (face mask): less red, nothing sticky left. */
  soothe(): void {
    for (const p of this.pimples) {
      p.redness *= 0.35;
      p.residue = 0;
      p.blood = 0;
      p.runs = [];
      p.dots = [];
    }
  }

  /** Wipe pus and blood off the skin with the tissue (face space). Returns what sticks to the tissue now. */
  wipe(x: number, y: number, r: number): GooKind[] {
    const got: GooKind[] = [];
    this.tissue = [x, y];
    for (const p of this.pimples) {
      if (!p.popped && !p.runs.length) continue;
      if ((p.residue > 0 || p.blood > 0) && Math.hypot(p.x - x, p.y - y) < r + p.size * 2) {
        if (p.residue > 0) {
          got.push(pusOf(p.kind));
          this.strings.push({ from: [p.x + (Math.random() - 0.5) * p.size, p.y + (Math.random() - 0.5) * p.size], color: this.colors(p).base, life: 1 });
        }
        if (p.blood > 0) got.push('blood');
        p.residue = Math.max(0, p.residue - 0.34);
        p.blood = Math.max(0, p.blood - 0.34);
        // clean skin is still sore, but no longer dark red
        p.redness = Math.min(p.redness, Math.max(0.55, p.redness - 0.12));
      }
      for (const run of p.runs) {
        const top = p.y + run.y;
        if (Math.hypot(p.x + run.x - x, clamp(y, top, top + run.len) - y) > r + run.w) continue;
        run.left -= 0.34;
        got.push(run.kind);
      }
      p.runs = p.runs.filter((run) => run.left > 0);
      p.dots = p.dots.filter((d) => {
        const hit = Math.hypot(p.x + d.x - x, p.y + d.y - y) < r + d.r;
        if (hit) got.push(d.kind);
        return !hit;
      });
      // nobody has to hunt for the last tiny splash
      if (p.residue <= 0 && p.blood <= 0 && !p.runs.length) p.dots = [];
    }
    return got;
  }

  private colors(p: Pimple): { base: string; light: string; dark: string } {
    return p.kind === 'zyste' ? KERATIN : GOO_COLORS[pusOf(p.kind)];
  }

  // ------------------------------------------------------------------ drawing

  /** Draws scars and pimples in face space (under the make-up). `head`: nothing runs over its edge. Null: all of it is cut out already, that is faster. */
  draw(ctx: CanvasRenderingContext2D, skinBase: string, markers: boolean, head: Path2D | null): void {
    for (const s of this.scars) drawScar(ctx, s, skinBase);
    for (const p of this.pimples) {
      if (p.popped) this.drawPopped(ctx, p, skinBase, head);
      else if (p.kind === 'popel') {
        if (markers) this.drawMarker(ctx, p);
      } else if (p.kind === 'haar') this.drawHair(ctx, p, skinBase, markers);
      else if (p.scab) this.drawScab(ctx, p, p.scab, skinBase, markers);
      else this.drawRipe(ctx, p, skinBase, p === this.active ? this.pressure : 0, markers, head);
    }
  }

  /** A runny nose lies over the lips and the make-up. */
  drawNose(ctx: CanvasRenderingContext2D): void {
    for (const p of this.pimples) {
      if (p.kind !== 'popel' || p.popped) continue;
      const pulled = p.grip !== null || p.progress > 0.02;
      drawRunnyNose(ctx, p.x, p.y, Math.sign(p.x - 200), p.lip, this.calm ? 1.2 : this.t, !pulled);
      if (pulled) drawString(ctx, p.x, p.y, this.hairTip(p), (p.grip ? this.grabbed : 0) + 5 + p.len * p.progress, p.damage, this.t);
    }
  }

  /** Fingers, worms, tweezers and progress ring: drawn above everything on the face. */
  drawOver(ctx: CanvasRenderingContext2D): void {
    const p = this.active;
    if (p && !p.popped) {
      if (p.kind === 'haar') {
        if (p.grip) {
          this.strokeHair(ctx, this.hairPoints(p, p.grip));
          drawTweezers(ctx, p.grip);
        }
      } else if (p.kind === 'popel') {
        if (p.grip) drawPinch(ctx, p.grip);
      } else if (p.scab) {
        ctx.save();
        ctx.translate(p.x, p.y);
        p.scab.drawLoose(ctx, GOO_COLORS.pus);
        ctx.restore();
        const at = p.scab.fingers;
        if (p.grip) drawPinch(ctx, at ? [p.x + at[0], p.y + at[1]] : p.grip);
      } else {
        ctx.save();
        const k = this.grown(p);
        ctx.transform(k, 0, 0, k, p.x * (1 - k), p.y * (1 - k));
        this.drawWormOut(ctx, p);
        ctx.restore();
        this.drawFingers(ctx, p, this.pressure);
      }
      if (p.swell) return this.drawLoose(ctx);
      // progress ring
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (p.kind === 'vulkan' ? 1.55 : 2.2) + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(p.progress, 0, 1));
      ctx.stroke();
    }
    this.drawLoose(ctx);
  }

  /** What hangs between the skin and the tissue, and what falls down. */
  private drawLoose(ctx: CanvasRenderingContext2D): void {
    const [tx, ty] = this.tissue;
    this.strings.forEach(({ from: [x, y], color, life }, i) => {
      const d = Math.hypot(tx - x, ty - y);
      ctx.strokeStyle = rgba(color, clamp(life * 3, 0, 0.9));
      ctx.lineWidth = clamp(1.7 - d / 34, 0.35, 1.5);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo((x + tx) / 2 + (i % 3) * 2 - 2, (y + ty) / 2 + 4 + (1 - life) * 9, tx, ty);
      ctx.stroke();
    });
    for (const w of this.worms) {
      ctx.save();
      ctx.translate(w.x, w.y);
      if (typeof w.colors === 'function') w.colors(ctx, w.rot);
      else if (w.colors === 'hair') this.strokeHair(ctx, w.pts);
      else if (w.colors === 'made') drawMaggot(ctx, w.pts, w.widths[0], this.t);
      else if (w.colors === 'snot') drawString(ctx, ...w.pts[0], w.pts[1], 70, 0, this.t);
      else this.paintWorm(ctx, w.pts, w.widths, w.colors);
      ctx.restore();
    }
  }

  private drawRipe(ctx: CanvasRenderingContext2D, p: Pimple, skin: string, pressure: number, markers: boolean, head: Path2D | null): void {
    const s = p.size * this.grown(p);
    if (p.kind === 'vulkan') {
      ctx.save();
      if (head) ctx.clip(head);
      // all of it is out, but when it swells up it gets as big as it was
      drawGiant(ctx, { x: p.x, y: p.y, size: s, progress: p.progress * (1 - p.swell), pressure }, skin, this.calm ? 0 : this.t);
      ctx.restore();
      if (p.swell) drawTight(ctx, p.x, p.y, s, p.swell * 0.7, GOO_COLORS.gruen, this.t);
      return;
    }
    const swell = 1 + pressure * 0.5 + (pressure > 0 ? Math.sin(this.t * 40) * 0.03 * pressure : 0);
    const red = p.kind === 'mitesser' ? 0.18 : p.kind === 'riesig' || p.kind === 'sieb' ? 0.85 : p.kind === 'beule' || p.kind === 'made' ? 0.75 : p.kind === 'zyste' ? 0.6 : 0.55;
    const haloColor = p.kind === 'zyste' ? '#8E2F4A' : p.kind === 'sieb' ? '#A8283C' : '#C8363A';
    // only on the skin: the wall next to her cheek does not get red
    ctx.save();
    if (head) ctx.clip(head);
    const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 2.8 * swell);
    halo.addColorStop(0, rgba(haloColor, red + pressure * 0.25));
    halo.addColorStop(1, rgba(haloColor, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(p.x, p.y, s * 2.8 * swell, 0, Math.PI * 2);
    ctx.fill();

    if (p.kind === 'riesig' || p.kind === 'sieb') {
      // angry veins around the giant ones
      ctx.strokeStyle = rgba('#8E1F2A', 0.45);
      ctx.lineWidth = 0.7;
      ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + p.id;
        const r0 = s * 1.05 * swell;
        const r1 = s * (2 + (i % 2) * 0.5);
        ctx.beginPath();
        ctx.moveTo(p.x + Math.cos(a) * r0, p.y + Math.sin(a) * r0);
        ctx.quadraticCurveTo(
          p.x + Math.cos(a + 0.35) * (r0 + r1) * 0.5,
          p.y + Math.sin(a + 0.35) * (r0 + r1) * 0.5,
          p.x + Math.cos(a + 0.1) * r1,
          p.y + Math.sin(a + 0.1) * r1,
        );
        ctx.stroke();
      }
    }
    ctx.restore();

    if (p.kind === 'mitesser') {
      ctx.fillStyle = rgba(mix(skin, '#ffffff', 0.25), 0.7);
      ctx.beginPath();
      ctx.arc(p.x - 0.4, p.y - 0.4, s * 0.95 * swell, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3B2A1C';
      ctx.beginPath();
      ctx.arc(p.x, p.y, s * 0.55 * swell, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(p.x - s * 0.2, p.y - s * 0.2, s * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const r = s * swell;
      const bump = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
      if (p.kind === 'zyste') {
        // deep under the skin: a hard, purple dome
        bump.addColorStop(0, mix(skin, '#f0b8b8', 0.45));
        bump.addColorStop(0.6, mix(skin, '#9C3B55', 0.6));
        bump.addColorStop(1, rgba(mix(skin, '#6E2338', 0.7), 0.9));
      } else {
        bump.addColorStop(0, mix(skin, '#ffe6da', 0.6));
        bump.addColorStop(0.55, mix(skin, '#e07a6c', isBig(p.kind) ? 0.75 : 0.55));
        bump.addColorStop(1, rgba(mix(skin, '#b8423c', 0.6), 0.9));
      }
      ctx.fillStyle = bump;
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
      // the yellow-white head grows while squeezing (a cyst shows one only after steaming)
      const soft = p.kind !== 'zyste' || this.steam >= STEAM_NEEDED;
      if (p.swell) drawTight(ctx, p.x, p.y, r, p.swell, this.colors(p), this.t);
      if (p.kind === 'sieb') this.drawHeads(ctx, p, pressure);
      else if (p.kind === 'made') this.drawLair(ctx, p, r);
      else if (soft) {
        const base = p.kind === 'riesig' ? 0.45 : p.kind === 'beule' ? 0.3 : p.kind === 'zyste' ? 0.2 : 0.4;
        const head = s * base + s * 0.3 * clamp(p.progress, 0, 1) + s * 0.12 * pressure;
        const pus = p.kind === 'riesig' ? (slimed ? GOO_COLORS.gruen.base : mix(GOO_COLORS.pus.base, '#A3AE3C', 0.3)) : p.kind === 'zyste' ? KERATIN.base : GOO_COLORS.pus.base;
        ctx.fillStyle = p.kind === 'zyste' ? KERATIN.dark : GOO_COLORS.pus.dark;
        ctx.beginPath();
        ctx.arc(p.x + 0.3, p.y + 0.4, head * 1.08, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mix(pus, '#ffffff', 0.25 + pressure * 0.2);
        ctx.beginPath();
        ctx.arc(p.x, p.y, head, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ctx.beginPath();
        ctx.arc(p.x - head * 0.35, p.y - head * 0.4, head * 0.28, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath();
        ctx.ellipse(p.x - r * 0.35, p.y - r * 0.4, r * 0.3, r * 0.18, -0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (markers) this.drawMarker(ctx, p);
  }

  /** A sieve: many small heads, all of them full. */
  private drawHeads(ctx: CanvasRenderingContext2D, p: Pimple, pressure: number): void {
    const c = GOO_COLORS.pus;
    const k = this.grown(p);
    for (const s of p.strands) {
      const r = s.w * (0.62 + pressure * 0.35) * k;
      const [x, y] = [p.x + s.x * k, p.y + s.y * k];
      ctx.fillStyle = rgba('#7A1A28', 0.75);
      ctx.fill(circle(x + r * 0.1, y + r * 0.15, r * 1.45));
      ctx.fillStyle = mix(c.base, '#FFFFFF', 0.2 + pressure * 0.2);
      ctx.fill(circle(x, y, r));
      ctx.fillStyle = rgba(c.dark, 0.7);
      ctx.fill(circle(x + r * 0.1, y + r * 0.1, r * 0.28));
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fill(circle(x - r * 0.35, y - r * 0.4, r * 0.24));
    }
  }

  /** The hole of a maggot. Something moves under the skin, and now and then it has a look. */
  private drawLair(ctx: CanvasRenderingContext2D, p: Pimple, r: number): void {
    const bx = p.x + Math.cos(this.t * 1.7 + p.id) * r * 0.42;
    const by = p.y + r * 0.12 + Math.sin(this.t * 2.3 + p.id) * r * 0.36;
    const bulge = ctx.createRadialGradient(bx - r * 0.12, by - r * 0.16, r * 0.04, bx, by, r * 0.52);
    bulge.addColorStop(0, 'rgba(255,226,206,0.75)');
    bulge.addColorStop(0.55, 'rgba(232,140,120,0.35)');
    bulge.addColorStop(1, 'rgba(120,24,30,0)');
    ctx.fillStyle = bulge;
    ctx.fill(circle(bx, by, r * 0.52));
    // a wet hole
    ctx.fillStyle = rgba('#F3C9A8', 0.75);
    ctx.fill(ellipse(p.x, p.y + r * 0.07, r * 0.47, r * 0.4));
    ctx.fillStyle = '#6A1420';
    ctx.fill(ellipse(p.x, p.y, r * 0.44, r * 0.37));
    ctx.fillStyle = '#24060A';
    ctx.fill(ellipse(p.x, p.y - r * 0.04, r * 0.35, r * 0.27));
    if (p !== this.active) this.drawMaggotOut(ctx, p);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill(ellipse(p.x + r * 0.28, p.y + r * 0.33, r * 0.12, r * 0.05, -0.5));
  }

  private drawMaggotOut(ctx: CanvasRenderingContext2D, p: Pimple): void {
    drawMaggot(ctx, this.maggotPoints(p), p.size * MAGGOT.w * (0.72 + 0.28 * Math.min(1, p.progress * 3)), this.t, this.maggotOut(p));
  }

  /** A beautician's eyeliner circle around every pimple. */
  /** Only the rings, for a back: there they may hang over the edge. The giant needs none. */
  drawMarkers(ctx: CanvasRenderingContext2D): void {
    for (const p of this.pimples) if (!p.popped && p.kind !== 'vulkan') this.drawMarker(ctx, p);
  }

  private drawMarker(ctx: CanvasRenderingContext2D, p: Pimple): void {
    ctx.strokeStyle = 'rgba(42,26,36,0.55)';
    ctx.lineWidth = 1.1;
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.4 + 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  /** Red and sore all around. What is loose is drawn above everything while a finger is there. */
  private drawScab(ctx: CanvasRenderingContext2D, p: Pimple, scab: Scab, skin: string, markers: boolean): void {
    const halo = ctx.createRadialGradient(p.x, p.y, p.size * 0.7, p.x, p.y, p.size * 2.1);
    halo.addColorStop(0, rgba('#C23535', 0.75));
    halo.addColorStop(1, rgba('#C23535', 0));
    ctx.fillStyle = halo;
    ctx.fill(circle(p.x, p.y, p.size * 2.1));
    ctx.save();
    ctx.translate(p.x, p.y);
    scab.drawOn(ctx, skin);
    if (p !== this.active) scab.drawLoose(ctx, GOO_COLORS.pus);
    ctx.restore();
    for (const run of p.runs) this.drawRun(ctx, p, run);
    if (markers) this.drawMarker(ctx, p);
  }

  /** An ingrown hair curls under a small bump; a chin hair just sticks out. */
  private drawHair(ctx: CanvasRenderingContext2D, p: Pimple, skin: string, markers: boolean): void {
    const s = p.size;
    if (p.bump) {
      const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * 2.6);
      halo.addColorStop(0, rgba('#C8363A', 0.45));
      halo.addColorStop(1, rgba('#C8363A', 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s * 2.6, 0, Math.PI * 2);
      ctx.fill();
      const bump = ctx.createRadialGradient(p.x - s * 0.3, p.y - s * 0.35, s * 0.1, p.x, p.y, s * 1.2);
      bump.addColorStop(0, mix(skin, '#ffe6da', 0.5));
      bump.addColorStop(1, rgba(mix(skin, '#c0605a', 0.5), 0.85));
      ctx.fillStyle = bump;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s * 1.2, 0, Math.PI * 2);
      ctx.fill();
      // the hair, curled up under the skin
      if (p.progress < 0.05 && !p.grip) {
        ctx.strokeStyle = rgba(HAIR, 0.55);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const a = (i / 24) * Math.PI * 3.2 + p.id;
          const r = s * (0.25 + (i / 24) * 0.75);
          const x = p.x + Math.cos(a) * r;
          const y = p.y + Math.sin(a) * r * 0.8;
          if (i) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = rgba(mix(skin, '#3a2a22', 0.4), 0.6);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!p.grip && p.progress > 0) this.strokeHair(ctx, this.hairPoints(p, this.hairTip(p)));
    if (markers) this.drawMarker(ctx, p);
  }

  private strokeHair(ctx: CanvasRenderingContext2D, pts: Pt[]): void {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    // a pale rim keeps the hair visible over dark clothes
    ctx.strokeStyle = 'rgba(255,240,230,0.45)';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.strokeStyle = HAIR;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 0.4;
    ctx.stroke();
  }

  private drawPopped(ctx: CanvasRenderingContext2D, p: Pimple, skin: string, head: Path2D | null): void {
    const s = p.size;
    // only on the skin: no drops hang in the air next to the cheek
    ctx.save();
    if (head) ctx.clip(head);
    if (p.redness > 0.01) {
      const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s * (2 + p.redness * 1.5));
      halo.addColorStop(0, rgba('#C23535', 0.35 + p.redness * 0.45));
      halo.addColorStop(1, rgba('#C23535', 0));
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(p.x, p.y, s * (2 + p.redness * 1.5), 0, Math.PI * 2);
      ctx.fill();
    }
    // crater, paler once it is wiped (a nose has its own hole)
    const wet = clamp(Math.max(p.residue, p.blood), 0, 1);
    ctx.fillStyle = mix(skin, '#7a1f22', 0.3 + 0.25 * wet);
    if (p.kind === 'vulkan') drawCrater(ctx, p.x, p.y, s, skin, wet);
    else if (p.scab) {
      ctx.save();
      ctx.translate(p.x, p.y);
      p.scab.drawRaw(ctx, skin, wet);
      ctx.restore();
    }
    else if (p.kind === 'sieb') {
      // now you see all the holes
      for (const q of p.strands) {
        const r = q.w * 0.95;
        const [x, y] = [p.x + q.x, p.y + q.y];
        ctx.fillStyle = rgba(mix(skin, '#FFFFFF', 0.35), 0.7);
        ctx.fill(circle(x, y + r * 0.22, r));
        ctx.fillStyle = mix(skin, '#6E1420', 0.62);
        ctx.fill(circle(x, y, r));
        ctx.fillStyle = mix(skin, '#2C060C', 0.8);
        ctx.fill(ellipse(x, y - r * 0.12, r * 0.68, r * 0.6));
      }
    } else if (p.kind !== 'popel') {
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, s * 0.42, s * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
      if (p.kind === 'made') {
        ctx.fillStyle = mix(skin, '#24060A', 0.75);
        ctx.fill(ellipse(p.x, p.y - s * 0.03, s * 0.3, s * 0.22));
      }
    }
    for (const run of p.runs) this.drawRun(ctx, p, run);
    for (const d of p.dots) {
      const c = d.kind === 'blood' ? GOO_COLORS.blood : this.colors(p);
      ctx.fillStyle = c.dark;
      ctx.fill(circle(p.x + d.x + 0.25, p.y + d.y + 0.35, d.r));
      ctx.fillStyle = c.base;
      ctx.fill(circle(p.x + d.x, p.y + d.y, d.r));
    }
    ctx.restore();
    if (p.blood > 0.02) {
      ctx.globalAlpha = clamp(p.blood, 0, 1);
      this.puddle(ctx, p.x - s * 0.1, p.y + s * 0.42, s * 0.62, GOO_COLORS.blood, p.id + 3);
    }
    if (p.residue > 0.02 && p.strands.length) {
      ctx.globalAlpha = 1;
      this.drawStrands(ctx, p, clamp(p.residue, 0, 1), Math.max(p.blood, 0.2));
    } else if (p.residue > 0.02) {
      ctx.globalAlpha = clamp(p.residue, 0, 1);
      this.puddle(ctx, p.x + s * 0.25, p.y - s * 0.05, s * (p.scab ? 0.6 : 0.95), this.colors(p), p.id);
      // pus and blood mix
      if (p.blood > 0.02) {
        ctx.strokeStyle = rgba(GOO_COLORS.blood.light, 0.7);
        ctx.lineWidth = s * 0.09;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.x - s * 0.35, p.y + s * 0.15);
        ctx.bezierCurveTo(p.x, p.y - s * 0.3, p.x + s * 0.3, p.y + s * 0.5, p.x + s * 0.75, p.y);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  /** A slimy heap with lumps in it. */
  private puddle(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, c: { base: string; light: string; dark: string }, id: number): void {
    const heap = (dx: number, dy: number, k: number) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = i * 2.4 + id * 2.1;
        const d = s * (0.15 + 0.6 * (((i * 37 + id * 13) % 10) / 10));
        const r = s * (0.28 + 0.26 * (((i * 53 + id * 7) % 10) / 10)) * k;
        const cx = x + Math.cos(a) * d + dx;
        const cy = y + Math.sin(a) * d * 0.75 + dy;
        ctx.moveTo(cx + r, cy);
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
      }
      ctx.fill();
    };
    ctx.fillStyle = c.dark;
    heap(s * 0.05, s * 0.12, 1.06);
    ctx.fillStyle = c.base;
    heap(0, 0, 1);
    ctx.fillStyle = rgba(c.dark, 0.55);
    for (let i = 0; i < 4; i++) ctx.fill(ellipse(x + Math.cos(i * 2.2 + id) * s * 0.45, y + Math.sin(i * 2.2 + id) * s * 0.35, s * 0.13, s * 0.08, i));
    ctx.fillStyle = c.light;
    ctx.fill(ellipse(x - s * 0.22, y - s * 0.3, s * 0.32, s * 0.13, -0.4));
    ctx.fill(ellipse(x + s * 0.4, y - s * 0.02, s * 0.14, s * 0.07, -0.4));
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fill(ellipse(x - s * 0.3, y - s * 0.33, s * 0.1, s * 0.05, -0.4));
  }

  /** One stream down the skin, with a fat drop at its end. */
  private drawRun(ctx: CanvasRenderingContext2D, p: Pimple, run: Run): void {
    if (run.len < 1) return;
    const c = run.kind === 'blood' ? GOO_COLORS.blood : this.colors(p);
    const x = p.x + run.x;
    const y = p.y + run.y;
    const n = 8;
    const pts = Array.from({ length: n + 1 }, (_, i): Pt => [x + Math.sin(run.bend + (i / n) * run.len * 0.12) * 1.5 - Math.sin(run.bend) * 1.5, y + (i / n) * run.len]);
    const widths = pts.map((_, i) => run.w * (i < 2 ? 1.1 - i * 0.25 : 0.5 + (i / n) * 0.35));
    const [ex, ey] = pts[n];
    const body = (dx: number, dy: number, color: string, k: number) => {
      ctx.fillStyle = color;
      ctx.save();
      ctx.translate(dx, dy);
      ctx.fill(ribbon(pts, widths.map((w) => w * k)));
      ctx.fill(ellipse(ex, ey - run.w * 0.1, run.w * 0.68 * k, run.w * 0.95 * k));
      ctx.restore();
    };
    ctx.globalAlpha = clamp(run.left, 0, 1);
    body(0.4, 0.5, c.dark, 1.08);
    body(0, 0, c.base, 1);
    ctx.fillStyle = c.light;
    ctx.fill(ellipse(ex - run.w * 0.2, ey - run.w * 0.35, run.w * 0.2, run.w * 0.32));
    ctx.globalAlpha = 1;
  }

  private drawWormOut(ctx: CanvasRenderingContext2D, p: Pimple): void {
    // what is already coming out
    if (p.kind === 'made') return this.drawMaggotOut(ctx, p);
    if (p.strands.length) return this.drawStrands(ctx, p, p.progress, isBig(p.kind) ? 1 : clamp(p.damage * 1.4, 0.2, 1));
    const start = p.kind === 'mitesser' ? 0.12 : 0.2;
    if (p.progress <= start) return;
    const pts = this.wormPoints(p, clamp((p.progress - start) / (1 - start), 0, 1));
    this.paintWorm(ctx, pts, this.wormWidths(p, pts.length), p.kind === 'zyste' ? KERATIN : sebum());
  }

  /** `out`: how much was squeezed out, or how much the tissue has left. */
  private drawStrands(ctx: CanvasRenderingContext2D, p: Pimple, out: number, bloody: number): void {
    const paint = (to: CanvasRenderingContext2D, x: number, y: number) => {
      // the one from the middle hole lies on top
      for (const s of [...p.strands].reverse()) drawStrand(to, x, y, s, p.popped ? out : (out - s.from) / (s.to - s.from), this.colors(p), bloody, p.sag);
    };
    if (!p.popped || p.sag < 1) return paint(ctx, p.x, p.y);
    // now it lies still: one photo of it is enough until somebody wipes
    const look = `${out} ${bloody}`;
    const k = Math.max(1, p.size / STILL_FITS);
    if (p.still?.look !== look) {
      const canvas = p.still?.canvas ?? document.createElement('canvas');
      canvas.width = STILL.w * k * STILL.px;
      canvas.height = STILL.h * k * STILL.px;
      const g = canvas.getContext('2d')!;
      g.scale(STILL.px, STILL.px);
      paint(g, -STILL.x * k, -STILL.y * k);
      p.still = { canvas, look };
    }
    ctx.drawImage(p.still.canvas, p.x + STILL.x * k, p.y + STILL.y * k, STILL.w * k, STILL.h * k);
  }

  private paintWorm(ctx: CanvasRenderingContext2D, pts: Pt[], widths: number[], c: WormColors): void {
    if (pts.length < 2) return;
    ctx.fillStyle = c.dark;
    ctx.save();
    ctx.translate(0.5, 0.8);
    ctx.fill(ribbon(pts, widths.map((w) => w + 0.6)));
    ctx.restore();
    ctx.fillStyle = c.base;
    ctx.fill(ribbon(pts, widths));
    ctx.strokeStyle = rgba(c.light, 0.9);
    ctx.lineWidth = Math.max(0.6, widths[0] * 0.22);
    ctx.lineCap = 'round';
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x - 0.5, y - 0.6) : ctx.moveTo(x - 0.5, y - 0.6)));
    ctx.stroke();
    // fine rings, like dough out of a press
    ctx.strokeStyle = rgba(c.dark, 0.55);
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    for (let i = 1; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i - 1];
      const [bx, by] = pts[i + 1];
      const k = (widths[i] * 0.42) / (Math.hypot(bx - ax, by - ay) || 1);
      ctx.moveTo(pts[i][0] - (by - ay) * k, pts[i][1] + (bx - ax) * k);
      ctx.lineTo(pts[i][0] + (by - ay) * k, pts[i][1] - (bx - ax) * k);
    }
    ctx.stroke();
    // the dark tip of a blackhead
    if (c.tip) {
      const [tx, ty] = pts[pts.length - 1];
      ctx.fillStyle = c.tip;
      ctx.beginPath();
      ctx.arc(tx, ty, widths[widths.length - 1] * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private drawFingers(ctx: CanvasRenderingContext2D, p: Pimple, pressure: number): void {
    if (pressure < 0.02 && !this.holding) return;
    // the giant is wider than all of them together
    const giant = p.kind === 'vulkan';
    // what swells up pushes them apart
    const gap = (giant ? p.size * 1.42 + 8 - pressure * p.size * 0.42 : p.size * 2.6 + 9 - pressure * (p.size * 1.3 + 3)) + p.size * (this.grown(p) - 1);
    const thick = giant ? 1.45 : 1;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(p.x + side * gap, p.y + 1);
      ctx.rotate(side * 0.25);
      ctx.scale(side * thick, thick);
      fingertip(ctx, 30);
      ctx.restore();
    }
    // skin folds between the fingers
    if (pressure > 0.2 && !giant) {
      ctx.strokeStyle = rgba(darken('#c0605a', 0.1), 0.35 + pressure * 0.3);
      ctx.lineWidth = 0.9;
      for (const side of [-1, 1]) {
        for (const k of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(p.x + side * (gap - 2), p.y + k * 4);
          ctx.quadraticCurveTo(p.x + side * gap * 0.6, p.y + k * (5 + pressure * 3), p.x + side * p.size * 1.1, p.y + k * p.size * 0.8);
          ctx.stroke();
        }
      }
    }
  }
}

/** Your fingertip, coming in from the right. The tip is at 0, 0. */
function fingertip(ctx: CanvasRenderingContext2D, len: number): void {
  ctx.shadowColor = 'rgba(40,10,10,0.35)';
  ctx.shadowBlur = px(4);
  ctx.fillStyle = '#E7B496';
  ctx.beginPath();
  ctx.moveTo(len, -9);
  ctx.bezierCurveTo(10, -10, 0, -8, 0, 0);
  ctx.bezierCurveTo(0, 8, 10, 10, len, 9);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  // nail with cherry polish
  ctx.fillStyle = '#B3123B';
  ctx.beginPath();
  ctx.moveTo(18, -6.5);
  ctx.bezierCurveTo(8, -6.5, 3, -4, 3, 0);
  ctx.bezierCurveTo(3, 4, 8, 6.5, 18, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(9, -3, 4, 1.2, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Thumb and finger hold something at `tip`, coming in from the lower right. */
function drawPinch(ctx: CanvasRenderingContext2D, [x, y]: Pt): void {
  for (const [turn, dx, dy] of [[1.15, -2.2, 3.4], [0.3, 1.6, -3]]) {
    ctx.save();
    ctx.translate(x + dx, y + dy);
    ctx.rotate(turn);
    ctx.scale(0.72, 0.72);
    fingertip(ctx, 60);
    ctx.restore();
  }
}

/** A scar from an earlier visit: a small dent, a bit darker than the skin. */
function drawScar(ctx: CanvasRenderingContext2D, s: Scar, skin: string): void {
  const r = s.size;
  const g = ctx.createRadialGradient(s.x + r * 0.15, s.y + r * 0.2, r * 0.1, s.x, s.y, r);
  g.addColorStop(0, rgba(mix(skin, '#6E3530', 0.22 + s.depth * 0.1), 0.85));
  g.addColorStop(0.7, rgba(mix(skin, '#9A5550', 0.15 + s.depth * 0.06), 0.6));
  g.addColorStop(1, rgba(mix(skin, '#9A5550', 0.1), 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, r, r * 0.8, 0.4, 0, Math.PI * 2);
  ctx.fill();
  // light catches the upper rim of the dent
  ctx.strokeStyle = rgba(mix(skin, '#ffffff', 0.35), 0.5);
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.ellipse(s.x, s.y, r * 0.75, r * 0.6, 0.4, Math.PI * 1.05, Math.PI * 1.9);
  ctx.stroke();
}

/** Steel tweezers holding the hair at `tip`, coming in from the lower right. */
export function drawTweezers(ctx: CanvasRenderingContext2D, tip: Pt): void {
  const [x, y] = tip;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(0.75);
  ctx.shadowColor = 'rgba(20,10,10,0.35)';
  ctx.shadowBlur = px(4);
  for (const side of [-1, 1]) {
    const g = ctx.createLinearGradient(0, -3, 0, 3);
    g.addColorStop(0, '#F2F3F6');
    g.addColorStop(0.5, '#A9AEB8');
    g.addColorStop(1, '#6F7580');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, side * 0.6);
    ctx.lineTo(44, side * 5.5);
    ctx.lineTo(44, side * 9.5);
    ctx.lineTo(1, side * 1.8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.shadowColor = 'transparent';
  ctx.restore();
}
