// The fur on a back, and the warm wax that takes it off: lay a strip on it, rub, rip.

import { plate, type Box } from './closeup';
import { blob, crease, lazy } from './foot-art';
import { circle, clamp, ellipse, lerp, smoothClosed, smoothOpen, type Pt } from './geom';
import { px, type Look } from './face';
import { HeldUp } from './leftovers';
import { Peel } from './peel';
import { darken, lighten, mix, rgba } from '../game/color';
import { makeRng, range } from '../game/rng';

type Ctx = CanvasRenderingContext2D;

/** Rubbing until the strip sticks, in units of the back. */
const RUB = 210;
/** So much of it has to be loose, then the rest comes too. */
const LETS_GO = 0.78;
/** Faster than this (units per second) and it is off with one rip. */
const RIP = 300;
/** But only when the finger went this far. */
const TUG = 14;
const FLIGHT = 0.5;
/** The fur is painted in layers: so many hairs in each of its colours. */
const LAYERS = 3;
const HAIRS = 38;
/** pixels per unit of the painted pictures */
const Q = 3.5;

const SHAPE: Pt[] = [[-55, -28], [-50, -33], [0, -31], [50, -33], [55, -28], [53, 0], [55, 28], [50, 33], [0, 31.4], [-50, 33], [-55, 28], [-53.4, 0]];
const CLOTH = '#F4ECDD';
const WAX = { base: '#DE9A35', light: '#F8D07A', dark: '#9C5F14' };

/** The threads of the cloth around (0, 0), painted once: so many lines take too long for every picture. */
const THREADS: Box = { x: -58, y: -36, w: 116, h: 72 };
const weave = lazy(() => {
  const { x, y, w, h } = THREADS;
  const ctx = plate(THREADS, 6);
  ctx.lineWidth = 0.4;
  ctx.strokeStyle = 'rgba(255,252,240,0.4)';
  ctx.beginPath();
  for (let i = 2; i < w; i += 2.6) {
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i, y + h);
  }
  for (let i = 2; i < h; i += 2.6) {
    ctx.moveTo(x, y + i);
    ctx.lineTo(x + w, y + i);
  }
  ctx.stroke();
  return ctx.canvas;
});

export type Pulled = 'zieht' | 'ratsch' | 'ab';

export class FurPatch {
  phase: 'fur' | 'on' | 'stuck' | 'off' = 'fur';
  /** 1 as red as a tomato .. 0 nothing to see */
  sore = 1;
  private box: Box;
  private fur: Ctx;
  private pores: Ctx;
  private path: Path2D;
  private peel: Peel;
  private rubbed = 0;
  private grip: { from: Pt; at: Pt; t: number; speed: number } | null = null;
  /** where the strip flies when it is off */
  private flight: { dir: Pt; t: number } | null = null;

  constructor(
    readonly at: Pt,
    look: Look,
    seed: number,
    private calm: boolean,
  ) {
    const r = makeRng(seed);
    const [x, y] = at;
    this.box = { x: x - 70, y: y - 48, w: 140, h: 100 };
    this.fur = plate(this.box, Q);
    this.pores = plate(this.box, Q);
    paintPores(this.pores, at, r);
    paintFur(this.fur, at, r, mix(look.browColor, '#1C110C', 0.45));
    const pts = SHAPE.map(([a, b]): Pt => [x + a, y + b]);
    this.path = smoothClosed(pts);
    this.peel = new Peel(pts, 1.6);
  }

  get gone(): boolean {
    return this.phase === 'off';
  }

  /** 0 .. 1: how well the strip sticks */
  get sticks(): number {
    return clamp(this.rubbed / RUB, 0, 1);
  }

  get busy(): boolean {
    return this.flight !== null;
  }

  private near(x: number, y: number): boolean {
    return Math.abs(x - this.at[0]) < 66 && Math.abs(y - this.at[1]) < 44;
  }

  /** A strip comes on the fur. Returns false beside it. */
  lay(x: number, y: number): boolean {
    if (this.phase !== 'fur' || !this.near(x, y)) return false;
    this.phase = 'on';
    return true;
  }

