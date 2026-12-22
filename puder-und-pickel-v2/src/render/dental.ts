// The mouth of a customer with dirty teeth: what is still in it, and what already came out.

import { circle, clamp, ellipse, lerp, smoothOpen, type Pt } from './geom';
import { CX, type FaceGeo } from './face';
import { edgeOfGap, paintLips, smileLips, type Lips } from './mouth';
import { Row, sheet } from './teeth';
import { BITS, Bowl, THREAD, bubble, crumbColor, drawBit, drawCrust, type BitKind } from './leftovers';
import { GOO_COLORS, type Goo } from './goo';
import { darken, lighten, mix, rgba } from '../game/color';
import { makeRng, range, shuffle, type Rng } from '../game/rng';

/** What there is to do, in this order. */
export const STEPS = ['stocher', 'kratzer', 'buerste', 'wasser', 'licht'] as const;
export type Step = (typeof STEPS)[number];

/** How much each step counts for the order. Rinsing has to happen anyway. */
const WORTH = { bits: 0.2, crusts: 0.25, plaque: 0.25, yellow: 0.3 };
/** So little left that the rest goes by itself. */
const ENOUGH = 0.07;

const REACH = 10; // how far beside a leftover you may touch
const TUG = 15; // how far you have to pull it
const SCRATCH = 21; // face units of scraping for one crust
const BRUSH_R = 7.6;
const LIGHT_R = 15;
const RINSE = { pour: 0.6, spit: 2.1, end: 2.5 };

const FOAM = { x: 146, w: 108, up: 32, h: 84, q: 5 };
/** the part of the face that you see between the lips */
const INSIDE = { x: CX - 46, w: 92, up: 20, h: 48 };

interface Bit {
  kind: BitKind;
  row: 0 | 1;
  x: number;
  v: number;
  turn: number;
  size: number;
  out: boolean;
}

interface Crust {
  row: 0 | 1;
  x: number;
  w: number;
  seed: number;
  left: number;
  /** the gum bleeds a little where it was */
  blood: number;
}

export class Dental {
  /** 0 a smile .. 1 wide open */
  open = 0;
  /** what is between the lips, painted again only when something changed */
  private inside: CanvasRenderingContext2D;
  private stale = true;
  bowl: Bowl | null = null;
  /** upper and lower teeth */
  readonly rows: [Row, Row];
  private goal = 0;
  private bits: Bit[] = [];
  private crusts: Crust[] = [];
  private held: { bit: Bit; from: Pt; at: Pt } | null = null;
  /** pulled out and falling, crumbs of tartar */
  private falling: { x: number; y: number; vx: number; vy: number; turn: number; life: number; kind?: BitKind; r: number; color: string }[] = [];
  /** saliva between the teeth when the mouth opens */
  private threads: { x: number; dx: number; sag: number; life: number }[] = [];
  private foam: CanvasRenderingContext2D;
  /** foam that runs over the lip */
  private runs: { x: number; y: number; end: number; color: string }[] = [];
  private bubbles = 0;
  private foamFade = 1;
  /** seconds since she took the water, null when she does not rinse */
  private rinsing: number | null = null;
  private breath = 0;
  private sparks: { x: number; y: number; at: number; size: number }[] = [];
  private lipsNow: Lips;
  private got: BitKind[] = [];

  constructor(
    private geo: FaceGeo,
    private goo: Goo | null,
    private calm: boolean,
  ) {
    this.lipsNow = geo.lips;
    this.inside = sheet(INSIDE.x, geo.lips.y - INSIDE.up, INSIDE.w, INSIDE.h);
    const r = makeRng((geo.look.seed ^ 0x7ee7) >>> 0);
    this.rows = [new Row(true, r), new Row(false, r)];
    this.placeCrusts(r);
    this.placeBits(r);
    this.foam = sheet(FOAM.x, geo.lips.y - FOAM.up, FOAM.w, FOAM.h, FOAM.q);
  }

