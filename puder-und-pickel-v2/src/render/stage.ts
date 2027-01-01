// The mirror: draws the reflection of the room, the customer, the make-up and the goo.

import {
  artOf,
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
import { Flies } from './flies';
import { Goo, fillWith, type Projector } from './goo';
import { SlowMotion, drawRim } from './slowmo';
import { Steam } from './steam';
import { Care } from './care';
import { Botch } from './botch';
import { makeCover } from './covers';
import type { Cover } from './covers/cover';
import { Dental } from './dental';
import { Ear } from './ear';
import { Throat } from './throat';
import { Navel } from './navel';
import { drawBreath } from './stone-art';
import { Back } from './back';
import { Feet, drawFootSmell } from './foot';
import { drawRunnyNose } from './snot';
import { drawStrays } from './strays';
import { DEFAULT_ROOM, LAMPS, drawCups, drawRoomItems, type Room } from './room';
import { drawShow } from './show';
import { Weather, drawStreet, drawWindow } from './window';
import { Shoal, armchair, tankGlow } from './conversions';
import { SCENES, type Moving } from './scenes';
import { NIGHT_BLUE, rgba } from '../game/color';
import type { Customer } from '../game/customer';
import { MONSTERS } from '../data/monsters';
import { clamp, lerp } from './geom';

const CACHE_X = -40;
const CACHE_Y = -80;
const CACHE_W = 480;
const CACHE_H = 660;
/** below this line in face space there are no eyes and lashes */
const EYES_END = 276;
/** Where a picture has to begin so that everything on her head fits in (face space). Nothing special: undefined. */
const headTop = (look: Look): number | undefined => artOf(look)?.top ?? (look.band ? 22 : undefined);

function canvas(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

const slimeOf = (c: Pick<Customer, 'look'> | null) => (c?.look.monster ? MONSTERS[c.look.monster]?.slime : undefined);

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
  /** at the whole face, or on the way there: it stays in the middle when the mirror changes its size */
  private atHome = true;
  customer: Customer | null = null;
  geo: FaceGeo | null = null;
  expr: Expression = { ...NEUTRAL };
  paint: PaintLayers | null = null;
  pimples: PimpleSim | null = null;
  /** face mask, nose strip, stray brow hairs */
  care: Care | null = null;
  /** what somebody else did to her face. It comes off before anything else */
  botch: Botch | null = null;
  /** what lies on her face at another place. It comes off first, too */
  cover: Cover | null = null;
  /** dirty teeth, for customers who show them */
  teeth: Dental | null = null;
  /** a blocked ear, it has its own close-up */
  ear: Ear | null = null;
  /** stones in her throat, it has one too */
  throat: Throat | null = null;
  /** a bad back, it fills the whole mirror */
  back: Back | null = null;
  /** a belly button nobody has ever cleaned, and forgotten feet: they do that too */
  navel: Navel | null = null;
  feet: Feet | null = null;
  readonly goo = new Goo();
  /** they come when the glass stays dirty */
  readonly flies = new Flies(this.goo.dirt, (x, y, r) => {
    this.goo.sip(x, y, r);
    this.dirty = true;
  });
  readonly steam = new Steam();
  /** a perfect pimple bursts in slow motion */
  readonly slow = new SlowMotion();
  markers = false;
  /** no twinkling for people who asked their phone for less motion */
  calm = false;
  private cacheBack: HTMLCanvasElement | null = null;
  private cacheFront: HTMLCanvasElement | null = null;
  private street: HTMLCanvasElement | null = null;
  private weather: Moving | null = null;
  private shoal: Shoal | null = null;
  private weatherDt = 0;
  /** the wall with the window, and what hangs or stands in the salon */
  private bg: HTMLCanvasElement | null = null;
  /** everything in front of the wall, kept while only the weather moves */
  private front: HTMLCanvasElement | null = null;
  private frontFresh = false;
  /** she and the salon, blurred: this lies behind her foot. Behind her back is only the salon */
  private blurred: HTMLCanvasElement | null = null;
  private room: Room = DEFAULT_ROOM;
  private glare: HTMLCanvasElement | null = null;
  private dirty = true;
  private last = 0;
  private blinkIn = 2.5;
  private blinkLeft = 0;
  private holdLeft = 0;
  private clock = 0;
  private shimmerIn = 0;
  private aliveIn = 0;
  private held: Expression | null = null;
  /** dt: seconds in front of the mirror, slow: how many of them went by in the mirror */
  onTick: ((dt: number, slow: number) => void) | null = null;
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
    this.blurred = null;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.base = Math.min(w / 400, h / 470);
    this.goo.resize(w, h, dpr);
    this.steam.resize(w, h, dpr);
    this.buildBackground();
    this.buildCaches();
    if (this.atHome) {
      const home = this.homeCam();
      if (this.camT >= 1) this.cam = { ...home };
      this.camTo = { ...home };
    }
    this.dirty = true;
  }

  homeCam(): { x: number; y: number; z: number } {
    const tall = this.h / this.base;
    // a headband or a hat needs some room at the top
    const top = this.geo && headTop(this.geo.look);
    const bottom = top === undefined || top === null ? 532 : Math.min(532, top + tall);
    return { x: 200, y: bottom - tall / 2, z: 1 };
  }

  /** What fills the whole mirror now, instead of her face. */
  private get inFront(): Back | Navel | Feet | null {
    return this.back?.view ? this.back : this.navel?.view ? this.navel : this.feet?.view ? this.feet : null;
  }

  /** Through which camera you look: at the face, into the throat, at the ear, at her back, her belly or a foot. */
  private get eye(): { x: number; y: number; s: number } {
    const near = this.inFront ?? (this.throat?.view ? this.throat : null);
    if (near) return near.camera(this.w, this.h);
    return this.ear?.view ? Ear.camera(this.w, this.h) : { x: this.cam.x, y: this.cam.y, s: this.base * this.cam.z };
  }

  scale(): number {
    return this.eye.s;
  }

  splatScale(): number {
    const z = this.back?.view ? this.scale() / this.base : this.cam.z;
    return this.base * (1 + (z - 1) * 0.3);
  }

  toScreen(x: number, y: number): [number, number] {
    const e = this.eye;
    return [(x - e.x) * e.s + this.w / 2, (y - e.y) * e.s + this.h / 2];
  }

  /** From the mirror to the face, or to the throat, the ear, the back, the belly or the foot while you see that. */
  toFace(sx: number, sy: number): [number, number] {
    const e = this.eye;
    return [(sx - this.w / 2) / e.s + e.x, (sy - this.h / 2) / e.s + e.y];
  }

  zoomTo(x: number, y: number, z: number, dur = 0.45): void {
    this.camFrom = { ...this.cam };
    this.camTo = { x, y, z };
    this.camT = 0;
    this.camDur = dur;
    this.atHome = false;
  }

  zoomHome(dur = 0.45): void {
    const h = this.homeCam();
    this.zoomTo(h.x, h.y, h.z, dur);
    this.atHome = true;
  }

  /** She steps back until her whole face is above the lowest `low` pixels of the mirror. */
  stepBack(low: number, dur = 0.7): void {
    if (!this.geo) return;
    const [top, chin] = [headTop(this.geo.look) ?? 46, this.geo.chinY + 8];
    const room = this.h - low;
    const z = Math.min(0.92, room / this.base / (chin - top + 16));
    this.zoomTo(200, chin - (room - this.h / 2) / (this.base * z), z, dur);
  }

  get zoomed(): boolean {
    return this.camTo.z > 1.05;
  }

  // ------------------------------------------------------------ content

  setCustomer(c: Customer | null): void {
    this.customer = c;
    fillWith(slimeOf(c));
    this.geo = c ? buildFace(c.look) : null;
    this.paint = null;
    this.pimples = null;
    this.care = null;
    this.botch = null;
    this.cover = null;
    this.teeth = null;
    this.ear = null;
    this.throat = null;
    this.back = null;
    this.navel = null;
    this.feet = null;
    this.blurred = null;
    this.expr = { ...NEUTRAL };
    this.slow.stop();
    this.flies.clear();
    this.goo.clearAll();
    this.steam.clear();
    this.buildCaches();
    const home = this.homeCam();
    this.cam = { ...home };
    this.camTo = { ...home };
    this.camT = 1;
    this.atHome = true;
    this.dirty = true;
  }

  /** Another look for whoever sits there. */
  setLook(look: Look): void {
    this.geo = buildFace(look);
    this.buildCaches();
    if (!this.zoomed) this.zoomHome(0.25);
    this.dirty = true;
  }

  startSkin(): void {
    if (!this.customer || !this.geo) return;
    this.pimples = new PimpleSim(this.customer.pimples, this.goo, this.customer.scars, this.calm);
    this.care = new Care(this.geo, this.customer, this.calm);
    this.botch = this.customer.botched ? new Botch(this.geo, this.customer.botched.kinds) : null;
    this.cover = this.customer.cover ? makeCover(this.customer.cover, this.geo, this.goo, this.calm) : null;
    this.teeth = this.customer.look.smile ? new Dental(this.geo, this.goo, this.calm) : null;
    this.ear = this.customer.ear ? new Ear(this.geo, this.calm) : null;
    this.throat = this.customer.throat ? new Throat(this.geo.look, this.goo, this.calm) : null;
    this.back = this.customer.back ? new Back(this.geo, this.goo, this.calm) : null;
    this.navel = this.customer.navel ? new Navel(this.geo.look, this.goo, this.calm) : null;
    this.feet = this.customer.feet ? new Feet(this.geo, this.goo, this.customer.feet, this.calm) : null;
  }

  /** The skin step is over: what still falls or is held up is gone (else it freezes in the mirror). */
  clearFalling(): void {
    this.pimples?.clearFalling();
    this.care?.clearFalling();
  }

  startMakeup(): void {
    if (!this.geo) return;
    this.clearFalling();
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
      if (this.room.items.includes('sessel')) armchair(ctx);
      drawBack(ctx, g);
      drawSkin(ctx, g);
    });
    this.cacheFront = make((ctx) => drawHairFront(ctx, g));
  }

  /** The salon as the player decorated it. */
  setRoom(room: Room): void {
    const chair = this.room.items.includes('sessel') !== room.items.includes('sessel');
    this.room = room;
    if (this.bg) this.buildBackground();
    if (chair) this.buildCaches();
    this.dirty = true;
  }

  private buildBackground(): void {
    const { w, h, dpr } = this;
    const st = canvas(w * dpr, h * dpr);
    const out = st.getContext('2d')!;
    out.scale(dpr, dpr);
    this.street = st;
    const c = canvas(w * dpr, h * dpr);
    const ctx = c.getContext('2d')!;
    ctx.scale(dpr, dpr);
    if (this.room.show) {
      drawShow(ctx, w, h, this.room.show);
      this.weather = null;
      this.shoal = null;
    } else if (this.room.place) {
      const { back, front, moving } = SCENES[this.room.place];
      back(out, w, h, this.room.wall, !!this.room.night);
      front(ctx, w, h, this.room.wall, !!this.room.night);
      this.weather = moving(w, h, !!this.room.night);
      this.shoal = null;
    } else {
      drawStreet(out, w, h, this.room.view, this.room.night, this.room.petra, this.room.items.includes('aquarium'));
      this.drawSalon(ctx);
      this.weather = new Weather(w, h, this.room.view);
      this.shoal = this.room.items.includes('aquarium') ? new Shoal(w, h) : null;
    }
    // warm light from the bulbs
    const warm = ctx.createRadialGradient(w * 0.5, -h * 0.1, 10, w * 0.5, -h * 0.1, h * 0.9);
    warm.addColorStop(0, rgba(this.room.light, 0.28));
    warm.addColorStop(1, rgba(this.room.light, 0));
    ctx.fillStyle = warm;
    ctx.fillRect(0, 0, w, h);
    this.bg = c;
    this.front = null;
    this.frontFresh = false;
    this.glare = this.buildGlare();
  }

  /** The dressing room behind you, seen in the mirror. */
  private drawSalon(ctx: CanvasRenderingContext2D): void {
    const { w, h } = this;
    const wall = ctx.createLinearGradient(0, 0, 0, h);
    wall.addColorStop(0, this.room.wall[0]);
    wall.addColorStop(1, this.room.wall[1]);
    ctx.fillStyle = wall;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let x = 0; x < w; x += 22) ctx.fillRect(x, 0, 9, h);
    // the door at the side, the shop window next to it
    ctx.fillStyle = 'rgba(10,25,24,0.35)';
    ctx.fillRect(w * 0.82, 0, w * 0.18, h);
    ctx.fillStyle = 'rgba(255,240,210,0.06)';
    ctx.fillRect(w * 0.82, 0, 4, h);
    drawWindow(ctx, w, h, this.room.view, this.room.wall[0]);
    const { items, night } = this.room;
    const right = items.includes('kaffeebar') || items.includes('aquarium');
    drawCups(ctx, w, h, this.room.cups ?? []);
    drawRoomItems(ctx, w, h, night ? items.filter((i) => !LAMPS.includes(i)) : items, right);
    if (night) {
      // only the lamps are still on. You can look out of the window as before.
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle = rgba(NIGHT_BLUE, 0.3);
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      if (this.shoal) tankGlow(ctx, w, h);
      drawRoomItems(ctx, w, h, items.filter((i) => LAMPS.includes(i)), right);
    }
  }

  /** What shines on the glass itself. */
  private buildGlare(): HTMLCanvasElement {
    const { w, h, dpr } = this;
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
    return gl;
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
    // 20 pictures a second are enough for snow. Up close nobody sees the window.
    this.weatherDt += dt;
    const snows = this.weather && this.weatherDt >= 1 / 20 && !this.calm && !this.zoomed && !this.inFront;
    if (snows) {
      this.weather!.update(Math.min(0.2, this.weatherDt));
      this.shoal?.update(Math.min(0.2, this.weatherDt));
      this.weatherDt = 0;
    }
    if ((this.paint?.shimmers || (this.throat?.smelly && !this.zoomed)) && !this.calm) {
      // 12 pictures a second are enough for a twinkle or a cloud, and save battery
      this.shimmerIn -= dt;
      if (this.shimmerIn <= 0) {
        this.shimmerIn = 1 / 12;
        this.dirty = true;
      }
    }
    if (this.markers && this.pimples?.alive && !this.calm) {
      // something in the skin moves: 20 pictures a second do, up close it gets all of them
      this.aliveIn -= dt;
      if (this.aliveIn <= 0 || this.zoomed) {
        this.aliveIn = 1 / 20;
        this.dirty = true;
      }
    }
    const stirs = (): boolean => this.slow.depth > 0 || [this.pimples, this.care, this.botch, this.cover, this.teeth, this.ear, this.throat, this.back, this.navel, this.feet].some((part) => part?.busy);
    const before = stirs();
    const slow = this.slow.step(dt);
    this.onTick?.(dt, slow);
    // the last step is a new picture too, even if nothing moves any more after it
    if (before || stirs()) animating = true;
    if (this.goo.busy) {
      this.goo.update(slow, this);
      animating = true;
    }
    if (this.steam.busy) {
      this.steam.update(dt);
      animating = true;
    }
    this.flies.calm = this.calm;
    const buzzing = this.flies.update(slow, this.w, this.h);
    if (animating || this.dirty) {
      this.draw();
      this.dirty = false;
    } else if (snows || buzzing) this.drawMoving();
  }

  currentExpression(): Expression {
    const e = { ...(this.held ?? this.expr), shut: this.botch?.shut };
    if (this.blinkLeft > 0 && e.eyes === 'open') return { ...e, eyes: 'closed' };
    return e;
  }

  /** Something very near fills the whole mirror: of the salon you see nothing. */
  private get filled(): boolean {
    return [this.inFront, this.throat, this.ear].some((near) => near?.view === 1);
  }

  draw(): void {
    if (!this.filled) this.drawRoom(this.ctx);
    this.drawFront(this.ctx);
    this.frontFresh = false;
    this.drawFlies();
  }

  private drawFlies(): void {
    if (!this.flies.count) return;
    const { ctx, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.flies.draw(ctx);
  }

  /** Only the weather has moved, or a fly. The customer is not painted again: that takes far longer. */
  private drawMoving(): void {
    const { ctx, w, h, dpr } = this;
    this.front ??= canvas(w * dpr, h * dpr);
    if (!this.frontFresh) {
      const f = this.front.getContext('2d')!;
      f.setTransform(1, 0, 0, 1, 0, 0);
      f.clearRect(0, 0, this.front.width, this.front.height);
      this.drawFront(f);
      this.frontFresh = true;
    }
    if (!this.filled) this.drawRoom(ctx);
    ctx.drawImage(this.front, 0, 0, w, h);
    this.drawFlies();
  }

  private drawRoom(ctx: CanvasRenderingContext2D): void {
    const { w, h, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.street) ctx.drawImage(this.street, 0, 0, w, h);
    this.weather?.draw(ctx);
    this.shoal?.draw(ctx);
    if (this.bg) ctx.drawImage(this.bg, 0, 0, w, h);
    // it comes up behind her back
    if (this.feet?.smelly) {
      const s = this.base * this.cam.z;
      ctx.save();
      ctx.translate(w / 2 - this.cam.x * s, h / 2 - this.cam.y * s);
      ctx.scale(s, s);
      drawFootSmell(ctx, this.calm ? 0 : this.clock);
      ctx.restore();
    }
  }

  private drawFront(ctx: CanvasRenderingContext2D): void {
    const { w, h, dpr } = this;
    const g = this.geo;
    const ear = this.ear?.view ?? 0;
    const throat = this.throat?.view ?? 0;
    const deep = Math.max(ear, throat);
    const near = this.inFront;
    if (!g && this.room.items.includes('sessel')) {
      // nobody there: the empty chair stands further back
      const k = (Math.min(w, h * 0.8) * 0.45) / 286;
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * (w / 2 - 200 * k), dpr * (h * 0.77 - 203 * k));
      armchair(ctx, true, this.room.night);
    }
    if (g && deep < 1 && near?.view !== 1) {
      this.drawHer(ctx, g);
      if (!deep && !near) this.goo.drawFace(ctx);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (ear && near?.view !== 1) this.ear!.draw(ctx, w, h, dpr);
    if (throat && near?.view !== 1) this.throat!.draw(ctx, w, h, dpr);
    // one may still go while the next one comes
    if (this.back?.view) this.back.draw(ctx, w, h, dpr, (this.blurred ??= this.blur()));
    if (this.navel?.view) this.navel.draw(ctx, w, h, dpr);
    if (this.feet?.view) this.feet.draw(ctx, w, h, dpr, (this.blurred ??= this.blur()));
    if (this.glare) ctx.drawImage(this.glare, 0, 0, w, h);
    this.goo.drawGlass(ctx, this);
    if (this.slow.depth) drawRim(ctx, w, h, this.slow.depth);
    this.steam.draw(ctx);
    this.care?.drawGlass(ctx, w, h);
    this.cover?.shown?.draw(ctx, w, h);
    this.teeth?.bowl?.draw(ctx, w, h);
    this.ear?.pad?.draw(ctx, w, h);
    this.throat?.bag?.draw(ctx, w, h);
    this.back?.pelts?.draw(ctx, w, h);
    this.back?.core?.draw(ctx, h);
    this.navel?.box?.draw(ctx, w, h);
    this.feet?.board?.draw(ctx, w, h);
    this.overlay?.(ctx);
  }

  /** The customer with everything on her skin. */
  private drawHer(ctx: CanvasRenderingContext2D, g: FaceGeo): void {
    if (!this.cacheBack || !this.cacheFront) return;
    const { w, h, dpr } = this;
    const s = this.base * this.cam.z;
    ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (w / 2 - this.cam.x * s), dpr * (h / 2 - this.cam.y * s));
    setPixelScale(dpr * s);
    const expr = this.currentExpression();
    ctx.drawImage(this.cacheBack, CACHE_X, CACHE_Y, CACHE_W, CACHE_H);
    this.cover?.drawSkin(ctx);
    this.ear?.drawSmall(ctx, g);
    // close to the mouth you do not see them, that saves time
    const eyes = this.cam.y - h / 2 / s < EYES_END;
    if (eyes) {
      drawEyes(ctx, g, expr);
      drawBrows(ctx, g, expr);
    }
    // whoever has given up on it still has to find the pimples
    if (this.markers) this.cover?.draw(ctx);
    this.pimples?.draw(ctx, g.look.skin.base, this.markers && !this.care?.mask && !this.botch?.on, g.head);
    this.care?.draw(ctx, expr.browLift);
    this.botch?.draw(ctx);
    if (!this.markers) this.cover?.draw(ctx);
    this.teeth?.draw(ctx);
    this.paint?.composite(ctx, this.clock);
    this.pimples?.drawNose(ctx);
    if (eyes) drawAllLashes(ctx, g, expr, this.paint?.mascara ?? [0, 0], this.paint?.mascaraColor ?? '#141012', this.paint?.lashes);
    ctx.drawImage(this.cacheFront, CACHE_X, CACHE_Y, CACHE_W, CACHE_H);
    this.pimples?.drawOver(ctx);
    this.care?.drawOver(ctx);
    if (this.markers) ctx.globalAlpha = 0.5;
    this.cover?.drawOver(ctx);
    ctx.globalAlpha = 1;
    this.teeth?.drawOver(ctx);
    // not so thick while you look for pimples, and gone when you come close
    ctx.globalAlpha = clamp(2 - this.cam.z, 0, 1) * (this.markers ? 0.5 : 1);
    this.throat?.drawSmall(ctx, g, this.clock);
    ctx.globalAlpha = 1;
  }

  /** She leans back and puts her foot up: what is behind it is out of focus. When she turns round, only the salon is behind her. */
  private blur(): HTMLCanvasElement {
    const { w, h, dpr, cam } = this;
    const full = canvas(w * dpr, h * dpr);
    const ctx = full.getContext('2d')!;
    this.cam = this.homeCam();
    this.drawRoom(ctx);
    if (this.geo && !this.back) this.drawHer(ctx, this.geo);
    this.cam = cam;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = 'rgba(16,24,26,0.42)';
    ctx.fillRect(0, 0, full.width, full.height);
    // half as big again and again: smooth on every phone, and small to keep
    let out = full;
    while (out.width > w / 9) {
      const half = canvas(out.width / 2, out.height / 2);
      const c = half.getContext('2d')!;
      c.imageSmoothingQuality = 'high';
      c.drawImage(out, 0, 0, half.width, half.height);
      out = half;
    }
    return out;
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
    frameHead(ctx, g, size);
    if (this.feet?.smelly) drawFootSmell(ctx, 0);
    drawBack(ctx, g);
    drawSkin(ctx, g);
    this.cover?.drawSkin(ctx);
    this.ear?.drawSmall(ctx, g);
    const expr = { ...NEUTRAL, shut: this.botch?.shut };
    drawEyes(ctx, g, expr);
    drawBrows(ctx, g, expr);
    this.pimples?.draw(ctx, g.look.skin.base, false, g.head);
    this.care?.draw(ctx);
    this.botch?.draw(ctx);
    this.cover?.draw(ctx);
    this.teeth?.draw(ctx);
    this.paint?.composite(ctx);
    this.pimples?.drawNose(ctx);
    drawAllLashes(ctx, g, expr, this.paint?.mascara ?? [0, 0], this.paint?.mascaraColor ?? '#141012', this.paint?.lashes);
    drawHairFront(ctx, g);
    this.cover?.drawOver(ctx);
    this.throat?.drawSmall(ctx, g);
    return c;
  }
}