  /** Returns true when it sticks now. */
  rub(ax: number, ay: number, x: number, y: number): boolean {
    if (this.phase !== 'on' || !this.near(x, y)) return false;
    this.rubbed += Math.min(20, Math.hypot(x - ax, y - ay));
    if (this.sticks < 1) return false;
    this.phase = 'stuck';
    return true;
  }

  /** Take hold of it. Returns false beside the strip. */
  grab(x: number, y: number, now: number): boolean {
    if (this.phase !== 'stuck' || !this.near(x, y)) return false;
    this.peel.grab(x, y);
    this.grip = { from: [x, y], at: [x, y], t: now, speed: 0 };
    return true;
  }

  /** `now` in milliseconds. Fast: everything at once. Slow: hair by hair. */
  pull(x: number, y: number, now: number): Pulled | null {
    const g = this.grip;
    if (!g) return null;
    const dt = Math.max(0.004, (now - g.t) / 1000);
    const speed = lerp(g.speed, Math.hypot(x - g.at[0], y - g.at[1]) / dt, 0.5);
    this.grip = { ...g, at: [x, y], t: now, speed };
    const loose = this.peel.pull(x, y);
    const way = Math.hypot(x - g.from[0], y - g.from[1]);
    const ripped = speed > RIP && way > TUG;
    if (!ripped && this.peel.share < LETS_GO) return loose ? 'zieht' : null;
    this.phase = 'off';
    this.grip = null;
    this.flight = { dir: [(x - g.from[0]) / (way || 1), (y - g.from[1]) / (way || 1)], t: 0 };
    return ripped ? 'ratsch' : 'ab';
  }

  letGo(): void {
    this.grip = null;
    this.peel.release();
  }

  update(dt: number): void {
    if (!this.flight) return;
    const t = this.flight.t + dt;
    this.flight = t < FLIGHT ? { ...this.flight, t } : null;
  }

  /** Under the pimples: what the wax did to the skin. */
  drawSkin(ctx: Ctx): void {
    if ((this.phase !== 'off' && !this.peel.share) || this.sore <= 0) return;
    ctx.save();
    ctx.globalAlpha *= this.sore;
    this.print(ctx, this.pores);
    ctx.restore();
  }

  /** Over the pimples: nobody sees them before the fur is gone. */
  draw(ctx: Ctx): void {
    if (this.phase === 'fur') return this.print(ctx, this.fur);
    if (this.phase === 'off') return this.drawFlying(ctx);
    this.peel.stuck(ctx, () => {
      this.print(ctx, this.fur);
      this.drawStrip(ctx);
    });
    this.peel.loose(ctx, (shade) => this.drawBelow(ctx, shade));
  }

  private print(ctx: Ctx, picture: Ctx): void {
    const { x, y, w, h } = this.box;
    ctx.drawImage(picture.canvas, x, y, w, h);
  }

  /** The cloth from above. The better it sticks, the more wax comes through. */
  private drawStrip(ctx: Ctx): void {
    const [x, y] = this.at;
    const k = this.sticks;
    ctx.save();
    ctx.shadowColor = 'rgba(40,20,12,0.5)';
    ctx.shadowBlur = px(3.4 - k * 1.6);
    ctx.shadowOffsetY = px(1.6 - k * 0.8);
    ctx.fillStyle = mix(CLOTH, WAX.base, 0.1 + k * 0.42);
    ctx.fill(this.path);
    ctx.restore();
    ctx.save();
    ctx.clip(this.path);
    for (const [dx, dy, rx, ry] of [[-26, -8, 30, 20], [16, 9, 36, 18], [34, -12, 20, 15], [-8, 14, 26, 12]]) blob(ctx, x + dx, y + dy, rx, ry, WAX.dark, 0.16 + k * 0.3);
    ctx.drawImage(weave(), x + THREADS.x, y + THREADS.y, THREADS.w, THREADS.h);
    // it is not flat yet
    if (k < 1) for (const [dx, bend] of [[-32, 5], [-9, -4], [17, 5], [38, -4]]) crease(ctx, [[x + dx, y - 32], [x + dx + bend, y], [x + dx, y + 32]], 3.4 * (1 - k), '#7A5A34', 0.45);
    ctx.restore();
    ctx.strokeStyle = rgba(WAX.dark, 0.5);
    ctx.lineWidth = 0.9;
    ctx.stroke(this.path);
  }

