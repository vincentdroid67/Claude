// A ghost had a cold, and she stood in front of it. The slime is sucked up as long as you hold the nozzle in it.
// What came with it sticks to her: a frog, an eye … It comes out slowly, or it snaps back.

import { plate, type Box } from '../closeup';
import { CX, px, ribbon, type FaceGeo } from '../face';
import { blob, rim } from '../foot-art';
import { circle, clamp, ellipse, lerp, smoothClosed, smoothOpen, type Pt } from '../geom';
import type { Goo } from '../goo';
import { HeldUp } from '../leftovers';
import { makeRng, pick, range, shuffle, type Rng } from '../../game/rng';
import { pimpleSpots, underHair } from '../../game/spots';
import type { CoverEvent, CoverTool } from './cover';
import { Pull } from './pull';
import { drawGhost, drawThing, THINGS, type ThingKind } from './slime-art';
import { TwoSteps } from './steps';

type Ctx = CanvasRenderingContext2D;

const GREEN = { light: '#C9F76A', base: '#86DD3C', deep: '#3F9A22', dark: '#1F5E16' };
const FACE: Box = { x: 0, y: 0, w: 400, h: 560 };
const Q = 2;
const GRID = 13;
/** So wide is the nozzle, in units of the face. */
const NOZZLE = 28;
/** So long you hold it in one place, in seconds. */
const SUCKS = 0.16;
/** So much is enough, the rest follows by itself. */
const ENOUGH = 0.94;
const APART = 58;
const STICKY = { long: 58, holds: 76, speed: 1.9 };

interface Spot {
  readonly x: number;
  readonly y: number;
  /** slime that is still there, 0 .. 1 */
  left: number;
}

interface Thing {
  readonly x: number;
  readonly y: number;
  readonly kind: ThingKind;
  readonly turn: number;
}

/** From one ear to the other, over the forehead and the nose, and below it runs down in long drops. */
function puddle(g: FaceGeo, r: Rng): Pt[] {
  const { T, hwT, hwC, hwJ } = g;
  const top: Pt[] = [[CX - hwC + 9, 262], [CX - hwT + 13, T + 84], [CX - 58, T + 36], [CX - 8, T + 48], [CX + 46, T + 30], [CX + hwT - 15, T + 78], [CX + hwC - 9, 240], [CX + hwC - 11, 292]];
  const longs = [30, 74, 24, 96, 36, 66, 26];
  const drops = longs.flatMap((long, i): Pt[] => {
    const k = 1 - i / 3;
    const [x, y, w] = [CX + k * (hwJ - 14) + range(r, -4, 4), 336 - k * k * 20, range(r, 8, 11.5)];
    const end = y + long + range(r, -8, 8);
    return [[x + w + 3, y], [x + w * 0.72, lerp(y, end, 0.55)], [x + w * 0.95, end - w * 0.8], [x, end + w * 0.5], [x - w * 0.95, end - w * 0.8], [x - w * 0.72, lerp(y, end, 0.55)], [x - w - 3, y]];
  });
  return [...top, ...drops];
}

