// A bad back, so close that it fills the whole mirror: fur, pimples, and a giant in the middle. In the end a tattoo.

import { BODY, drawBody } from './back-art';
import { FurPatch, Pelts } from './back-wax';
import { aim, between, drawSparks, ease, plate, shining, type Box, type Eye, type Spark } from './closeup';
import { setPixelScale, type FaceGeo } from './face';
import { clamp, lerp, type Pt } from './geom';
import { Core } from './giant';
import type { Goo, GooKind } from './goo';
import { PimpleSim, type Pimple, type PimpleEvent } from './pimples';
import { Tattoo } from './tattoo';
import type { Motif } from '../data/motifs';
import { FURS, GIANT, backPimples } from '../game/back';
import { luminance } from '../game/color';

export const BACK_STEPS = ['wachs', 'druecken', 'tuch', 'nadel'] as const;
export type BackStep = (typeof BACK_STEPS)[number];

export type BackEvent = PimpleEvent | { type: 'pelts-gone' } | { type: 'core-hit' } | { type: 'core-gone' };

/** `halves`: on a small mirror you do not see all pimples at once. */
type Place = 'whole' | 'all' | 'upper' | 'lower' | 'left' | 'right' | 'low' | 'giant' | 'tattoo';

const FRAMES: Record<Place, Box> = {
  whole: { x: 20, y: -6, w: 360, h: 500 },
  all: { x: 52, y: 88, w: 296, h: 350 },
  upper: { x: 52, y: 92, w: 296, h: 176 },
  lower: { x: 52, y: 246, w: 296, h: 188 },
  left: { x: 78, y: 152, w: 120, h: 88 },
  right: { x: 202, y: 152, w: 120, h: 88 },
  low: { x: 140, y: 354, w: 120, h: 88 },
  giant: { x: 135, y: 200, w: 130, h: 120 },
  tattoo: { x: 118, y: 176, w: 164, h: 164 },
};
/** where the wax goes, in the order of `FURS` */
const FUR_PLACES: readonly Place[] = ['left', 'right', 'low'];
/** Between the upper and the lower half. */
const MIDDLE = 255;
/** So much smaller all of it may be than a half, before you only see halves. */
const TOO_SMALL = 0.8;
/** The tattoo covers where the giant was. */
const TATTOO_AT: Pt = [200, 258];
/** What every step is worth. They add up without rounding: clean is exactly 0.75. */
const WORTH: Record<Exclude<BackStep, 'druecken'> | 'small' | 'giant', number> = { wachs: 0.25, small: 0.1875, giant: 0.125, tuch: 0.1875, nadel: 0.25 };
/** Seconds: from one place to the next, until the skin is calm again, until the last bits of ink are there. */
const [TRIP, HEALS, DRIES] = [0.55, 2, 0.9];
/** A small one is out in no time. Per second, on top of what your fingers do. */
const QUICK = 2.6;
/** how wide the tissue wipes */
export const BACK_TISSUE = 26;
/** the red spots, painted once and then fading */
const MARKS: Box = { x: 40, y: 80, w: 320, h: 380 };
/** So few small ones left, and they get a ring: nobody has to search. */
const RINGS = 3;

/** The tissue still has to go there. All of them together are what `sticky` of the simulation says. */
const dirty = (p: Pimple): boolean => p.popped && (p.residue > 0.25 || p.blood > 0.25 || p.runs.length > 0);

/** The pressure meter lies above the hint, in css pixels. The giant moves out of its way. */
const METER = 46;

function eyeAt(place: Place, w: number, h: number): Eye {
  const eye = aim(FRAMES[place], w, h, place === 'whole');
  return place === 'giant' ? { ...eye, y: eye.y + METER / 2 / eye.s } : eye;
}

