// Somebody has slept far too long: old cloth is wound around her whole head. You pull it off, back and forth.
// Below it lies the dust of three hundred years. A soft brush takes it away.

import { plate, type Box } from '../closeup';
import { CX, px, type FaceGeo } from '../face';
import { blob } from '../foot-art';
import { circle, clamp, lerp, polygonPath, smoothClosed, smoothOpen, type Pt } from '../geom';
import type { Goo } from '../goo';
import { HeldUp } from '../leftovers';
import { darken, lighten, rgba } from '../../game/color';
import { makeRng, pick, range, type Rng } from '../../game/rng';
import { underHair } from '../../game/spots';
import { drawBeetle } from './beetle';
import type { CoverEvent, CoverTool } from './cover';
import { TwoSteps } from './steps';

type Ctx = CanvasRenderingContext2D;

const LINEN = ['#E2D2AC', '#D9C79C', '#E8DAB8', '#D2BF92'];
const BACK = '#BFA978';
/** how wide the cloth is, and how far it is from one round to the next */
const WIDE = 58;
const NEXT = 47;
/** Pulled so far to one side, in units, and one round is off. */
const REACH = 196;
/** Up to here it can still go the other way. */
const UNSETTLED = 0.1;
/** Faster than this (units per second) and the old cloth gets tight. After a moment it tears. */
const FAST = 900;
/** So quickly it gets tight at double speed, and so quickly it is loose again. */
const TIGHTENS = 10;
const LOOSENS = 4;
/** how wide the brush is */
const BRUSH = 23;
/** Brushed so much, the rest of the dust falls off by itself. */
const ENOUGH = 0.9;
/** the unwinding counts more than the brush */
const UNWOUND = 0.65;
const FACE: Box = { x: 0, y: 0, w: 400, h: 560 };
/** room for a loose end, measured from where you held it */
const LOOSE: Box = { x: -64, y: -24, w: 128, h: 240 };
const Q = 2;
const GRID = 13;

/** One round of cloth. */
interface Round {
  /** its middle line: height, how much one side is higher, how much it bends */
  readonly y: number;
  readonly tilt: number;
  readonly bow: number;
  readonly color: string;
  readonly image: HTMLCanvasElement;
  readonly box: Box;
  /** the side where it begins, and how much of it is off */
  from: -1 | 1;
  gone: number;
}

interface Beetle {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
  /** it sits below this round */
  readonly under: number;
  /** below 0: nobody has seen it yet */
  t: number;
}

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  t: number;
}

/** The wrapped head: an egg, a little bigger than hers. */
const egg = ({ T, hwT, hwC, hwJ, chinY }: FaceGeo): Pt[] => {
  const right: Pt[] = [[hwT * 0.62, T - 6], [hwT + 9, T + 50], [hwC + 12, 236], [hwC + 6, 296], [hwJ + 2, 350], [hwJ * 0.52, chinY + 1]];
  return [[CX, T - 16], ...right.map(([x, y]): Pt => [CX + x, y]), [CX, chinY + 9], ...right.reverse().map(([x, y]): Pt => [CX - x, y])];
};

/** The height of a round at u: -1 is her left edge, 1 the right one. */
const heightAt = (r: Pick<Round, 'y' | 'tilt' | 'bow'>, u: number): number => r.y + r.tilt * u + r.bow * (1 - u * u);

/** Cloth is woven: threads across and along. */
function weave(ctx: Ctx, r: Pick<Round, 'y' | 'tilt' | 'bow' | 'color'>, half: number): void {
  const dark = darken(r.color, 0.45);
  const across = new Path2D();
  for (let u = -1.1; u <= 1.1; u += 0.02) {
    const [x, y] = [CX + u * half, heightAt(r, u)];
    across.moveTo(x, y - WIDE / 2);
    across.lineTo(x + 0.8, y + WIDE / 2);
  }
  ctx.strokeStyle = rgba(dark, 0.17);
  ctx.lineWidth = 0.8;
  ctx.stroke(across);
  for (let v = -WIDE / 2 + 1.6; v < WIDE / 2; v += 2.4) {
    const line = Array.from({ length: 12 }, (_, i): Pt => [CX + (-1.1 + i * 0.2) * half, heightAt(r, -1.1 + i * 0.2) + v]);
    const edge = Math.min(WIDE / 2 - v, WIDE / 2 + v) < 6;
    ctx.strokeStyle = rgba(dark, edge ? 0.34 : 0.2);
    ctx.lineWidth = edge ? 1 : 0.7;
    ctx.stroke(smoothOpen(line));
  }
}

