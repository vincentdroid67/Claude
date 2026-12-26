// Somebody kissed a sea urchin. Its spines come out in the direction they stick in, slowly. Whoever bends them breaks them.
// What stays inside are black tips. Vinegar dissolves them.

import { CX, px, type FaceGeo } from '../face';
import { blob } from '../foot-art';
import { circle, clamp, ellipse, smoothOpen, type Pt } from '../geom';
import type { Goo } from '../goo';
import { HeldUp } from '../leftovers';
import { makeRng, range, shuffle } from '../../game/rng';
import { pimpleSpots } from '../../game/spots';
import type { Cover, CoverEvent, CoverTool } from './cover';
import { Vinegar, stain } from './fizz';

type Ctx = CanvasRenderingContext2D;

const SPINES = 10;
const TIPS = 5;
/** So far they are apart, in units of the face. */
const APART = 22;
/** So near a finger has to be. */
const NEAR = 15;
/** At first the skin comes along, then the spine gives way. */
const STUCK = 12;
/** So far sideways it breaks. */
const BENDS = 22;
const FADE_SECONDS = 0.9;
/** pulling counts more than the vinegar */
const PULLED = 0.7;

interface Spine {
  readonly x: number;
  readonly y: number;
  /** the way out */
  readonly dir: number;
  /** what you see, and what is in her */
  readonly long: number;
  readonly deep: number;
  /** units that have already come out */
  out: number;
  bend: number;
}

/** The whole spine along +x, its tip at `tip`. Nothing of it shows left of `from`. Thick outside, with the little ball the urchin turned it with. */
function drawSpine(ctx: Ctx, tip: number, long: number, deep: number, from: number): void {
  const all = long + deep;
  const end = tip + all;
  const wide = (u: number): number => 0.35 + 3 * ((u - tip) / all) ** 0.85;
  const start = Math.max(from, tip);
  const body = new Path2D();
  body.moveTo(start, -wide(start));
  body.lineTo(end - 3, -wide(end - 3));
  body.lineTo(end - 3, wide(end - 3));
  body.lineTo(start, wide(start));
  body.closePath();
  const g = ctx.createLinearGradient(0, -3.2, 0, 3.2);
  g.addColorStop(0, '#8A62AA');
  g.addColorStop(0.36, '#3F2158');
  g.addColorStop(1, '#0F0617');
  ctx.fillStyle = g;
  ctx.fill(body);
  // it is made of rings
  ctx.save();
  ctx.clip(body);
  ctx.strokeStyle = 'rgba(190,156,214,0.3)';
  ctx.lineWidth = 0.8;
  for (let u = tip + 4; u < end; u += 3.4) {
    ctx.beginPath();
    ctx.moveTo(u, -4);
    ctx.lineTo(u + 0.8, 4);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,240,255,0.5)';
  ctx.fillRect(start, -wide((start + end) / 2) * 0.62, end - start, 0.55);
  // the part that was in her
  if (tip + deep > start) {
    ctx.fillStyle = 'rgba(168,16,30,0.82)';
    ctx.fillRect(start, -4, tip + deep - start, 8);
    ctx.fillStyle = 'rgba(255,196,190,0.75)';
    ctx.fillRect(start, -0.9, tip + deep - start - 2, 0.5);
  }
  ctx.restore();
  ctx.fillStyle = '#1D0C28';
  ctx.fill(ellipse(end - 2.6, 0, 1.5, 4.2));
  ctx.fillStyle = '#6F4A8C';
  ctx.fill(ellipse(end - 0.8, 0, 2, 2.7));
  ctx.fillStyle = 'rgba(255,240,255,0.65)';
  ctx.fill(ellipse(end - 1, -1.1, 0.8, 0.6));
}

/** The urchin is whole again, just without her. */
class Urchin extends HeldUp {
  constructor(
    private spines: readonly { long: number; deep: number; broken: boolean }[],
    calm: boolean,
  ) {
    super(calm);
  }

