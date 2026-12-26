// A jellyfish sits on her head like a hat and hugs her face. First its arms come off, sucker by sucker, then the whole of it.
// Where the arms were are red welts. Vinegar puts them out.

import { plate, type Box } from '../closeup';
import { CX, px, type FaceGeo } from '../face';
import { blob } from '../foot-art';
import { circle, clamp, ellipse, lerp, smoothClosed, smoothOpen, type Pt } from '../geom';
import type { Goo } from '../goo';
import { HeldUp } from '../leftovers';
import { makeRng, range } from '../../game/rng';
import { underHair } from '../../game/spots';
import type { Cover, CoverEvent, CoverTool } from './cover';
import { Vinegar, stain } from './fizz';

type Ctx = CanvasRenderingContext2D;

/** Where the arms begin at the bell, from the middle of the face, and how far down they reach. */
const ARMS: readonly [number, number][] = [[-86, 392], [-58, 330], [-30, 372], [2, 410], [32, 346], [60, 388], [88, 322]];
/** from one sucker to the next */
const STEP = 15;
const THICK = 13;
/** So far a sucker lets itself be pulled, in units. */
const HOLDS = 24;
/** Seconds one sucker needs to let go. */
const PLOP = 0.075;
/** Pulled further than this from the last sucker, the arm tears. */
const TEARS = 92;
/** So near a finger has to be. */
const NEAR = 17;
/** So far you must pull the bell until all its threads are torn. */
const BELL_HOLDS = 118;
const THREADS = 9;
const FADE_SECONDS = 0.9;
/** pulling counts more than the vinegar */
const PULLED = 0.7;
/** The bell counts like this many arms. */
const BELL = 2;

interface Arm {
  /** the suckers from the bell down to the tip */
  readonly dots: Pt[];
  /** so many of them still hold */
  stuck: number;
}

const PINK = { light: '#FFE3F6', base: '#EE9FDA', dark: '#A64FB4', deep: '#6E2F8E' };

/** Only where you see skin: not beside the face, not in the hair, not on the eyes. */
function onSkin(geo: FaceGeo): (p: Pt) => boolean {
  const probe = document.createElement('canvas').getContext('2d')!;
  return ([x, y]) => probe.isPointInPath(geo.head, x, y) && !underHair(geo.look, x, y - 4) && geo.eyes.every((e) => !probe.isPointInPath(e.opening, x, y));
}

/** An arm with its frill and its suckers, along a line. thick: at the bell */
function drawArm(ctx: Ctx, line: Pt[], thick: number, t: number, alpha = 1): void {
  if (line.length < 2) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const path = smoothOpen(line);
  ctx.save();
  ctx.shadowColor = 'rgba(70,10,60,0.45)';
  ctx.shadowBlur = px(4);
  ctx.shadowOffsetY = px(3);
  ctx.strokeStyle = 'rgba(166,79,180,0.6)';
  ctx.lineWidth = thick;
  ctx.stroke(path);
  ctx.restore();
  // the frill
  ctx.strokeStyle = 'rgba(255,205,240,0.5)';
  ctx.lineWidth = thick * 0.34;
  ctx.stroke(smoothOpen(line.map(([x, y], i): Pt => [x + (i % 2 ? 1 : -1) * thick * 0.55 + Math.sin(t * 2 + i) * 0.5, y])));
  ctx.strokeStyle = 'rgba(238,159,218,0.85)';
  ctx.lineWidth = thick * 0.56;
  ctx.stroke(path);
  ctx.strokeStyle = 'rgba(255,240,252,0.75)';
  ctx.lineWidth = thick * 0.16;
  ctx.save();
  ctx.translate(-thick * 0.14, -thick * 0.1);
  ctx.stroke(path);
  ctx.restore();
  line.forEach(([x, y], i) => {
    const r = thick * (0.3 - 0.1 * (i / line.length));
    ctx.fillStyle = 'rgba(110,47,142,0.75)';
    ctx.fill(circle(x, y, r));
    ctx.fillStyle = 'rgba(255,214,242,0.95)';
    ctx.fill(circle(x - r * 0.12, y - r * 0.16, r * 0.62));
    ctx.fillStyle = 'rgba(166,79,180,0.9)';
    ctx.fill(circle(x, y, r * 0.24));
  });
  ctx.restore();
}