/** The whole head in a square picture: from the hair, or what sits on it, down to the chin, or further down. */
function frameHead(ctx: CanvasRenderingContext2D, g: FaceGeo, size: number, bottom = 436): void {
  const top = headTop(g.look) ?? 46;
  const tall = bottom - top;
  const k = size / tall;
  ctx.setTransform(k, 0, 0, k, (tall / 2 - 200) * k, -top * k);
  setPixelScale(k);
}

/** Close up for the small appointment notes, the whole head, or with shoulders. */
type Crop = 'near' | 'head' | 'bust';

/** Renders a customer's face without a stage. */
export function quickPortrait(c: Pick<Customer, 'look' | 'pimples'> & Partial<Customer>, size: number, wall: readonly [string, string] = DEFAULT_ROOM.wall, crop: Crop = 'near'): HTMLCanvasElement {
  const out = canvas(size, size);
  const ctx = out.getContext('2d')!;
  const g = buildFace(c.look);
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, wall[0]);
  bg.addColorStop(1, wall[1]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  if (crop !== 'near' || c.look.monster) frameHead(ctx, g, size, crop === 'bust' ? 500 : undefined);
  else {
    const k = size / 330;
    ctx.setTransform(k, 0, 0, k, -35 * k, -30 * k);
    setPixelScale(k);
  }
  if (c.feet) drawFootSmell(ctx, 0);
  drawBack(ctx, g);
  drawSkin(ctx, g);
  const cover = c.cover ? makeCover(c.cover, g, null, true) : null;
  cover?.drawSkin(ctx);
  if (c.look.smile) new Dental(g, null, true).draw(ctx);
  if (c.ear) new Ear(g, true).drawSmall(ctx, g);
  const slime = slimeOf(c);
  if (slime) fillWith(slime);
  // pimples as small red dots so you can see the skin is bad
  for (const p of c.pimples) {
    if (p.kind === 'haar' && !p.bump) continue;
    if (p.kind === 'popel') {
      drawRunnyNose(ctx, p.x, p.y, Math.sign(p.x - 200), p.lip ?? 0, 1.2, true);
      continue;
    }
    const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.2);
    gr.addColorStop(0, p.kind === 'mitesser' ? 'rgba(60,40,28,0.9)' : p.kind === 'schorf' ? 'rgba(92,44,22,0.95)' : p.kind === 'zyste' ? 'rgba(140,45,75,0.85)' : 'rgba(200,60,58,0.85)');
    gr.addColorStop(1, 'rgba(200,60,58,0)');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  if (slime) fillWith();
  const botch = c.botched ? new Botch(g, c.botched.kinds) : null;
  const expr = { ...NEUTRAL, shut: botch?.shut };
  drawEyes(ctx, g, expr);
  drawBrows(ctx, g, expr);
  drawStrays(ctx, c.strays ?? [], c.look.browColor);
  botch?.draw(ctx);
  cover?.draw(ctx);
  drawAllLashes(ctx, g, expr, [0, 0], '#141012');
  drawHairFront(ctx, g);
  cover?.drawOver(ctx);
  if (c.throat) drawBreath(ctx, g.lips.y, 0);
  return out;
}
