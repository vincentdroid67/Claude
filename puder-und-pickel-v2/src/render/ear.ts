// The ear of a customer who hears nothing any more: what is in it, and what already came out.

import { CANAL, drawSide, drawTragus, inside } from './ear-art';
import { clamp, circle, ellipse, lerp, smoothOpen, type Pt } from './geom';
import { drawPeek } from './earwig';
import { ribbon, setPixelScale, type FaceGeo } from './face';
import { PLUG_LEN, Pad, drawPlug, drawThreads, drawWax, waxColor, type Lump } from './wax';
import { Film } from './teeth';
import { chance, makeRng, range, shuffle, type Rng } from '../game/rng';
import { rgba } from '../game/color';

/** What there is to do, in this order. */
export const EAR_STEPS = ['haken', 'staebchen'] as const;
export type EarStep = (typeof EAR_STEPS)[number];
export type EarEvent = 'pad-gone' | 'peek' | 'run';

/** the middle of the picture, and how much of it has to be seen */
const EYE = { x: 200, y: 252, w: 340, h: 440 };
/** The note at the top of the mirror and the hint at the bottom, in css pixels: nothing dirty may be behind them. */
const [NOTE, HINT] = [80, 46];
/** So little left that the rest goes by itself. */
const ENOUGH = 0.08;
const WORTH = { lumps: 0.3, plug: 0.3, dirt: 0.4 };
const REACH = 24; // how far beside a lump you may touch
const SWAB = 19;
const STICK = 15; // how far you pull before the plug slips a bit
const LUMPS = 5;
/** in the folds, where a finger never gets */
const FOLDS: Pt[] = [[222, 128], [118, 158], [112, 250], [196, 206], [178, 296], [232, 330], [140, 334]];
/** the dark lines between the ridges: here the dirt is thick */
const GROOVES: Pt[][] = [
  [[238, 122], [196, 99], [146, 112], [116, 162], [110, 232], [122, 298], [148, 344]],
  [[168, 306], [156, 264], [163, 222], [184, 200], [228, 186]],
  [[172, 322], [200, 332], [230, 344]],
  [[200, 142], [222, 130], [240, 142]],
];
const BOX = { x: 90, y: 78, w: 172, h: 300, q: 2.5 };

interface Stuck extends Lump {
  x: number;
  y: number;
  out: boolean;
}

export class Ear {
  /** 0 the whole face .. 1 the ear fills the mirror */
  view = 0;
  pad: Pad | null = null;
  private goal = 0;
  private wait = 0;
  private lumps: Stuck[];
  private film: Film;
  /** how much of the plug is out. tip: where its old end is, gone: all of it came out */
  private plug = { out: 0, tip: CANAL, gone: false };
  private held: { lump: Stuck | null; from: Pt; at: Pt; base: number } | null = null;
  private falling: { x: number; y: number; vx: number; vy: number; turn: number; spin: number; life: number; lump: Lump | null }[] = [];
  /** the whole ear follows a pull a little */
  private tug: Pt = [0, 0];
  private guest: 'none' | 'hides' | 'peeks' | 'gone';
  private guestAt = 0;
  private sparks: { x: number; y: number; at: number; size: number }[] = [];
  private clock = 0;
  /** everything that never changes, painted once */
  private cache: { key: string; back: HTMLCanvasElement; front: HTMLCanvasElement } | null = null;

  constructor(
    private geo: FaceGeo,
    private calm: boolean,
  ) {
    const r = makeRng((geo.look.seed ^ 0x0e47) >>> 0);
    this.lumps = shuffle(r, FOLDS)
      .slice(0, LUMPS)
      .map(([x, y]) => ({ x: x + range(r, -3, 3), y: y + range(r, -3, 3), r: range(r, 11, 16.5), seed: Math.floor(r() * 1e6), age: r() * 0.6, out: false }));
    this.film = dirt(r);
    this.guest = chance(r, 0.5) ? 'hides' : 'none';
  }

  // ------------------------------------------------------------ what is left

  get lumpsLeft(): number {
    return this.lumps.filter((l) => !l.out).length;
  }

  get plugged(): boolean {
    return !this.plug.gone;
  }

  /** 1 dirty .. 0 clean */
  get dirt(): number {
    return this.film.left;
  }

  /** What to do next, null when everything is clean. */
  get step(): EarStep | null {
    if (this.lumpsLeft || this.plugged) return 'haken';
    return this.dirt ? 'staebchen' : null;
  }