export class Back {
  /** 0 her face .. 1 her back fills the mirror */
  view = 0;
  readonly sim: PimpleSim;
  /** the giant in the middle */
  readonly giant: Pimple;
  tattoo: Tattoo | null = null;
  /** held up, or stuck to the glass: hands off */
  pelts: Pelts | null = null;
  core: Core | null = null;
  /** 0 .. 1: something is about to burst */
  shake = 0;
  private place: Place = 'whole';
  private from: Place = 'whole';
  /** 0 .. 1 on the way from there to here */
  private way = 1;
  private goal = 0;
  private patches: FurPatch[];
  /** so many small ones there were */
  private small: number;
  /** what is left of the pimples when everything is wiped off */
  private marks: CanvasRenderingContext2D | null = null;
  /** 1 sore .. 0 beautiful skin */
  private healing = 1;
  private dry = 0;
  private sparks: Spark[] = [];
  private clock = 0;
  /** a heartbeat needs fewer pictures than fingers */
  private beat = 0;
  private fresh = false;
  /** something looks different now, even when nothing moves */
  private stale = false;
  /** her bare back at every place, painted once */
  private stills = new Map<Place, HTMLCanvasElement>();
  private key = '';

  constructor(
    private geo: FaceGeo,
    private goo: Goo,
    private calm: boolean,
  ) {
    const { look } = geo;
    this.sim = new PimpleSim(backPimples(look.seed), goo, [], calm);
    this.small = this.sim.left - 1;
    this.giant = this.sim.pimples[this.small];
    this.patches = FURS.map((at, i) => new FurPatch(at, look, look.seed + i * 101, calm));
  }

  // ------------------------------------------------------------ what is left

  get furLeft(): number {
    return this.patches.filter((p) => !p.gone).length;
  }

  /** The fur it is about now. */
  get patch(): FurPatch | undefined {
    return this.patches.find((p) => !p.gone);
  }

  /** How many small pimples still wait. */
  get smallLeft(): number {
    return this.sim.left - (this.giant.popped ? 0 : 1);
  }

  /** Nothing sticks to the skin any more. */
  private get wiped(): boolean {
    return !this.sim.pimples.length;
  }

  /** Is there still something to do for this tool? */
  needs(tool: BackStep): boolean {
    switch (tool) {
      case 'wachs':
        return this.furLeft > 0;
      case 'druecken':
        return this.sim.left > 0;
      case 'tuch':
        return !this.wiped;
      case 'nadel':
        return !this.tattoo?.done;
    }
  }

  /** What to do next, null when her back is beautiful. */
  get step(): BackStep | null {
    return BACK_STEPS.find((tool) => this.needs(tool)) ?? null;
  }

  /** 0 as she came .. 0.75 clean .. 1 with a tattoo */
  get state(): number {
    return (
      WORTH.wachs * (1 - this.furLeft / this.patches.length) +
      WORTH.small * (1 - this.smallLeft / this.small) +
      (this.giant.popped ? WORTH.giant : 0) +
      (this.wiped ? WORTH.tuch : 0) +
      WORTH.nadel * (this.tattoo?.share ?? 0)
    );
  }

  // ------------------------------------------------------------ where you look

  /** She turns around, or turns back to you. */
  openTo(goal: 0 | 1): void {
    this.goal = goal;
    if (goal && !this.view) {
      this.place = this.from = 'whole';
      this.way = 1;
    }
  }

  /** Where this tool works, on a mirror of this size. */
  private placeFor(tool: BackStep, w: number, h: number): Place {
    const { sim, giant } = this;
    if (tool === 'nadel') return 'tattoo';
    if (tool === 'wachs') return FUR_PLACES[this.patches.findIndex((p) => !p.gone)] ?? this.place;
    if (tool === 'druecken' && !this.smallLeft) return 'giant';
    if (eyeAt('all', w, h).s >= TOO_SMALL * eyeAt('upper', w, h).s) return 'all';
    // first everything above, then everything below
    const todo = (p: Pimple) => (tool === 'druecken' ? !p.popped && p !== giant : dirty(p));
    return sim.pimples.some((p) => p.y < MIDDLE && todo(p)) ? 'upper' : 'lower';
  }

  isAt(tool: BackStep, w: number, h: number): boolean {
    return this.placeFor(tool, w, h) === this.place;
  }

  /** The mirror goes to where this tool works. */
  goFor(tool: BackStep, w: number, h: number): void {
    this.goTo(this.placeFor(tool, w, h));
  }