/** What has dripped on it since the last pharaoh. */
function stains(ctx: Ctx, at: (u: number) => Pt, r: Rng): void {
  for (let i = 0; i < 3; i++) {
    const [x, y] = at(range(r, -0.9, 0.9));
    const [color, strength] = pick(r, [['#8A6530', 0.5], ['#6E7A34', 0.42], ['#6B1C16', 0.55], ['#8A6530', 0.4]] as [string, number][]);
    const size = range(r, 7, 17);
    blob(ctx, x, y + range(r, -14, 14), size * 1.3, size, color, strength);
    ctx.fillStyle = rgba(color, 0.3);
    for (let k = 0; k < 4; k++) ctx.fill(circle(x + range(r, -1.4, 1.4) * size, y + range(r, -1.4, 1.4) * size, range(r, 0.6, 1.8)));
  }
}

/** Her face shows through: the nose lifts the cloth, over the eyes and the mouth it sinks in. */
function relief(ctx: Ctx, g: FaceGeo): void {
  for (const e of g.eyes) {
    blob(ctx, e.cx, e.cy + 1, 34, 20, '#4A3414', 0.62);
    blob(ctx, e.cx - 4, e.cy - 24, 32, 9, '#FFF8E0', 0.5);
  }
  blob(ctx, CX - 4, g.nose.bridgeY + 34, 9, 40, '#FFF9E6', 0.7);
  blob(ctx, CX + 15, g.nose.tipY - 14, 10, 34, '#5A4018', 0.42);
  blob(ctx, CX, g.nose.tipY + 11, 24, 8, '#4A3414', 0.5);
  blob(ctx, CX - 3, g.nose.tipY - 5, 12, 10, '#FFFBEA', 0.8);
  blob(ctx, CX, g.lips.y, 34, 12, '#4A3414', 0.6);
  // it lies around a round head
  for (const [x, strength] of [[CX + 142, 0.62], [CX - 146, 0.4]]) blob(ctx, x, 250, 74, 210, '#3E2A10', strength);
  blob(ctx, CX - 48, g.T + 50, 74, 48, '#FFFBEA', 0.34);
}

function makeRound(g: FaceGeo, shape: Pick<Round, 'y' | 'tilt' | 'bow'>, r: Rng): Round {
  const half = g.hwC + 14;
  const color = pick(r, LINEN);
  const round = { ...shape, color };
  const tall = WIDE + Math.abs(shape.tilt) * 2 + Math.abs(shape.bow) + 26;
  const box: Box = { x: CX - half - 10, y: shape.y - tall / 2 + Math.min(0, shape.bow) / 2 + Math.max(0, shape.bow) / 2, w: half * 2 + 20, h: tall };
  const ctx = plate(box, 2.4);
  const at = (u: number): Pt => [CX + u * half, heightAt(round, u)];
  const us = Array.from({ length: 23 }, (_, i) => -1.1 + i * 0.1);
  const frayed = (side: number) => us.map((u): Pt => [at(u)[0], at(u)[1] + side * (WIDE / 2 - range(r, 0, 1.6))]);
  const strip = polygonPath([...frayed(-1), ...frayed(1).reverse()]);
  ctx.save();
  ctx.clip(smoothClosed(egg(g)));
  ctx.save();
  ctx.shadowColor = 'rgba(50,30,8,0.62)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 7;
  ctx.fillStyle = color;
  ctx.fill(strip);
  ctx.restore();
  ctx.save();
  ctx.clip(strip);
  weave(ctx, round, half);
  stains(ctx, at, r);
  relief(ctx, g);
  ctx.restore();
  // threads that came loose at the edges
  ctx.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const side = i % 2 ? 1 : -1;
    const [x, y] = at(range(r, -0.96, 0.96));
    const from = y + side * (WIDE / 2 - 1);
    const long = range(r, 3, 9);
    ctx.strokeStyle = rgba(i % 3 ? darken(color, 0.12) : lighten(color, 0.4), 0.9);
    ctx.lineWidth = range(r, 0.5, 0.9);
    ctx.stroke(smoothOpen([[x, from], [x + range(r, -3, 3), from + side * long * 0.6], [x + range(r, -6, 6), from + side * long + 2]]));
  }
  ctx.strokeStyle = rgba('#FFFBEA', 0.55);
  ctx.lineWidth = 1;
  ctx.stroke(smoothOpen(us.map((u): Pt => [at(u)[0], at(u)[1] - WIDE / 2 + 1])));
  ctx.restore();
  return { ...round, image: ctx.canvas, box, from: 1, gone: 0 };
}