  private placeCrusts(r: Rng): void {
    ([[0, 4], [1, 5]] as const).forEach(([row, n]) => {
      for (const x of shuffle(r, this.rows[row].gaps).slice(0, n)) this.crusts.push({ row, x: x + range(r, -0.8, 0.8), w: range(r, 7.2, 9), seed: Math.floor(r() * 1e6), left: 1, blood: 0 });
    });
  }

  private placeBits(r: Rng): void {
    const kinds = shuffle(r, BITS);
    // spinach on a front tooth: you see it from far away
    const spots: { row: 0 | 1; x: number; v: number }[] = [
      { row: 0, x: (r() < 0.5 ? -1 : 1) * range(r, 4, 7), v: range(r, 8, 9.5) },
      { row: 0, x: -this.rows[0].gaps[6], v: 9 },
      { row: 0, x: this.rows[0].gaps[7], v: 8 },
      { row: 1, x: -this.rows[1].gaps[6], v: 7.5 },
      { row: 1, x: this.rows[1].gaps[5], v: 7 },
    ];
    this.bits = ['spinat' as const, ...kinds.filter((k) => k !== 'spinat')].map((kind, i) => {
      const { row, x, v } = spots[i];
      return { kind, row, x, v: v + this.rows[row].bend(x), turn: range(r, -0.5, 0.5), size: range(r, 0.82, 1), out: false };
    });
  }

  // ------------------------------------------------------------ what is left

  get bitsLeft(): number {
    return this.bits.filter((b) => !b.out).length;
  }

  get crustsLeft(): number {
    return this.crusts.filter((c) => c.left > 0).length;
  }

  /** 1 full of plaque .. 0 clean */
  get plaque(): number {
    return (this.rows[0].plaque.left + this.rows[1].plaque.left) / 2;
  }

  get yellow(): number {
    return (this.rows[0].yellow.left + this.rows[1].yellow.left) / 2;
  }

  get foamy(): boolean {
    return this.bubbles > 0 || this.crusts.some((c) => c.blood > 0);
  }

  get rinses(): boolean {
    return this.rinsing !== null;
  }

  /** what came out last */
  get lastBit(): BitKind | undefined {
    return this.got[this.got.length - 1];
  }

  /** What to do next, null when everything is clean and white. */
  get step(): Step | null {
    if (this.bitsLeft) return 'stocher';
    if (this.crustsLeft) return 'kratzer';
    if (this.plaque) return 'buerste';
    if (this.foamy || this.rinses) return 'wasser';
    return this.yellow ? 'licht' : null;
  }

  /** 0 as she came .. 1 clean and white */
  get state(): number {
    const { bits, crusts, plaque, yellow } = WORTH;
    return (
      bits * (1 - this.bitsLeft / this.bits.length) + crusts * (1 - this.crustsLeft / this.crusts.length) + plaque * (1 - this.plaque) + yellow * (1 - this.yellow)
    );
  }

  // ------------------------------------------------------------ hands in the mouth

  openTo(goal: 0 | 1): void {
    if (goal && !this.goal && this.plaque > 0.5) {
      this.breath = this.calm ? 0 : 2.6;
      this.threads = [-24, -13.5, -5, 8.5, 17, 28].map((x) => ({ x, dx: (Math.random() - 0.5) * 7, sag: 1 + Math.random() * 2.5, life: 1 }));
    }
    this.goal = goal;
    if (goal) return;
    this.held = null;
    this.breath = 0;
  }

  /** Something on this row looks different now. */
  private changed(row: 0 | 1): void {
    this.rows[row].stale = true;
    this.stale = true;
  }

  private spot(b: { row: 0 | 1; x: number }, v: number): Pt {
    return this.rows[b.row].toFace(b.x, v, this.geo.lips.y, this.open);
  }

  /** Saliva tears where something touches it. */
  private touch(x: number): void {
    for (const t of this.threads) if (Math.abs(CX + t.x - x) < 6) t.life = Math.min(t.life, 0.99);
  }