  protected paint(ctx: Ctx, come: number): void {
    const { t, calm } = this;
    const sway = (i: number): number => (calm ? 0 : Math.sin(t * 4 + i * 1.9) * 0.06);
    const n = 23;
    // its own short ones, and in front of them those from her face
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.rotate((i / n) * Math.PI * 2 + sway(i));
      ctx.scale(0.62, 0.62);
      drawSpine(ctx, 12, 20 + (i % 3) * 5, 0, 16);
      ctx.restore();
    }
    this.spines.forEach((s, i) => {
      ctx.save();
      ctx.rotate((i / this.spines.length) * Math.PI * 2 - 1.2 + sway(i + 5));
      ctx.scale(0.86, 0.86);
      drawSpine(ctx, 14, s.broken ? s.long * 0.5 : s.long * 0.62, s.broken ? 0 : 8, 14);
      ctx.restore();
    });
    const body = ctx.createRadialGradient(-6, -7, 2, 0, 0, 19);
    body.addColorStop(0, '#A77CC6');
    body.addColorStop(0.55, '#5B3479');
    body.addColorStop(1, '#23102E');
    ctx.fillStyle = body;
    ctx.fill(circle(0, 0, 17));
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(226,200,240,0.45)';
    for (let i = 0; i < 26; i++) {
      const [a, d] = [i * 2.4, 4 + (i / 26) * 11];
      ctx.fill(circle(Math.cos(a) * d, Math.sin(a) * d, 0.8));
    }
    // two eyes and a sulky mouth
    const shut = !calm && t % 1.9 > 1.75;
    for (const side of [-1, 1]) {
      ctx.fillStyle = '#FFFDF6';
      ctx.fill(ellipse(side * 5.4, -1.6, 3.9, shut ? 0.5 : 4.4));
      if (shut) continue;
      ctx.fillStyle = '#1A0B20';
      ctx.fill(circle(side * 5.4 + (calm ? 0 : Math.sin(t * 1.6) * 1.3), -0.8, 1.9));
    }
    ctx.strokeStyle = '#1A0B20';
    ctx.lineWidth = 1.3;
    ctx.lineCap = 'round';
    ctx.globalAlpha *= come;
    ctx.stroke(smoothOpen([[-4, 8.6], [0, 6.8], [4, 8.6]]));
  }
}

export class Spines implements Cover {
  readonly steps = ['zange', 'essig'] as const satisfies readonly CoverTool[];
  readonly focus = { x: CX, y: 258, z: 1.42 };
  shown: Urchin | null = null;
  private spines: Spine[];
  private all: number;
  private vinegar: Vinegar;
  /** where one was: a red spot with a drop of blood */
  private holes: { x: number; y: number; t: number }[] = [];
  private pulled: { long: number; deep: number; broken: boolean }[] = [];
  private held: { spine: Spine; from: Pt; before: number } | null = null;
  private falling: { spine: Spine; broken: boolean; t: number }[] = [];
  private told = 0;
  private clock = 0;
  private fade = 0;

  constructor(
    geo: FaceGeo,
    private goo: Goo | null,
    private calm: boolean,
  ) {
    const r = makeRng(geo.look.seed ^ 0x5b1e);
    const places: Pt[] = [];
    // one on the nose is a must
    const spots = pimpleSpots(geo.look);
    const nose: Pt = [CX + 3, geo.nose.tipY - 8];
    for (const at of [nose, ...shuffle(r, spots.map((s) => s.at))]) if (places.length < SPINES + TIPS && places.every((p) => Math.hypot(p[0] - at[0], p[1] - at[1]) > APART)) places.push([at[0], at[1]]);
    const few = Math.max(4, places.length - TIPS);
    this.spines = places.slice(0, few).map(([x, y], i): Spine => {
      const out = Math.atan2(y - 270, x - CX) + range(r, -0.5, 0.5);
      return { x, y, dir: i ? out : -1.48, long: i ? range(r, 30, 50) : 58, deep: range(r, 14, 21), out: 0, bend: 0 };
    });
    this.all = this.spines.length;
    this.vinegar = new Vinegar(places.slice(few).map(([x, y]) => stain(x, y, range(r, 2.6, 3.6))), calm);
  }

  // ------------------------------------------------------------ for the game

  get step(): 'zange' | 'essig' | null {
    return this.spines.length || this.shown ? 'zange' : this.fade < 1 ? 'essig' : null;
  }

  get left(): number {
    return this.spines.length;
  }

  get treated(): number {
    return this.vinegar.share;
  }

  get state(): number {
    return PULLED * (1 - this.spines.length / this.all) + (1 - PULLED) * this.treated;
  }

  get busy(): boolean {
    return this.falling.length > 0 || this.shown !== null || this.held !== null || this.vinegar.busy || this.holes.some((h) => h.t < 1) || (this.vinegar.done && !this.spines.length && this.fade < 1);
  }