/** Loose cloth hangs down and turns while it hangs. phase: which side you see first */
function drawTail(ctx: Ctx, points: readonly Pt[], wide: number, color: string, phase: number): void {
  const n = points.length;
  const edge = points.map(([x, y], i): { a: Pt; b: Pt; face: number } => {
    const [p, q] = [points[Math.max(0, i - 1)], points[Math.min(n - 1, i + 1)]];
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    const turn = Math.cos(phase + i * 0.62);
    const w = (wide / 2) * (0.3 + 0.7 * Math.abs(turn));
    const [nx, ny] = [(-(q[1] - p[1]) / d) * w, ((q[0] - p[0]) / d) * w];
    return { a: [x + nx, y + ny], b: [x - nx, y - ny], face: turn };
  });
  for (let i = 0; i < n - 1; i++) {
    const [e, f] = [edge[i], edge[i + 1]];
    const front = e.face + f.face > 0;
    const quad = polygonPath([e.a, f.a, f.b, e.b]);
    ctx.fillStyle = front ? color : BACK;
    ctx.fill(quad);
    ctx.strokeStyle = front ? color : BACK;
    ctx.lineWidth = 0.7;
    ctx.stroke(quad);
    // where it turns, it is darker
    ctx.fillStyle = rgba('#4A3414', 0.34 * (1 - Math.abs(e.face + f.face) / 2));
    ctx.fill(quad);
  }
  ctx.lineCap = 'round';
  for (const [k, tone] of [[1, 0.5], [0.4, 0.22], [-0.3, 0.22], [-1, 0.5]]) {
    ctx.strokeStyle = rgba('#6E5426', tone);
    ctx.lineWidth = 0.8;
    ctx.stroke(smoothOpen(edge.map(({ a, b }): Pt => [lerp(b[0], a[0], (k + 1) / 2), lerp(b[1], a[1], (k + 1) / 2)])));
  }
  // threads at the end
  const { a, b } = edge[n - 1];
  for (let i = 0; i <= 5; i++) {
    const [x, y] = [lerp(a[0], b[0], i / 5), lerp(a[1], b[1], i / 5)];
    ctx.stroke(smoothOpen([[x, y], [x + Math.sin(i * 2.1) * 2, y + 4], [x + Math.sin(i * 1.3) * 4, y + 7 + (i % 3) * 3]]));
  }
}