/** The bell, 200 units wide around (0, 0), its rim at y = 0. beat: how far it is pulled together, -1 .. 1 */
function drawBell(ctx: Ctx, beat: number): void {
  const w = 104 * (1 - beat * 0.03);
  const top = -92 * (1 + beat * 0.05);
  const rim = Array.from({ length: 17 }, (_, i): Pt => {
    const k = i / 8 - 1;
    return [-k * w * 0.98, 15 * (1 - k * k) + (i % 2 ? 6 : -3)];
  });
  const shape = smoothClosed([[-w, -14], [-w * 0.9, -52], [-w * 0.55, top * 0.88], [0, top], [w * 0.55, top * 0.88], [w * 0.9, -52], [w, -14], ...rim]);
  ctx.save();
  ctx.shadowColor = 'rgba(70,10,60,0.45)';
  ctx.shadowBlur = px(12);
  ctx.shadowOffsetY = px(7);
  const g = ctx.createRadialGradient(-w * 0.25, top * 0.62, 6, 0, top * 0.35, w * 1.12);
  g.addColorStop(0, 'rgba(255,236,250,0.72)');
  g.addColorStop(0.45, 'rgba(240,168,222,0.74)');
  g.addColorStop(0.85, 'rgba(178,92,190,0.84)');
  g.addColorStop(1, 'rgba(126,58,156,0.92)');
  ctx.fillStyle = g;
  ctx.fill(shape);
  ctx.restore();
  ctx.save();
  ctx.clip(shape);
  // you can see right into it: four horseshoes, and the channels to the rim
  ctx.strokeStyle = 'rgba(255,226,246,0.34)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 15; i++) {
    const k = i / 7 - 1;
    ctx.stroke(smoothOpen([[k * w * 0.3, top * 0.5], [k * w * 0.72, top * 0.3], [k * w * 0.98, 16]]));
  }
  for (const [x, y, turn] of [[-23, -62, 0.7], [23, -62, 2.44], [-25, -27, -0.7], [25, -27, 3.84]] as const) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    for (const [color, width] of [['rgba(110,47,142,0.6)', 11], ['rgba(255,150,206,0.9)', 7.5], ['rgba(255,226,246,0.7)', 2]] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 11, 0, 0.62, Math.PI * 2 - 0.62);
      ctx.stroke();
    }
    ctx.restore();
  }
  blob(ctx, 0, 14, w, 24, PINK.deep, 0.55);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,220,246,0.8)';
  ctx.lineWidth = 1.6;
  ctx.stroke(shape);
  // wet
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fill(ellipse(-w * 0.44, top * 0.66, 19, 7.5, -0.6));
  ctx.fill(ellipse(-w * 0.7, top * 0.36, 4, 7, 0.4));
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fill(ellipse(w * 0.6, top * 0.55, 6, 14, -0.7));
  ctx.fillStyle = 'rgba(255,214,242,0.7)';
  for (let i = 1; i < 16; i += 2) ctx.fill(circle(rim[i][0], rim[i][1] - 3, 2.1));
}

/** In a jar. It pulls itself together and lets go again. */
class JellyJar extends HeldUp {
  protected paint(ctx: Ctx): void {
    const { t, calm } = this;
    const beat = calm ? 0 : Math.sin(t * 4);
    const glass = new Path2D();
    glass.roundRect(-27, -30, 54, 66, 9);
    ctx.fillStyle = 'rgba(190,232,236,0.62)';
    ctx.fill(glass);
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.clip(glass);
    ctx.fillStyle = 'rgba(96,178,196,0.6)';
    ctx.fillRect(-27, -20, 54, 60);
    ctx.fillStyle = 'rgba(226,248,250,0.8)';
    ctx.fill(ellipse(0, -20, 27, 2.6));
    for (let i = 0; i < 9; i++) {
      const y = 30 - ((t * 9 * (calm ? 0 : 1) + i * 11) % 50);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.fill(circle(-20 + ((i * 17) % 40), y, 0.6 + (i % 3) * 0.4));
    }
    ctx.translate(0, 2 - beat * 1.6);
    ctx.scale(0.2, 0.2);
    ARMS.forEach(([x], i) => drawArm(ctx, Array.from({ length: 8 }, (_, j): Pt => [x * (0.8 - beat * 0.04) + Math.sin(j * 0.9 + i + t * 3) * (4 + j * 1.4), 4 + j * 15]), 13, t));
    drawBell(ctx, beat);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 1.1;
    ctx.stroke(glass);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill(ellipse(-21, 4, 1.7, 22));
    // the lid has holes, so that it can breathe
    ctx.fillStyle = '#8E969E';
    ctx.beginPath();
    ctx.roundRect(-28, -39, 56, 10, 3);
    ctx.fill();
    ctx.fillStyle = '#DDE3E8';
    ctx.beginPath();
    ctx.roundRect(-28, -40, 56, 8, 3);
    ctx.fill();
    ctx.fillStyle = '#59626B';
    for (let i = -2; i <= 2; i++) ctx.fill(ellipse(i * 9, -37.6, 1.5, 0.8));
  }
}

