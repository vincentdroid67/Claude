// The foot of a customer who has not looked at it for years: what is on it, and what already came off.

import { BALL, CORN, GAPS, HEEL, TOES, drawGloss, drawOldNail, drawSole, drawTop, drawTowel, nailPath, onNail, toNail } from './foot-art';
import { CORN_R, CheeseBoard, cheeseThread, drawCheese, drawCorn, drawFlake, drawFly, drawHole, drawPulledCorn, drawStink, paintCallus, paintCrust } from './foot-dirt';
import { drawCorkscrew } from './instruments';
import { circle, clamp, ellipse, lerp, type Pt } from './geom';
import { setPixelScale, type FaceGeo } from './face';
import { Film } from './teeth';
import { drawThreads } from './wax';
import { makeRng, range } from '../game/rng';
import { rgba } from '../game/color';

/** What there is to do, in this order. */
export const FEET_STEPS = ['raspel', 'korken', 'spatel', 'lack'] as const;
export type FeetStep = (typeof FEET_STEPS)[number];
export type FeetEvent = 'board-gone';

/** What the mirror shows: the whole sole, a part of it, then the toes from above, and at last both feet. */
export type Place = 'whole' | 'heel' | 'ball' | 'corn' | 'toes' | 'both';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
const FRAMES: Record<Place, Box & { top?: boolean }> = {
  whole: { x: 86, y: 14, w: 232, h: 500 },
  heel: { x: 122, y: 374, w: 164, h: 132 },
  ball: { x: 92, y: 136, w: 222, h: 106 },
  corn: { x: CORN[0] - 58, y: CORN[1] - 54, w: 116, h: 104 },
  toes: { x: 44, y: 296, w: 342, h: 152, top: true },
  both: { x: -304, y: 120, w: 688, h: 330, top: true },
};
/** The other foot stands on the left: the same one, turned around here. */
const MIRROR = 40;
/** The note at the top of the mirror and the hint at the bottom, in css pixels: nothing dirty may be behind them. */
const [NOTE, HINT] = [80, 46];

/** So little left that the rest goes by itself. */
const ENOUGH = 0.09;
const WORTH = { callus: 0.3, corn: 0.25, cheese: 0.25, nails: 0.2 };
const FILE = 19; // half the width of the rasp
const TURNS = 3.2; // so often you have to turn the corkscrew
const REACH = 26; // how far beside a lump you may touch
const BRUSH = 7.5;
const COVERED = 0.86;
const LUMPS = 5;

const CRACKS: Record<'heel' | 'ball', Pt[][]> = {
  heel: [
    [[139, 432], [152, 429], [164, 434], [178, 430]],
    [[148, 462], [163, 452], [174, 455], [186, 446]],
    [[178, 490], [183, 476], [179, 463], [187, 450], [184, 440]],
    [[222, 492], [218, 475], [226, 462], [221, 452]],
    [[258, 462], [243, 451], [232, 454], [222, 444]],
    [[266, 428], [252, 426], [242, 431], [230, 427]],
  ],
  ball: [
    [[108, 190], [124, 192], [138, 187], [152, 190]],
    [[298, 188], [282, 190], [270, 185], [258, 189]],
    [[160, 233], [166, 218], [160, 206]],
  ],
};

interface Zone {
  place: 'heel' | 'ball';
  box: Box;
  /** thick and cracked, and under it still yellow */
  crust: Film;
  callus: Film;
}

interface Lump {
  x: number;
  y: number;
  r: number;
  seed: number;
  /** when it came out */
  out: number | null;
}

interface Nail {
  /** points on it, true when there is polish on them */
  spots: { at: Pt; wet: boolean }[];
  color: string | null;
  /** all of it has this color */
  full: boolean;
  /** it was full once, no matter in which color */
  done: boolean;
}

export class Feet {
  /** 0 the face .. 1 the foot fills the mirror */
  view = 0;
  board: CheeseBoard | null = null;
  place: Place = 'whole';
  private from: Place = 'whole';
  /** 0 .. 1 on the way from there to here */
  private way = 1;
  private goal = 0;
  private zones: Zone[];
  private corn = { turn: 0, out: 0, gone: false, heal: 1 };
  private lumps: Lump[];
  private nails: Nail[];
  /** the polish, painted once and kept */
  private coat: CanvasRenderingContext2D;
  private grime: CanvasRenderingContext2D;
  private held: { lump: Lump | null; from: Pt; at: Pt } | null = null;
  private falling: { x: number; y: number; vx: number; vy: number; turn: number; spin: number; life: number; lump: Lump | null }[] = [];
  private shavings: Shavings;
  private sparks: { x: number; y: number; at: number; size: number }[] = [];
  private clock = 0;
  /** smell and flies need fewer pictures than fingers */
  private beat = 0;
  private fresh = false;
  /** something looks different now, even when nothing moves */
  private stale = false;
  /** the clean foot at every place, painted once */
  private stills = new Map<Place, HTMLCanvasElement>();
  private key = '';