  grab(x: number, y: number): boolean {
    this.touch(x);
    let best = REACH;
    this.held = null;
    for (const bit of this.bits) {
      if (bit.out) continue;
      const from = this.spot(bit, bit.v);
      const d = Math.hypot(from[0] - x, from[1] - y);
      if (d < best) {
        best = d;
        this.held = { bit, from, at: [x, y] };
      }
    }
    if (this.held) this.changed(this.held.bit.row);
    return this.held !== null;
  }

  /** Returns true when it comes out. */
  pull(x: number, y: number): boolean {
    const h = this.held;
    if (!h) return false;
    h.at = [x, y];
    if (h.bit.out || Math.hypot(x - h.from[0], y - h.from[1]) < TUG) return false;
    h.bit.out = true;
    this.got.push(h.bit.kind);
    return true;
  }

  /** What is out falls, what is not slips back between the teeth. */
  letGo(): void {
    const h = this.held;
    this.held = null;
    if (h) this.changed(h.bit.row);
    if (h?.bit.out) this.falling.push({ x: h.at[0], y: h.at[1], vx: (Math.random() - 0.5) * 50, vy: -40, turn: h.bit.turn, life: 0, kind: h.bit.kind, r: h.bit.size, color: '' });
  }

  /** The hook over the tartar. Returns how many crusts broke off, null when there was none. */
  scrape(ax: number, ay: number, x: number, y: number): number | null {
    this.touch(x);
    const way = Math.min(8, Math.hypot(x - ax, y - ay));
    let hit = false;
    let broken = 0;
    for (const c of this.crusts) {
      if (c.left <= 0) continue;
      const [cx, cy] = this.spot(c, this.rows[c.row].bend(c.x) + 1.4);
      if (Math.abs(x - cx) > c.w * 0.62 + 2 || Math.abs(y - cy) > 6) continue;
      hit = true;
      this.changed(c.row);
      c.left -= way / SCRATCH;
      if (Math.random() < way * 0.16) this.crumble(x, y, 1);
      if (c.left > 0) continue;
      broken++;
      c.left = 0;
      this.crumble(cx, cy, 7);
      if (Math.random() < 0.6) c.blood = 1;
    }
    return hit ? broken : null;
  }

  private crumble(x: number, y: number, n: number): void {
    for (let i = 0; i < n; i++)
      this.falling.push({ x: x + (Math.random() - 0.5) * 6, y: y + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 70, vy: -20 - Math.random() * 50, turn: 0, life: 0, r: 0.45 + Math.random() * (n > 1 ? 1.3 : 0.6), color: crumbColor() });
  }