  /** 0 .. 1: how much of the plug is out */
  get plugOut(): number {
    return this.plug.out / PLUG_LEN;
  }

  /** Somebody still lives in there. */
  get lodger(): boolean {
    return this.guest === 'hides' || this.guest === 'peeks';
  }

  /** 0 as she came .. 1 clean */
  get state(): number {
    return WORTH.lumps * (1 - this.lumpsLeft / LUMPS) + WORTH.plug * (this.plugged ? 0 : 1) + WORTH.dirt * (1 - this.dirt);
  }

  // ------------------------------------------------------------ hands at the ear

  /** The ear comes close, or the face comes back. */
  openTo(goal: 0 | 1): void {
    this.goal = goal;
    // the face moves closer first, then the picture changes
    this.wait = goal && !this.calm ? 0.25 : 0;
    if (!goal) this.held = null;
  }

  get turning(): boolean {
    return this.view !== this.goal;
  }

  get holds(): boolean {
    return this.held !== null;
  }

  /** Is there something under the hook? Then it hangs on it now. */
  grab(x: number, y: number): boolean {
    let best = REACH;
    for (const lump of this.lumps) {
      const d = Math.hypot(lump.x - x, lump.y - y);
      if (lump.out || d >= best) continue;
      best = d;
      this.held = { lump, from: [lump.x, lump.y], at: [x, y], base: 0 };
    }
    const { gone, tip, out } = this.plug;
    if (!this.held && !gone && Math.hypot(tip[0] - x, tip[1] - y) < 34) this.held = { lump: null, from: [x, y], at: [x, y], base: out };
    return this.holds;
  }

  /** Returns what happened: the plug slipped a bit, or something is out. */
  pull(x: number, y: number): 'slip' | 'lump' | 'plug' | null {
    const h = this.held;
    if (!h) return null;
    h.at = [x, y];
    const way = Math.hypot(x - h.from[0], y - h.from[1]);
    if (h.lump) {
      if (h.lump.out || way < 20 + h.lump.r * 1.5) return null;
      h.lump.out = true;
      return 'lump';
    }
    if (this.plug.gone) return null;
    this.plug.tip = [x, y];
    // it sticks, then it slips
    const far = h.base + way;
    if (far - this.plug.out < STICK) return null;
    this.plug.out = Math.min(PLUG_LEN, far - STICK * 0.3);
    if (this.plug.out < PLUG_LEN) return 'slip';
    this.plug.gone = true;
    return 'plug';
  }

  /** What is out falls on the pad, what is not sticks to the ear again. */
  letGo(): void {
    const h = this.held;
    this.held = null;
    if (!h || (h.lump ? !h.lump.out : !this.plug.gone)) return;
    this.falling.push({ x: h.at[0], y: h.at[1], vx: (Math.random() - 0.5) * 90, vy: -90, turn: 0, spin: (Math.random() - 0.5) * 7, life: 0, lump: h.lump });
    if (!this.lumpsLeft && !this.plugged) this.pad = new Pad(this.lumps, this.calm);
  }