  constructor(
    private geo: FaceGeo,
    private calm: boolean,
  ) {
    const seed = (geo.look.seed ^ 0xf007) >>> 0;
    const r = makeRng(seed);
    this.shavings = new Shavings(calm);
    this.zones = (['heel', 'ball'] as const).map((place) => {
      const shape = place === 'heel' ? HEEL() : BALL();
      const box = place === 'heel' ? { x: 130, y: 374, w: 146, h: 132 } : { x: 96, y: 138, w: 214, h: 106 };
      const film = { ...box, q: 4 };
      const spots = inside(shape, box, 11);
      return { place, box, crust: new Film(spots, film).paint((c) => paintCrust(c, shape, box, CRACKS[place], r)), callus: new Film(spots, film).paint((c) => paintCallus(c, shape, box, r)) };
    });
    this.lumps = Array.from({ length: LUMPS }, (_, i) => {
      // two in the first gap: there is the most room
      const [x, y] = GAPS[Math.max(0, i - 1)];
      const down = i === 0 ? -12 : i === 1 ? 24 : 9;
      return { x: x + range(r, -1, 1), y: y + down + range(r, -3, 3), r: i === 1 ? 15.5 : range(r, 12, 14), seed: Math.floor(r() * 1e6), out: null };
    });
    this.nails = TOES.map((t, i) => {
      const [w, l] = t.nail;
      const spots: Nail['spots'] = [];
      const path = nailPath(t.nail);
      const probe = document.createElement('canvas').getContext('2d')!;
      const n = i ? 4 : 5;
      for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) if (probe.isPointInPath(path, (a / (n + 0.4)) * w, (b / (n + 0.4)) * l)) spots.push({ at: [(a / (n + 0.4)) * w, (b / (n + 0.4)) * l], wet: false });
      return { spots, color: null, full: false, done: false };
    });
    this.coat = plate(FRAMES.toes, 4);
    this.grime = plate({ x: 90, y: 14, w: 232, h: 500 }, 1.5);
    paintGrime(this.grime, r);
  }

  // ------------------------------------------------------------ what is left

  private left(z: Zone): number {
    return (z.crust.left + z.callus.left) / 2;
  }

  /** Heel and ball: how many still have hard skin. */
  get zonesLeft(): number {
    return this.zones.filter((z) => this.left(z) > 0).length;
  }

  /** Around the corn there is no hard skin any more. */
  get ballSmooth(): boolean {
    return !this.left(this.zones[1]);
  }

  get cornIn(): boolean {
    return !this.corn.gone;
  }

  /** 0 .. 1: how far you turned it out */
  get cornOut(): number {
    return this.corn.out;
  }

  get lumpsLeft(): number {
    return this.lumps.filter((l) => l.out === null).length;
  }

  get nailsLeft(): number {
    return this.nails.filter((n) => !n.done).length;
  }

  /** Is there still something to do for this tool? */
  needs(tool: FeetStep): boolean {
    switch (tool) {
      case 'raspel':
        return this.zonesLeft > 0;
      case 'korken':
        return this.cornIn;
      case 'spatel':
        return this.lumpsLeft > 0;
      case 'lack':
        return this.nailsLeft > 0;
    }
  }

  /** What to do next, null when both feet are beautiful. */
  get step(): FeetStep | null {
    return FEET_STEPS.find((tool) => this.needs(tool)) ?? null;
  }

  /** 0 as she came .. 0.8 clean .. 1 with polish */
  get state(): number {
    const callus = this.zones.reduce((s, z) => s + this.left(z), 0) / this.zones.length;
    return WORTH.callus * (1 - callus) + (this.cornIn ? 0 : WORTH.corn) + WORTH.cheese * (1 - this.lumpsLeft / LUMPS) + WORTH.nails * (1 - this.nailsLeft / this.nails.length);
  }

  // ------------------------------------------------------------ where you look

  /** The foot comes up, or the face comes back. */
  openTo(goal: 0 | 1): void {
    this.goal = goal;
    if (goal && !this.view) {
      this.place = this.from = 'whole';
      this.way = 1;
    }
    if (!goal) this.held = null;
  }

  /** Where this tool works. */
  placeFor(tool: FeetStep): Place {
    if (tool === 'korken') return 'corn';
    if (tool !== 'raspel') return 'toes';
    return this.zones.find((z) => this.left(z) > 0)?.place ?? 'ball';
  }

  goTo(place: Place): void {
    if (place === this.place) return;
    this.from = this.place;
    this.place = place;
    this.way = this.calm ? 1 : 0;
    this.stale = true;
    this.held = null;
    if (FRAMES[place].top) this.shavings.sweep();
  }

  get moving(): boolean {
    return this.view !== this.goal || this.way < 1;
  }

  private get flips(): boolean {
    return !!FRAMES[this.from].top !== !!FRAMES[this.place].top;
  }

  /** The camera of this moment, for a mirror of this size. */
  camera(w: number, h: number): { x: number; y: number; s: number } {
    const b = aim(this.place, w, h);
    let cam = b;
    let down = 0;
    if (this.way < 1) {
      const a = aim(this.from, w, h);
      if (this.flips) {
        // the foot goes down, then it stands on the towel
        const first = this.way < 0.5;
        cam = first ? a : b;
        down = first ? ease(this.way * 2) * h : -(1 - ease(this.way * 2 - 1)) * h;
      } else {
        const k = ease(this.way);
        const s = Math.exp(lerp(Math.log(a.s), Math.log(b.s), k));
        cam = { x: lerp(a.x, b.x, k), y: lerp(a.y, b.y, k), s };
      }
    }
    if (!this.calm) down += (1 - ease(this.view)) * h * 1.08;
    return { ...cam, y: cam.y - down / cam.s };
  }

  // ------------------------------------------------------------ hands at the foot

  get holds(): boolean {
    return this.held !== null;
  }

  /** The rasp only works while it moves. Returns how much came off, null beside the hard skin. */
  rasp(ax: number, ay: number, x: number, y: number): number | null {
    const zone = this.zones.find((z) => z.place === this.place);
    if (!zone) return null;
    const { box, crust, callus } = zone;
    if (x < box.x - 12 || x > box.x + box.w + 12 || y < box.y - 12 || y > box.y + box.h + 12) return null;
    const before = this.left(zone);
    const steps = Math.ceil(Math.hypot(x - ax, y - ay) / 6);
    // first the crust, then what is under it
    const soft = lerp(0.36, 0.04, crust.left);
    for (let i = 1; i <= steps; i++) {
      const [px, py] = [lerp(ax, x, i / steps), lerp(ay, y, i / steps)];
      crust.rub(px, py, FILE, 0.3);
      callus.rub(px, py, FILE, soft);
    }
    if (crust.left < ENOUGH) crust.clear();
    if (!crust.left && callus.left < ENOUGH) callus.clear();
    const got = before - this.left(zone);
    this.shavings.add(got * 110, x, y);
    return got;
  }

  /** How much hard skin is left where you look. */
  get here(): number {
    const zone = this.zones.find((z) => z.place === this.place);
    return zone ? this.left(zone) : 0;
  }

  /** Turn the corkscrew, no matter which way. */
  twist(ax: number, ay: number, x: number, y: number): 'turn' | 'out' | null {
    const c = this.corn;
    if (c.gone || this.place !== 'corn') return null;
    const [p, q] = [[ax - CORN[0], ay - CORN[1]], [x - CORN[0], y - CORN[1]]];
    // right in the middle nobody can say which way you turn
    if (Math.hypot(p[0], p[1]) < 7 || Math.hypot(q[0], q[1]) < 7) return null;
    const a = Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]);
    c.turn += a;
    c.out = Math.min(1, c.out + Math.abs(a) / (Math.PI * 2 * TURNS));
    if (c.out < 1) return 'turn';
    c.gone = true;
    this.held = { lump: null, from: [...CORN], at: [x, y] };
    return 'out';
  }

  /** The handle of the corkscrew jumps to your finger. */
  aimTwist(x: number, y: number): void {
    const a = Math.atan2(y - CORN[1], x - CORN[0]);
    // it has two ends, the closer one comes
    this.corn.turn += Math.atan2(Math.sin(2 * (a - this.corn.turn)), Math.cos(2 * (a - this.corn.turn))) / 2;
  }

  /** Is there cheese under the stick? Then it hangs on it now. */
  grab(x: number, y: number): boolean {
    let best = REACH;
    for (const lump of this.lumps) {
      const d = Math.hypot(lump.x - x, lump.y - y);
      if (lump.out !== null || d >= best) continue;
      best = d;
      this.held = { lump, from: [lump.x, lump.y], at: [x, y] };
    }
    return this.holds;
  }

  /** Returns true when it is out. */
  pull(x: number, y: number): boolean {
    const h = this.held;
    if (!h) return false;
    h.at = [x, y];
    if (!h.lump || h.lump.out !== null || Math.hypot(x - h.from[0], y - h.from[1]) < 24 + h.lump.r * 1.5) return false;
    h.lump.out = this.clock;
    return true;
  }

  /** What is out falls, what is not slips back between the toes. */
  letGo(): void {
    const h = this.held;
    this.held = null;
    if (!h || (h.lump && h.lump.out === null)) return;
    this.falling.push({ x: h.at[0], y: h.at[1], vx: (Math.random() - 0.5) * 80, vy: -90, turn: 0, spin: (Math.random() - 0.5) * 7, life: 0, lump: h.lump });
    if (h.lump && !this.lumpsLeft) this.board = new CheeseBoard(this.lumps, { shavings: !this.zonesLeft, corn: !this.cornIn }, this.calm);
  }

  /** Polish on whatever nail is under the brush. Returns 'nail' when one is finished, null beside the nails. */
  polish(ax: number, ay: number, x: number, y: number, color: string): 'wet' | 'nail' | null {
    let got: 'wet' | 'nail' | null = null;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 4));
    this.nails.forEach((nail, i) => {
      // on a finished nail only another color shows
      if (nail.full && nail.color === color) return;
      const { nail: size } = TOES[i];
      let hit = false;
      for (let k = 1; k <= steps; k++) {
        const [u, v] = toNail(i, lerp(ax, x, k / steps), lerp(ay, y, k / steps));
        if (Math.abs(u) > size[0] + BRUSH || Math.abs(v) > size[1] + BRUSH) continue;
        if (nail.color !== color) {
          nail.color = color;
          nail.full = false;
          for (const s of nail.spots) s.wet = false;
        }
        hit = true;
        for (const s of nail.spots) if (Math.hypot(s.at[0] - u, s.at[1] - v) < BRUSH) s.wet = true;
        onNail(this.coat, i, () => {
          this.coat.clip(nailPath(size));
          this.coat.fillStyle = color;
          this.coat.fill(circle(u, v, BRUSH));
          this.coat.fillStyle = 'rgba(255,255,255,0.2)';
          this.coat.fill(ellipse(u - 1.6, v, 1.2, BRUSH * 0.7));
        });
      }
      if (!hit) return;
      got ??= 'wet';
      if (nail.spots.filter((s) => s.wet).length / nail.spots.length < COVERED) return;
      // the rest runs together by itself
      nail.full = true;
      this.finish(i, color);
      if (!nail.done) got = 'nail';
      nail.done = true;
    });
    return got;
  }

  private finish(i: number, color: string): void {
    const c = this.coat;
    onNail(c, i, () => {
      c.fillStyle = color;
      c.fill(nailPath(TOES[i].nail));
    });
    drawGloss(c, i, 1);
    const { to } = TOES[i];
    this.sparks.push({ x: to[0] - 5, y: to[1] - 16, at: this.clock, size: 15 });
  }

  // ------------------------------------------------------------ time

  /** The smell stays until the cheese is gone. */
  get smelly(): boolean {
    return this.lumpsLeft > 0;
  }

  /** You also see it up close. */
  private get smells(): boolean {
    return this.view > 0 && this.smelly && (this.place === 'whole' || this.place === 'toes');
  }

  get busy(): boolean {
    return this.moving || this.fresh || this.stale || !!this.board || this.falling.length > 0 || this.sparks.length > 0 || this.shavings.busy || (this.corn.gone && this.corn.heal > 0) || (this.view > 0 && this.lumps.some((l) => l.out !== null && this.clock < l.out + 0.7));
  }

  update(dt: number): FeetEvent | null {
    this.clock += dt;
    if (this.view !== this.goal) this.view = clamp(this.view + Math.sign(this.goal - this.view) * (dt / 0.45), 0, 1);
    if (this.way < 1) {
      this.way = Math.min(1, this.way + dt / (this.flips ? 0.8 : 0.55));
      // you never see the other side again
      if (this.way === 1) for (const p of this.stills.keys()) if (!!FRAMES[p].top !== !!FRAMES[this.place].top) this.stills.delete(p);
    }
    for (const z of this.zones) for (const film of [z.crust, z.callus]) if (film.update(dt)) this.stale = true;
    if (this.corn.gone && this.corn.heal > 0) this.corn.heal = Math.max(0, this.corn.heal - dt / 2.4);
    for (const f of this.falling) {
      f.life += dt;
      f.vy += 900 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.turn += f.spin * dt;
    }
    this.falling = this.falling.filter((f) => f.life < 1.1);
    this.sparks = this.sparks.filter((s) => this.clock < s.at + 0.7);
    this.shavings.update(dt);
    this.beat += dt;
    this.fresh = this.smells && !this.calm && this.beat > 1 / 18;
    if (this.fresh) this.beat = 0;
    if (this.board) {
      this.board.update(dt);
      if (!this.board.done) return null;
      this.board = null;
      return 'board-gone';
    }
    return null;
  }

  sparkle(): void {
    // on both feet
    const at: Pt[] = [[92, 372], [172, 392], [237, 380], [297, 356], [150, 250]];
    this.sparks = at.flatMap(([x, y], i) => [x, 2 * MIRROR - x].map((sx) => ({ x: sx, y, at: this.clock + 0.35 + i * 0.12, size: 26 + (i % 3) * 8 })));
  }

  // ------------------------------------------------------------ pictures

  /** The clean foot as it looks at this place. */
  private still(place: Place, w: number, h: number, dpr: number): HTMLCanvasElement {
    const key = `${w} ${h} ${dpr}`;
    if (key !== this.key) {
      this.stills.clear();
      this.key = key;
    }
    let c = this.stills.get(place);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    const ctx = c.getContext('2d')!;
    const { x, y, s } = aim(place, w, h);
    const k = s * dpr;
    ctx.setTransform(k, 0, 0, k, c.width / 2 - x * k, c.height / 2 - y * k);
    setPixelScale(k);
    if (FRAMES[place].top) {
      drawTowel(ctx, x - w / s / 2 - 2, y - h / s / 2 - 2, w / s + 4, h / s + 4);
      for (const other of place === 'both' ? [true, false] : [false]) {
        ctx.save();
        if (other) turned(ctx);
        drawTop(ctx, this.geo.look);
        TOES.forEach((_, i) => drawOldNail(ctx, i));
        ctx.restore();
      }
    } else drawSole(ctx, this.geo.look);
    this.stills.set(place, c);
    return c;
  }

  /** The whole picture, in css pixels. `back` is the salon behind the foot. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, back: CanvasImageSource): void {
    this.stale = false;
    const cam = this.camera(w, h);
    // while it turns you see one side after the other
    const shown = this.way < 0.5 && this.flips ? this.from : this.place;
    const { top } = FRAMES[shown];
    ctx.save();
    ctx.globalAlpha = this.view;
    ctx.drawImage(back, 0, 0, w, h);
    if (!this.calm) ctx.globalAlpha = 1;
    ctx.translate(w / 2, h / 2);
    ctx.scale(cam.s, cam.s);
    ctx.translate(-cam.x, -cam.y);
    setPixelScale(cam.s * dpr);
    // the hard skin is painted very large: seen from far away it would flicker
    if (cam.s * dpr < 2) ctx.imageSmoothingQuality = 'high';
    const lay = (place: Place, alpha: number) => {
      const a = aim(place, w, h);
      ctx.save();
      ctx.globalAlpha *= alpha;
      ctx.drawImage(this.still(place, w, h, dpr), a.x - w / a.s / 2, a.y - h / a.s / 2, w / a.s, h / a.s);
      ctx.restore();
    };
    if (this.way < 1 && !this.flips) {
      // the wide picture lies under both, so there is never a hole
      lay(top ? 'both' : 'whole', 1);
      const k = ease(this.way);
      if (k < 1) lay(this.from, 1 - k);
      lay(this.place, k);
    } else {
      // painted before you see it: no jerk in the middle of the turn
      if (shown !== this.place) this.still(this.place, w, h, dpr);
      lay(shown, 1);
    }
    if (top) this.drawToes(ctx, shown === 'both' || (this.way < 1 && this.from === 'both') || this.place === 'both');
    else this.drawBelow(ctx);
    this.drawHeld(ctx);
    for (const f of this.falling) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.turn);
      if (f.lump) drawCheese(ctx, f.lump.r, f.lump.seed);
      else drawPulledCorn(ctx);
      ctx.restore();
    }
    this.drawSparks(ctx);
    ctx.restore();
    // on the glass
    this.shavings.draw(ctx, w, h, dpr, cam);
    if (this.smells && this.view === 1 && !this.board) {
      const { clock: t } = this;
      ctx.save();
      ctx.translate(w * (0.5 + 0.36 * Math.sin(t * 0.83)), h * (0.42 + 0.17 * Math.sin(t * 1.9 + 1) + 0.03 * Math.sin(t * 9)));
      ctx.rotate(Math.sin(t * 2.3) * 0.7);
      ctx.scale(1.35, 1.35);
      drawFly(ctx, this.calm ? 0 : t);
      ctx.restore();
    }
  }

  private drawBelow(ctx: CanvasRenderingContext2D): void {
    const share = this.zones.reduce((s, z) => s + this.left(z), 0) / this.zones.length;
    if (share > 0) {
      ctx.save();
      ctx.globalAlpha *= share;
      ctx.drawImage(this.grime.canvas, 90, 14, 232, 500);
      ctx.restore();
    }
    for (const z of this.zones) {
      z.callus.draw(ctx);
      z.crust.draw(ctx);
    }
    const { turn, out, gone, heal } = this.corn;
    ctx.save();
    ctx.translate(...CORN);
    if (gone) drawHole(ctx, heal);
    else {
      // the skin around it is red and sore
      const sore = ctx.createRadialGradient(0, 0, CORN_R * 0.8, 0, 0, CORN_R * 2.1);
      sore.addColorStop(0, 'rgba(196,40,52,0.6)');
      sore.addColorStop(1, 'rgba(196,40,52,0)');
      ctx.fillStyle = sore;
      ctx.fill(circle(0, 0, CORN_R * 2.1));
      if (out > 0.02) {
        drawHole(ctx, 1);
        // folds: the skin turns with it
        ctx.strokeStyle = 'rgba(120,28,38,0.4)';
        ctx.lineWidth = 1.3;
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const bend = clamp(turn, -1.5, 1.5) * 0.45;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * CORN_R, Math.sin(a) * CORN_R);
          ctx.quadraticCurveTo(Math.cos(a + bend * 0.3) * CORN_R * 1.5, Math.sin(a + bend * 0.3) * CORN_R * 1.5, Math.cos(a - bend) * CORN_R * 1.95, Math.sin(a - bend) * CORN_R * 1.95);
          ctx.stroke();
        }
      }
      const at = drawCorn(ctx, out, turn);
      if (this.place === 'corn') {
        ctx.translate(...at);
        drawCorkscrew(ctx, turn, this.way);
      }
    }
    ctx.restore();
  }

  private drawToes(ctx: CanvasRenderingContext2D, both: boolean): void {
    for (const other of both ? [true, false] : [false]) {
      ctx.save();
      if (other) turned(ctx);
      const { x, y, w, h } = FRAMES.toes;
      ctx.drawImage(this.coat.canvas, x, y, w, h);
      for (const l of this.lumps) {
        const gone = l.out === null ? 0 : clamp((this.clock - l.out) / 0.6, 0, 1);
        if (gone === 1) continue;
        // where it sat the skin is dark
        const dirt = ctx.createRadialGradient(l.x, l.y, 2, l.x, l.y, l.r * 1.7);
        dirt.addColorStop(0, `rgba(66,52,20,${0.8 * (1 - gone)})`);
        dirt.addColorStop(1, 'rgba(66,52,20,0)');
        ctx.fillStyle = dirt;
        ctx.fill(ellipse(l.x, l.y, l.r * 1.25, l.r * 1.7));
      }
      for (const l of this.lumps) {
        if (l.out !== null || l === this.held?.lump) continue;
        ctx.save();
        ctx.translate(l.x, l.y);
        drawCheese(ctx, l.r, l.seed);
        ctx.restore();
      }
      if (this.smells) for (const [i, l] of this.lumps.entries()) if (l.out === null && i % 2 === 0) drawStink(ctx, l.x + 4, l.y - 18, 92, this.calm ? i : this.clock + i * 1.7, 0.85);
      ctx.restore();
    }
  }

  private drawHeld(ctx: CanvasRenderingContext2D): void {
    const h = this.held;
    if (!h) return;
    const { lump: l, at, from } = h;
    if (!l) {
      // the corn hangs on its corkscrew
      ctx.save();
      ctx.translate(at[0], at[1]);
      drawPulledCorn(ctx);
      drawCorkscrew(ctx, 0, 1);
      ctx.restore();
      return;
    }
    const cheese = (x: number, y: number, r: number) => {
      ctx.save();
      ctx.translate(x, y);
      drawCheese(ctx, r, l.seed);
      ctx.restore();
    };
    if (l.out !== null) return cheese(...at, l.r);
    // like hot cheese: long threads
    const k = clamp(Math.hypot(at[0] - from[0], at[1] - from[1]) / (24 + l.r * 1.5), 0, 1);
    ctx.fillStyle = rgba(cheeseThread(false), 0.95);
    ctx.fill(ellipse(l.x, l.y, l.r * (0.8 - 0.35 * k), l.r * (1 - 0.35 * k)));
    drawThreads(ctx, from, at, l.r, 0, k, cheeseThread);
    cheese(lerp(l.x, at[0], 0.35 + 0.65 * k), lerp(l.y, at[1], 0.35 + 0.65 * k), l.r * (0.74 + 0.26 * k));
  }

  private drawSparks(ctx: CanvasRenderingContext2D): void {
    for (const s of this.sparks) {
      const t = (this.clock - s.at) / 0.7;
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
}

/** While she sits there you only smell them: it comes up left and right of her, and a fly likes it. In face space. */
export function drawFootSmell(ctx: CanvasRenderingContext2D, t: number): void {
  for (const [x, y, tall, k] of [[44, 420, 150, 0.4], [72, 380, 110, 3], [330, 392, 120, 5], [360, 424, 160, 2.2]]) drawStink(ctx, x, y, tall, t * 0.8 + k);
  ctx.save();
  ctx.translate(200 + Math.cos(t * 0.9) * 170, 250 + Math.sin(t * 1.7) * 60);
  ctx.rotate(Math.sin(t * 2.1) * 0.6);
  ctx.scale(1.5, 1.5);
  drawFly(ctx, t);
  ctx.restore();
}