function paintSlime(path: Path2D, r: Rng): Ctx {
  const c = plate(FACE, Q);
  const anywhere = (): Pt => [range(r, CX - 116, CX + 116), range(r, 110, 430)];
  c.save();
  c.clip(path);
  const g = c.createLinearGradient(0, 110, 0, 430);
  g.addColorStop(0, GREEN.light);
  g.addColorStop(0.4, GREEN.base);
  g.addColorStop(1, GREEN.deep);
  // her eyes and what hides in it shine through
  c.globalAlpha = 0.7;
  c.fillStyle = g;
  c.fillRect(0, 0, FACE.w, FACE.h);
  c.globalAlpha = 1;
  // thick in some places, thin in others
  for (let i = 0; i < 26; i++) blob(c, ...anywhere(), range(r, 16, 42), range(r, 12, 30), pick(r, [GREEN.light, GREEN.deep, GREEN.light, '#5CC030']), range(r, 0.2, 0.5), range(r, -0.7, 0.7));
  rim(c, path, GREEN.dark, 11, 0.85);
  // it is full of air, and of things you do not want to know
  for (let i = 0; i < 90; i++) {
    const [x, y] = anywhere();
    const s = range(r, 0.8, i % 9 ? 2.6 : 5.4);
    c.fillStyle = 'rgba(31,94,22,0.3)';
    c.fill(circle(x + s * 0.2, y + s * 0.25, s));
    c.fillStyle = 'rgba(214,250,140,0.6)';
    c.fill(circle(x, y, s * 0.86));
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.fill(ellipse(x - s * 0.34, y - s * 0.36, s * 0.3, s * 0.2, -0.6));
  }
  c.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const [x, y] = anywhere();
    c.strokeStyle = i % 2 ? 'rgba(60,40,20,0.6)' : 'rgba(120,20,30,0.45)';
    c.lineWidth = range(r, 0.6, 1.2);
    c.stroke(smoothOpen([[x, y], [x + range(r, -9, 9), y + range(r, -5, 8)], [x + range(r, -14, 14), y + range(r, 0, 13)]]));
  }
  c.restore();
  return c;
}

/** One plate over the other, moved by a few units. */
function lay(c: Ctx, on: Ctx, dx = 0, dy = 0, how: GlobalCompositeOperation = 'source-over'): void {
  c.globalCompositeOperation = how;
  c.drawImage(on.canvas, dx, dy, FACE.w, FACE.h);
}

/** Everything is in the glass now, and somebody waves. */
class Tank extends HeldUp {
  protected paint(ctx: Ctx): void {
    const { t, calm } = this;
    const wave = calm ? 0.2 : t;
    const glass = new Path2D();
    glass.roundRect(-27, -30, 54, 64, 10);
    ctx.fillStyle = 'rgba(206,236,214,0.7)';
    ctx.fill(glass);
    ctx.shadowColor = 'transparent';
    ctx.save();
    ctx.clip(glass);
    const g = ctx.createLinearGradient(0, -22, 0, 34);
    g.addColorStop(0, GREEN.light);
    g.addColorStop(0.5, GREEN.base);
    g.addColorStop(1, GREEN.deep);
    ctx.fillStyle = g;
    const top = Array.from({ length: 9 }, (_, i): Pt => [-30 + i * 7.5, -21 + Math.sin(i * 1.2 + wave * 3) * 1.4]);
    ctx.fill(smoothClosed([...top, [34, 40], [-34, 40]], 0.5));
    for (let i = 0; i < 11; i++) {
      const y = 32 - ((wave * 8 * (1 + (i % 3) * 0.4) + i * 13) % 50);
      ctx.fillStyle = 'rgba(236,255,190,0.7)';
      ctx.fill(circle(-22 + ((i * 19) % 45), y, 0.9 + (i % 4) * 0.5));
    }
    ctx.save();
    ctx.translate(0, 5 + Math.sin(wave * 2.2) * 2);
    ctx.rotate(Math.sin(wave * 1.4) * 0.08);
    ctx.scale(1.16, 1.16);
    drawGhost(ctx, wave, !calm && t % 1.8 > 1.66);
    ctx.restore();
    ctx.fillStyle = 'rgba(134,221,60,0.22)';
    ctx.fillRect(-30, -20, 60, 60);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.2;
    ctx.stroke(glass);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill(ellipse(-21.4, 2, 1.8, 21));
    ctx.fill(ellipse(22, -14, 1, 8));
    for (const [y, h, color] of [[-40, 11, '#7C0A28'], [-41, 9, '#B3123B']] as const) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.roundRect(-29, y, 58, h, 4);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fill(ellipse(-12, -38, 12, 1.4));
  }
}

