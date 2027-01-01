// Two rows of teeth with their gums and everything that sticks to them.
// Each row has its own measure: x from the middle, v from the gum line to the edge of the teeth.

import { circle, clamp, ellipse, lerp, smoothClosed, type Pt } from './geom';
import { CX } from './face';
import { mix } from '../game/color';
import { range, type Rng } from '../game/rng';

const Q = 8; // pixels per unit: the teeth are seen from very close
const HALF = 43;
const V0 = -13;
const V1 = 20;

/** A canvas for one part of the picture, in the units of that part. */
export function sheet(x: number, y: number, w: number, h: number, q = Q): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = w * q;
  c.height = h * q;
  const ctx = c.getContext('2d')!;
  ctx.setTransform(q, 0, 0, q, -x * q, -y * q);
  return ctx;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  q: number;
}
const ROW: Box = { x: -HALF, y: V0, w: HALF * 2, h: V1 - V0, q: Q };
const rowSheet = (b = ROW) => sheet(b.x, b.y, b.w, b.h, b.q);
const lay = (ctx: CanvasRenderingContext2D, from: CanvasRenderingContext2D, b = ROW) => ctx.drawImage(from.canvas, b.x, b.y, b.w, b.h);

/** Width and length of the teeth, from the middle outwards. */
const UPPER: Pt[] = [[9.7, 14], [7.7, 12.7], [8, 13.8], [7.1, 12.2], [6.8, 11.4]];
const LOWER: Pt[] = [[6.3, 10.6], [6.7, 10.7], [7.1, 11.5], [7.2, 10.5], [7.8, 9.9]];

interface Tooth {
  x: number;
  /** its gum line: the row bends up at the sides */
  v: number;
  w: number;
  len: number;
  turn: number;
  pointed: boolean;
}

/** Dirt or colour on a row of teeth, or in an ear. It goes where you rub. */
export class Film {
  private ctx: CanvasRenderingContext2D;
  private spots: { x: number; v: number; left: number }[];
  /** the last bit fades away by itself */
  private fading = 1;
  /** goes up with every change */
  version = 1;

  constructor(
    spots: readonly Pt[],
    private box = ROW,
  ) {
    this.ctx = rowSheet(box);
    this.spots = spots.map(([x, v]) => ({ x, v, left: 1 }));
  }

  paint(draw: (ctx: CanvasRenderingContext2D) => void): this {
    draw(this.ctx);
    return this;
  }

  /** 1 all of it .. 0 clean */
  get left(): number {
    return this.spots.reduce((s, p) => s + p.left, 0) / this.spots.length;
  }