// ------------------------------------------------------------------ helpers

const ease = (t: number) => t * t * (3 - 2 * t);

/** The camera for one place: its frame fills the free part of the mirror. */
function aim(place: Place, w: number, h: number): { x: number; y: number; s: number } {
  const f = FRAMES[place];
  // in a very low mirror the foot needs the room more than the notes do
  const [note, hint] = place === 'whole' || place === 'both' ? [8, 8] : [Math.min(NOTE, h * 0.32), Math.min(HINT, h * 0.18)];
  const s = Math.min(w / f.w, (h - note - hint) / f.h);
  return { x: f.x + f.w / 2, y: f.y + f.h / 2 - (note - hint) / 2 / s, s };
}

function turned(ctx: CanvasRenderingContext2D): void {
  ctx.translate(2 * MIRROR, 0);
  ctx.scale(-1, 1);
}

/** A canvas for one part of the foot, in its units. */
function plate({ x, y, w, h }: Box, q: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = Math.round(w * q);
  c.height = Math.round(h * q);
  const ctx = c.getContext('2d')!;
  ctx.setTransform(q, 0, 0, q, -x * q, -y * q);
  return ctx;
}

function inside(shape: Path2D, box: Box, step: number): Pt[] {
  const out: Pt[] = [];
  const probe = document.createElement('canvas').getContext('2d')!;
  for (let y = box.y + step / 2; y < box.y + box.h; y += step) for (let x = box.x + step / 2; x < box.x + box.w; x += step) if (probe.isPointInPath(shape, x, y)) out.push([x, y]);
  return out;
}