  /** Returns how much came off, null beside the ear. */
  rub(ax: number, ay: number, x: number, y: number): number | null {
    if (x < BOX.x - 20 || x > BOX.x + BOX.w + 14 || y < BOX.y - 20 || y > BOX.y + BOX.h + 20) return null;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 6));
    let got = 0;
    for (let i = 1; i <= steps; i++) got += this.film.rub(lerp(ax, x, i / steps), lerp(ay, y, i / steps), SWAB, 0.3);
    if (this.film.left < ENOUGH) this.film.clear();
    this.tug = [(x - ax) * 0.12, (y - ay) * 0.12];
    return got;
  }

  // ------------------------------------------------------------ time

  get busy(): boolean {
    return this.turning || !!this.pad || this.falling.length > 0 || this.sparks.length > 0 || (this.view > 0 && (this.guest === 'peeks' || Math.abs(this.tug[0]) + Math.abs(this.tug[1]) > 0.05 || this.hanging));
  }

  /** Somebody let go of the plug: it swings down and slips back a little. */
  private get hanging(): boolean {
    const { out, tip, gone } = this.plug;
    return !this.held && !gone && out > 0 && (tip[1] - this.rest[1]) ** 2 + (tip[0] - this.rest[0]) ** 2 > 1;
  }

  private get rest(): Pt {
    return [CANAL[0] - this.plug.out * 0.42, CANAL[1] + this.plug.out * 0.86];
  }

  update(dt: number): EarEvent | null {
    this.clock += dt;
    if (this.wait > 0) this.wait -= dt;
    else if (this.turning) this.view = clamp(this.view + Math.sign(this.goal - this.view) * (dt / 0.34), 0, 1);
    this.film.update(dt);
    // the ear springs back
    const pull: Pt = this.held && !this.held.lump?.out && !this.plug.gone ? [(this.held.at[0] - this.held.from[0]) * 0.07, (this.held.at[1] - this.held.from[1]) * 0.07] : [0, 0];
    const k = 1 - Math.exp(-dt * 16);
    this.tug = [lerp(this.tug[0], clamp(pull[0], -7, 7), k), lerp(this.tug[1], clamp(pull[1], -7, 7), k)];
    if (this.hanging) {
      const { rest, plug } = this;
      const f = 1 - Math.exp(-dt * 7);
      plug.tip = [lerp(plug.tip[0], rest[0], f), lerp(plug.tip[1], rest[1], f)];
    }
    for (const f of this.falling) {
      f.life += dt;
      f.vy += 900 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.turn += f.spin * dt;
    }
    this.falling = this.falling.filter((f) => f.life < 1.1);
    this.sparks = this.sparks.filter((s) => this.clock < s.at + 0.7);
    if (this.pad) {
      this.pad.update(dt);
      if (!this.pad.done) return null;
      this.pad = null;
      this.guestAt = this.clock + 0.5;
      return 'pad-gone';
    }
    if (this.view < 1 || this.plugged || this.held) return null;
    if (this.guest === 'hides' && this.clock > this.guestAt) {
      this.guest = 'peeks';
      this.guestAt = this.clock + 1.9;
      return 'peek';
    }
    if (this.guest === 'peeks' && this.clock > this.guestAt) {
      this.guest = 'gone';
      return 'run';
    }
    return null;
  }

  sparkle(): void {
    const at: Pt[] = [[110, 120], [180, 84], [150, 250], [210, 300], [188, 400]];
    this.sparks = at.map(([x, y], i) => ({ x, y, at: this.clock + i * 0.13, size: 14 + (i % 3) * 5 }));
  }

  // ------------------------------------------------------------ pictures

  /** The camera of this picture, for a mirror of this size. */
  static camera(w: number, h: number): { x: number; y: number; s: number } {
    // in a very low mirror the ear needs the room more than the notes do
    const [note, hint] = [Math.min(NOTE, h * 0.32), Math.min(HINT, h * 0.18)];
    const s = Math.min(w / EYE.w, h / EYE.h, (h - note - hint) / BOX.h);
    return { x: EYE.x, y: Math.min(EYE.y, BOX.y + (h / 2 - note) / s), s };
  }

  private build(w: number, h: number, dpr: number): void {
    const { x, y, s } = Ear.camera(w, h);
    const make = (draw: (ctx: CanvasRenderingContext2D) => void) => {
      const c = document.createElement('canvas');
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const ctx = c.getContext('2d')!;
      // a little bigger than the mirror: the ear can be pulled to the side
      const k = s * dpr * 0.96;
      ctx.setTransform(k, 0, 0, k, c.width / 2 - x * k, c.height / 2 - y * k);
      setPixelScale(k);
      draw(ctx);
      return c;
    };
    this.cache = { key: `${w} ${h} ${dpr}`, back: make((ctx) => drawSide(ctx, this.geo.look)), front: make((ctx) => drawTragus(ctx, this.geo.look)) };
  }

  /** The whole picture, in css pixels. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number): void {
    if (this.cache?.key !== `${w} ${h} ${dpr}`) this.build(w, h, dpr);
    const { back, front } = this.cache!;
    const { x, y, s } = Ear.camera(w, h);
    const [W, H] = [w / s / 0.96, h / s / 0.96];
    const lay = (c: HTMLCanvasElement) => ctx.drawImage(c, x - W / 2, y - H / 2, W, H);
    ctx.save();
    ctx.globalAlpha = this.view;
    ctx.translate(w / 2, h / 2);
    // never smaller than the mirror: its edges must not show
    const near = s * (this.calm ? 1 : lerp(0.97, 1, this.view));
    ctx.scale(near, near);
    ctx.translate(-x + this.tug[0], -y + this.tug[1]);
    setPixelScale(near * dpr);
    lay(back);
    this.film.draw(ctx);
    if (this.guest === 'peeks') this.drawGuest(ctx);
    this.drawPlugInside(ctx);
    lay(front);
    for (const l of this.lumps) if (!l.out && l !== this.held?.lump) this.drawLump(ctx, l, l.x, l.y);
    this.drawPlugOutside(ctx);
    this.drawHeld(ctx);
    for (const f of this.falling) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.turn);
      if (f.lump) drawWax(ctx, f.lump.r, f.lump.seed, f.lump.age);
      else drawPlug(ctx, curve([-50, -50], [40, 80], 26), 1);
      ctx.restore();
    }
    this.drawSparks(ctx);
    ctx.restore();
  }

  private drawLump(ctx: CanvasRenderingContext2D, l: Lump, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    drawWax(ctx, l.r, l.seed, l.age);
    ctx.restore();
  }

  private drawHeld(ctx: CanvasRenderingContext2D): void {
    const h = this.held;
    if (!h?.lump) return;
    const l = h.lump;
    if (l.out) return this.drawLump(ctx, l, ...h.at);
    // like toffee: a bit stays behind, the rest comes with the hook
    const way = Math.hypot(h.at[0] - h.from[0], h.at[1] - h.from[1]);
    const k = clamp(way / (20 + l.r * 1.5), 0, 1);
    ctx.fillStyle = rgba(waxColor(l.age), 0.95);
    ctx.fill(ellipse(l.x, l.y, l.r * (1 - 0.35 * k), l.r * (0.8 - 0.35 * k)));
    drawThreads(ctx, [l.x, l.y], h.at, l.r, l.age, k);
    this.drawLump(ctx, { ...l, r: l.r * (0.72 + 0.28 * k) }, lerp(l.x, h.at[0], 0.35 + 0.65 * k), lerp(l.y, h.at[1], 0.35 + 0.65 * k));
  }

  private get plugWay(): Pt[] {
    const { tip, out } = this.plug;
    // straight while it is short, then it sags
    return curve(tip, CANAL, clamp(out * 0.16, 0, 22));
  }

  /** The plug fills the hole. */
  private drawPlugInside(ctx: CanvasRenderingContext2D): void {
    const { gone, out } = this.plug;
    if (gone) return;
    ctx.save();
    ctx.clip(ellipse(CANAL[0], CANAL[1], 21, 27, 0.12));
    ctx.translate(...CANAL);
    ctx.rotate(0.5);
    drawWax(ctx, 25, 31, clamp(0.85 - out / 90, 0, 1));
    ctx.restore();
  }

  private drawPlugOutside(ctx: CanvasRenderingContext2D): void {
    const { gone, out } = this.plug;
    if (gone) {
      if (this.held && !this.held.lump) drawPlug(ctx, curve(this.held.at, [this.held.at[0] + 34, this.held.at[1] + 128], -24), 1);
      return;
    }
    const pts = this.plugWay;
    const long = Math.hypot(pts[0][0] - CANAL[0], pts[0][1] - CANAL[1]);
    if (long < 6) return;
    ctx.save();
    // what comes from behind the flap stays behind it
    ctx.beginPath();
    ctx.rect(-600, -400, 838, 1600);
    ctx.clip();
    drawPlug(ctx, pts, Math.min(1, Math.max(0.12, out / PLUG_LEN)), clamp(1.08 - (long - out) / 160, 0.72, 1));
    ctx.restore();
  }

  private drawGuest(ctx: CanvasRenderingContext2D): void {
    const t = 1.9 - (this.guestAt - this.clock);
    // shy at first, then it looks around
    const out = this.calm ? 1 : clamp(t / 0.5, 0, 1) * 0.55 + clamp((t - 1) / 0.4, 0, 1) * 0.45;
    ctx.save();
    ctx.translate(CANAL[0] - 2, CANAL[1] + 4);
    drawPeek(ctx, 29, this.calm ? 0 : t, out);
    ctx.restore();
  }

  private drawSparks(ctx: CanvasRenderingContext2D): void {
    for (const s of this.sparks) {
      const t = (this.clock - s.at) / 0.7;
      if (t < 0) continue;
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

  /** On the whole face: brown wax runs out of her ear. */
  drawSmall(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
    if (!this.plugged) return;
    const x = 200 - g.hwC - 6;
    ctx.fillStyle = waxColor(0.75);
    ctx.fill(ellipse(x + 1, 262, 3.6, 5));
    ctx.strokeStyle = waxColor(0.45);
    ctx.lineWidth = 3.4;
    ctx.lineCap = 'round';
    ctx.stroke(smoothOpen([[x, 262], [x - 1.5, 272], [x + 0.5, 281]]));
    ctx.fillStyle = waxColor(0.2);
    ctx.fill(circle(x + 0.5, 282, 2.5));
    ctx.fillStyle = 'rgba(255,246,214,0.9)';
    ctx.fill(ellipse(x - 0.4, 281, 0.8, 1.1));
  }
}

/** From a to b in 40 steps, hanging down in the middle. */
function curve(a: Pt, b: Pt, sag: number): Pt[] {
  return Array.from({ length: 41 }, (_, i): Pt => {
    const t = i / 40;
    return [lerp(a[0], b[0], t) - Math.sin(t * Math.PI) * sag * 0.3, lerp(a[1], b[1], t) + Math.sin(t * Math.PI) * sag];
  });
}

/** Brown grease in all the folds, with crumbs in it. */
function dirt(r: Rng): Film {
  const spots: Pt[] = [];
  const probe = document.createElement('canvas').getContext('2d')!;
  for (let y = BOX.y + 12; y < BOX.y + BOX.h; y += 15)
    for (let x = BOX.x + 8; x < BOX.x + BOX.w - 12; x += 15) if (probe.isPointInPath(inside(), x, y) && Math.hypot(x - CANAL[0], y - CANAL[1]) > 26) spots.push([x, y]);
  return new Film(spots, BOX).paint((c) => {
    c.save();
    c.clip(inside());
    c.fillStyle = 'rgba(140,86,22,0.4)';
    c.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
    // thick in the folds, never the same twice
    for (const [color, w] of [['rgba(96,50,12,0.4)', 27], ['rgba(74,36,8,0.5)', 17], ['rgba(176,110,28,0.55)', 8]] as const) {
      c.fillStyle = color;
      for (const g of GROOVES) {
        const way = [...g.slice(0, -1).flatMap((p, i): Pt[] => [0, 0.34, 0.67].map((t): Pt => [lerp(p[0], g[i + 1][0], t), lerp(p[1], g[i + 1][1], t)])), g[g.length - 1]];
        c.fill(ribbon(way, way.map((_, i) => (i && i < way.length - 1 ? w * range(r, 0.45, 1.25) : w * 0.3))));
      }
    }
    // blotches
    for (let i = 0; i < 34; i++) {
      const [x, y] = spots[Math.floor(r() * spots.length)];
      c.fillStyle = i % 2 ? 'rgba(88,46,10,0.32)' : 'rgba(196,132,40,0.42)';
      c.fill(ellipse(x + range(r, -8, 8), y + range(r, -8, 8), range(r, 4, 13), range(r, 3, 8), range(r, 0, 3)));
    }
    // crumbs lie in the folds, a few everywhere
    for (let i = 0; i < 170; i++) {
      let [x, y] = spots[Math.floor(r() * spots.length)];
      if (i < 120) {
        const g = GROOVES[i % GROOVES.length];
        const k = Math.floor(r() * (g.length - 1));
        const t = r();
        [x, y] = [lerp(g[k][0], g[k + 1][0], t), lerp(g[k][1], g[k + 1][1], t)];
      }
      c.fillStyle = ['#E8C888', '#5A2E0C', '#D99A34', '#F3E3BC', '#7E4A14'][i % 5];
      const size = range(r, 0.8, 3.1);
      c.fill(ellipse(x + range(r, -7, 7), y + range(r, -7, 7), size, size * range(r, 0.45, 0.9), range(r, 0, 3)));
    }
    // it shines
    c.fillStyle = 'rgba(255,240,196,0.55)';
    for (let i = 0; i < 26; i++) {
      const [x, y] = spots[Math.floor(r() * spots.length)];
      c.fill(ellipse(x + range(r, -7, 7), y + range(r, -7, 7), range(r, 1.5, 5), range(r, 0.6, 1.6), range(r, -0.8, 0.2)));
    }
    // it gets thin towards the lobe, and the hole stays black
    c.globalCompositeOperation = 'destination-out';
    const thin = c.createLinearGradient(0, 328, 0, 366);
    thin.addColorStop(0, 'rgba(0,0,0,0)');
    thin.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = thin;
    c.fillRect(BOX.x, 328, BOX.w, 60);
    const hole = c.createRadialGradient(CANAL[0], CANAL[1], 16, CANAL[0], CANAL[1], 29);
    hole.addColorStop(0, 'rgba(0,0,0,1)');
    hole.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = hole;
    c.fill(circle(CANAL[0], CANAL[1], 29));
    c.restore();
  });
}
