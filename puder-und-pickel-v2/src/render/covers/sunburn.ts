// Too long in the sun: the skin comes off in big pieces. Then cool gel takes the red away.
// Where her swimming goggles were she is as white as before.

import { plate, type Box } from '../closeup';
import { blob } from '../foot-art';
import { CX, drawSkin, px, type FaceGeo, type SkinTone } from '../face';
import { area, circle, clamp, ellipse, lerp, polygonPath, sampleClosed, smoothOpen, type Pt } from '../geom';
import type { Goo } from '../goo';
import { HeldUp } from '../leftovers';
import { Peel } from '../peel';
import { darken, lighten, mix, rgba } from '../../game/color';
import { makeRng, range, type Rng } from '../../game/rng';
import { underHair } from '../../game/spots';
import type { Cover, CoverEvent, CoverTool } from './cover';

type Ctx = CanvasRenderingContext2D;

/** Centimetres of skin in one unit of the face. */
const CM = 0.1;
/** Faster than this (units per second) and the skin gets tight. After a moment it tears. */
const FAST = 260;
/** With so little left the rest lets go by itself. */
const LETS_GO = 0.9;
/** Smaller pieces than this are not worth a finger. */
const CRUMB = 150;
/** how wide the gel goes on, in units */
export const GEL = 22;
/** With so much gel the rest cools down by itself. */
const ENOUGH = 0.92;
const FADE_SECONDS = 0.8;
/** peeling counts more than the gel */
const PEELED = 0.65;
const FACE: Box = { x: 0, y: 0, w: 400, h: 560 };
const Q = 2;
const GRID = 12;

/** The parts of a face where the skin comes off in one piece. */
const ZONES: readonly ((g: FaceGeo) => Pt[])[] = [
  ({ T, hwT }) => [[-0.76 * hwT, T + 60], [-0.46 * hwT, T + 37], [0, T + 31], [0.46 * hwT, T + 37], [0.76 * hwT, T + 60], [0.83 * hwT, 188], [0.5 * hwT, 204], [0, 197], [-0.48 * hwT, 206], [-0.83 * hwT, 190]],
  ...([-1, 1] as const).map((k) => ({ hwC, hwJ }: FaceGeo): Pt[] => [[k * 34, 306], [k * 58, 294], [k * 88, 293], [k * (hwC - 9), 285], [k * (hwC - 8), 304], [k * (hwJ + 1), 332], [k * 74, 360], [k * 50, 350], [k * 40, 328]]),
  () => [[-9, 283], [9, 283], [16, 298], [22, 313], [11, 325], [0, 327], [-11, 325], [-22, 313], [-16, 298]],
  ({ lips, chinY }) => [[-41, lips.y + 25], [0, lips.y + 29], [41, lips.y + 25], [50, chinY - 25], [26, chinY - 8], [0, chinY - 5], [-26, chinY - 8], [-50, chinY - 25]],
];

/** Flaky at the edges. */
function ragged(points: Pt[], r: Rng): Pt[] {
  return points.map(([x, y], i): Pt => {
    const by = i % 3 ? 1.2 : 2.6;
    return [x + range(r, -by, by), y + range(r, -by, by)];
  });
}

/** As red as a lobster, on every skin. */
const burnt = (s: SkinTone): SkinTone => ({ ...s, base: mix(s.base, '#D62E27', 0.52), shade: mix(s.shade, '#8E1219', 0.5), light: mix(s.light, '#F4685C', 0.52), lip: mix(s.lip, '#B4182A', 0.45), blush: '#C81E22' });

interface Blister {
  x: number;
  y: number;
  r: number;
  popped: boolean;
}

/** One piece of dead skin. */
class Flap {
  readonly peel: Peel;
  readonly path: Path2D;

  constructor(
    readonly outline: Pt[],
    readonly look: { front: HTMLCanvasElement; back: HTMLCanvasElement; box: Box; dead: string },
    readonly blisters: Blister[],
  ) {
    this.peel = new Peel(outline, 1.4, 0.6);
    this.path = polygonPath(outline);
  }