export class Slime extends TwoSteps {
  readonly steps = ['sauger', 'finger'] as const satisfies readonly CoverTool[];
  readonly focus = { x: CX, y: 262, z: 1.16 };
  private body: Ctx;
  /** where slime is, and its edges: the dark one below, the light one above. That is what makes it thick */
  private mask = plate(FACE, Q);
  private low = plate(FACE, Q);
  private high = plate(FACE, Q);
  /** all of them together, and its shadow: so small that it is soft */
  private whole = plate(FACE, Q);
  private shade = plate(FACE, 0.25);
  private spots: Spot[] = [];
  private things: Thing[];
  private nozzle: Pt | null = null;
  /** the last bit goes by itself: 1 .. 0 */
  private rest = 1;
  private bubbles: { x: number; y: number; r: number; t: number }[] = [];
  private held: Pull<Thing> | null = null;
  private slips: Pull<Thing> | null = null;
  private leaving: { thing: Thing; at: Pt; t: number }[] = [];
  /** the puddles they sat in */
  private drying: { x: number; y: number; t: number }[] = [];

  constructor(
    geo: FaceGeo,
    private goo: Goo | null,
    calm: boolean,
  ) {
    super(calm);
    const r = makeRng(geo.look.seed ^ 0x51e3);
    const path = smoothClosed(puddle(geo, r));
    this.body = paintSlime(path, r);
    this.mask.fillStyle = GREEN.dark;
    this.mask.fill(path);
    this.compose(FACE);
    const probe = document.createElement('canvas').getContext('2d')!;
    for (let y = 110; y < 460; y += GRID)
      for (let x = CX - 130; x <= CX + 130; x += GRID) if (probe.isPointInPath(path, x, y) && !underHair(geo.look, x, y)) this.spots.push({ x, y, left: 1 });
    const places: Pt[] = [];
    for (const { at } of shuffle(r, pimpleSpots(geo.look))) if (places.length < THINGS.length && places.every((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) > APART)) places.push([at[0], at[1]]);
    this.things = places.map(([x, y], i): Thing => ({ x, y, kind: THINGS[i], turn: range(r, -0.4, 0.4) }));
  }

  // ------------------------------------------------------------ for the game

  protected get halfway(): boolean {
    return this.treated >= 1;
  }

  protected get clean(): boolean {
    return this.halfway && !this.things.length;
  }

  /** It bubbles. */
  protected get moving(): boolean {
    return (!this.calm && !this.halfway) || (this.halfway && this.rest > 0) || this.nozzle !== null || this.held !== null || this.slips !== null || this.leaving.length > 0 || this.drying.length > 0;
  }

  get left(): number {
    return this.halfway ? this.things.length : Math.max(1, Math.ceil((1 - this.treated) * 100));
  }

  get treated(): number {
    return clamp(this.spots.filter((s) => s.left <= 0).length / Math.max(1, this.spots.length) / ENOUGH, 0, 1);
  }

  get onTool(): number {
    return this.halfway ? 0 : this.treated;
  }

  get state(): number {
    return (this.treated + 1 - this.things.length / THINGS.length) / 2;
  }