/** All of it, rolled up. Her face is still on it. */
class Bundle extends HeldUp {
  protected paint(ctx: Ctx, come: number): void {
    const { t, calm } = this;
    const swing = calm ? 0 : Math.sin(t * 2.6) * 0.07;
    ctx.rotate(swing);
    ctx.fillStyle = '#CDB988';
    ctx.fill(circle(0, 4, 29));
    ctx.save();
    ctx.shadowColor = 'transparent';
    ctx.clip(circle(0, 4, 29));
    // wound in every direction
    const r = makeRng(41);
    for (let i = 0; i < 13; i++) {
      ctx.save();
      ctx.translate(0, 4);
      ctx.rotate(i * 1.17);
      const bend = range(r, -22, 22);
      const line = smoothOpen([[-32, bend * 0.4], [-14, bend], [14, bend], [32, bend * 0.4]]);
      ctx.strokeStyle = rgba('#5E4517', 0.6);
      ctx.lineWidth = 11.4;
      ctx.stroke(line);
      ctx.strokeStyle = LINEN[i % LINEN.length];
      ctx.lineWidth = 9.8;
      ctx.stroke(line);
      ctx.strokeStyle = rgba('#7A5F2C', 0.3);
      ctx.lineWidth = 0.6;
      for (const v of [-3, -1, 1, 3]) ctx.stroke(smoothOpen([[-32, bend * 0.4 + v], [-14, bend + v], [14, bend + v], [32, bend * 0.4 + v]]));
      ctx.restore();
    }
    // the print of her face: two dark eyes, a nose, a mouth with old lipstick
    for (const side of [-1, 1]) {
      blob(ctx, side * 10, -1, 9, 6, '#3E2A10', 0.9);
      ctx.strokeStyle = 'rgba(52,34,12,0.8)';
      ctx.lineWidth = 1.2;
      ctx.stroke(smoothOpen([[side * 4.4, -9.4], [side * 10, -11.4], [side * 16, -8.6]]));
      ctx.stroke(smoothOpen([[side * 5, 0.4], [side * 10, 2.4], [side * 15, 0]]));
      for (const k of [-3, 0, 3]) ctx.stroke(smoothOpen([[side * 10 + k, 2.2], [side * 10 + k * 1.3, 4.6]]));
    }
    blob(ctx, 0, 8, 4, 6, '#5E4517', 0.7);
    ctx.fillStyle = 'rgba(150,24,40,0.72)';
    ctx.fill(smoothClosed([[-8.6, 17], [-3.4, 14], [0, 15.4], [3.4, 14], [8.6, 17], [3.6, 20.8], [0, 21.4], [-3.6, 20.8]]));
    ctx.strokeStyle = 'rgba(70,8,18,0.7)';
    ctx.lineWidth = 0.9;
    ctx.stroke(smoothOpen([[-7, 17.2], [0, 17.8], [7, 17.2]]));
    blob(ctx, -11, -14, 17, 11, '#FFFDF0', 0.6);
    blob(ctx, 17, 22, 24, 22, '#3E2A10', 0.55);
    ctx.restore();
    ctx.shadowColor = 'transparent';
    const long = calm ? 1 : come;
    drawTail(ctx, Array.from({ length: 8 }, (_, i): Pt => [24 + Math.sin(i * 0.8 + (calm ? 0 : t * 3)) * (1 + i * 0.4), 18 + i * 3.4 * long]), 8, LINEN[0], 0.6);
    // the one who lived in it walks around on top
    const walk = calm ? 0 : Math.sin(t * 1.1);
    ctx.translate(Math.sin(walk * 0.7) * 29, 4 - Math.cos(walk * 0.7) * 29);
    ctx.rotate(walk * 0.7 + Math.PI / 2);
    drawBeetle(ctx, calm ? 0 : t * 14, 0.5);
  }
}

export class Mummy extends TwoSteps {
  readonly steps = ['finger', 'pinsel'] as const satisfies readonly CoverTool[];
  readonly focus = { x: CX, y: 252, z: 1.14 };
  /** the next one to come off is the first */
  private rounds: Round[];
  /** all but the first: they do not change while you pull */
  private pile: Ctx | null = null;
  private all: number;
  private half: number;
  private beetles: Beetle[];
  private grip: { at: Pt; dir: -1 | 0 | 1 } | null = null;
  /** the way of the finger since the last picture, and how tight the cloth is: at 1 it tears */
  private way = 0;
  private tight = 0;
  private told = 0;
  private falling: { at: Pt; points: Pt[]; color: string; t: number }[] = [];
  private sheet = plate(LOOSE, Q);
  private sneezed = false;
  private puffs: Puff[] = [];
  private later: CoverEvent[] = [];
  private dust: Ctx;
  private spots: { x: number; y: number; dusty: boolean }[] = [];
  private last: Pt | null = null;

  constructor(
    private geo: FaceGeo,
    _goo: Goo | null,
    calm: boolean,
  ) {
    super(calm);
    const r = makeRng(geo.look.seed ^ 0x3b1d);
    const [top, bottom] = [geo.T - 16, geo.chinY + 9];
    const n = Math.round((bottom - top - WIDE) / NEXT) + 1;
    const flat = Array.from({ length: n }, (_, i) => {
      const y = top + WIDE / 2 - 3 + ((bottom - top - WIDE + 6) * i) / (n - 1);
      return makeRound(geo, { y, tilt: range(r, 3, 13) * (i % 2 ? 1 : -1), bow: ((y - 236) / 180) * 26 }, r);
    });
    const crossed = [-1, 1].map((side) => makeRound(geo, { y: 252, tilt: side * range(r, 62, 82), bow: range(r, -8, 8) }, r));
    this.rounds = [...crossed, ...flat].map((round, i): Round => ({ ...round, from: i % 2 ? -1 : 1 }));
    this.all = this.rounds.length;
    this.half = geo.hwC + 14;
    this.beetles = [crossed.length + 1, this.all - 3].map((under, i): Beetle => {
      const { y } = this.rounds[under];
      const side = i ? 1 : -1;
      return { x: CX + side * range(r, 30, 62), y, turn: side > 0 ? range(r, -0.5, 0.4) : Math.PI + range(r, -0.4, 0.5), under: this.all - under, t: -1 };
    });
    this.dust = this.paintDust(r);
    const probe = document.createElement('canvas').getContext('2d')!;
    const { T, chinY, hwC, eyes, head, look } = geo;
    for (let y = T + 10; y < chinY; y += GRID)
      for (let x = CX - hwC; x <= CX + hwC; x += GRID)
        if (probe.isPointInPath(head, x, y) && !underHair(look, x, y) && eyes.every((e) => !probe.isPointInPath(e.opening, x, y))) this.spots.push({ x, y, dusty: true });
  }