  front(ctx: Ctx): void {
    const { box, front, dead } = this.look;
    // it does not lie flat any more
    ctx.save();
    ctx.translate(0.9, 1.7);
    ctx.strokeStyle = 'rgba(96,14,14,0.3)';
    ctx.lineWidth = 2.6;
    ctx.stroke(this.path);
    ctx.restore();
    ctx.save();
    ctx.clip(this.path);
    ctx.drawImage(front, box.x, box.y, box.w, box.h);
    for (const b of this.blisters) drawBlister(ctx, b);
    ctx.restore();
    ctx.strokeStyle = rgba(lighten(dead, 0.5), 0.75);
    ctx.lineWidth = 0.9;
    ctx.lineJoin = 'round';
    ctx.stroke(this.path);
  }

  back(ctx: Ctx, shade: CanvasGradient): void {
    const { box, back, dead } = this.look;
    ctx.save();
    ctx.shadowColor = 'rgba(70,10,10,0.42)';
    ctx.shadowBlur = px(7);
    ctx.shadowOffsetY = px(4);
    ctx.fillStyle = rgba(dead, 0.72);
    ctx.fill(this.path);
    ctx.restore();
    ctx.save();
    ctx.clip(this.path);
    ctx.drawImage(back, box.x, box.y, box.w, box.h);
    ctx.restore();
    ctx.fillStyle = shade;
    ctx.fill(this.path);
    ctx.strokeStyle = rgba(lighten(dead, 0.6), 0.85);
    ctx.lineWidth = 1.1;
    ctx.stroke(this.path);
  }
}

/** A blister is full of clear water. Afterwards it is a wrinkled little bag. */
function drawBlister(ctx: Ctx, { x, y, r, popped }: Blister): void {
  if (popped) {
    ctx.fillStyle = 'rgba(188,42,40,0.5)';
    ctx.fill(circle(x, y, r * 0.82));
    ctx.strokeStyle = 'rgba(255,240,226,0.85)';
    ctx.lineWidth = 1.1;
    for (let i = 0; i < 3; i++) ctx.stroke(smoothOpen([[x - r * 0.7, y + (i - 1) * r * 0.4], [x - r * 0.1, y + (i - 1) * r * 0.5 + 1.2], [x + r * 0.6, y + (i - 1) * r * 0.36 - 0.6]]));
    return;
  }
  blob(ctx, x + r * 0.1, y + r * 0.2, r * 1.75, r * 1.6, '#A01414', 0.75);
  const bag = polygonPath(Array.from({ length: 24 }, (_, i): Pt => {
    const a = (i / 24) * Math.PI * 2;
    const d = r * (1 + 0.05 * Math.sin(a * 3 + x) + 0.04 * Math.sin(a * 5 + y));
    return [x + Math.cos(a) * d * 1.06, y + Math.sin(a) * d * 0.96];
  }));
  const g = ctx.createLinearGradient(x, y - r, x, y + r);
  g.addColorStop(0, 'rgba(255,238,214,0.72)');
  g.addColorStop(0.42, 'rgba(250,226,160,0.8)');
  g.addColorStop(0.46, 'rgba(238,196,98,0.88)');
  g.addColorStop(1, 'rgba(214,150,64,0.94)');
  ctx.fillStyle = g;
  ctx.fill(bag);
  ctx.strokeStyle = 'rgba(255,232,206,0.75)';
  ctx.lineWidth = 0.8;
  ctx.stroke(bag);
  // light on a tight skin
  ctx.fillStyle = 'rgba(255,255,255,0.95)';
  ctx.fill(ellipse(x - r * 0.4, y - r * 0.44, r * 0.24, r * 0.13, -0.7));
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.74, 0.35, 1.3);
  ctx.stroke();
}