  down(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'sauger') {
      this.nozzle = [x, y];
      return null;
    }
    const far = (o: Thing): number => Math.hypot(o.x - x, o.y - y);
    const thing = this.things.filter((o) => far(o) < 32).sort((a, b) => far(a) - far(b))[0];
    if (!thing) return null;
    this.held = new Pull(thing, [x, y], STICKY);
    this.slips = null;
    return 'grab';
  }

  move(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'sauger') {
      if (this.nozzle) this.nozzle = [x, y];
      return null;
    }
    if (!this.held?.to(x, y)) return null;
    const { what } = this.held;
    this.goo?.spurt(what.x, what.y, 'gruen', 7, 0.5, 0.5);
    this.up();
    return 'rip';
  }

  up(): void {
    this.nozzle = null;
    if (this.held) this.slips = this.held;
    this.held = null;
  }

  protected live(dt: number): CoverEvent[] {
    this.bubbles = this.bubbles.map((b) => ({ ...b, t: b.t + dt / 1.5 })).filter((b) => b.t < 1);
    this.leaving = this.leaving.map((l) => ({ ...l, t: l.t + dt / 1.1 })).filter((l) => l.t < 1);
    this.drying = this.drying.map((d) => ({ ...d, t: d.t + dt / 0.6 })).filter((d) => d.t < 1);
    if (this.halfway) this.rest = Math.max(0, this.rest - dt / 0.5);
    else if (!this.calm && this.bubbles.length < 6 && Math.random() < dt * 5) this.bubble();
    if (this.slips?.slip(dt)) this.slips = null;
    if (this.nozzle && !this.halfway) return this.suck(this.nozzle, dt);
    const came = this.held?.come(dt);
    if (this.held && this.held.out >= 1) return [this.off(this.held)];
    return came ? ['slip'] : [];
  }

  private bubble(): void {
    const wet = this.spots.filter((s) => s.left > 0);
    if (!wet.length) return;
    const { x, y } = wet[Math.floor(Math.random() * wet.length)];
    this.bubbles.push({ x, y, r: 3 + Math.random() * 5, t: 0 });
  }

  private suck([x, y]: Pt, dt: number): CoverEvent[] {
    const near = this.spots.filter((s) => s.left > 0 && Math.hypot(s.x - x, s.y - y) < NOZZLE);
    if (!near.length) return [];
    this.erase(x, y, NOZZLE, 0.4, Math.min(0.9, (dt / SUCKS) * 0.5));
    for (const s of near) {
      s.left -= (dt / SUCKS) * (1.35 - (0.6 * Math.hypot(s.x - x, s.y - y)) / NOZZLE);
      if (s.left <= 0) this.erase(s.x, s.y, GRID * 1.15, 0.74, 1);
    }
    const r = NOZZLE + GRID * 1.5;
    this.compose({ x: x - r, y: y - r, w: r * 2, h: r * 2 });
    if (!this.halfway) return ['work'];
    this.nozzle = null;
    this.shown = new Tank(this.calm);
    return ['out'];
  }

  /** hard: how much of the circle is gone completely, 0 .. 1 */
  private erase(x: number, y: number, r: number, hard: number, strength: number): void {
    for (const c of [this.body, this.mask]) {
      const g = c.createRadialGradient(x, y, r * hard, x, y, r);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.save();
      c.globalCompositeOperation = 'destination-out';
      c.fillStyle = g;
      c.fill(circle(x, y, r));
      c.restore();
    }
  }

  /** Its edges run along every hole you make. Only there something changes. */
  private compose({ x, y, w, h }: Box): void {
    const { mask, low, high, whole, shade } = this;
    for (const c of [low, high, whole, shade]) {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.clearRect(x, y, w, h);
    }
    lay(low, mask, 0.8, 3.4);
    lay(low, mask, 0, 0, 'destination-out');
    lay(high, mask);
    lay(high, mask, 1.6, 3, 'destination-out');
    high.globalCompositeOperation = 'source-atop';
    high.fillStyle = '#F1FFC4';
    high.fillRect(x, y, w, h);
    lay(whole, low);
    lay(whole, this.body);
    whole.globalAlpha = 0.75;
    lay(whole, high);
    lay(shade, mask);
    for (const c of [low, high, whole, shade]) c.restore();
  }

  private off({ what: thing, way }: Pull<Thing>): CoverEvent {
    this.held = null;
    this.things = this.things.filter((o) => o !== thing);
    this.leaving.push({ thing, at: [thing.x + way[0], thing.y + way[1]], t: 0 });
    this.drying.push({ x: thing.x, y: thing.y, t: 0 });
    this.goo?.spurt(thing.x, thing.y, 'gruen', 5, 0.35, 0.25);
    return 'out';
  }

  // ------------------------------------------------------------ pictures

  /** It glows. */
  drawSkin(ctx: Ctx): void {
    if (!this.rest) return;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    blob(ctx, CX, 250, 176, 190, '#6CFF3A', 0.3 * this.rest * (1 - this.treated * 0.8));
    ctx.restore();
  }

  draw(ctx: Ctx): void {
    const time = this.calm ? 0 : this.clock;
    for (const { x, y, t } of this.drying) this.drawPuddle(ctx, x, y, 1 - t);
    const taken = [this.held?.what, this.slips?.what];
    for (const o of this.things) {
      if (this.halfway) this.drawPuddle(ctx, o.x, o.y, 1);
      if (!taken.includes(o)) this.drawStuck(ctx, o, time);
    }
    if (!this.rest) return;
    ctx.save();
    ctx.globalAlpha *= this.rest;
    ctx.save();
    ctx.globalAlpha *= 0.4;
    ctx.drawImage(this.shade.canvas, 1.5, 6, FACE.w, FACE.h);
    ctx.restore();
    ctx.drawImage(this.whole.canvas, 0, 0, FACE.w, FACE.h);
    for (const b of this.bubbles) this.drawBubble(ctx, b);
    ctx.restore();
  }

  private drawStuck(ctx: Ctx, { x, y, kind, turn }: Thing, time: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.shadowColor = 'rgba(20,40,10,0.5)';
    ctx.shadowBlur = px(3);
    ctx.shadowOffsetY = px(2);
    drawThing(ctx, kind, time + x, 0);
    ctx.restore();
    if (!this.halfway) return;
    // the slime holds it at the edge
    ctx.fillStyle = 'rgba(134,221,60,0.85)';
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + x;
      ctx.fill(ellipse(x + Math.cos(a) * 15.5, y + 3 + Math.sin(a) * 12, 4.4, 3.2, a));
    }
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 7; i += 2) ctx.fill(circle(x + Math.cos(i * 0.9 + x) * 15.5 - 1.4, y + 2 + Math.sin(i * 0.9 + x) * 12, 0.9));
  }

  /** So much the nozzle did not get. size: 0 dry .. 1 */
  private drawPuddle(ctx: Ctx, x: number, y: number, size: number): void {
    const edge = Array.from({ length: 11 }, (_, i): Pt => {
      const a = (i / 11) * Math.PI * 2;
      const r = (20 + Math.sin(i * 2.7 + x) * 3.6) * size;
      return [x + Math.cos(a) * r * 1.1, y + 3 + Math.sin(a) * r * 0.92 + (i === 3 ? 9 * size : 0)];
    });
    ctx.save();
    ctx.translate(0.6, 2.6);
    ctx.fillStyle = GREEN.dark;
    ctx.fill(smoothClosed(edge));
    ctx.translate(-0.6, -2.6);
    const g = ctx.createRadialGradient(x - 5, y - 6, 2, x, y, 24);
    g.addColorStop(0, GREEN.light);
    g.addColorStop(1, GREEN.base);
    ctx.fillStyle = g;
    ctx.fill(smoothClosed(edge));
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill(ellipse(x - 11 * size, y - 9 * size, 5 * size, 1.7 * size, -0.6));
    ctx.restore();
  }

  private drawBubble(ctx: Ctx, { x, y, r, t }: { x: number; y: number; r: number; t: number }): void {
    if (!this.spots.some((s) => s.x === x && s.y === y && s.left > 0)) return;
    const burst = t > 0.88;
    const size = r * (burst ? 1.35 : Math.sin(Math.min(1, t * 1.2) * 1.57));
    ctx.strokeStyle = `rgba(40,110,20,${burst ? 0.4 : 0.7})`;
    ctx.lineWidth = 0.9;
    ctx.stroke(circle(x, y, size));
    if (burst) return;
    ctx.fillStyle = 'rgba(220,252,150,0.55)';
    ctx.fill(circle(x, y, size));
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.fill(ellipse(x - size * 0.36, y - size * 0.4, size * 0.28, size * 0.18, -0.6));
  }

  drawOver(ctx: Ctx): void {
    if (this.nozzle && !this.halfway) this.drawStream(ctx, this.nozzle);
    for (const pull of [this.slips, this.held]) if (pull) this.drawPulled(ctx, pull);
    for (const { thing, at: [x, y], t } of this.leaving) {
      const hops = thing.kind === 'frosch';
      const side = x < CX ? -1 : 1;
      ctx.save();
      ctx.globalAlpha *= 1 - t ** 4;
      if (this.calm) ctx.translate(x, y);
      else ctx.translate(x + (hops ? side * 210 * t : 0), y + (hops ? 620 * t * t - 330 * t : 420 * t * t - 40 * t));
      ctx.rotate(this.calm ? 0 : t * (hops ? side * 0.8 : side * 3));
      drawThing(ctx, thing.kind, this.calm ? 0 : this.clock, 1);
      ctx.restore();
    }
  }

  /** What is near runs up into the nozzle. */
  private drawStream(ctx: Ctx, [x, y]: Pt): void {
    const far = (s: Spot): number => Math.hypot(s.x - x, s.y - y);
    const near = this.spots.filter((s) => s.left > 0 && far(s) > 9 && far(s) < NOZZLE + 9).filter((_, i) => i % 3 === 0);
    for (const s of near) {
      const [dx, dy] = [x - s.x, y - s.y];
      const wave = this.calm ? 0 : Math.sin(this.clock * 21 + s.x) * 0.14;
      const line = (k: number): Pt => [s.x + dx * k - dy * wave * Math.sin(k * Math.PI), s.y + dy * k + dx * wave * Math.sin(k * Math.PI)];
      const pts = [0, 0.25, 0.5, 0.75, 1].map(line);
      // wide where it leaves the skin
      const wide = [15, 8, 5, 3.6, 3];
      for (const [color, k, up] of [[GREEN.dark, 1.2, 0.8], [GREEN.base, 1, 0], [GREEN.light, 0.4, -0.8]] as const) {
        ctx.fillStyle = color;
        ctx.fill(ribbon(pts.map(([a, b]): Pt => [a, b + up]), wide.map((w) => w * k)));
      }
    }
  }

  private drawPulled(ctx: Ctx, { what: o, way: [dx, dy], out, strain }: Pull<Thing>): void {
    const [x, y] = [o.x + dx, o.y + dy];
    ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.4;
      const [low, high]: [Pt, Pt] = [[o.x + Math.cos(a) * 15, o.y + 3 + Math.sin(a) * 11], [x + Math.cos(a) * 11, y + Math.sin(a) * 8]];
      const line = smoothOpen([low, [lerp(low[0], high[0], 0.5) - dy * 0.06, lerp(low[1], high[1], 0.5) + dx * 0.06 + 5 * out], high]);
      const w = Math.max(0.7, 5.6 - out * 5.2 - (i % 3) * 0.7);
      for (const [color, k] of [[GREEN.dark, 1.5], [GREEN.base, 1], [GREEN.light, 0.36]] as const) {
        ctx.strokeStyle = color;
        ctx.lineWidth = w * k;
        ctx.stroke(line);
      }
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(o.turn * (1 - out));
    if (!this.calm) ctx.translate(Math.sin(this.clock * 40) * strain * 1.2, 0);
    ctx.shadowColor = 'rgba(20,40,10,0.5)';
    ctx.shadowBlur = px(5);
    ctx.shadowOffsetY = px(5);
    drawThing(ctx, o.kind, this.calm ? 0 : this.clock, Math.min(1, out * 1.3));
    ctx.restore();
  }
}