export class Jelly implements Cover {
  readonly steps = ['finger', 'essig'] as const satisfies readonly CoverTool[];
  readonly focus = { x: CX, y: 232, z: 1.12 };
  shown: JellyJar | null = null;
  private arms: Arm[];
  private bell = true;
  private vinegar: Vinegar;
  private held: { arm: Arm; at: Pt } | null = null;
  /** the finger that pulls at the bell: from there to here */
  private tug: { from: Pt; to: Pt; torn: number } | null = null;
  /** seconds until the next sucker can let go */
  private wait = 0;
  private falling: { line: Pt[]; t: number }[] = [];
  private seat: Pt;
  /** an arm that still sticks completely never changes: one picture is enough */
  private pictures = new Map<Arm, { image: HTMLCanvasElement; box: Box }>();
  private clock = 0;
  private fade = 0;

  constructor(
    geo: FaceGeo,
    private goo: Goo | null,
    private calm: boolean,
  ) {
    const r = makeRng(geo.look.seed ^ 0x7e11);
    const seat: Pt = [CX, geo.T + 56];
    this.seat = seat;
    this.arms = ARMS.map(([x, end]): Arm => {
      const wave = range(r, 0, 6);
      const start = seat[1] + 12 - (x / 100) ** 2 * 16;
      const n = Math.round((end + range(r, -12, 12) - start) / STEP);
      const lean = range(r, -0.1, 0.1);
      const dots = Array.from({ length: n + 1 }, (_, i): Pt => {
        // they get narrower with the face
        const y = start + i * STEP;
        const squeeze = 1 - clamp((y - 300) / 420, 0, 0.3);
        return [CX + (x + lean * i * STEP) * squeeze + Math.sin(i * 0.8 + wave) * (3 + i * 0.5), y];
      });
      return { dots, stuck: dots.length };
    });
    this.vinegar = new Vinegar(this.arms.flatMap((a) => a.dots.slice(1).filter(onSkin(geo)).map(([x, y]) => stain(x, y, 4.6))), calm);
  }

  // ------------------------------------------------------------ for the game

  get step(): 'finger' | 'essig' | null {
    return this.bell || this.shown ? 'finger' : this.fade < 1 ? 'essig' : null;
  }

  get left(): number {
    return this.arms.length;
  }

  get treated(): number {
    return this.bell ? 0 : this.vinegar.share;
  }

  get state(): number {
    const off = ARMS.length - this.arms.reduce((sum, a) => sum + a.stuck / a.dots.length, 0) + (this.bell ? 0 : BELL);
    return PULLED * (off / (ARMS.length + BELL)) + (1 - PULLED) * this.treated;
  }

  /** It never keeps still. */
  get busy(): boolean {
    return (this.bell && !this.calm) || this.held !== null || this.tug !== null || this.falling.length > 0 || this.shown !== null || this.vinegar.busy || (!this.bell && this.vinegar.done && this.fade < 1);
  }