  /** The other side of it: wax full of hair. */
  private drawBelow(ctx: Ctx, shade: CanvasGradient): void {
    const [x, y] = this.at;
    ctx.save();
    ctx.shadowColor = 'rgba(40,20,12,0.5)';
    ctx.shadowBlur = px(5);
    ctx.shadowOffsetY = px(3);
    ctx.fillStyle = WAX.base;
    ctx.fill(this.path);
    ctx.restore();
    ctx.save();
    ctx.clip(this.path);
    for (const [dx, dy, rx, ry] of [[-30, 6, 26, 18], [8, -10, 34, 16], [36, 10, 22, 16]]) blob(ctx, x + dx, y + dy, rx, ry, WAX.light, 0.8);
    ctx.restore();
    this.print(ctx, this.fur);
    ctx.fillStyle = shade;
    ctx.fill(this.path);
  }

  private drawFlying(ctx: Ctx): void {
    if (!this.flight) return;
    const { dir, t } = this.flight;
    const k = t / FLIGHT;
    const [x, y] = this.at;
    ctx.save();
    ctx.globalAlpha *= this.calm ? 1 - k : clamp((1 - k) * 3, 0, 1);
    if (!this.calm) {
      ctx.translate(x + dir[0] * (30 + k * 190), y + dir[1] * (30 + k * 190) + k * k * 70);
      ctx.rotate((dir[0] < 0 ? -1 : 1) * (0.3 + k * 1.5));
      // it shows you both sides
      ctx.scale(1, Math.cos(2.4 + k * 5));
      ctx.translate(-x, -y);
    }
    const flat = ctx.createLinearGradient(x, y - 30, x, y + 30);
    flat.addColorStop(0, 'rgba(255,255,255,0.15)');
    flat.addColorStop(1, 'rgba(40,20,10,0.25)');
    this.drawBelow(ctx, flat);
    ctx.restore();
  }

  /** What is stuck to the strip, for holding it up. */
  get hair(): { canvas: HTMLCanvasElement; box: Box } {
    return { canvas: this.fur.canvas, box: this.box };
  }
}

/** Curly, thick and in all directions. */
function paintFur(ctx: Ctx, [x, y]: Pt, r: () => number, color: string): void {
  blob(ctx, x, y + 2, 54, 33, darken(color, 0.4), 0.85);
  const tones = [darken(color, 0.55), color, darken(color, 0.3), lighten(color, 0.2)];
  ctx.lineCap = 'round';
  for (let layer = 0; layer < LAYERS; layer++)
    for (const tone of tones) {
      // thick at the root, thin at the end
      const [whole, root] = [new Path2D(), new Path2D()];
      for (let i = 0; i < HAIRS; i++) {
        const [a, d] = [r() * Math.PI * 2, Math.sqrt(r())];
        const [hx, hy] = [x + Math.cos(a) * d * 45, y + Math.sin(a) * d * 25];
        // away from the middle, but in the end all of it hangs down
        const way = Math.atan2(Math.sin(a) * 0.55 + 0.75, Math.cos(a) * 0.9) + range(r, -0.8, 0.8);
        const long = range(r, 7, 17);
        const curl = range(r, -7, 7);
        const at = (s: number, side: number): Pt => [hx + Math.cos(way) * long * s - Math.sin(way) * curl * side, hy + Math.sin(way) * long * s + Math.cos(way) * curl * side];
        const [mid, end] = [at(0.5, 0.45), at(1, -0.35)];
        for (const path of [whole, root]) {
          path.moveTo(hx, hy);
          path.quadraticCurveTo(...at(0.25, 0.7), ...mid);
        }
        whole.quadraticCurveTo(...at(0.8, 0.2), ...end);
      }
      ctx.strokeStyle = rgba(tone, 0.9);
      ctx.lineWidth = 0.62;
      ctx.stroke(whole);
      ctx.lineWidth = 1.15;
      ctx.stroke(root);
    }
}