  /** Returns how much came off, null beside the teeth. */
  brush(ax: number, ay: number, x: number, y: number): number | null {
    this.touch(x);
    const { y: lipY } = this.geo.lips;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 2.4));
    let got = 0;
    let on = false;
    for (let i = 1; i <= steps; i++) {
      const [bx, by] = [lerp(ax, x, i / steps), lerp(ay, y, i / steps)];
      for (const i of [0, 1] as const) {
        const row = this.rows[i];
        const [rx, v] = row.toRow(bx, by, lipY, this.open);
        if (!row.near(rx, v)) continue;
        on = true;
        this.changed(i);
        got += row.plaque.rub(rx, v, BRUSH_R, 0.24) / 2;
        if (row.plaque.left < ENOUGH) row.plaque.clear();
      }
      if (on && Math.hypot(x - ax, y - ay) > 0.4) this.lather(bx, by);
    }
    return on ? got : null;
  }

  /** Foam: pushed away under the brush, new bubbles around it. The dirtier the teeth, the browner. */
  private lather(x: number, y: number): void {
    const c = this.foam;
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = 'rgba(0,0,0,0.5)';
    c.fill(circle(x, y, 4.8));
    c.globalCompositeOperation = 'source-over';
    const bloody = this.crusts.some((k) => k.blood > 0) && Math.random() < 0.2;
    const color = bloody ? '#F0BDB6' : mix('#FFFFFF', '#C2AE58', 0.06 + 0.62 * this.plaque * Math.random());
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 5 + Math.random() * 3.4;
      this.froth(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 1.2 + Math.random() * 1.6, color);
    }
    const before = this.bubbles;
    this.bubbles++;
    // now and then some runs over the lip and down the chin
    if (Math.floor(this.bubbles / 34) > Math.floor(before / 34) && this.runs.length < 5) {
      const L = this.lipsNow;
      this.runs.push({ x: CX + (Math.random() - 0.5) * 48, y: L.y + L.lit - 5, end: L.y + L.lit + 7 + Math.random() * 13, color });
    }
  }

  /** A soft dab of foam: many of them make one cloud with one rim. Now and then a bubble. */
  private froth(x: number, y: number, r: number, color: string): void {
    const c = this.foam;
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.4, 0, x, y, r);
    g.addColorStop(0.3, lighten(color, 0.5));
    g.addColorStop(1, mix(color, darken(color, 0.32), 0.2));
    c.fillStyle = g;
    c.fill(circle(x, y, r));
    // the rim goes behind what is there already
    c.globalCompositeOperation = 'destination-over';
    c.fillStyle = darken(color, 0.32);
    c.fill(circle(x + 0.1, y + 0.35, r + 0.3));
    c.globalCompositeOperation = 'source-over';
    if (Math.random() < 0.16) bubble(c, x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r, 0.3 + Math.random() * 0.7, color);
  }

  /** The blue light bleaches where it shines. Returns how much, null beside the teeth. */
  shine(x: number, y: number, dt: number): number | null {
    let got: number | null = null;
    for (const i of [0, 1] as const) {
      const row = this.rows[i];
      const [rx, v] = row.toRow(x, y, this.geo.lips.y, this.open);
      if (!row.near(rx, v, 6)) continue;
      this.changed(i);
      got = (got ?? 0) + row.yellow.rub(rx, v, LIGHT_R, 1 - Math.exp(-dt * 4.6)) / 2;
      if (row.yellow.left < ENOUGH) row.yellow.clear();
    }
    return got;
  }

  rinse(): void {
    if (this.rinsing === null) this.rinsing = 0;
  }

  sparkle(): void {
    if (this.calm) return;
    const { y } = this.geo.lips;
    this.sparks = [[-17, 0], [6, 0.18], [21, 0.36], [-6, 0.62]].map(([x, at]) => ({ x: CX + x, y: y + 4 - Math.abs(x) * 0.12, at: -at, size: 5 + Math.random() * 3 }));
  }

  // ------------------------------------------------------------ time

  get busy(): boolean {
    return (
      this.open !== this.goal || this.rinsing !== null || this.falling.length > 0 || this.breath > 0 || this.bowl !== null || this.sparks.length > 0 || this.runs.some((r) => r.y < r.end) || this.foamFade < 1 || this.moving
    );
  }
  private moving = false;

  update(dt: number): 'gulp' | 'spit' | 'bowl-gone' | null {
    let event: 'gulp' | 'spit' | 'bowl-gone' | null = null;
    if (this.open !== this.goal) {
      this.open = clamp(this.open + Math.sign(this.goal - this.open) * dt * 2.4, 0, 1);
      this.lipsNow = this.open ? smileLips(this.geo.look, this.geo.lips.y, this.ajar) : this.geo.lips;
      this.stale = true;
    }
    this.breath = Math.max(0, this.breath - dt);
    this.moving = false;
    for (const i of [0, 1] as const)
      for (const film of [this.rows[i].plaque, this.rows[i].yellow])
        if (film.update(dt)) {
          this.moving = true;
          this.changed(i);
        }
    for (const t of this.threads)
      if (t.life < 1) {
        t.life -= dt * 3.4;
        this.moving = this.stale = true;
      }
    this.threads = this.threads.filter((t) => t.life > 0);
    this.falling = this.falling.filter((f) => {
      f.life += dt;
      f.vy += 460 * dt;
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.turn += dt * 5;
      return f.life < 1.1;
    });
    for (const run of this.runs) {
      if (run.y >= run.end) continue;
      run.y += dt * 9;
      this.froth(run.x + Math.sin(run.y * 0.3) * 0.8, run.y, 2 - 0.8 * Math.random() ** 2, run.color);
    }
    for (const s of this.sparks) s.at += dt * 1.7;
    this.sparks = this.sparks.filter((s) => s.at < 1);
    if (this.bowl) {
      this.bowl.update(dt);
      if (this.bowl.done) {
        this.bowl = null;
        event = 'bowl-gone';
      }
    }
    if (this.foamFade < 1) {
      this.foamFade = Math.max(0, this.foamFade - dt * 3);
      if (this.foamFade <= 0) this.wash();
    }
    if (this.rinsing !== null) {
      const before = this.rinsing;
      this.rinsing += dt;
      if (before < RINSE.pour && this.rinsing >= RINSE.pour) event = 'gulp';
      if (before < RINSE.spit && this.rinsing >= RINSE.spit) {
        event = 'spit';
        this.foamFade = 0.99;
        const { y } = this.geo.lips;
        this.goo?.spurt(CX, y + 4, 'spucke', 15, 1.15, 0.7);
      }
      if (this.rinsing >= RINSE.end) {
        this.rinsing = null;
        this.bowl = new Bowl(this.got, this.calm);
        this.got = [];
      }
      this.lipsNow = smileLips(this.geo.look, this.geo.lips.y, this.ajar);
      this.stale = true;
    }
    return event;
  }

  /** The mouth is clean of everything loose. */
  private wash(): void {
    this.foam.clearRect(FOAM.x, this.geo.lips.y - FOAM.up, FOAM.w, FOAM.h);
    this.runs = [];
    this.bubbles = 0;
    this.foamFade = 1;
    this.threads = [];
    for (const k of this.crusts) k.blood = 0;
    this.changed(0);
    this.changed(1);
  }

  /** While she gargles and spits the mouth is not wide open. */
  private get ajar(): number {
    const t = this.rinsing;
    if (t === null) return this.open * this.open * (3 - 2 * this.open);
    if (t < RINSE.pour) return 1 - 0.12 * (t / RINSE.pour);
    if (t < RINSE.spit - 0.2) return 0.88 + (this.calm ? 0 : Math.sin(t * 34) * 0.035);
    const k = clamp((t - RINSE.spit + 0.2) / 0.2, 0, 1);
    return t < RINSE.spit ? lerp(0.88, 0.4, k) : lerp(0.4, 1, (t - RINSE.spit) / (RINSE.end - RINSE.spit));
  }

  // ------------------------------------------------------------ drawing

  /** In face space, over the skin. The make-up comes on top of it. */
  draw(ctx: CanvasRenderingContext2D): void {
    const L = this.lipsNow;
    const wide = this.open ? this.ajar : 0;
    const skin = this.geo.look.skin;
    if (this.stale) this.paintInside(L, wide);
    ctx.save();
    ctx.imageSmoothingQuality = 'medium'; // from far away it gets a lot smaller
    ctx.drawImage(this.inside.canvas, INSIDE.x, L.y - INSIDE.up, INSIDE.w, INSIDE.h);
    ctx.restore();
    if (wide > 0) {
      // the skin folds beside the open mouth
      ctx.strokeStyle = rgba(darken(skin.shade, 0.1), 0.75 * wide);
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) ctx.stroke(smoothOpen([[CX + side * 27, L.y - 27], [CX + side * 45, L.y - 19], [CX + side * 51.5, L.y - 2], [CX + side * 49.5, L.y + 15]]));
      paintLips(ctx, L, skin, wide);
      this.drawFoam(ctx, L.y);
    } else edgeOfGap(ctx, L.gap!, darken(skin.lip, 0.5));
  }

  private paintInside(L: Lips, wide: number): void {
    this.stale = false;
    const ctx = this.inside;
    const sore = clamp(0.25 * Number(this.crustsLeft > 0) + 0.85 * this.plaque, 0, 1);
    ctx.fillStyle = '#2A060C';
    ctx.fillRect(INSIDE.x, L.y - INSIDE.up, INSIDE.w, INSIDE.h);
    if (wide > 0.2) this.drawTongue(ctx, L.y);
    for (const i of [1, 0] as const) this.rows[i].draw(ctx, L.y, wide, sore, (c) => this.drawDirt(c, i));
    if (wide > 0.1) this.drawThreads(ctx, L.y, wide);
    this.shade(ctx, L);
    if (this.rinsing !== null) this.drawWater(ctx, L, this.rinsing);
    // cut out the opening: a lot faster than a clip around all of this
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = '#000000';
    ctx.fill(L.gap!);
    ctx.globalCompositeOperation = 'source-over';
  }

  private drawFoam(ctx: CanvasRenderingContext2D, y: number): void {
    if (!this.bubbles) return;
    ctx.save();
    ctx.globalAlpha = this.foamFade;
    ctx.drawImage(this.foam.canvas, FOAM.x, y - FOAM.up, FOAM.w, FOAM.h);
    ctx.restore();
  }

  /** In the measure of the row: tartar, blood, leftovers. */
  private drawDirt(ctx: CanvasRenderingContext2D, row: 0 | 1): void {
    const bend = (x: number) => this.rows[row].bend(x);
    for (const c of this.crusts) {
      if (c.row !== row) continue;
      if (c.blood > 0) {
        const b = GOO_COLORS.blood;
        ctx.fillStyle = b.base;
        ctx.fill(ellipse(c.x, bend(c.x) + 2.6, 1.7, 1.3));
        ctx.fill(ellipse(c.x + 0.4, bend(c.x) + 5.2, 0.7, 3));
        ctx.fill(circle(c.x + 0.4, bend(c.x) + 8, 1));
        ctx.fillStyle = b.light;
        ctx.fill(circle(c.x - 0.4, bend(c.x) + 2.2, 0.45));
      }
      if (c.left <= 0) continue;
      ctx.save();
      ctx.translate(c.x, bend(c.x) + 1.2);
      if (row === 1) ctx.scale(1, -1);
      drawCrust(ctx, c.w, c.seed, c.left);
      ctx.restore();
    }
    for (const b of this.bits) {
      if (b.row !== row || b.out || this.held?.bit === b) continue;
      ctx.save();
      ctx.translate(b.x, b.v);
      if (row === 1) ctx.scale(1, -1);
      ctx.rotate(b.turn);
      ctx.scale(b.size, b.size);
      drawBit(ctx, b.kind);
      ctx.restore();
    }
  }

  private drawTongue(ctx: CanvasRenderingContext2D, y: number): void {
    const top = y + 4.4;
    ctx.fillStyle = '#7E2A38';
    ctx.fill(ellipse(CX, top + 13, 30, 13.6));
    ctx.fillStyle = '#C9636F';
    ctx.fill(ellipse(CX, top + 14, 29, 13));
    // a furry yellow coat, it goes with the plaque
    const coat = this.plaque;
    if (coat > 0) {
      ctx.fillStyle = rgba('#D3C88F', 0.75 * coat);
      ctx.fill(ellipse(CX, top + 14, 22, 12.4));
      ctx.fillStyle = rgba('#8E8240', 0.7 * coat);
      for (let i = -9; i <= 9; i++) ctx.fill(circle(CX + i * 2.3, top + 3.4 + (i % 3) * 0.8, 0.45));
    }
    ctx.strokeStyle = 'rgba(110,30,45,0.6)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(CX, top + 1.4);
    ctx.lineTo(CX + 0.6, top + 12);
    ctx.stroke();
  }

  /** Saliva that sticks to both rows. */
  private drawThreads(ctx: CanvasRenderingContext2D, y: number, wide: number): void {
    ctx.lineCap = 'round';
    for (const t of this.threads) {
      const [x0, y0] = this.rows[0].toFace(t.x, 10.6 + this.rows[0].bend(t.x), y, wide);
      const [x1, y1] = this.rows[1].toFace(t.x + t.dx, 8.6 + this.rows[1].bend(t.x), y, wide);
      const strand = (k: number, a: Pt, b: Pt) => {
        ctx.strokeStyle = 'rgba(214,206,140,0.85)';
        ctx.lineWidth = k;
        ctx.stroke(smoothOpen([a, [(a[0] + b[0]) / 2 + t.sag, (a[1] + b[1]) / 2 + 0.6], b]));
      };
      if (t.life >= 1) {
        strand(1.1 - 0.55 * wide, [x0, y0], [x1, y1]);
        ctx.fillStyle = 'rgba(232,226,170,0.95)';
        ctx.fill(ellipse(lerp(x0, x1, 0.45) + t.sag * 0.8, lerp(y0, y1, 0.5), 0.7, 1.1));
      } else {
        // torn: both ends pull back
        strand(0.7, [x0, y0], [x0 + 0.3, lerp(y0, y1, 0.45 * t.life)]);
        strand(0.7, [x1, y1], [x1, lerp(y1, y0, 0.4 * t.life)]);
      }
      ctx.fillStyle = 'rgba(214,206,140,0.9)';
      ctx.fill(ellipse(x0, y0, 1.5, 0.8));
      ctx.fill(ellipse(x1, y1, 1.5, 0.8));
    }
  }

  /** Dark towards the cheeks and under the upper lip. */
  private shade(ctx: CanvasRenderingContext2D, L: Lips): void {
    const side = ctx.createLinearGradient(CX - L.w, 0, CX + L.w, 0);
    side.addColorStop(0, 'rgba(42,6,14,0.85)');
    side.addColorStop(0.24, 'rgba(42,6,14,0.16)');
    side.addColorStop(0.36, 'rgba(42,6,14,0)');
    side.addColorStop(0.68, 'rgba(42,6,14,0)');
    side.addColorStop(0.8, 'rgba(42,6,14,0.2)');
    side.addColorStop(1, 'rgba(42,6,14,0.88)');
    ctx.fillStyle = side;
    ctx.fillRect(INSIDE.x, L.y - INSIDE.up, INSIDE.w, INSIDE.h);
    ctx.save();
    ctx.translate(0, 1.6);
    ctx.strokeStyle = 'rgba(42,6,14,0.3)';
    ctx.lineWidth = 4.6;
    ctx.stroke(L.gap!);
    ctx.restore();
  }

  private drawWater(ctx: CanvasRenderingContext2D, L: Lips, t: number): void {
    const full = clamp(t / RINSE.pour, 0, 1) * (1 - clamp((t - RINSE.spit) / 0.12, 0, 1));
    if (full <= 0) return;
    const dirty = clamp((t - RINSE.pour) / 0.8, 0, 1);
    const floor = L.y + 28;
    const top = floor - 40 * full;
    const wave = (x: number) => (this.calm ? 0 : Math.sin(x * 0.32 + t * 21) * 0.9 + Math.sin(x * 0.17 - t * 13) * 0.9);
    ctx.beginPath();
    ctx.moveTo(CX - 50, floor + 10);
    for (let x = -50; x <= 50; x += 4) ctx.lineTo(CX + x, top + wave(x));
    ctx.lineTo(CX + 50, floor + 10);
    ctx.closePath();
    ctx.fillStyle = rgba(mix('#BFE3EA', '#A79A4C', dirty), 0.62 + 0.24 * dirty);
    ctx.fill();
    for (let i = 0; i < 30; i++) {
      const k = (t * (0.9 + (i % 5) * 0.22) + i * 0.37) % 1;
      const x = CX + (((i * 53) % 78) - 39) + Math.sin(t * 9 + i) * 1.2;
      bubble(ctx, x, lerp(floor, top + 1, k), 0.6 + ((i * 7) % 5) * 0.42, mix('#F4FBFC', '#DCD29A', dirty));
    }
  }

  /** Over everything on the face. */
  drawOver(ctx: CanvasRenderingContext2D): void {
    const h = this.held;
    if (h) {
      const { bit, from, at } = h;
      const pullX = at[0] - from[0];
      const pullY = at[1] - from[1];
      // it does not want to come out
      const k = bit.out ? 1 : 0.42;
      const [x, y] = [from[0] + pullX * k, from[1] + pullY * k];
      const far = Math.hypot(x - from[0], y - from[1]);
      if (far < 46) {
        ctx.lineCap = 'round';
        for (let i = -1; i <= 1; i++) {
          ctx.strokeStyle = rgba(THREAD[bit.kind], 0.9);
          ctx.lineWidth = Math.max(0.3, (bit.kind === 'kaugummi' ? 2.2 : 1.2) - far * 0.035);
          ctx.stroke(smoothOpen([[from[0] + i * 2.4, from[1]], [(from[0] + x) / 2 + i * 0.8, (from[1] + y) / 2 + 1.4 + Math.abs(i)], [x + i * 1.6, y]]));
        }
      }
      this.drawLoose(ctx, bit.kind, x, y, bit.turn + pullX * 0.012, bit.size);
    }
    for (const f of this.falling) {
      if (f.kind) this.drawLoose(ctx, f.kind, f.x, f.y, f.turn, f.r);
      else {
        ctx.fillStyle = f.color;
        ctx.fill(ellipse(f.x, f.y, f.r, f.r * 0.7, f.turn));
      }
    }
    if (this.rinsing !== null && this.rinsing < RINSE.pour) this.drawGlassOfWater(ctx, this.rinsing / RINSE.pour);
    if (this.breath > 0) this.drawBreath(ctx);
    for (const s of this.sparks) if (s.at > 0) star(ctx, s.x, s.y, s.size * Math.sin(s.at * Math.PI), s.at * 0.8);
  }

  private drawLoose(ctx: CanvasRenderingContext2D, kind: BitKind, x: number, y: number, turn: number, size: number): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(turn);
    ctx.scale(size, size);
    drawBit(ctx, kind);
    ctx.restore();
  }

  private drawGlassOfWater(ctx: CanvasRenderingContext2D, k: number): void {
    const { y } = this.geo.lips;
    const tilt = -1.15 - 0.35 * k;
    ctx.fillStyle = 'rgba(191,227,234,0.85)';
    ctx.beginPath();
    ctx.moveTo(CX + 19, y - 31);
    ctx.quadraticCurveTo(CX + 8, y - 24, CX + 5, y + 6);
    ctx.lineTo(CX + 9.5, y + 6);
    ctx.quadraticCurveTo(CX + 13, y - 20, CX + 21, y - 27);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.translate(CX + 19, y - 30);
    ctx.rotate(tilt);
    ctx.fillStyle = 'rgba(225,243,246,0.6)';
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-1, 0);
    ctx.lineTo(20, 0);
    ctx.lineTo(17.5, 30);
    ctx.lineTo(1.5, 30);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(150,208,220,0.8)';
    ctx.beginPath();
    ctx.moveTo(-0.4, 3);
    ctx.lineTo(19, 12 + 12 * k);
    ctx.lineTo(17.2, 29.4);
    ctx.lineTo(1.8, 29.4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  /** Green clouds come out when the mouth opens. */
  private drawBreath(ctx: CanvasRenderingContext2D): void {
    const t = 2.6 - this.breath;
    const { y } = this.geo.lips;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const k = (t - i * 0.22) / 1.5;
      if (k <= 0 || k >= 1) continue;
      const side = [-26, 18, -6, 30, -16, 8][i];
      const [x, up] = [CX + side * (1 + k * 0.5), y - 6 - k * 58];
      ctx.strokeStyle = rgba(i % 2 ? '#A9B84A' : '#8DA53C', 0.62 * Math.sin(k * Math.PI));
      ctx.lineWidth = 2.6 + k * 3.4;
      const sway = (d: number) => Math.sin(d * 0.24 + t * 5 + i) * (2.4 + k * 3.6);
      ctx.stroke(smoothOpen([0, 6, 12, 18, 24].map((d) => [x + sway(d), up + d] as Pt)));
    }
  }
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, turn: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.shadowColor = 'rgba(255,255,255,0.9)';
  ctx.shadowBlur = 8;
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const d = i % 2 ? r * 0.18 : r;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