  /** How far a finger is from the part that looks out. */
  private far(s: Spine, x: number, y: number): number {
    const [dx, dy] = [x - s.x, y - s.y];
    const u = clamp(dx * Math.cos(s.dir) + dy * Math.sin(s.dir), 0, s.long + s.out);
    return Math.hypot(dx - Math.cos(s.dir) * u, dy - Math.sin(s.dir) * u);
  }

  down(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'essig') return this.vinegar.spray(x, y) ? 'work' : null;
    const near = this.spines.map((spine) => ({ spine, d: this.far(spine, x, y) })).filter((o) => o.d < NEAR).sort((a, b) => a.d - b.d)[0];
    if (!near) return null;
    this.held = { spine: near.spine, from: [x, y], before: near.spine.out };
    this.told = near.spine.out;
    return 'grab';
  }

  move(tool: CoverTool, x: number, y: number): CoverEvent | null {
    if (tool === 'essig') return this.vinegar.spray(x, y) ? 'work' : null;
    if (!this.held) return null;
    const { spine: s, from, before } = this.held;
    const [dx, dy] = [x - from[0], y - from[1]];
    const along = dx * Math.cos(s.dir) + dy * Math.sin(s.dir);
    const side = dy * Math.cos(s.dir) - dx * Math.sin(s.dir);
    s.bend = clamp(side / 90, -0.34, 0.34);
    if (Math.abs(side) > BENDS && Math.abs(side) > along) return this.off(s, true);
    s.out = Math.max(s.out, before + (along < STUCK ? along * 0.35 : STUCK * 0.35 + (along - STUCK) * 0.8));
    if (s.out >= s.deep) return this.off(s, false);
    if (s.out - this.told < 3) return null;
    this.told = s.out;
    return 'slip';
  }

  up(): void {
    if (this.held) this.held.spine.bend = 0;
    this.held = null;
  }

  update(dt: number): CoverEvent[] {
    const events: CoverEvent[] = [];
    this.clock += dt;
    this.falling = this.falling.map((f) => ({ ...f, t: f.t + dt / 0.8 })).filter((f) => f.t < 1);
    for (const h of this.holes) h.t = Math.min(1, h.t + dt / 1.6);
    if (this.shown) {
      this.shown.update(dt);
      if (this.shown.done) {
        this.shown = null;
        events.push('next');
      }
    }
    if (this.vinegar.update(dt)) events.push('work');
    if (this.vinegar.done && !this.spines.length && !this.shown && this.fade < 1) {
      this.fade = Math.min(1, this.fade + dt / FADE_SECONDS);
      if (this.fade >= 1) events.push('done');
    }
    return events;
  }

  private off(s: Spine, broken: boolean): CoverEvent {
    this.held = null;
    this.spines = this.spines.filter((o) => o !== s);
    this.falling.push({ spine: { ...s }, broken, t: 0 });
    this.pulled.push({ long: s.long, deep: s.deep, broken });
    if (broken) this.vinegar.stains.push(stain(s.x, s.y, 3.8));
    else {
      this.holes.push({ x: s.x, y: s.y, t: 0 });
      this.goo?.spurt(s.x, s.y, 'blood', 3, 0.25, 0.18);
    }
    if (!this.spines.length) this.shown = new Urchin(this.pulled, this.calm);
    return broken && this.spines.length ? 'rip' : 'out';
  }

  // ------------------------------------------------------------ pictures

  drawSkin(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fade;
    for (const s of this.spines) blob(ctx, s.x, s.y, 20, 18, '#D0121C', 0.85);
    for (const h of this.holes) blob(ctx, h.x, h.y, 16, 14, '#D0121C', 0.7);
    for (const s of this.vinegar.stains) blob(ctx, s.x, s.y, 15, 13, '#D0121C', 0.75 * (1 - s.gone));
    ctx.restore();
  }

  draw(ctx: Ctx): void {
    if (this.fade >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - this.fade;
    this.drawTips(ctx);
    this.drawHoles(ctx);
    this.vinegar.draw(ctx);
    ctx.restore();
  }

  /** Black under the skin, like a splinter. */
  private drawTips(ctx: Ctx): void {
    for (const { x, y, r, gone } of this.vinegar.stains) {
      if (gone >= 1) continue;
      const k = 1 - gone * 0.7;
      ctx.save();
      ctx.globalAlpha *= 1 - gone ** 2;
      const turn = Math.atan2(y - 270, x - CX) + Math.sin(x * 3 + y) * 0.5;
      blob(ctx, x, y, r * 2.3 * k, r * 1.7 * k, '#4A3486', 0.9, turn);
      ctx.fillStyle = 'rgba(255,190,180,0.55)';
      ctx.fill(ellipse(x - r * 0.3, y - r * 0.9, r * 1.1 * k, r * 0.36, turn));
      ctx.fillStyle = '#0D0512';
      ctx.fill(ellipse(x, y, r * 1.35 * k, r * 0.58 * k, turn));
      ctx.fillStyle = 'rgba(200,170,230,0.8)';
      ctx.fill(ellipse(x - 0.3, y - r * 0.2, r * 0.7 * k, r * 0.13, turn));
      ctx.restore();
    }
  }

  private drawHoles(ctx: Ctx): void {
    for (const { x, y, t } of this.holes) {
      ctx.fillStyle = 'rgba(255,170,160,0.6)';
      ctx.fill(ellipse(x - 0.4, y - 1.4, 3.6, 2));
      ctx.fillStyle = '#4E0410';
      ctx.fill(ellipse(x, y, 2.6, 2.1));
      // the drop grows and runs a little
      const run = clamp((t - 0.45) / 0.55, 0, 1) * 12;
      const r = 1.5 + Math.min(1, t * 2.4) * 2;
      ctx.strokeStyle = '#A50E1C';
      ctx.lineWidth = r * 0.9;
      ctx.lineCap = 'round';
      if (run > 0) ctx.stroke(smoothOpen([[x, y + 1], [x + 0.6, y + 1 + run * 0.5], [x, y + 1 + run]]));
      ctx.fillStyle = '#B81222';
      ctx.fill(ellipse(x, y + 1 + run, r * 0.9, r * 1.1));
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fill(ellipse(x - r * 0.3, y + 0.6 + run, r * 0.26, r * 0.36));
    }
  }

  private drawStuck(ctx: Ctx, s: Spine): void {
    const held = this.held?.spine === s;
    ctx.save();
    ctx.translate(s.x, s.y);
    // the skin holds on to it and comes along
    const tent = held ? clamp(s.out / 4 + 0.3, 0, 1) * (1 - 0.5 * (s.out / s.deep)) : 0;
    ctx.save();
    ctx.rotate(s.dir);
    blob(ctx, 1.4, 2.4, 11 + tent * 4, 9, '#6A0610', 0.7);
    ctx.fillStyle = '#E2574F';
    ctx.fill(ellipse(tent * 3, 0, 6.6 + tent * 5, 6 - tent * 1.2));
    blob(ctx, tent * 4 - 1, -2, 5 + tent * 3, 3.4, '#FFD9CE', 0.95);
    // a ring of pus around it
    ctx.fillStyle = '#F2E3A2';
    ctx.fill(ellipse(tent * 7, 0, 3.6, 3.3 - tent * 0.6));
    ctx.fillStyle = '#5A0510';
    ctx.fill(ellipse(tent * 7.4, 0, 2.3, 2.2 - tent * 0.4));
    ctx.restore();
    ctx.rotate(s.dir + s.bend);
    ctx.shadowColor = 'rgba(30,8,20,0.5)';
    ctx.shadowBlur = px(3);
    ctx.shadowOffsetX = px(1.5);
    ctx.shadowOffsetY = px(4);
    if (!this.calm && !held) ctx.rotate(Math.sin(this.clock * 1.3 + s.x) * 0.012);
    drawSpine(ctx, s.out - s.deep, s.long, s.deep, tent * 7);
    ctx.restore();
  }

  drawOver(ctx: Ctx): void {
    // they stick out of her, also in front of a fringe
    for (const s of this.spines) this.drawStuck(ctx, s);
    for (const { spine: s, broken, t } of this.falling) {
      ctx.save();
      ctx.globalAlpha = 1 - t ** 3;
      ctx.translate(s.x + Math.cos(s.dir) * 18, s.y + Math.sin(s.dir) * 18 + (this.calm ? 0 : 340 * t * t - 30 * t));
      ctx.rotate(s.dir + s.bend + (this.calm ? 0 : t * 2.6));
      drawSpine(ctx, -18 + (broken ? s.deep : 0), s.long, broken ? 0 : s.deep, -18);
      ctx.restore();
    }
  }
}