/** Where every hair was: a small red dot. */
function paintPores(ctx: Ctx, [x, y]: Pt, r: () => number): void {
  blob(ctx, x, y, 62, 40, '#C9242E', 0.62);
  blob(ctx, x + 6, y + 2, 44, 26, '#E0474C', 0.4);
  for (let i = 0; i < 90; i++) {
    const [a, d] = [r() * Math.PI * 2, Math.sqrt(r())];
    const [hx, hy, s] = [x + Math.cos(a) * d * 46, y + Math.sin(a) * d * 26, range(r, 0.7, 1.5)];
    ctx.fillStyle = 'rgba(255,196,180,0.4)';
    ctx.fill(circle(hx - s * 0.3, hy - s * 0.4, s * 1.25));
    ctx.fillStyle = rgba('#9C1522', 0.8);
    ctx.fill(circle(hx, hy, s * 0.72));
    // a few of them bleed a little
    if (i % 11) continue;
    ctx.fillStyle = '#B3101F';
    ctx.fill(ellipse(hx, hy + s, s * 0.95, s * 1.5));
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill(circle(hx - s * 0.3, hy + s * 0.6, s * 0.26));
  }
}

/** The strips hang on a line like little furs. */
export class Pelts extends HeldUp {
  private hairs: { canvas: HTMLCanvasElement; box: Box }[];

  constructor(patches: readonly FurPatch[], calm: boolean) {
    super(calm);
    this.hairs = patches.map((p) => p.hair);
  }

  protected paint(ctx: Ctx, come: number): void {
    const { t, calm, hairs } = this;
    const cord = (x: number) => -27 + 3.2 * (1 - (x / 42) ** 2);
    ctx.strokeStyle = '#E9DFC8';
    ctx.lineWidth = 1;
    ctx.lineCap = 'round';
    ctx.stroke(smoothOpen([[-44, cord(-42)], [-22, cord(-22)], [0, cord(0)], [22, cord(22)], [44, cord(42)]]));
    hairs.forEach(({ canvas, box }, i) => {
      const x = (i - (hairs.length - 1) / 2) * 27;
      ctx.save();
      ctx.translate(x, cord(x));
      ctx.rotate(calm ? 0 : Math.sin(t * 3.1 + i * 1.4) * 0.07 * (1.6 - come * 0.6));
      // hung up by its short side
      const strip = smoothClosed([[-11, -0.6], [0, 0], [11, -0.6], [11.6, 3], [11, 24], [11.8, 46], [10, 49], [0, 48.4], [-10, 49], [-11.8, 46], [-11, 24], [-11.6, 3]]);
      ctx.fillStyle = WAX.base;
      ctx.fill(strip);
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.clip(strip);
      blob(ctx, -3, 14, 9, 14, WAX.light, 0.8);
      blob(ctx, 4, 36, 8, 12, WAX.light, 0.7);
      ctx.restore();
      ctx.save();
      ctx.shadowColor = 'transparent';
      ctx.translate(0, 25);
      ctx.rotate(Math.PI / 2);
      const k = 46 / 108;
      ctx.drawImage(canvas, (-box.w / 2) * k, (-box.h / 2) * k, box.w * k, box.h * k);
      ctx.restore();
      // a clothes peg
      ctx.fillStyle = '#C8925A';
      ctx.beginPath();
      ctx.roundRect(-2.3, -5, 4.6, 10, 1.2);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.fillStyle = '#8A5C30';
      ctx.fillRect(-0.4, -5, 0.8, 10);
      ctx.fillStyle = '#C9CED4';
      ctx.fillRect(-2.6, -0.8, 5.2, 1.3);
      ctx.restore();
    });
  }
}