  private goTo(place: Place): void {
    if (place === this.place) return;
    this.from = this.place;
    this.place = place;
    this.way = this.calm ? 1 : 0;
    this.stale = true;
  }

  get moving(): boolean {
    return this.view !== this.goal || this.way < 1;
  }

  /** Close to the giant, ready for your thumbs. */
  get atGiant(): boolean {
    return this.place === 'giant' && !this.moving;
  }

  /** The camera of this moment, for a mirror of this size. She comes in from the side. */
  camera(w: number, h: number): Eye {
    const to = eyeAt(this.place, w, h);
    const cam = this.way < 1 ? between(eyeAt(this.from, w, h), to, ease(this.way)) : to;
    return { ...cam, x: cam.x - ((1 - ease(this.view)) * w * 1.08) / cam.s };
  }

  // ------------------------------------------------------------ hands on the back

  /** All strips are off. She wants to see them. */
  showPelts(): void {
    this.pelts = new Pelts(this.patches, this.calm);
  }

  /** What sat deep inside flies at you. */
  throwCore(w: number, h: number): void {
    const { x, y, s } = this.camera(w, h);
    this.core = new Core([(GIANT.x - x) * s + w / 2, (GIANT.y - y) * s + h / 2], [w * 0.5, h * 0.44], Math.min(w, h) * 0.5, this.calm);
  }