  down(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'essig') return this.vinegar.spray(x, y) ? 'work' : null;
    // the loose end is what everybody grabs
    const far = (a: Arm): number => Math.min(...this.lineOf(a).map((p) => Math.hypot(p[0] - x, p[1] - y)));
    const arm = this.arms.filter((a) => far(a) < NEAR).sort((a, b) => far(a) - far(b))[0];
    if (arm) {
      this.held = { arm, at: [x, y] };
      this.wait = PLOP * 2;
      return 'grab';
    }
    if (this.arms.length || !this.onBell(x, y)) return null;
    this.tug = { from: [x, y], to: [x, y], torn: 0 };
    return 'grab';
  }

  private onBell(x: number, y: number): boolean {
    return this.bell && Math.abs(x - this.seat[0]) < 116 && y > this.seat[1] - 104 && y < this.seat[1] + 34;
  }

  move(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'essig') return this.vinegar.spray(x, y) ? 'work' : null;
    if (this.tug) return this.pullBell(x, y);
    if (!this.held) return null;
    this.held.at = [x, y];
    const { arm } = this.held;
    const last = arm.dots[arm.stuck - 1];
    // much too fast: the rest of it stays on her
    return arm.stuck < arm.dots.length && Math.hypot(x - last[0], y - last[1]) > TEARS + STEP * 3 ? this.tear() : null;
  }

  private pullBell(x: number, y: number): CoverEvent | null {
    const { tug } = this;
    if (!tug) return null;
    tug.to = [x, y];
    const torn = Math.floor((Math.hypot(x - tug.from[0], y - tug.from[1]) / BELL_HOLDS) * THREADS);
    if (torn >= THREADS) {
      this.tug = null;
      this.bell = false;
      this.shown = new JellyJar(this.calm);
      this.goo?.spurt(CX, this.seat[1], 'wasser', 14, 0.5, 0.7);
      return 'out';
    }
    if (torn <= tug.torn) return null;
    tug.torn = torn;
    return 'slip';
  }

  up(): void {
    // what is loose lies down again, but it does not stick any more
    this.held = null;
    this.tug = null;
  }

  update(dt: number): CoverEvent[] {
    const events: CoverEvent[] = [];
    this.clock += dt;
    this.falling = this.falling.map((f) => ({ ...f, t: f.t + dt / 0.9 })).filter((f) => f.t < 1);
    this.wait -= dt;
    if (this.held && this.wait <= 0) {
      const event = this.plop();
      if (event) events.push(event);
    }
    if (this.shown) {
      this.shown.update(dt);
      if (this.shown.done) {
        this.shown = null;
        events.push('next');
      }
    }
    if (this.vinegar.update(dt)) events.push('work');
    if (!this.bell && !this.shown && this.vinegar.done && this.fade < 1) {
      this.fade = Math.min(1, this.fade + dt / FADE_SECONDS);
      if (this.fade >= 1) events.push('done');
    }
    return events;
  }

  /** The lowest sucker lets go when you pull hard enough. */
  private plop(): CoverEvent | null {
    const { arm, at } = this.held!;
    const low = arm.dots[arm.stuck - 1];
    if (Math.hypot(at[0] - low[0], at[1] - low[1]) < HOLDS) return null;
    this.wait = PLOP;
    arm.stuck--;
    if (arm.stuck > 1) return 'slip';
    this.falling.push({ line: this.lineOf(arm), t: 0 });
    this.arms = this.arms.filter((a) => a !== arm);
    this.held = null;
    return 'out';
  }

  private tear(): CoverEvent {
    const { arm } = this.held!;
    this.falling.push({ line: this.lineOf(arm).slice(arm.stuck), t: 0 });
    const short: Arm = { ...arm, dots: arm.dots.slice(0, arm.stuck) };
    this.arms = this.arms.map((a) => (a === arm ? short : a));
    this.held = null;
    return 'rip';
  }

  // ------------------------------------------------------------ pictures

  /** The arm as it lies now: what sticks, and what hangs from your finger. */
  private lineOf(a: Arm): Pt[] {
    const still = a.dots.slice(0, a.stuck);
    const free = a.dots.length - a.stuck;
    if (!free) return still;
    const low = still[still.length - 1];
    const at = this.held?.arm === a ? this.held.at : null;
    if (!at) return [...still, ...Array.from({ length: free }, (_, i): Pt => [low[0] + Math.sin(i * 1.1 + this.clock * 2) * 5, low[1] + (i + 1) * STEP * 0.62])];
    // stretched up to the finger, the tip hangs down from it
    const tight = Math.max(1, Math.min(free, Math.round(free * 0.62)));
    return [
      ...still,
      ...Array.from({ length: tight }, (_, i): Pt => {
        const k = (i + 1) / tight;
        return [lerp(low[0], at[0], k), lerp(low[1], at[1], k) + Math.sin(k * Math.PI) * 5];
      }),
      ...Array.from({ length: free - tight }, (_, i): Pt => [at[0] + Math.sin(i * 1.3 + this.clock * 9) * 5, at[1] + (i + 1) * STEP * 0.8]),
    ];
  }

  drawSkin(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fade;
    for (const { x, y, gone } of this.vinegar.stains) blob(ctx, x, y, 12, 11, '#D0121C', 0.8 * (1 - gone));
    if (this.treated < 1) blob(ctx, CX, this.seat[1] + 8, 88, 34, '#D0121C', 0.55 * (1 - this.treated));
    ctx.restore();
  }

  draw(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fade;
    for (const { x, y, r, gone } of this.vinegar.stains) {
      if (gone >= 1) continue;
      // raised, with a white blister on top
      ctx.globalAlpha = (1 - this.fade) * (1 - gone ** 2);
      ctx.fillStyle = '#D5302F';
      ctx.fill(ellipse(x, y, r * 0.86, r * 1.24));
      ctx.fillStyle = 'rgba(255,214,206,0.9)';
      ctx.fill(ellipse(x - 0.6, y - 1.2, r * 0.42, r * 0.5));
    }
    ctx.globalAlpha = 1 - this.fade;
    this.vinegar.draw(ctx);
    ctx.restore();
  }

  drawOver(ctx: Ctx): void {
    // the arm in your hand is in front of the others
    const held = this.held?.arm;
    for (const a of [...this.arms.filter((o) => o !== held), ...(held ? [held] : [])]) {
      if (a.stuck < a.dots.length) drawArm(ctx, this.lineOf(a), THICK, this.calm ? 0 : this.clock);
      else {
        const { image, box } = this.pictureOf(a);
        ctx.drawImage(image, box.x, box.y, box.w, box.h);
      }
    }
    for (const { line, t } of this.falling) {
      ctx.save();
      if (!this.calm) ctx.translate(Math.sin(t * 7) * 10, 340 * t * t);
      drawArm(ctx, line, THICK, t * 20, 1 - t ** 3);
      ctx.restore();
    }
    if (!this.bell) return;
    const { seat, tug } = this;
    const [dx, dy] = tug ? [tug.to[0] - tug.from[0], tug.to[1] - tug.from[1]] : [0, 0];
    if (tug) this.threads(ctx, dx, dy, tug.torn);
    ctx.save();
    ctx.translate(seat[0] + dx * 0.72, seat[1] + dy * 0.72);
    // it gets longer in the direction you pull
    const a = Math.atan2(dy, dx);
    const long = Math.hypot(dx, dy) / 520;
    ctx.rotate(a);
    ctx.scale(1 + long, 1 - long * 0.7);
    ctx.rotate(-a);
    drawBell(ctx, this.calm ? 0 : Math.sin(this.clock * 2.1));
    ctx.restore();
  }

  private pictureOf(a: Arm): { image: HTMLCanvasElement; box: Box } {
    const old = this.pictures.get(a);
    if (old) return old;
    const [xs, ys] = [a.dots.map((p) => p[0]), a.dots.map((p) => p[1])];
    const [x, y] = [Math.min(...xs) - THICK, Math.min(...ys) - THICK];
    const box: Box = { x, y, w: Math.max(...xs) + THICK - x, h: Math.max(...ys) + THICK * 1.5 - y };
    const ctx = plate(box, 3);
    drawArm(ctx, a.dots, THICK, 0);
    const made = { image: ctx.canvas, box };
    this.pictures.set(a, made);
    return made;
  }

  /** Slime between her and the bell. */
  private threads(ctx: Ctx, dx: number, dy: number, torn: number): void {
    ctx.lineCap = 'round';
    for (let i = torn; i < THREADS; i++) {
      const k = ((i * 5) % THREADS) / (THREADS - 1) - 0.5;
      const from: Pt = [CX + k * 160, this.seat[1] + 6 - Math.abs(k) * 34];
      const to: Pt = [from[0] + dx * 0.72, from[1] + dy * 0.72 - 6];
      const line = smoothOpen([from, [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 + 7], to]);
      ctx.strokeStyle = 'rgba(166,79,180,0.45)';
      ctx.lineWidth = 5.5 - Math.hypot(dx, dy) / 34;
      ctx.stroke(line);
      ctx.strokeStyle = 'rgba(255,226,246,0.85)';
      ctx.lineWidth = 1.5;
      ctx.stroke(line);
    }
  }
}