/** Pores, cracks and scales, painted once for both sides of a piece. */
function paintSkin(outline: Pt[], skin: SkinTone, r: Rng): Flap['look'] {
  const xs = outline.map((p) => p[0]);
  const ys = outline.map((p) => p[1]);
  const box: Box = { x: Math.min(...xs) - 4, y: Math.min(...ys) - 4, w: Math.max(...xs) - Math.min(...xs) + 8, h: Math.max(...ys) - Math.min(...ys) + 8 };
  const dead = mix(lighten(skin.base, 0.42), '#FFE9D8', 0.55);
  const at = (): Pt => [box.x + r() * box.w, box.y + r() * box.h];
  const much = (box.w * box.h) / 1000;
  const front = plate(box, 3);
  front.fillStyle = rgba(dead, 0.54);
  front.fillRect(box.x, box.y, box.w, box.h);
  scales(front, box, outline, dead, r);
  // the side that was on her: wet, with the marks of all pores
  const back = plate(box, 3);
  back.fillStyle = rgba(mix(dead, '#EE8277', 0.42), 0.72);
  back.fillRect(box.x, box.y, box.w, box.h);
  for (let i = 0; i < much * 20; i++) {
    const [x, y] = at();
    const s = range(r, 0.45, 1.05);
    back.fillStyle = rgba(darken(skin.shade, 0.1), 0.34);
    back.fill(circle(x + 0.25, y + 0.35, s));
    back.fillStyle = 'rgba(255,253,248,0.85)';
    back.fill(circle(x, y, s * 0.72));
  }
  for (let i = 0; i < much * 0.7; i++) {
    back.fillStyle = 'rgba(214,60,54,0.2)';
    back.fill(ellipse(...at(), range(r, 3, 8), range(r, 2, 4), range(r, 0, 3)));
  }
  return { front: front.canvas, back: back.canvas, box, dead };
}

/** Dry like the ground of an empty lake: a net of cracks, and some scales already stand up or are gone. */
function scales(c: Ctx, box: Box, outline: Pt[], dead: string, r: Rng): void {
  const size = 11;
  const [cols, rows] = [Math.ceil(box.w / size) + 1, Math.ceil(box.h / size) + 1];
  const net = Array.from({ length: rows + 1 }, (_, j) => Array.from({ length: cols + 2 }, (_, i): Pt => [box.x + (i - 0.5 + range(r, -0.4, 0.4)) * size, box.y + (j - 0.5 + range(r, -0.4, 0.4)) * size]));
  // like bricks, so that never four of them meet
  const node = (j: number, i: number, row: number): Pt => (row % 2 ? [lerp(net[j][i][0], net[j][i + 1][0], 0.5), lerp(net[j][i][1], net[j][i + 1][1], 0.5)] : net[j][i]);
  const rim = ([x, y]: Pt): number => Math.min(...outline.map((p) => Math.hypot(p[0] - x, p[1] - y)));
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const cell = [node(j, i, j), ...(j % 2 ? [net[j][i + 1]] : []), node(j, Math.min(i + 1, cols), j), node(j + 1, Math.min(i + 1, cols), j), ...(j % 2 ? [net[j + 1][i + 1]] : []), node(j + 1, i, j)];
      const luck = r();
      if (luck < 0.1 && rim(cell[0]) < 14) {
        c.save();
        c.globalCompositeOperation = 'destination-out';
        c.fill(polygonPath(cell));
        c.restore();
      } else if (luck < 0.55) {
        c.fillStyle = rgba(lighten(dead, 0.7), range(r, 0.12, 0.5));
        c.fill(polygonPath(cell));
      }
    }
  c.lineCap = 'round';
  for (const [dx, dy, color, width] of [[0, 0, 'rgba(158,40,32,0.34)', 0.9], [-0.6, -0.8, 'rgba(255,251,246,0.62)', 0.55]] as const) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        // not every crack goes all the way
        const lines = [...((i * 7 + j * 3) % 6 ? [[net[j][i], net[j][i + 1]]] : []), ...(j < rows && (i * 3 + j * 5) % 7 ? [[node(j, i, j), node(j + 1, i, j)]] : [])];
        for (const [[x, y], [tx, ty]] of lines) {
          c.moveTo(x + dx, y + dy);
          c.quadraticCurveTo((x + tx) / 2 + dx + Math.sin(x + y) * 2.2, (y + ty) / 2 + dy + Math.cos(x - y) * 2.2, tx + dx, ty + dy);
        }
      }
    c.stroke();
  }
  // here and there the edge curls up
  c.strokeStyle = rgba(lighten(dead, 0.75), 0.95);
  outline.forEach((p, i) => {
    if (r() > 0.4) return;
    c.lineWidth = range(r, 1.6, 4);
    c.stroke(smoothOpen([p, outline[(i + 1) % outline.length], outline[(i + 2) % outline.length]]));
  });
}