  /** Returns how much came off. */
  rub(x: number, v: number, r: number, much: number): number {
    this.version++;
    const c = this.ctx;
    const g = c.createRadialGradient(x, v, r * 0.35, x, v, r);
    g.addColorStop(0, `rgba(0,0,0,${much})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = g;
    c.fillRect(x - r, v - r, r * 2, r * 2);
    let got = 0;
    for (const p of this.spots) {
      const d = Math.hypot(p.x - x, p.v - v) / r;
      if (d >= 1 || !p.left) continue;
      let left = p.left * (1 - much * clamp((1 - d) / 0.65, 0, 1));
      if (left < 0.14) left = 0;
      got += p.left - left;
      p.left = left;
    }
    return got / this.spots.length;
  }

  clear(): void {
    for (const p of this.spots) p.left = 0;
  }

  /** Returns true while it still changes. */
  update(dt: number): boolean {
    if (this.left > 0 || this.fading <= 0) return false;
    this.fading = Math.max(0, this.fading - dt * 2.5);
    this.version++;
    return true;
  }

  draw(ctx: CanvasRenderingContext2D, how: GlobalCompositeOperation = 'source-over'): void {
    if (this.fading <= 0) return;
    ctx.save();
    ctx.globalAlpha *= this.fading;
    ctx.globalCompositeOperation = how;
    lay(ctx, this.ctx, this.box);
    ctx.restore();
  }
}

export class Row {
  readonly teeth: Tooth[] = [];
  /** contacts between two teeth, from left to right */
  readonly gaps: number[] = [];
  /** yellow, goes with the light */
  readonly yellow: Film;
  /** plaque, goes with the brush */
  readonly plaque: Film;
  private white = rowSheet();
  /** the white teeth in their colour of today */
  private tinted = rowSheet();
  private tint = 0;
  /** the finished row, painted again only when something on it changed */
  private picture = rowSheet();
  stale = true;
  private sore = 0;

  constructor(
    readonly up: boolean,
    r: Rng,
  ) {
    const sizes = up ? UPPER : LOWER;
    for (const side of [-1, 1]) {
      let x = 0;
      sizes.forEach(([w, len], i) => {
        const at = side * (x + w / 2);
        this.teeth.push({ x: at, v: this.bend(at), w, len: len + range(r, -0.5, 0.4), turn: range(r, -0.05, 0.05), pointed: i === 2 });
        x += w;
        if (i < sizes.length - 1) this.gaps.push(side * x);
      });
    }
    this.gaps.push(0);
    this.gaps.sort((a, b) => a - b);
    // the front teeth lie in front
    this.teeth.sort((a, b) => Math.abs(b.x) - Math.abs(a.x));

    const spots: Pt[] = [];
    for (const t of this.teeth) for (let dx = -0.35; dx < 0.5; dx += 0.35) for (let k = 0.12; k < 1; k += 0.2) spots.push([t.x + dx * t.w, t.v + k * t.len]);
    for (const t of this.teeth) this.enamel(this.white, t);
    this.yellow = new Film(spots).paint((ctx) => this.paintYellow(ctx, r));
    this.plaque = new Film(spots).paint((ctx) => this.paintPlaque(ctx, r));
  }

  /** How far the row lies above or below the middle at x. */
  bend(x: number): number {
    return (this.up ? -1 : 1) * 0.0033 * x * x;
  }

  /** Where the gum line is, measured from the lips. The upper teeth follow the lip a little. */
  private at(open: number): number {
    return this.up ? lerp(-5.2, -11, open) : lerp(20.6, 19.6, open);
  }

  toRow(x: number, y: number, lipY: number, open: number): Pt {
    const d = y - lipY - this.at(open);
    return [x - CX, this.up ? d : -d];
  }

  toFace(x: number, v: number, lipY: number, open: number): Pt {
    return [CX + x, lipY + this.at(open) + (this.up ? v : -v)];
  }

  /** Is this point on a tooth, or close to one? */
  near(x: number, v: number, room = 2): boolean {
    return Math.abs(x) < 39 + room && v > this.bend(x) - 4 - room && v < this.bend(x) + 13 + room;
  }

  private shape(t: Tooth, grow = 0): Path2D {
    const h = t.w / 2 - 0.12 + grow;
    const L = t.len + grow;
    const pts: Pt[] = t.pointed
      ? [[-h * 0.72, -3], [h * 0.72, -3], [h, L * 0.42], [h * 0.9, L - 3], [h * 0.3, L], [-h * 0.3, L], [-h * 0.9, L - 3], [-h, L * 0.42]]
      : [[-h * 0.76, -3], [h * 0.76, -3], [h, L * 0.42], [h * 0.98, L - 1.9], [h * 0.64, L], [-h * 0.64, L], [-h * 0.98, L - 1.9], [-h, L * 0.42]];
    const [s, c] = [Math.sin(t.turn), Math.cos(t.turn)];
    return smoothClosed(pts.map(([a, b]) => [t.x + a * c - b * s, t.v + a * s + b * c] as Pt), 0.8);
  }

  private enamel(c: CanvasRenderingContext2D, t: Tooth): void {
    const path = this.shape(t);
    const h = t.w / 2;
    c.fillStyle = '#9C8478';
    c.fill(this.shape(t, 0.3));
    const g = c.createLinearGradient(0, t.v - 1, 0, t.v + t.len);
    g.addColorStop(0, '#EDE4D8');
    g.addColorStop(0.3, '#FBF9F4');
    g.addColorStop(0.8, '#FFFFFF');
    g.addColorStop(1, '#EAF0F3');
    c.fillStyle = g;
    c.fill(path);
    c.save();
    c.clip(path);
    // round towards the neighbours
    const side = c.createLinearGradient(t.x - h, 0, t.x + h, 0);
    side.addColorStop(0, 'rgba(120,100,105,0.2)');
    side.addColorStop(0.2, 'rgba(120,100,105,0)');
    side.addColorStop(0.68, 'rgba(120,100,105,0)');
    side.addColorStop(1, 'rgba(120,100,105,0.36)');
    c.fillStyle = side;
    c.fillRect(t.x - h, t.v - 4, t.w, t.len + 6);
    c.fillStyle = 'rgba(255,255,255,0.95)';
    c.fill(ellipse(t.x - h * 0.42, t.v + t.len * (this.up ? 0.4 : 0.62), t.w * 0.075, t.len * 0.17, 0.05));
    c.restore();
  }

  private paintYellow(c: CanvasRenderingContext2D, r: Rng): void {
    for (const t of this.teeth) {
      const path = this.shape(t, 0.2);
      const g = c.createLinearGradient(0, t.v, 0, t.v + t.len);
      const own = r() * 0.25;
      g.addColorStop(0, mix('#C79C45', '#A97F2F', own));
      g.addColorStop(0.45, mix('#E6D078', '#D6B95C', own));
      g.addColorStop(1, mix('#DDC36C', '#C6A24A', own));
      c.fillStyle = g;
      c.fill(path);
      c.save();
      c.clip(path);
      // coffee between the teeth
      c.fillStyle = 'rgba(140,84,30,0.28)';
      for (const side of [-1, 1]) c.fill(ellipse(t.x + (side * t.w) / 2, t.v + t.len * 0.45, 1.3, t.len * 0.5));
      c.restore();
    }
  }

  private paintPlaque(c: CanvasRenderingContext2D, r: Rng): void {
    for (const t of this.teeth) {
      c.save();
      c.clip(this.shape(t, 0.25));
      // a dull brown skin over the whole tooth
      const g = c.createLinearGradient(0, t.v, 0, t.v + t.len);
      g.addColorStop(0, 'rgba(110,86,26,0.8)');
      g.addColorStop(0.45, 'rgba(140,110,40,0.5)');
      g.addColorStop(1, 'rgba(120,84,26,0.5)');
      c.fillStyle = g;
      c.fillRect(t.x - t.w, t.v - 4, t.w * 2, t.len + 8);
      // stains creep in from the sides, never round
      for (const side of [-1, 1]) {
        const v = t.v + t.len * (0.5 + r() * 0.45);
        c.fillStyle = 'rgba(70,42,14,0.34)';
        for (let k = 0; k < 5; k++) c.fill(ellipse(t.x + side * t.w * (0.52 - r() * 0.2), v + (r() - 0.5) * 4.4, 0.5 + r() * 1.1, 0.8 + r() * 1.9, side * (0.2 + r() * 0.6)));
      }
      c.restore();
      this.slime(c, t, r);
    }
  }

  /** Thick, pale and greenish: it hangs down from the gum and sits between the teeth. */
  private slime(c: CanvasRenderingContext2D, t: Tooth, r: Rng): void {
    const heap = (dx: number, dv: number, grow: number) => {
      const p = new Path2D();
      const seed = t.x * 3.1;
      for (let i = 0; i < 9; i++) {
        const u = i / 8 - 0.5;
        // longer at both sides of the tooth
        const deep = t.len * (0.12 + 0.62 * u * u * 2.2 + 0.09 * (1 + Math.sin(i * 2.3 + seed)));
        const w = t.w * (0.09 + 0.035 * Math.sin(i * 1.7 + seed));
        const x = t.x + u * t.w * 0.98 + dx;
        p.moveTo(x - w - grow, t.v - 3);
        p.lineTo(x - w * 0.8 - grow, t.v + deep + dv);
        p.arc(x, t.v + deep + dv, w * 0.8 + grow, Math.PI, 0, true);
        p.lineTo(x + w + grow, t.v - 3);
      }
      return p;
    };
    c.save();
    c.clip(this.shape(t, 0.4));
    c.fillStyle = '#6E6A26';
    c.fill(heap(0.15, 0.45, 0.35));
    c.fillStyle = '#C4BB66';
    c.fill(heap(0, 0, 0.1));
    for (let i = 0; i < 9; i++) {
      const [u, k] = [r() - 0.5, r()];
      c.fillStyle = k < 0.4 ? 'rgba(122,134,52,0.75)' : 'rgba(240,232,178,0.85)';
      c.fill(circle(t.x + u * t.w * 0.9, t.v + r() * t.len * (0.12 + 1.1 * u * u), 0.25 + r() * 0.55));
    }
    c.restore();
  }

  private gum(far: number): Path2D {
    const p = new Path2D();
    const sorted = [...this.teeth].sort((a, b) => a.x - b.x);
    const first = sorted[0].x - sorted[0].w / 2;
    p.moveTo(-HALF - 6, far);
    p.lineTo(-HALF - 6, this.bend(HALF) + 3);
    p.lineTo(first, this.bend(first) + 3);
    for (const t of sorted) {
      const x = t.x + t.w / 2;
      p.quadraticCurveTo(t.x, t.v - 3.6, x, this.bend(x) + 3.1);
    }
    p.lineTo(HALF + 6, this.bend(HALF) + 3);
    p.lineTo(HALF + 6, far);
    p.closePath();
    return p;
  }

  /** ctx is in face space. sore: 1 red and swollen gums .. 0 healthy. more: what sticks to the row, in its own measure */
  draw(ctx: CanvasRenderingContext2D, lipY: number, open: number, sore: number, more?: (ctx: CanvasRenderingContext2D) => void): void {
    if (this.stale || Math.abs(sore - this.sore) > 0.06) this.repaint(sore, more);
    ctx.save();
    ctx.translate(CX, lipY + this.at(open));
    if (!this.up) ctx.scale(1, -1);
    lay(ctx, this.picture);
    ctx.restore();
  }

  private repaint(sore: number, more?: (ctx: CanvasRenderingContext2D) => void): void {
    this.stale = false;
    this.sore = sore;
    const ctx = this.picture;
    if (this.tint !== this.yellow.version) {
      this.tint = this.yellow.version;
      lay(this.tinted, this.white);
      this.yellow.draw(this.tinted, 'multiply');
    }
    ctx.clearRect(-HALF, V0, HALF * 2, V1 - V0);
    lay(ctx, this.tinted);
    this.plaque.draw(ctx);
    const far = V0;
    const gum = this.gum(far);
    const g = ctx.createLinearGradient(0, far, 0, 3);
    g.addColorStop(0, mix('#8E3B48', '#6A1420', sore));
    g.addColorStop(0.55, mix('#D8808A', '#B63A45', sore));
    g.addColorStop(1, mix('#E79AA2', '#C22F3A', sore));
    ctx.fillStyle = g;
    ctx.fill(gum);
    ctx.save();
    ctx.clip(gum);
    ctx.strokeStyle = mix('#C8707C', '#8A0F1E', sore);
    ctx.lineWidth = 1.2 + sore * 0.9;
    ctx.stroke(gum);
    for (const t of this.teeth) {
      // wet
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.fill(ellipse(t.x - t.w * 0.12, t.v - (this.up ? 4.6 : 3.4), t.w * 0.2, 0.6, -0.1));
    }
    ctx.restore();
    more?.(ctx);
  }
}