/** Black from walking barefoot. It fades while you rasp. */
function paintGrime(ctx: CanvasRenderingContext2D, r: () => number): void {
  const smudge = (x: number, y: number, rx: number, ry: number, a: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, `rgba(52,40,30,${a})`);
    g.addColorStop(0.6, `rgba(52,40,30,${a * 0.6})`);
    g.addColorStop(1, 'rgba(52,40,30,0)');
    ctx.fillStyle = g;
    ctx.fill(circle(0, 0, rx));
    ctx.restore();
  };
  for (const [x, y, s] of [[146, 74, 27], [198, 60, 15], [234, 67, 14], [267, 83, 13], [297, 108, 12]]) smudge(x, y, s, s * 1.15, 0.6);
  smudge(204, 182, 92, 56, 0.5);
  smudge(204, 436, 60, 60, 0.5);
  smudge(256, 300, 22, 90, 0.42);
  for (let i = 0; i < 70; i++) {
    const [x, y] = [range(r, 124, 280), range(r, 130, 480)];
    ctx.fillStyle = `rgba(40,30,22,${range(r, 0.15, 0.5)})`;
    ctx.fill(ellipse(x, y, range(r, 0.6, 2.4), range(r, 0.5, 1.3), r() * 3));
  }
}

/** Hard skin falls like grated cheese and lies in a heap at the bottom of the mirror. All in css pixels. */
class Shavings {
  private flying: { x: number; y: number; vx: number; vy: number; turn: number; spin: number; size: number; seed: number }[] = [];
  /** came off, but nobody has seen it yet */
  private waiting: { n: number; x: number; y: number } = { n: 0, x: 0, y: 0 };
  private heap: { ctx: CanvasRenderingContext2D; key: string } | null = null;
  private tops: number[] = [];
  private h = 0;
  /** the heap is swept off the mirror */
  private gone = 1;