  /** Dust, sand, and the threads that stayed. */
  private paintDust(r: Rng): Ctx {
    const { geo } = this;
    const c = plate(FACE, Q);
    const anywhere = (): Pt => [range(r, CX - geo.hwC, CX + geo.hwC), range(r, geo.T, geo.chinY)];
    c.save();
    c.clip(geo.head);
    c.fillStyle = 'rgba(190,170,128,0.6)';
    c.fillRect(0, 0, FACE.w, FACE.h);
    for (let i = 0; i < 80; i++) blob(c, ...anywhere(), range(r, 12, 36), range(r, 8, 22), pick(r, ['#E6D8B0', '#97815A', '#7E6A44', '#D8C79C']), range(r, 0.16, 0.42), range(r, -0.6, 0.6));
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = pick(r, ['rgba(255,246,216,0.75)', 'rgba(110,88,50,0.6)', 'rgba(74,56,28,0.55)']);
      c.fill(circle(...anywhere(), range(r, 0.3, 0.95)));
    }
    // the edges of the cloth are still in her skin
    for (const round of this.rounds)
      for (const side of [-1, 1]) {
        const line = smoothOpen(Array.from({ length: 9 }, (_, i): Pt => [CX + (-1 + i / 4) * this.half, heightAt(round, -1 + i / 4) + side * (WIDE / 2 - 4)]));
        c.strokeStyle = 'rgba(96,72,36,0.34)';
        c.lineWidth = 2.2;
        c.stroke(line);
        c.save();
        c.translate(0, 1.8);
        c.strokeStyle = 'rgba(255,248,222,0.4)';
        c.lineWidth = 1.2;
        c.stroke(line);
        c.restore();
      }
    c.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      const [x, y] = anywhere();
      c.strokeStyle = pick(r, ['#EFE3C2', '#A58F62']);
      c.lineWidth = range(r, 0.6, 1.1);
      c.stroke(smoothOpen([[x, y], [x + range(r, -7, 7), y + range(r, 2, 7)], [x + range(r, -10, 10), y + range(r, 4, 13)]]));
    }
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = '#000';
    for (const e of geo.eyes) c.fill(e.opening);
    c.fillStyle = 'rgba(0,0,0,0.35)';
    c.fill(geo.lips.outer);
    c.restore();
    return c;
  }

  // ------------------------------------------------------------ for the game

  protected get halfway(): boolean {
    return !this.rounds.length;
  }

  protected get clean(): boolean {
    return this.halfway && this.treated >= 1;
  }

  /** The loose end never keeps still. */
  protected get moving(): boolean {
    return (this.rounds.length > 0 && !this.calm) || this.grip !== null || this.falling.length > 0 || this.puffs.length > 0 || this.beetles.some((b) => b.t >= 0);
  }

  get left(): number {
    return this.rounds.length;
  }

  get treated(): number {
    return clamp(this.spots.filter((s) => !s.dusty).length / Math.max(1, this.spots.length) / ENOUGH, 0, 1);
  }

  get state(): number {
    const off = this.all - this.rounds.length + (this.rounds[0]?.gone ?? 0);
    return UNWOUND * (off / this.all) + (1 - UNWOUND) * this.treated;
  }

  down(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'pinsel') {
      this.last = [x, y];
      return this.brush(x, y);
    }
    const [round] = this.rounds;
    if (!round) return null;
    this.grip = { at: [x, y], dir: round.gone < UNSETTLED ? 0 : round.from === 1 ? -1 : 1 };
    return 'grab';
  }

  move(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'pinsel') return this.last ? this.brush(x, y) : null;
    const { grip } = this;
    const [round] = this.rounds;
    if (!grip || !round) return null;
    const dx = x - grip.at[0];
    grip.at = [x, y];
    this.way += Math.abs(dx);
    if (!dx) return null;
    const dir = dx > 0 ? 1 : -1;
    // it does not matter from which side you begin
    if (round.gone < UNSETTLED && dir !== grip.dir) {
      grip.dir = dir;
      round.from = dir > 0 ? -1 : 1;
      round.gone = 0;
      this.told = 0;
    }
    if (dir !== grip.dir) return null;
    round.gone += Math.abs(dx) / REACH;
    this.uncover(round);
    if (round.gone >= 1) return this.off(round);
    if (round.gone - this.told < 0.07) return null;
    this.told = round.gone;
    return 'slip';
  }

  up(): void {
    this.grip = null;
    this.last = null;
  }

  protected live(dt: number): CoverEvent[] {
    const events = this.later;
    this.later = [];
    const speed = this.way / Math.max(dt, 0.001);
    this.way = 0;
    this.tight = clamp(this.tight + (speed > FAST ? (speed / FAST - 1) * TIGHTENS : -LOOSENS) * dt, 0, 1);
    if (this.tight >= 1 && this.grip && this.rounds.length) {
      this.tear();
      events.push('rip');
    }
    this.falling = this.falling.map((f) => ({ ...f, t: f.t + dt / 1.1 })).filter((f) => f.t < 1);
    this.puffs = this.puffs.map((p) => ({ ...p, x: p.x + p.vx * dt, y: p.y + p.vy * dt, vx: p.vx * (1 - dt * 1.6), vy: p.vy + 26 * dt, t: p.t + dt / 0.9 })).filter((p) => p.t < 1);
    for (const b of this.beetles) if (b.t >= 0) b.t += dt / 1.7;
    this.beetles = this.beetles.filter((b) => b.t < 1);
    if (!this.clean || this.sneezed) return events;
    this.sneeze();
    return [...events, 'sneeze'];
  }

  /** So much dust in one nose. The rest flies away with it. */
  private sneeze(): void {
    this.sneezed = true;
    if (this.calm) return;
    const { tipY } = this.geo.nose;
    for (let i = 0; i < 34; i++) {
      const side = i % 2 ? 1 : -1;
      this.puffs.push({ x: CX + side * 8, y: tipY + 8, vx: side * (30 + Math.random() * 330), vy: 40 + Math.random() * 210, r: 7 + Math.random() * 12, t: Math.random() * 0.2 });
    }
  }

  /** Where the cloth lifts off now. */
  private edge(round: Round): Pt {
    const u = round.from * (1.02 - 2.04 * Math.min(1, round.gone));
    return [CX + u * this.half, heightAt(round, u)];
  }

  /** Something lived below it. */
  private uncover(round: Round): void {
    const [x, y] = this.edge(round);
    if (!this.calm && this.puffs.length < 50 && Math.random() < 0.6) this.puff(x, y + (Math.random() - 0.5) * WIDE, round.from * 40, 9);
    for (const b of this.beetles) {
      if (b.t >= 0 || b.under !== this.rounds.length || (x - b.x) * round.from > 0) continue;
      b.t = 0;
      this.later.push('pop');
    }
  }

  private puff(x: number, y: number, vx: number, size: number): void {
    this.puffs.push({ x, y, vx: vx * (0.4 + Math.random()), vy: -14 - Math.random() * 26, r: size * (0.5 + Math.random() * 0.8), t: 0 });
  }

  private off(round: Round): CoverEvent {
    this.drop(round);
    this.rounds = this.rounds.slice(1);
    this.pile = null;
    this.told = 0;
    // with the finger still down you go on at once, now the other way
    if (this.grip) this.grip.dir = 0;
    if (this.rounds.length) return 'out';
    this.grip = null;
    this.shown = new Bundle(this.calm);
    return 'out';
  }

  /** Too wild: what is loose falls down, the rest stays on her. */
  private tear(): void {
    this.tight = 0;
    this.drop(this.rounds[0]);
    this.grip = null;
  }

  private drop(round: Round): void {
    const tail = this.tailOf(round);
    const [x, y] = tail[0];
    this.falling.push({ at: [x, y], points: tail.map(([a, b]): Pt => [a - x, b - y]), color: round.color, t: 0 });
  }

  private brush(x: number, y: number): CoverEvent | null {
    const from = this.last ?? [x, y];
    this.last = [x, y];
    const [dx, dy] = [x - from[0], y - from[1]];
    const far = Math.hypot(dx, dy);
    const n = Math.max(1, Math.ceil(far / (BRUSH * 0.3)));
    const { dust } = this;
    let got = 0;
    dust.save();
    dust.globalCompositeOperation = 'destination-out';
    for (let i = 1; i <= n; i++) {
      const [bx, by] = [lerp(from[0], x, i / n), lerp(from[1], y, i / n)];
      const g = dust.createRadialGradient(bx, by, BRUSH * 0.2, bx, by, BRUSH * 1.05);
      g.addColorStop(0, 'rgba(0,0,0,0.5)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      dust.fillStyle = g;
      dust.fill(circle(bx, by, BRUSH * 1.05));
      for (const s of this.spots) {
        if (!s.dusty || Math.hypot(s.x - bx, s.y - by) > BRUSH * 0.85) continue;
        s.dusty = false;
        got++;
        if (!this.calm && this.puffs.length < 60) this.puff(s.x, s.y, dx * 9 + (Math.random() - 0.5) * 30, 11);
      }
    }
    dust.restore();
    return got ? 'work' : null;
  }

  // ------------------------------------------------------------ pictures

  /** What hangs from your hand, or from the place where it is loose. */
  private tailOf(round: Round): Pt[] {
    const { grip, calm, clock } = this;
    const [ex, ey] = this.edge(round);
    const [x, y] = grip ? grip.at : [ex + round.from * 5, ey + WIDE * 0.16];
    const long = 34 + 150 * Math.min(1, round.gone);
    const n = Math.max(5, Math.round(long / 11));
    return Array.from({ length: n }, (_, i): Pt => [x + (calm ? 0 : Math.sin(clock * 3.2 - i * 0.55) * (1 + i * 0.75)) + round.from * i * 0.9, y + i * 11]);
  }

  draw(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha *= 1 - this.fade;
    ctx.drawImage(this.dust.canvas, 0, 0, FACE.w, FACE.h);
    ctx.restore();
  }

  drawOver(ctx: Ctx): void {
    const [top, ...below] = this.rounds;
    if (below.length) {
      this.pile ??= this.stack(below);
      ctx.drawImage(this.pile.canvas, 0, 0, FACE.w, FACE.h);
    }
    if (top) this.drawTop(ctx, top);
    this.breath(ctx);
    for (const b of this.beetles) if (b.t >= 0) this.run(ctx, b);
    for (const { at: [x, y], points, color, t } of this.falling) {
      const { sheet, calm } = this;
      // on a sheet of its own: where its pieces overlap, you must not see it while it fades
      sheet.clearRect(LOOSE.x, LOOSE.y, LOOSE.w, LOOSE.h);
      drawTail(sheet, points, WIDE * 0.6, color, calm ? 0.5 : t * 7);
      ctx.save();
      ctx.globalAlpha *= 1 - t ** 3;
      ctx.translate(x + (calm ? 0 : Math.sin(t * 5) * 14), y + (calm ? 0 : 420 * t * t));
      ctx.rotate(calm ? 0 : t * 0.8);
      ctx.drawImage(sheet.canvas, LOOSE.x, LOOSE.y, LOOSE.w, LOOSE.h);
      ctx.restore();
    }
    for (const { x, y, r, t } of this.puffs) blob(ctx, x, y, r * (1 + t * 1.6), r * (1 + t * 1.6), '#D9C89E', 0.55 * (1 - t));
  }

  /** The last one that was wound around her lies on top. */
  private stack(rounds: readonly Round[]): Ctx {
    const c = plate(FACE, 2.4);
    for (const { image, box } of [...rounds].reverse()) c.drawImage(image, box.x, box.y, box.w, box.h);
    return c;
  }

  /** She breathes behind it. */
  private breath(ctx: Ctx): void {
    const { lips } = this.geo;
    if (this.calm || !this.rounds.some((r) => Math.abs(heightAt(r, 0) - lips.y) < WIDE / 2 - 8 && Math.abs(r.tilt) < 20 && r.gone < 0.3)) return;
    const k = Math.sin(this.clock * 2.4);
    blob(ctx, CX, lips.y, 25 + k * 4, 8 + k * 4, '#38260C', 0.42 + k * 0.2);
  }

  private drawTop(ctx: Ctx, round: Round): void {
    const { box, image, from, color } = round;
    const [x, y] = this.edge(round);
    ctx.save();
    ctx.beginPath();
    ctx.rect(from > 0 ? box.x - 20 : x, box.y - 40, from > 0 ? x - box.x + 20 : box.x + box.w + 20 - x, box.h + 80);
    ctx.clip();
    ctx.drawImage(image, box.x, box.y, box.w, box.h);
    ctx.restore();
    ctx.save();
    if (this.grip && this.tight > 0.35 && !this.calm) ctx.translate((Math.random() - 0.5) * this.tight * 4, (Math.random() - 0.5) * this.tight * 4);
    const tail = this.tailOf(round);
    ctx.shadowColor = 'rgba(40,24,6,0.45)';
    ctx.shadowBlur = px(7);
    ctx.shadowOffsetY = px(4);
    this.drawLoose(ctx, [x, y], tail[0], from, color);
    drawTail(ctx, tail, WIDE * 0.52, color, 0.5);
    ctx.restore();
  }

  /** From the head to the hand: wide where it lifts off, in folds where you hold it. */
  private drawLoose(ctx: Ctx, [x, y]: Pt, [hx, hy]: Pt, from: number, color: string): void {
    const slope = (heightAt(this.rounds[0], (x - CX) / this.half + 0.05) - heightAt(this.rounds[0], (x - CX) / this.half - 0.05)) * 0.1;
    const [half, hand] = [WIDE / 2, WIDE * 0.15];
    const sag = clamp(Math.abs(hx - x) * 0.16, 0, 26);
    const line = (k: number): Path2D => smoothOpen([[x + slope * k, y + k * half], [lerp(x, hx, 0.5), lerp(y, hy, 0.5) + k * lerp(half, hand, 0.6) + sag], [hx, hy + k * hand]]);
    const sheet = line(-1);
    const under = [[hx, hy + hand], [lerp(x, hx, 0.5), lerp(y, hy, 0.5) + lerp(half, hand, 0.6) + sag], [x - slope, y + half]] as Pt[];
    sheet.lineTo(...under[0]);
    sheet.quadraticCurveTo(under[1][0], under[1][1] + 4, ...under[2]);
    sheet.closePath();
    const g = ctx.createLinearGradient(x, y, hx + 0.01, hy);
    g.addColorStop(0, darken(BACK, 0.3));
    g.addColorStop(0.3, BACK);
    g.addColorStop(0.7, lighten(BACK, 0.35));
    g.addColorStop(1, BACK);
    ctx.fillStyle = g;
    ctx.fill(sheet);
    ctx.save();
    ctx.shadowColor = 'transparent';
    for (const k of [-0.66, -0.3, 0.06, 0.4, 0.74]) {
      ctx.strokeStyle = 'rgba(74,52,20,0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke(line(k));
      ctx.save();
      ctx.translate(0, 1.6);
      ctx.strokeStyle = 'rgba(255,250,228,0.4)';
      ctx.lineWidth = 1;
      ctx.stroke(line(k));
      ctx.restore();
    }
    // the roll where it leaves her head
    const roll = ctx.createLinearGradient(x - from * 7, 0, x + from * 6, 0);
    roll.addColorStop(0, rgba(darken(color, 0.4), 0));
    roll.addColorStop(0.35, darken(color, 0.22));
    roll.addColorStop(0.7, lighten(color, 0.45));
    roll.addColorStop(1, darken(color, 0.12));
    ctx.strokeStyle = roll;
    ctx.lineWidth = 10;
    ctx.lineCap = 'butt';
    ctx.stroke(smoothOpen([[x + slope, y - half], [x, y], [x - slope, y + half]]));
    ctx.restore();
  }

  private run(ctx: Ctx, b: Beetle): void {
    const t = this.calm ? 0 : b.t;
    const [ahead, side] = [t * 210, Math.sin(t * 16) * 7];
    ctx.save();
    ctx.globalAlpha *= 1 - b.t ** 6;
    ctx.translate(b.x + Math.cos(b.turn) * ahead - Math.sin(b.turn) * side, b.y + Math.sin(b.turn) * ahead + Math.cos(b.turn) * side + 60 * t * t);
    ctx.rotate(b.turn + Math.cos(t * 16) * 0.35);
    ctx.shadowColor = 'rgba(20,10,0,0.5)';
    ctx.shadowBlur = px(3);
    ctx.shadowOffsetY = px(3);
    drawBeetle(ctx, t * 60, 1.15);
    ctx.restore();
  }
}