  /** The tissue goes from a to b. Returns what sticks to it now. */
  wipe(ax: number, ay: number, bx: number, by: number): GooKind[] {
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (BACK_TISSUE / 2)));
    const got = Array.from({ length: steps }, (_, i) => this.sim.wipe(lerp(ax, bx, (i + 1) / steps), lerp(ay, by, (i + 1) / steps), BACK_TISSUE)).flat();
    if (got.length && !this.sim.left && !this.sim.sticky) this.heal();
    return got;
  }

  /** Everything is out and wiped off: now the skin calms down. */
  private heal(): void {
    this.marks = plate(MARKS, 3);
    setPixelScale(3);
    this.sim.draw(this.marks, this.geo.look.skin.base, false, BODY());
    this.sim.pimples = [];
  }

  /** The stencil is on her skin. `word`: for the heart. */
  stencil(motif: Motif, word: string): void {
    this.tattoo = new Tattoo(motif, word);
    this.stale = true;
  }

  /** The needle goes from a to b. Returns whether something new came on the skin. */
  sting(ax: number, ay: number, bx: number, by: number): boolean {
    const [x, y] = TATTOO_AT;
    return this.tattoo?.sting(ax - x, ay - y, bx - x, by - y) ?? false;
  }

  /** The whole back once more, and it sparkles. */
  showOff(): void {
    this.goTo('whole');
    const at: Pt[] = [[112, 158], [288, 158], [132, 330], [268, 330], [200, 150], [200, 376]];
    this.sparks = at.map(([x, y], i) => ({ x, y, at: this.clock + 0.5 + i * 0.13, size: 26 + (i % 3) * 8 }));
  }

  // ------------------------------------------------------------ time

  get busy(): boolean {
    return this.moving || this.fresh || this.stale || this.sim.busy || !!this.pelts || !!this.core || !!this.marks || this.sparks.length > 0 || (!!this.tattoo?.done && this.dry < 1) || this.patches.some((p) => p.busy);
  }

  /** slow: how much of the time went by in the mirror, for everything that flies and swells */
  update(dt: number, slow = dt): BackEvent[] {
    this.clock += dt;
    if (this.view !== this.goal) this.view = this.calm ? this.goal : clamp(this.view + Math.sign(this.goal - this.view) * (dt / 0.45), 0, 1);
    if (this.way < 1) {
      this.way = Math.min(1, this.way + dt / TRIP);
      if (this.way === 1) for (const p of this.stills.keys()) if (p !== 'whole' && p !== this.place) this.stills.delete(p);
    }
    for (const p of this.patches) p.update(dt);
    if (this.marks) {
      this.healing = Math.max(0, this.healing - dt / HEALS);
      for (const p of this.patches) p.sore = this.healing;
      if (!this.healing) this.marks = null;
    }
    if (this.tattoo?.done) this.dry = Math.min(1, this.dry + dt / DRIES);
    this.sparks = shining(this.sparks, this.clock);
    // you feel its heart beat
    this.beat += dt;
    this.fresh = !this.calm && this.view > 0 && !this.giant.popped && this.beat > 1 / 18;
    if (this.fresh) this.beat = 0;
    const { active } = this.sim;
    if (active && active !== this.giant) active.progress = Math.min(0.999, active.progress + dt * QUICK);
    return [...this.sim.update(slow), ...this.onGlass(slow)];
  }

  /** What is held up or sticks to the mirror. */
  private onGlass(dt: number): BackEvent[] {
    if (this.pelts) {
      this.pelts.update(dt);
      if (!this.pelts.done) return [];
      this.pelts = null;
      this.stale = true;
      return [{ type: 'pelts-gone' }];
    }
    if (!this.core) return [];
    if (this.core.update(dt)) return [{ type: 'core-hit' }];
    if (!this.core.done) return [];
    this.core = null;
    this.stale = true;
    return [{ type: 'core-gone' }];
  }

  // ------------------------------------------------------------ pictures

  /** Her bare back as it looks at this place. */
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
    const { x, y, s } = eyeAt(place, w, h);
    const k = s * dpr;
    ctx.setTransform(k, 0, 0, k, c.width / 2 - x * k, c.height / 2 - y * k);
    setPixelScale(k);
    drawBody(ctx, this.geo.look);
    this.stills.set(place, c);
    return c;
  }

  /** The whole picture, in css pixels. `behind` is the salon. */
  draw(ctx: CanvasRenderingContext2D, w: number, h: number, dpr: number, behind: CanvasImageSource): void {
    this.stale = false;
    const cam = this.camera(w, h);
    ctx.save();
    ctx.globalAlpha = this.view;
    ctx.drawImage(behind, 0, 0, w, h);
    ctx.globalAlpha = 1;
    ctx.translate(w / 2, h / 2);
    const shake = this.calm ? 0 : this.shake;
    if (shake) ctx.translate(Math.sin(this.clock * 71) * 2.4 * shake, Math.cos(this.clock * 83) * 2 * shake);
    ctx.scale(cam.s, cam.s);
    ctx.translate(-cam.x, -cam.y);
    const lay = (place: Place, alpha: number) => {
      const a = eyeAt(place, w, h);
      ctx.globalAlpha = alpha;
      ctx.drawImage(this.still(place, w, h, dpr), a.x - w / a.s / 2, a.y - h / a.s / 2, w / a.s, h / a.s);
      ctx.globalAlpha = 1;
    };
    // the wide picture lies under the others, so there is never a hole
    if (this.way < 1 || shake) lay('whole', 1);
    if (this.way < 1) lay(this.from, 1 - ease(this.way));
    lay(this.place, this.way < 1 ? ease(this.way) : 1);
    setPixelScale(cam.s * dpr);
    this.drawSkin(ctx);
    ctx.restore();
  }

  private drawSkin(ctx: CanvasRenderingContext2D): void {
    const { sim, tattoo } = this;
    const skin = this.geo.look.skin.base;
    for (const p of this.patches) p.drawSkin(ctx);
    if (this.marks) {
      ctx.globalAlpha = this.healing;
      ctx.drawImage(this.marks.canvas, MARKS.x, MARKS.y, MARKS.w, MARKS.h);
      ctx.globalAlpha = 1;
    }
    if (tattoo) {
      // not before the skin is calm
      ctx.save();
      ctx.globalAlpha = this.marks ? 1 - this.healing : 1;
      ctx.translate(...TATTOO_AT);
      tattoo.draw(ctx, luminance(skin) < 0.35 ? '#C9B4FF' : '#5B3FA0', this.dry);
      ctx.restore();
    }
    ctx.save();
    ctx.clip(BODY());
    sim.draw(ctx, skin, false, null);
    ctx.restore();
    if (!this.furLeft && this.smallLeft > 0 && this.smallLeft <= RINGS) sim.drawMarkers(ctx);
    for (const p of this.patches) p.draw(ctx);
    sim.drawOver(ctx);
    this.goo.drawFace(ctx);
    drawSparks(ctx, this.sparks, this.clock);
  }
}
