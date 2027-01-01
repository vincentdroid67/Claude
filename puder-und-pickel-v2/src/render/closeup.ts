// What the foot and the back have in common: they fill the whole mirror, and the camera goes from one place to the next.

import { clamp, lerp, type Pt } from './geom';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where the camera looks, and how many css pixels one unit has. */
export interface Eye {
  x: number;
  y: number;
  s: number;
}

/** The note at the top of the mirror and the hint at the bottom, in css pixels: nothing dirty may be behind them. */
const [NOTE, HINT] = [80, 46];

export const ease = (t: number): number => t * t * (3 - 2 * t);

/** Above and below, in a mirror this high. In a very low one the picture needs the room more than the notes do. */
const notes = (h: number): [number, number] => [Math.min(NOTE, h * 0.32), Math.min(HINT, h * 0.18)];

/** The camera for one place: its frame fills the free part of the mirror. `wide`: the notes may cover something. */
export function aim(f: Box, w: number, h: number, wide = false): Eye {
  const [note, hint] = wide ? [8, 8] : notes(h);
  const s = Math.min(w / f.w, (h - note - hint) / f.h);
  return { x: f.x + f.w / 2, y: f.y + f.h / 2 - (note - hint) / 2 / s, s };
}

/** All of `frame` is seen, but only `work` has to be free of notes. */
export function aimAt(frame: Box, work: Box, w: number, h: number): Eye {
  const [note, hint] = notes(h);
  const s = Math.min(w / frame.w, h / frame.h, (h - note - hint) / work.h);
  return { x: frame.x + frame.w / 2, y: clamp(frame.y + frame.h / 2, work.y + work.h - (h / 2 - hint) / s, work.y + (h / 2 - note) / s), s };
}

/** On the way from one camera to the other. */
export const between = (a: Eye, b: Eye, k: number): Eye => ({ x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s: Math.exp(lerp(Math.log(a.s), Math.log(b.s), k)) });

/** A canvas for one part of the picture, in its units. */
export function plate({ x, y, w, h }: Box, q: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = Math.round(w * q);
  c.height = Math.round(h * q);
  const ctx = c.getContext('2d')!;
  ctx.setTransform(q, 0, 0, q, -x * q, -y * q);
  return ctx;
}

/** What moves by itself all the time, like a smell or a heartbeat, needs fewer pictures than a finger. That saves battery. */
export class Beat {
  /** time for a new picture, until it is painted */
  due = false;
  private since = 0;

  update(dt: number, moves: boolean): void {
    this.since += dt;
    this.due = moves && this.since > 1 / 18;
    if (this.due) this.since = 0;
  }
}

export interface Spark {
  x: number;
  y: number;
  /** when it begins, on the clock of whoever has it */
  at: number;
  size: number;
}

/** So long one of them shines, in seconds. */
const SPARK = 0.7;

export const shining = (sparks: readonly Spark[], clock: number): Spark[] => sparks.filter((s) => clock < s.at + SPARK);

export function drawSparks(ctx: CanvasRenderingContext2D, sparks: readonly Spark[], clock: number): void {
  for (const s of sparks) {
    const t = (clock - s.at) / SPARK;
    if (t < 0 || t > 1) continue;
    const r = s.size * Math.sin(t * Math.PI);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const d = i % 2 ? r * 0.2 : r;
      ctx.lineTo(s.x + Math.cos(a) * d, s.y + Math.sin(a) * d);
    }
    ctx.fill();
  }
}

/** Points inside a shape, on a grid. */
export function inside(shape: Path2D, box: Box, step: number): Pt[] {
  const out: Pt[] = [];
  const probe = document.createElement('canvas').getContext('2d')!;
  for (let y = box.y + step / 2; y < box.y + box.h; y += step) for (let x = box.x + step / 2; x < box.x + box.w; x += step) if (probe.isPointInPath(shape, x, y)) out.push([x, y]);
  return out;
}