/** All pieces hang where they were on her: it looks like a second face. */
class SkinFace extends HeldUp {
  constructor(
    private pieces: readonly Flap[],
    calm: boolean,
  ) {
    super(calm);
  }

  protected paint(ctx: Ctx): void {
    const { t, calm, pieces } = this;
    const k = 78 / 232;
    ctx.save();
    ctx.scale(k, k);
    ctx.translate(-CX, -262);
    // the line, and what holds the pieces together
    ctx.strokeStyle = '#EFE6D2';
    ctx.lineWidth = 3;
    ctx.stroke(smoothOpen([[62, 116], [130, 126], [CX, 129], [270, 126], [338, 116]]));
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,236,220,0.8)';
    ctx.lineWidth = 1.6;
    for (const [ax, bx] of [[138, 124], [262, 276], [190, 193], [211, 207]]) ctx.stroke(smoothOpen([[ax, 196], [(ax + bx) / 2 + 3, 240], [bx, 298]]));
    ctx.stroke(smoothOpen([[150, 340], [160, 362], [172, 380]]));
    ctx.stroke(smoothOpen([[250, 340], [240, 362], [228, 380]]));
    pieces.forEach((p, i) => {
      ctx.save();
      const swing = calm ? 0 : Math.sin(t * 2.7 + i * 1.3) * 0.022;
      ctx.translate(CX, 130);
      ctx.rotate(swing);
      ctx.translate(-CX, -130);
      ctx.shadowColor = 'rgba(20,10,10,0.45)';
      ctx.shadowBlur = px(3);
      ctx.shadowOffsetY = px(2);
      ctx.fillStyle = rgba(p.look.dead, 0.82);
      ctx.fill(p.path);
      ctx.shadowColor = 'transparent';
      ctx.save();
      ctx.clip(p.path);
      const { box, back } = p.look;
      ctx.drawImage(back, box.x, box.y, box.w, box.h);
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,252,246,0.95)';
      ctx.lineWidth = 2;
      ctx.stroke(p.path);
      ctx.restore();
    });
    for (const x of [150, 250]) {
      ctx.fillStyle = '#C8925A';
      ctx.beginPath();
      ctx.roundRect(x - 6, 112, 12, 34, 3);
      ctx.fill();
      ctx.fillStyle = '#8A5C30';
      ctx.fillRect(x - 1, 112, 2, 34);
      ctx.fillStyle = '#C9CED4';
      ctx.fillRect(x - 7, 125, 14, 4);
    }
    ctx.restore();
  }
}

export class Sunburn implements Cover {
  readonly steps = ['finger', 'gel'] as const satisfies readonly CoverTool[];
  readonly focus = { x: CX, y: 262, z: 1.3 };
  readonly cm = { last: 0, all: 0 };
  shown: SkinFace | null = null;
  private red: Ctx;
  private gel: Ctx;
  private spots: { x: number; y: number; hot: boolean }[] = [];
  private flaps: Flap[];
  /** all of them as they were, for the end */
  private whole: Flap[];
  private all: number;
  private held: Flap | null = null;
  /** what came loose since the last picture, and how tight the skin is: at 1 it tears */
  private pulled = 0;
  private tight = 0;
  private falling: { flap: Flap; t: number }[] = [];
  private last: Pt | null = null;
  private wisps: { x: number; y: number; t: number }[] = [];
  private fade = 0;
  private r: Rng;
  /** tells what is inside a shape */
  private probe = document.createElement('canvas').getContext('2d')!;
  private fresh: { fill: string; light: string };

