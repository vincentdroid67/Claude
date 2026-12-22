// The mirror: draws the reflection of the room, the customer, the make-up and the goo.

import {
  buildFace,
  drawBack,
  drawSkin,
  drawEyes,
  drawBrows,
  drawAllLashes,
  drawHairFront,
  setPixelScale,
  NEUTRAL,
  type FaceGeo,
  type Expression,
  type Look,
} from './face';
import { PaintLayers } from './paint';
import { PimpleSim } from './pimples';
import { Goo, type Projector } from './goo';
import { Steam } from './steam';
import { Care } from './care';
import { drawStrays } from './strays';
import { DEFAULT_ROOM, drawRoomItems, type Room } from './room';
import { rgba } from '../game/color';
import type { Customer } from '../game/customer';
import { clamp, lerp } from './geom';

const CACHE_X = -40;
const CACHE_Y = -80;
const CACHE_W = 480;
const CACHE_H = 660;

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class Stage implements Projector {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  w = 1;
  h = 1;
  dpr = 1;
  private base = 1;
  cam = { x: 200, y: 260, z: 1 };
  private camFrom = { x: 200, y: 260, z: 1 };
  private camTo = { x: 200, y: 260, z: 1 };
  private camT = 1;
  private camDur = 0.45;
  customer: Customer | null = null;
  geo: FaceGeo | null = null;
  expr: Expression = { ...NEUTRAL };
  paint: PaintLayers | null = null;
  pimples: PimpleSim | null = null;
  /** face mask, nose strip, stray brow hairs */
  care: Care | null = null;
  readonly goo = new Goo();
  readonly steam = new Steam();
  markers = false;
  /** no twinkling for people who asked their phone for less motion */
  calm = false;
  private cacheBack: HTMLCanvasElement | null = null;
  private cacheFront: HTMLCanvasElement | null = null;
  private bg: HTMLCanvasElement | null = null;
  private room: Room = DEFAULT_ROOM;
  private glare: HTMLCanvasElement | null = null;
  private dirty = true;
  private last = 0;
  private blinkIn = 2.5;
  private blinkLeft = 0;
  private holdLeft = 0;
  private clock = 0;
  private shimmerIn = 0;
  private held: Expression | null = null;
  onTick: ((dt: number) => void) | null = null;
  overlay: ((ctx: CanvasRenderingContext2D) => void) | null = null;
  private ro: ResizeObserver;

  constructor(canvasEl: HTMLCanvasElement) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d')!;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvasEl.parentElement ?? canvasEl);
    this.resize();
    const loop = (t: number) => {
      const dt = Math.min(0.05, this.last ? (t - this.last) / 1000 : 0.016);
      this.last = t;
      this.tick(dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ------------------------------------------------------------ geometry

  resize(): void {
    const el = this.canvas.parentElement ?? this.canvas;
    const r = el.getBoundingClientRect();
    const w = Math.max(1, r.width);
    const h = Math.max(1, r.height);
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    if (w === this.w && h === this.h && dpr === this.dpr && this.bg) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.base = Math.min(w / 400, h / 470);
    this.goo.resize(w, h, dpr);
    this.steam.resize(w, h, dpr);
    this.buildBackground();
    this.buildCaches();
    if (this.camT >= 1 && this.cam.z === 1) {
      const home = this.homeCam();
      this.cam = { ...home };
      this.camTo = { ...home };
    }
    this.dirty = true;
  }

  homeCam(): { x: number; y: number; z: number } {
    return { x: 200, y: 532 - this.h / (2 * this.base), z: 1 };
  }

  scale(): number {
    return this.base * this.cam.z;
  }

  splatScale(): number {
    return this.base * (1 + (this.cam.z - 1) * 0.3);
  }

  toScreen(x: number, y: number): [number, number] {
    const s = this.scale();
    return [(x - this.cam.x) * s + this.w / 2, (y - this.cam.y) * s + this.h / 2];
  }

  toFace(sx: number, sy: number): [number, number] {
    const s = this.scale();
    return [(sx - this.w / 2) / s + this.cam.x, (sy - this.h / 2) / s + this.cam.y];
  }

  zoomTo(x: number, y: number, z: number, dur = 0.45): void {
    this.camFrom = { ...this.cam };
    this.camTo = { x, y, z };
    this.camT = 0;
    this.camDur = dur;
  }

  zoomHome(dur = 0.45): void {
    const h = this.homeCam();
    this.zoomTo(h.x, h.y, h.z, dur);
  }

  get zoomed(): boolean {
    return this.camTo.z > 1.05;
  }

  // ------------------------------------------------------------ content

  setCustomer(c: Customer | null): void {
    this.customer = c;
    this.geo = c ? buildFace(c.look) : null;
    this.paint = null;
    this.pimples = null;
    this.care = null;
    this.expr = { ...NEUTRAL };
    this.goo.clearAll();
    this.steam.clear();
    this.buildCaches();
    const home = this.homeCam();
    this.cam = { ...home };
    this.camTo = { ...home };
    this.camT = 1;
    this.dirty = true;
  }

  /** Another look for whoever sits there. The camera stays. */
  setLook(look: Look): void {
    this.geo = buildFace(look);
    this.buildCaches();
    this.dirty = true;
  }

  startSkin(): void {
    if (!this.customer || !this.geo) return;
    this.pimples = new PimpleSim(this.customer.pimples, this.goo, this.customer.scars);
    this.care = new Care(this.geo, this.customer, this.calm);
  }

  startMakeup(): void {
    if (!this.geo) return;
    this.pimples?.clearFalling();
    this.paint = new PaintLayers(this.geo);
  }

  /** Shows a face for a moment (e.g. squeezing the eyes shut), then back to neutral. */
  react(expr: Partial<Expression>, seconds: number): void {
    this.held = { ...NEUTRAL, ...expr };
    this.holdLeft = seconds;
    this.dirty = true;
  }

  invalidate(): void {
    this.dirty = true;
  }

  private buildCaches(): void {
    this.cacheBack = null;
    this.cacheFront = null;
    if (!this.geo) return;
    const k = clamp(this.base * this.dpr * 1.6, 1.5, 4);
    const make = (draw: (ctx: CanvasRenderingContext2D) => void) => {
      const c = canvas(CACHE_W * k, CACHE_H * k);
      const ctx = c.getContext('2d')!;
      ctx.setTransform(k, 0, 0, k, -CACHE_X * k, -CACHE_Y * k);
      setPixelScale(k);
      draw(ctx);
      return c;
    };
    const g = this.geo;
    this.cacheBack = make((ctx) => {
      drawBack(ctx, g);
      drawSkin(ctx, g);
    });
    this.cacheFront = make((ctx) => drawHairFront(ctx, g));
  }

  /** The salon as the player decorated it. */
  setRoom(room: Room): void {
    this.room = room;
    if (this.bg) this.buildBackground();
    this.dirty = true;
  }

  private buildBackground(): void {
    const { w, h, dpr } = this;
    const c = canvas(w * dpr, h * dpr);
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    // the dressing room behind you, seen in the mirror
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, this.room.wall[0]);
    wall.addColorStop(1, this.room.wall[1]);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let x = 0; x < w; x += 22) ctx.fillRect(x, 0, 9, h);
    // a door frame at the side
    ctx.fillStyle = 'rgba(10,25,24,0.35)';
    ctx.fillRect(w * 0.82, 0, w * 0.18, h);
    ctx.fillStyle = 'rgba(255,240,210,0.06)';
    ctx.fillRect(w * 0.82, 0, 4, h);
    drawRoomItems(ctx, w, h, this.room.items);
    // warm light from the bulbs
    const warm = ctx.createRadialGradient(w * 0.5, -h * 0.1, 10, w * 0.5, -h * 0.1, h * 0.9);
    warm.addColorStop(0, rgba(this.room.light, 0.28));
    warm.addColorStop(1, rgba(this.room.light, 0));
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
    this.bg = c;

    const gl = canvas(w * dpr, h * dpr);
    const g = gl.getContext('2d')!;
    g.scale(dpr, dpr);
    g.save();
    g.translate(w * 0.72, 0);
    g.rotate(0.38);
    const band = g.createLinearGradient(0, 0, w * 0.22, 0);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, 'rgba(255,255,255,0.07)');
    band.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = band;
    g.fillRect(0, -h, w * 0.22, h * 3);
    g.fillStyle = 'rgba(255,255,255,0.05)';
    g.fillRect(w * 0.3, -h, w * 0.04, h * 3);
    g.restore();
    // darker rim, like a bevel
    const vig = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.45, w / 2, h / 2, Math.max(w, h) * 0.75);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.28)');
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);
    this.glare = gl;
  }

  // ------------------------------------------------------------ loop

  private tick(dt: number): void {
    let animating = false;
    if (this.camT < 1) {
      this.camT = Math.min(1, this.camT + dt / this.camDur);
      const t = ease(this.camT);
      this.cam = {
        x: lerp(this.camFrom.x, this.camTo.x, t),
        y: lerp(this.camFrom.y, this.camTo.y, t),
        z: lerp(this.camFrom.z, this.camTo.z, t),
      };
      animating = true;
    }
    if (this.geo) {
      if (this.holdLeft > 0) {
        this.holdLeft -= dt;
        if (this.holdLeft <= 0) {
          this.held = null;
          this.dirty = true;
        }
      }
      this.blinkIn -= dt;
      if (this.blinkIn <= 0 && this.blinkLeft <= 0) {
        this.blinkLeft = 0.13;
        this.blinkIn = 2.5 + Math.random() * 3.5;
        this.dirty = true;
      }
      if (this.blinkLeft > 0) {
        this.blinkLeft -= dt;
        if (this.blinkLeft <= 0) this.dirty = true;
      }
    }
    this.clock += dt;
    if (this.paint?.shimmers && !this.calm) {
      // 12 pictures a second are enough for a twinkle and save battery
      this.shimmerIn -= dt;
      if (this.shimmerIn <= 0) {
        this.shimmerIn = 1 / 12;
        this.dirty = true;
      }
    }
    this.onTick?.(dt);
    if (this.pimples?.busy || this.care?.busy) animating = true;
    if (this.goo.busy) {
      this.goo.update(dt, this);
      animating = true;
    }
    if (this.steam.busy) {
      this.steam.update(dt);
      animating = true;
    }
    if (animating || this.dirty) {
      this.draw();
      this.dirty = false;
    }
  }

  currentExpression(): Expression {
    const e = this.held ?? this.expr;
    if (this.blinkLeft > 0 && e.eyes === 'open') return { ...e, eyes: 'closed' };
    return e;
  }

  draw(): void {
    const { ctx, w, h, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.bg) ctx.drawImage(this.bg, 0, 0, w, h);
    const g = this.geo;
    if (g && this.cacheBack && this.cacheFront) {
      const s = this.scale();
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - this.cam.x * s), dpr * (h / 2 - this.cam.y * s));
      setPixelScale(dpr * s);
      const expr = this.currentExpression();
      ctx.drawImage(this.cacheBack, CACHE_X, CACHE_Y, CACHE_W, CACHE_H);
      drawEyes(ctx, g, expr);
      drawBrows(ctx, g, expr);
      this.pimples?.draw(ctx, g.look.skin.base, this.markers && !this.care?.mask);
      this.care?.draw(ctx, expr.browLift);
      this.paint?.composite(ctx, this.clock);
      drawAllLashes(ctx, g, expr, this.paint?.mascara ?? [0, 0], this.paint?.mascaraColor ?? '#141012', this.paint?.lashes);
      ctx.drawImage(this.cacheFront, CACHE_X, CACHE_Y, CACHE_W, CACHE_H);
      this.pimples?.drawOver(ctx);
      this.care?.drawOver(ctx);
      this.goo.drawFace(ctx);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.glare) ctx.drawImage(this.glare, 0, 0, w, h);
    this.goo.drawGlass(ctx, this);
    this.steam.draw(ctx);
    this.care?.drawGlass(ctx, w, h);
    this.overlay?.(ctx);
  }

  /** A square photo of the customer for Polaroids: the whole face, from the hair to the chin. */
  portrait(size: number): HTMLCanvasElement {
    const c = canvas(size, size);
    const g = this.geo;
    if (!g) return c;
    const ctx = c.getContext('2d')!;
    const bg = ctx.createLinearGradient(0, 0, 0, size);
    bg.addColorStop(0, this.room.wall[0]);
    bg.addColorStop(1, this.room.wall[1]);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, size, size);
    const k = size / 390;
    ctx.setTransform(k, 0, 0, k, -5 * k, -46 * k);
    setPixelScale(k);
    drawBack(ctx, g);
    drawSkin(ctx, g);
    const expr = this.paint ? { ...NEUTRAL, eyes: 'open' as const } : NEUTRAL;
    drawEyes(ctx, g, expr);
    drawBrows(ctx, g, expr);
    this.pimples?.draw(ctx, g.look.skin.base, false);
    this.care?.draw(ctx);
    this.paint?.composite(ctx);
    drawAllLashes(ctx, g, expr, this.paint?.mascara ?? [0, 0], this.paint?.mascaraColor ?? '#141012', this.paint?.lashes);
    drawHairFront(ctx, g);
    return c;
  }
}