  constructor(private calm: boolean) {}

  add(n: number, x: number, y: number): void {
    this.waiting = { n: this.waiting.n + n, x, y };
  }

  sweep(): void {
    this.flying = [];
    if (this.gone === 1) this.gone = 0.999;
  }

  get busy(): boolean {
    return this.flying.length > 0 || this.waiting.n >= 1 || (this.gone > 0 && this.gone < 1);
  }

  update(dt: number): void {
    if (this.gone < 1 && this.gone > 0) {
      this.gone = Math.max(0, this.gone - dt / 0.4);
      if (!this.gone) {
        this.heap = null;
        this.tops = [];
      }
    }
    for (const f of this.flying) {
      f.vy += 1300 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.turn += f.spin * dt;
    }
    if (!this.heap) return;
    this.flying = this.flying.filter((f) => {
      const col = Math.floor(f.x / 12);
      const top = this.tops[col] ?? 0;
      if (f.y < this.h - top - f.size * 0.4) return true;
      this.land(f, col);
      return false;
    });
  }

  private land(f: { x: number; size: number; turn: number; seed: number }, col: number): void {
    const top = this.tops[col] ?? 0;
    const c = this.heap!.ctx;
    c.save();
    c.translate(f.x, this.h - top - f.size * 0.3);
    c.rotate(f.turn);
    drawFlake(c, f.size, f.seed);
    c.restore();
    // never so high that it hides the foot
    for (const [i, k] of [[col - 1, 0.12], [col, 0.3], [col + 1, 0.12]]) this.tops[i] = Math.min(30, (this.tops[i] ?? 0) + f.size * k);
  }

  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, cam: { x: number; y: number; s: number }): void {
    this.h = h;
    const key = `${w} ${h} ${dpr}`;
    if (this.waiting.n >= 1 && this.heap?.key !== key) {
      const c = document.createElement('canvas');
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      const heap = c.getContext('2d')!;
      heap.scale(dpr, dpr);
      this.heap = { ctx: heap, key };
      this.tops = [];
      this.gone = 1;
    }
    const { waiting } = this;
    while (waiting.n >= 1) {
      waiting.n--;
      const [x, y] = [(waiting.x - cam.x) * cam.s + w / 2, (waiting.y - cam.y) * cam.s + h / 2];
      const size = range(Math.random, 5, 9.5);
      const f = { x: this.calm ? Math.random() * w : x + (Math.random() - 0.5) * 30, y: y + 8, vx: (Math.random() - 0.5) * 150, vy: range(Math.random, -170, 10), turn: Math.random() * 6, spin: (Math.random() - 0.5) * 14, size, seed: Math.floor(Math.random() * 100) };
      if (this.calm) this.land(f, Math.floor(f.x / 12));
      else if (this.flying.length < 70) this.flying.push(f);
    }
    if (this.heap && this.heap.key === key && this.gone > 0) ctx.drawImage(this.heap.ctx.canvas, 0, this.gone < 1 ? (1 - this.gone) * 60 : 0, w, h);
    for (const f of this.flying) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.turn);
      drawFlake(ctx, f.size, f.seed);
      ctx.restore();
    }
  }
}