  constructor(
    private geo: FaceGeo,
    private goo: Goo | null,
    private calm: boolean,
  ) {
    const r = makeRng(geo.look.seed ^ 0x50be);
    this.r = r;
    const skin = geo.look.skin;
    this.fresh = { fill: mix(skin.light, '#FF7F76', 0.5), light: lighten(skin.light, 0.6) };
    this.red = plate(FACE, Q);
    this.gel = plate(FACE, Q);
    this.paintRed();
    this.flaps = ZONES.map((zone) => ragged(sampleClosed(zone(geo).map(([x, y]): Pt => [CX + x, y]), 6), r).map((p) => this.onHead(p)))
      // nobody can peel what is under a fringe or a beard
      .filter((o) => o.filter(([x, y]) => underHair(geo.look, x, y)).length < o.length * 0.6)
      .map((o) => new Flap(o, paintSkin(o, skin, r), this.blistersOn(o)));
    this.whole = this.flaps;
    this.all = this.flaps.reduce((sum, f) => sum + area(f.outline), 0);
    for (let y = geo.T + 8; y < geo.chinY; y += GRID) for (let x = CX - geo.hwC; x <= CX + geo.hwC; x += GRID) if (this.isRed(x, y) && !underHair(geo.look, x, y)) this.spots.push({ x, y, hot: true });
  }

  /** A small face has less room. */
  private onHead([x, y]: Pt): Pt {
    let at = x;
    while (Math.abs(at - CX) > 1 && !this.probe.isPointInPath(this.geo.head, at, y)) at = CX + (at - CX) * 0.97;
    return [at, y];
  }

  /** The goggles with their strap. */
  private get goggles(): Path2D {
    const p = new Path2D();
    const { eyes, hwC } = this.geo;
    for (const e of eyes) p.addPath(ellipse(e.cx + e.side * 3, e.cy - 3, 43, 34, e.side * 0.06));
    p.rect(CX - 14, 240, 28, 11);
    for (const k of [-1, 1]) {
      const strap = new Path2D();
      strap.roundRect(CX + (k < 0 ? -hwC - 4 : 86), 243, hwC - 82, 13, 3);
      p.addPath(strap);
    }
    return p;
  }

  private paintRed(): void {
    const { geo, red } = this;
    const tone = burnt(geo.look.skin);
    red.save();
    red.clip(geo.head);
    drawSkin(red, { ...geo, look: { ...geo.look, skin: tone } });
    red.globalCompositeOperation = 'destination-out';
    red.fillStyle = '#000';
    const goggles = this.goggles;
    red.fill(goggles, 'nonzero');
    // the edge is a little soft
    red.lineWidth = 3;
    red.strokeStyle = 'rgba(0,0,0,0.4)';
    red.stroke(goggles);
    red.restore();
  }

  private isRed(x: number, y: number): boolean {
    const at = (path: Path2D): boolean => this.probe.isPointInPath(path, x, y);
    return at(this.geo.head) && !at(this.goggles) && !at(this.geo.lips.outer);
  }

  private blistersOn(outline: Pt[]): Blister[] {
    const { r } = this;
    const [x, y] = outline.reduce<Pt>(([a, b], p) => [a + p[0] / outline.length, b + p[1] / outline.length], [0, 0]);
    const size = Math.min(1, area(outline) / 6000);
    if (r() > 0.62) return [];
    const one = { x: x + range(r, -26, 26) * size, y: y + range(r, -8, 8) * size, r: range(r, 5, 6.4) + 3 * size, popped: false };
    return size < 0.6 ? [one] : [one, { x: one.x + one.r * 1.7, y: one.y + range(r, -5, 7), r: one.r * range(r, 0.5, 0.7), popped: false }];
  }

  // ------------------------------------------------------------ for the game

  get step(): 'finger' | 'gel' | null {
    return this.flaps.length || this.shown ? 'finger' : this.fade < 1 ? 'gel' : null;
  }

  get left(): number {
    return this.flaps.length;
  }

  get treated(): number {
    return clamp(this.spots.filter((s) => !s.hot).length / Math.max(1, this.spots.length) / ENOUGH, 0, 1);
  }

  get state(): number {
    const skin = this.flaps.reduce((sum, f) => sum + area(f.peel.rest), 0);
    return PEELED * (1 - skin / this.all) + (1 - PEELED) * this.treated;
  }