/** Renders a customer's face without a stage. Close up for the small appointment notes, or the whole head. */
export function quickPortrait(c: Customer, size: number, wall: [string, string] = DEFAULT_ROOM.wall, whole = false): HTMLCanvasElement {
  const out = canvas(size, size);
  const ctx = out.getContext('2d')!;
  const g = buildFace(c.look);
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, wall[0]);
  bg.addColorStop(1, wall[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  const k = size / (whole ? 390 : 330);
  ctx.setTransform(k, 0, 0, k, (whole ? -5 : -35) * k, (whole ? -46 : -30) * k);
  setPixelScale(k);
  drawBack(ctx, g);
  drawSkin(ctx, g);
  // pimples as small red dots so you can see the skin is bad
  for (const p of c.pimples) {
    if (p.kind === 'haar' && !p.bump) continue;
    const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.2);
    gr.addColorStop(0, p.kind === 'mitesser' ? 'rgba(60,40,28,0.9)' : p.kind === 'zyste' ? 'rgba(140,45,75,0.85)' : 'rgba(200,60,58,0.85)');
    gr.addColorStop(1, 'rgba(200,60,58,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawEyes(ctx, g, NEUTRAL);
  drawBrows(ctx, g, NEUTRAL);
  drawStrays(ctx, c.strays ?? [], c.look.browColor);
  drawAllLashes(ctx, g, NEUTRAL, [0, 0], '#141012');
  drawHairFront(ctx, g);
  return out;
}