  get busy(): boolean {
    return this.falling.length > 0 || this.shown !== null || this.wisps.length > 0 || this.tight > 0 || (this.treated >= 1 && this.fade < 1);
  }

  down(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'gel') {
      this.last = [x, y];
      return this.cool(x, y);
    }
    for (const f of this.flaps) {
      const b = f.blisters.find((o) => !o.popped && Math.hypot(o.x - x, o.y - y) < o.r + 5);
      if (b) return this.burst(b);
    }
    // a big finger next to a small piece is fine
    const near = (f: Flap): number => Math.min(...f.outline.map((p) => Math.hypot(p[0] - x, p[1] - y)));
    const hit = this.flaps.find((f) => this.probe.isPointInPath(f.path, x, y)) ?? this.flaps.filter((f) => near(f) < 16).sort((a, b) => near(a) - near(b))[0];
    if (!hit) return null;
    this.held = hit;
    hit.peel.grab(x, y);
    return 'grab';
  }

  move(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'gel') return this.last ? this.cool(x, y) : null;
    const { held } = this;
    if (!held) return null;
    const loose = held.peel.pull(x, y);
    if (!loose) return null;
    this.pulled += loose;
    const { edge } = held.peel;
    const open = edge && held.blisters.find((b) => !b.popped && Math.hypot(b.x - (edge[0][0] + edge[1][0]) / 2, b.y - (edge[0][1] + edge[1][1]) / 2) < b.r + 3);
    if (open) this.burst(open);
    if (held.peel.share >= LETS_GO) return this.off(held);
    return open ? 'pop' : 'slip';
  }

  up(): void {
    this.held?.peel.release();
    this.held = null;
    this.last = null;
  }

  update(dt: number): CoverEvent[] {
    const events: CoverEvent[] = [];
    const speed = this.pulled / Math.max(dt, 0.001);
    this.pulled = 0;
    this.tight = clamp(this.tight + (speed > FAST ? (speed / FAST - 1) * 5 : -3.4) * dt, 0, 1);
    if (this.tight >= 1 && this.held) {
      this.rip(this.held);
      // the last bit is gone, too
      events.push(this.shown ? 'out' : 'rip');
    }
    this.falling = this.falling.map((f) => ({ ...f, t: f.t + dt / 0.95 })).filter((f) => f.t < 1);
    this.wisps = this.wisps.map((w) => ({ ...w, t: w.t + dt / 0.9 })).filter((w) => w.t < 1);
    if (this.shown) {
      this.shown.update(dt);
      if (this.shown.done) {
        this.shown = null;
        events.push('next');
      }
    }
    if (this.treated >= 1 && this.fade < 1) {
      this.fade = Math.min(1, this.fade + dt / FADE_SECONDS);
      if (this.fade >= 1) events.push('done');
    }
    return events;
  }

  // ------------------------------------------------------------ the skin

  private burst(b: Blister): 'pop' {
    b.popped = true;
    this.goo?.spurt(b.x, b.y, 'wasser', 7 + Math.round(b.r), 0.35, 0.55);
    return 'pop';
  }

  private measure(f: Flap): void {
    this.cm.last = Math.max(1, Math.round(f.peel.length * CM));
    this.cm.all += this.cm.last;
  }

  /** This piece is off. */
  private off(f: Flap): CoverEvent {
    this.measure(f);
    this.bare(f);
    this.drop(f);
    this.flaps = this.flaps.filter((o) => o !== f);
    if (!this.flaps.length) this.shown = new SkinFace(this.whole, this.calm);
    return 'out';
  }

  /** Too fast: what is loose tears off, the rest snaps back. */
  private rip(f: Flap): void {
    const { edge, rest } = f.peel;
    this.tight = 0;
    this.measure(f);
    this.bare(f);
    this.drop(f);
    // it never tears in a straight line
    const torn = edge
      ? rest.flatMap((p, i): Pt[] => {
          const next = rest[(i + 1) % rest.length];
          const cut = [p, next].every((q) => edge.some((e) => Math.hypot(e[0] - q[0], e[1] - q[1]) < 0.01));
          if (!cut) return [p];
          const n = Math.max(2, Math.round(Math.hypot(next[0] - p[0], next[1] - p[1]) / 6));
          return [p, ...Array.from({ length: n - 1 }, (_, k): Pt => [lerp(p[0], next[0], (k + 1) / n) + range(this.r, -4, 4), lerp(p[1], next[1], (k + 1) / n) + range(this.r, -4, 4)])];
        })
      : rest;
    const again = area(torn) > CRUMB ? [new Flap(torn, f.look, f.blisters)] : [];
    this.flaps = this.flaps.flatMap((o) => (o === f ? again : [o]));
    if (!this.flaps.length) this.shown = new SkinFace(this.whole, this.calm);
  }

  private drop(f: Flap): void {
    f.peel.release();
    this.held = null;
    this.falling.push({ flap: f, t: 0 });
  }

  /** Under the old skin is a new one: pink and shiny. */
  private bare(f: Flap): void {
    const c = this.red;
    c.save();
    c.clip(this.geo.head);
    this.newSkin(c, f);
    c.restore();
  }

  private newSkin(ctx: Ctx, f: Flap): void {
    const { box } = f.look;
    ctx.save();
    ctx.clip(f.path);
    ctx.fillStyle = rgba(this.fresh.fill, 0.62);
    ctx.fill(f.path);
    // wet: soft lights from above
    const [x, y] = [box.x + box.w * 0.36, box.y + box.h * 0.34];
    blob(ctx, x, y, box.w * 0.3, box.h * 0.2, this.fresh.light, 0.55, -0.1);
    blob(ctx, x + box.w * 0.36, y + box.h * 0.16, box.w * 0.14, box.h * 0.12, this.fresh.light, 0.36, 0.2);
    ctx.restore();
  }

  /** Gel on hot skin. */
  private cool(x: number, y: number): CoverEvent | null {
    const from = this.last ?? [x, y];
    this.last = [x, y];
    const far = Math.hypot(x - from[0], y - from[1]);
    const steps = Math.max(1, Math.ceil(far / (GEL * 0.35)));
    let got = 0;
    for (let i = 1; i <= steps; i++) {
      const [px0, py0] = [lerp(from[0], x, i / steps), lerp(from[1], y, i / steps)];
      const g = this.red.createRadialGradient(px0, py0, GEL * 0.3, px0, py0, GEL * 1.1);
      g.addColorStop(0, 'rgba(0,0,0,0.5)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      this.red.save();
      this.red.globalCompositeOperation = 'destination-out';
      this.red.fillStyle = g;
      this.red.fill(circle(px0, py0, GEL * 1.1));
      this.red.restore();
      for (const s of this.spots) {
        if (!s.hot || Math.hypot(s.x - px0, s.y - py0) > GEL * 0.85) continue;
        s.hot = false;
        got++;
        if (!this.calm && got % 2) this.wisps.push({ x: s.x, y: s.y, t: 0 });
      }
    }
    this.smear(from, [x, y]);
    return got ? 'work' : null;
  }

  private smear(a: Pt, b: Pt): void {
    const { gel, r } = this;
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const across: Pt = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
    const line = (off: number, color: string, width: number): void => {
      gel.strokeStyle = color;
      gel.lineWidth = width;
      gel.beginPath();
      gel.moveTo(a[0] + across[0] * off, a[1] + across[1] * off);
      gel.lineTo(b[0] + across[0] * off + 0.01, b[1] + across[1] * off);
      gel.stroke();
    };
    gel.save();
    const skin = new Path2D(this.geo.head);
    for (const e of this.geo.eyes) skin.addPath(e.opening);
    skin.addPath(this.geo.lips.outer);
    gel.clip(skin, 'evenodd');
    gel.lineCap = 'round';
    gel.globalCompositeOperation = 'destination-over';
    line(0, '#8ADCC6', GEL * 1.8);
    gel.globalCompositeOperation = 'source-over';
    if (d > 1.5) {
      for (const off of [-13, -5, 4, 12]) line(off, 'rgba(226,255,247,0.5)', 2.2);
      for (const off of [-9, 8]) line(off, 'rgba(52,150,132,0.2)', 2);
    }
    if (r() < 0.6) {
      const [x, y, s] = [b[0] + range(r, -15, 15), b[1] + range(r, -15, 15), range(r, 1, 2.6)];
      gel.fillStyle = 'rgba(255,255,255,0.35)';
      gel.fill(circle(x, y, s));
      gel.strokeStyle = 'rgba(255,255,255,0.9)';
      gel.lineWidth = 0.6;
      gel.stroke(circle(x, y, s));
    }
    gel.restore();
  }

  // ------------------------------------------------------------ pictures

  drawSkin(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fade;
    ctx.drawImage(this.red.canvas, 0, 0, FACE.w, FACE.h);
    for (const f of this.flaps) if (f.peel.share > 0) this.newSkin(ctx, f);
    ctx.restore();
  }

  draw(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    for (const f of this.flaps) {
      f.peel.stuck(ctx, () => f.front(ctx));
      this.threads(ctx, f);
    }
    ctx.globalAlpha = 0.52 * (1 - this.fade);
    ctx.drawImage(this.gel.canvas, 0, 0, FACE.w, FACE.h);
    ctx.restore();
  }

  /** Thin fibres still hold on where it lifts off. */
  private threads(ctx: Ctx, f: Flap): void {
    const { edge } = f.peel;
    if (!edge) return;
    const [[ax, ay], [bx, by]] = edge;
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 4) return;
    // from the fold back over the new skin
    let [nx, ny] = [-(by - ay) / d, (bx - ax) / d];
    const mid: Pt = [(ax + bx) / 2, (ay + by) / 2];
    const inner = f.peel.rest.reduce<Pt>(([x, y], p, _, all) => [x + p[0] / all.length, y + p[1] / all.length], [0, 0]);
    if ((inner[0] - mid[0]) * nx + (inner[1] - mid[1]) * ny > 0) [nx, ny] = [-nx, -ny];
    ctx.strokeStyle = 'rgba(255,246,236,0.8)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let i = 1; i < d / 5; i++) {
      const k = (i * 5) / d;
      const long = 2.5 + 5 * Math.abs(Math.sin(i * 2.3 + ax));
      const [x, y] = [lerp(ax, bx, k), lerp(ay, by, k)];
      ctx.moveTo(x, y);
      ctx.lineTo(x + nx * long + Math.sin(i * 5.1) * 1.4, y + ny * long + Math.cos(i * 3.7) * 1.4);
    }
    ctx.stroke();
  }

  drawOver(ctx: Ctx): void {
    for (const f of this.flaps) {
      if (!f.peel.share) continue;
      ctx.save();
      // about to tear: it trembles
      if (this.held === f && this.tight > 0.3 && !this.calm) ctx.translate(range(Math.random, -1, 1) * this.tight * 1.6, range(Math.random, -1, 1) * this.tight * 1.6);
      f.peel.loose(ctx, (shade) => f.back(ctx, shade));
      ctx.restore();
    }
    for (const { flap, t } of this.falling) {
      ctx.save();
      ctx.globalAlpha = 1 - t ** 3;
      if (!this.calm) {
        const [x, y] = flap.outline[0];
        ctx.translate(x + 26 * t * Math.sin(t * 5), y + 380 * t * t);
        ctx.rotate(t * 0.9);
        ctx.translate(-x, -y);
      }
      flap.peel.loose(ctx, (shade) => flap.back(ctx, shade));
      ctx.restore();
    }
    ctx.lineCap = 'round';
    for (const { x, y, t } of this.wisps) {
      ctx.strokeStyle = `rgba(255,255,255,${0.5 * Math.sin(t * Math.PI)})`;
      ctx.lineWidth = 2.4 + t * 2.4;
      const up = y - 8 - t * 34;
      ctx.stroke(smoothOpen([[x, up + 12], [x + 4 * Math.sin(t * 6 + x), up + 5], [x - 3 * Math.sin(t * 5 + y), up - 3]]));
    }
  }
}
