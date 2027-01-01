// Somebody's bad back: turns the finger into what happens there. Wax, squeeze, wipe, and in the end a tattoo.

import { BACK_STEPS, type BackEvent, type BackStep } from '../render/back';
import type { FurPatch } from '../render/back-wax';
import type { GooKind } from '../render/goo';
import type { Pimple } from '../render/pimples';
import { clamp, lerp, type Pt } from '../render/geom';
import type { Chair } from './dentist';
import { burst, slowDown } from './show';
import { MOTIF_INFO, type Motif } from '../data/motifs';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { tr, type Text } from '../i18n';

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const BACK_TOOL_NAMES: Record<BackStep, Text> = { wachs: 'Wachs', druecken: 'Drücken', tuch: 'Abwischen', nadel: 'Tattoo' };

/** A back needs more from the game around. */
export interface BackChair extends Chair {
  /** the pressure meter, null hides it */
  gauge(pressure: number | null): void;
  /** one more is out: for the jar and the tasks */
  popped(p: Pimple, clean: boolean, perfect: boolean): void;
  /** this sticks to the tissue now */
  soak(kinds: GooKind[]): void;
}

/** What to do before this one is over. */
const FIRST: Partial<Record<BackStep, Text>> = { wachs: 'Erst das Wachs.', druecken: 'Erst die Pickel.', tuch: 'Erst abwischen.' };
/** So far beside a pimple you may touch, in units of the back. */
const SLOP = 18;
/** The small ones squirt less onto the mirror. There are many. */
const SPLASH = 0.25;
/** Never too hard, never too soft: the small ones need no care. */
const EASY = 0.5;
/** The giant comes in so many parts. After each of them you think that was it. */
const PARTS = 3;
/** From here on it rumbles inside (share that is out). */
const RUMBLES = 0.8;
/** So much of the mirror may be dirty, then you clean it first. */
const [DIRTY, CLEAN] = [0.06, 0.03];
/** She says something at every so many small ones. */
const CHATTY = 6;

export class BackDoctor {
  tool: BackStep | 'cloth' = 'wachs';
  /** strips that came off in one go, for the tasks and the stickers */
  rips = 0;
  private last: Pt | null = null;
  private finger = -1;
  private shown = '';
  /** her back is in the mirror */
  private near = false;
  /** seconds until the whole back was seen long enough, until the next step begins, until you see her face again */
  private lookIn = 0;
  private nextIn = 0;
  private homeIn = 0;
  /** the small ones you have touched. One after the other they come out */
  private queue: readonly Pimple[] = [];

  constructor(
    private chair: BackChair,
    public motif: Motif,
  ) {}

  private get back() {
    return this.chair.stage.back!;
  }

  get done(): boolean {
    return this.back.step === null;
  }

  /** The strips are held up, or something sticks to the glass: hands off. */
  get waiting(): boolean {
    return this.back.pelts !== null || this.back.core !== null;
  }

  /** The mirror is too dirty to see what you wipe, or where the tattoo goes. */
  private get blind(): boolean {
    const { step } = this.back;
    return (step === 'tuch' || (step === 'nadel' && !this.inked)) && this.chair.stage.goo.coverage() > DIRTY;
  }

  /** This tool gets the yellow flag. */
  get wanted(): BackStep | 'cloth' | null {
    return this.waiting ? null : this.blind ? 'cloth' : this.back.step;
  }

  /** The stencils lie on the table. */
  get chooses(): boolean {
    return this.tool === 'nadel' && !this.done && !this.first;
  }

  /** The needle was there. Now it stays this one. */
  get inked(): boolean {
    return !!this.back.tattoo?.share;
  }

  /** What has to be over before this tool can do anything. */
  private get first(): Text | null {
    const { step, sim } = this.back;
    if (!step || this.tool === 'cloth' || (this.tool === 'tuch' && sim.sticky)) return null;
    return BACK_STEPS.indexOf(step) < BACK_STEPS.indexOf(this.tool) ? FIRST[step]! : null;
  }

  /** One short line for the table. */
  get todo(): string {
    const { back } = this;
    if (back.pelts) return tr('Drei Felle! Wer friert?');
    if (back.core) return tr('Das saß ganz tief drin!');
    if (back.furLeft) return tr('Noch {n} {n|Stelle|Stellen} mit Fell.', { n: back.furLeft });
    if (back.smallLeft) return tr('Noch {n} und der Riese.', { n: back.smallLeft });
    if (!back.giant.popped) return tr('Nur noch der Riese.');
    if (back.needs('tuch') || this.blind) return tr('Alles raus! Jetzt putzen.');
    if (this.done) return tr('Ein Rücken zum Angeben!');
    return tr(this.inked ? 'Mal alles bunt aus.' : 'Welches Tattoo soll es sein?');
  }

  get hintNow(): string | null {
    const { back, tool, first } = this;
    if (this.waiting) return null;
    if (tool === 'cloth') return tr('Wisch über den Spiegel.');
    if (first) return tr(first);
    if (!back.needs(tool)) return tr('Hier ist schon alles fertig.');
    switch (tool) {
      case 'wachs':
        return tr(back.patch!.phase === 'fur' ? 'Tippe auf das Fell.' : back.patch!.phase === 'on' ? 'Reib den Streifen fest.' : 'Pack den Streifen. Reiß ihn schnell ab!');
      case 'druecken':
        return tr(back.smallLeft ? 'Fahr mit dem Finger über die Pickel.' : 'Jetzt der Riese! Gedrückt halten.');
      case 'tuch':
        return tr('Wisch den Rücken sauber.');
      case 'nadel':
        return tr('Mal das Tattoo ganz aus.');
    }
  }

  begin(): void {
    this.near = true;
    this.back.openTo(1);
    this.tool = this.back.step ?? 'wachs';
    // first the whole misery
    this.lookIn = 1.6;
    this.chair.hint(null);
    this.chair.say(tr(pick(['Da hinten komme ich nicht dran!', 'Und? Ist es sehr schlimm?'])), 2.8);
  }

  /** Back to her face. */
  end(): void {
    this.homeIn = this.nextIn = this.lookIn = 0;
    this.release();
    if (!this.near) return;
    this.near = false;
    this.back.openTo(0);
  }

  choose(tool: BackStep | 'cloth'): void {
    // the other hand may still hold something
    this.release();
    this.nextIn = 0;
    this.tool = tool;
    this.look();
    this.chair.changed();
  }

  /** Another stencil. */
  pickMotif(motif: Motif): void {
    if (this.inked) return this.chair.hint(tr('Zu spät! Ein Tattoo bleibt.'));
    this.motif = motif;
    this.stencil();
    this.chair.hint(this.hintNow);
    this.chair.changed();
  }

  private stencil(): void {
    this.back.stencil(this.motif, tr('Mama'));
  }

  /** The mirror goes to where this tool works. */
  private look(): void {
    const { back, tool } = this;
    const { w, h } = this.chair.stage;
    this.lookIn = 0;
    this.shown = '';
    if (tool !== 'cloth' && !this.first && back.needs(tool)) {
      back.goFor(tool, w, h);
      if (tool === 'nadel' && !back.tattoo) this.stencil();
    }
    this.chair.hint(this.hintNow);
  }

  // ------------------------------------------------------------ touches

  down(x: number, y: number, finger: number): void {
    if (this.last) return;
    const { back, chair } = this;
    if (this.waiting) return (back.pelts ?? back.core)!.dismiss();
    if (this.lookIn > 0 && back.view === 1) return this.look();
    if (!this.near || back.moving || this.nextIn > 0 || this.homeIn > 0) return;
    if (this.tool === 'cloth' || this.first || !back.needs(this.tool)) return chair.hint(this.hintNow);
    this.finger = finger;
    this.last = [x, y];
    if (this.tool === 'wachs' && back.patch!.phase === 'stuck') {
      if (back.patch!.grab(x, y, performance.now())) buzz(15);
      else this.last = null;
    } else if (this.tool === 'druecken' && back.atGiant) {
      back.sim.holding = true;
      chair.hint(tr('Gedrückt halten. Bleib im grünen Bereich.'));
    } else if (this.tool === 'druecken' && back.sim.hit(x, y, SLOP) === back.giant) {
      this.last = null;
      buzz(20);
      chair.hint(tr('Den Riesen heben wir uns auf!'));
    } else this.work(x, y, x, y);
  }

  move(x: number, y: number, finger: number): void {
    if (!this.last || finger !== this.finger) return;
    const [ax, ay] = this.last;
    this.last = [x, y];
    this.work(ax, ay, x, y);
  }

  private work(ax: number, ay: number, x: number, y: number): void {
    switch (this.tool) {
      case 'wachs':
        return this.wax(ax, ay, x, y);
      case 'druecken':
        return this.touch(ax, ay, x, y);
      case 'tuch':
        return this.wipe(ax, ay, x, y);
      case 'nadel':
        return this.sting(ax, ay, x, y);
    }
  }

  /** A strip comes on the fur, you rub it until it sticks. Then let go, take hold of it, and rip. */
  private wax(ax: number, ay: number, x: number, y: number): void {
    const { chair } = this;
    const patch = this.back.patch!;
    if (patch.phase === 'stuck') return this.rip(patch, x, y);
    if (patch.phase === 'fur') {
      if (!patch.lay(x, y)) return;
      sfx.sfxCream();
      buzz(20);
      chair.hint(this.hintNow);
    } else if (patch.rub(ax, ay, x, y)) {
      this.last = null;
      sfx.sfxClick();
      buzz([20, 30, 40]);
      chair.hint(this.hintNow);
    } else if (ax !== x || ay !== y) {
      sfx.sfxWipe();
      buzz(6, 90);
    }
  }

  private rip(patch: FurPatch, x: number, y: number): void {
    const { chair } = this;
    const got = patch.pull(x, y, performance.now());
    if (!got) return;
    if (got === 'zieht') {
      sfx.sfxPeel();
      buzz(9, 90);
      return;
    }
    const fast = got === 'ratsch';
    if (fast) {
      this.rips++;
      sfx.sfxRip();
    } else sfx.sfxPeel();
    sfx.sfxOuch();
    buzz([90, 40, 60]);
    chair.say(tr(pick(fast ? ['AUAAA! Ist es ab?', 'War das ein Teppich?', 'RATSCH! Oh, wie kahl!'] : ['Auuu! Jedes Haar einzeln!', 'Aua! Zieh doch schneller!'])), 2);
    chair.changed();
    this.stepDone(0.7);
  }

  /** Every small one on the way of the finger. */
  private touch(ax: number, ay: number, x: number, y: number): void {
    const { sim, giant, smallLeft } = this.back;
    if (!smallLeft) return;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - ax, y - ay) / 8));
    for (let i = 1; i <= steps; i++) {
      const p = sim.hit(lerp(ax, x, i / steps), lerp(ay, y, i / steps), SLOP);
      if (p && p !== giant && !this.queue.includes(p)) this.queue = [...this.queue, p];
    }
  }

  private wipe(ax: number, ay: number, x: number, y: number): void {
    const { back, chair } = this;
    const got = back.wipe(ax, ay, x, y);
    if (!got.length) return;
    chair.soak(got);
    sfx.sfxSlime();
    buzz(8, 120);
    if (back.needs('tuch')) return;
    sfx.sfxPling();
    buzz([20, 40, 60]);
    chair.say(tr(pick(['So glatt! Bin das wirklich ich?', 'Ich kann mich wieder anlehnen!'])), 2.4);
    chair.changed();
    this.stepDone(1);
  }

  private sting(ax: number, ay: number, x: number, y: number): void {
    const { back, chair } = this;
    const begins = !this.inked;
    if (!back.sting(ax, ay, x, y)) return;
    if (begins) {
      chair.say(tr(pick(['Au! Und ein bisschen kitzelt es.', 'Bitte nicht zittern!'])), 2);
      chair.changed();
    }
    if (this.done) return this.finished();
    this.progress(tr('Noch {n} %', { n: Math.ceil((1 - back.tattoo!.share) * 10) * 10 }));
  }

  up(finger: number): void {
    const { back, chair } = this;
    if (this.tool === 'cloth') return this.near && chair.stage.goo.coverage() < CLEAN ? this.next() : undefined;
    if (finger !== this.finger || !this.last) return;
    this.letGo();
    // wiped, but some pimples are still there
    if (this.tool === 'tuch' && !back.sim.sticky) this.stepDone(0.4);
    else if (this.tool === 'druecken' && back.atGiant) chair.hint(this.hintNow);
  }

  private letGo(): void {
    const { sim, giant, patch } = this.back;
    this.last = null;
    patch?.letGo();
    if (sim.active === giant) sim.holding = false;
  }

  /** Nothing is held or squeezed any more. */
  private release(): void {
    const { sim } = this.back;
    this.letGo();
    this.queue = [];
    sim.active = null;
    sim.holding = false;
    this.back.shake = 0;
    this.chair.gauge(null);
    sfx.sfxSquish(0);
  }

  private progress(text: string): void {
    if (text === this.shown) return;
    this.shown = text;
    this.chair.hint(text);
  }

  /** You see for a moment what you did. */
  private stepDone(seconds: number): void {
    this.last = null;
    this.nextIn = seconds;
    this.chair.hint(null);
  }

  /** The next tool jumps into your hand, and the mirror goes where it is needed. */
  private next(): void {
    const { back } = this;
    const { step } = back;
    if (!step) return;
    const tool = this.blind ? 'cloth' : step;
    if (tool !== this.tool) {
      sfx.sfxClick();
      buzz([20, 30, 20]);
    }
    this.release();
    this.tool = tool;
    this.look();
    this.chair.changed();
  }

  // ------------------------------------------------------------ time

  /** slow: the time in the mirror, when the giant bursts in slow motion */
  tick(dt: number, slow = dt): void {
    const { back } = this;
    const { giant } = back;
    this.takeNext();
    const before = Math.floor(giant.progress * PARTS);
    for (const ev of back.update(dt, slow)) this.on(ev);
    if (!giant.popped && !giant.swell && Math.floor(giant.progress * PARTS) > before) this.notYet();
    this.feel();
    if (this.lookIn > 0 && !back.moving) {
      this.lookIn -= dt;
      if (this.lookIn <= 0) this.look();
    }
    if (this.nextIn > 0) {
      this.nextIn -= dt;
      if (this.nextIn <= 0) this.afterStep();
    }
    if (this.homeIn > 0) {
      this.homeIn -= dt;
      if (this.homeIn <= 0) {
        this.end();
        this.chair.say(tr(pick(['Ab heute gehe ich nur noch rückwärts!', 'Nie wieder ein T-Shirt!'])), 4);
      }
    }
    if (this.restless) this.look();
  }

  /** Nobody touches anything, but the work is somewhere else: the other half, the giant, or the phone was turned round. */
  private get restless(): boolean {
    const { back, tool } = this;
    const { w, h } = this.chair.stage;
    if (!this.near || this.last || this.queue.length || this.waiting || back.moving || this.lookIn > 0 || this.nextIn > 0 || this.homeIn > 0) return false;
    return tool !== 'cloth' && !this.first && back.needs(tool) && !back.isAt(tool, w, h);
  }

  /** After the last strip she wants to see all of them. */
  private afterStep(): void {
    const { back, chair } = this;
    if (this.tool !== 'wachs' || back.furLeft) return this.next();
    back.showPelts();
    sfx.sfxPeel();
    chair.quiet();
    chair.hint(null);
    chair.changed();
  }

  /** One pimple after the other between your fingers. The giant as soon as you are close to it. */
  private takeNext(): void {
    const { back, chair } = this;
    const { sim, giant } = back;
    if (this.tool !== 'druecken' || sim.active) return;
    if (this.queue.length) {
      sim.active = this.queue[0];
      sim.holding = true;
      sim.pressure = EASY;
      sim.splash = SPLASH;
      sim.show = false;
    } else if (back.atGiant && !giant.popped) {
      sim.active = giant;
      sim.holding = false;
      sim.pressure = 0;
      sim.splash = 1;
      sim.show = true;
      chair.gauge(0);
    }
  }

  /** What you hear and feel as long as the finger is down. */
  private feel(): void {
    const { back, chair } = this;
    const { sim, giant } = back;
    if (this.tool === 'nadel' && this.last) {
      sfx.sfxNeedle();
      buzz(12, 90);
    }
    if (this.tool !== 'druecken') return;
    if (sim.active) sfx.sfxSquish(sim.holding ? sim.pressure : 0);
    if (sim.active !== giant) return;
    chair.gauge(giant.swell ? null : sim.pressure);
    back.shake = giant.swell || sim.holding ? clamp((giant.progress - RUMBLES) / (1 - RUMBLES), 0, 1) : 0;
    if (!sim.holding || giant.swell) return;
    if (back.shake) sfx.sfxRumble(back.shake);
    buzz(Math.round(6 + sim.pressure * 14 + back.shake * 20), 140 - sim.pressure * 60);
  }

  /** You think that was it. But no. */
  private notYet(): void {
    this.letGo();
    this.chair.hint(tr('Da kommt noch mehr! Drück nochmal.'));
    this.chair.say(tr(pick(['Da kommt noch mehr?!', 'Ist das ein Vulkan?!'])), 1.8);
  }

  private on(ev: BackEvent): void {
    const { chair } = this;
    switch (ev.type) {
      case 'pop':
        return this.popped(ev.pimple, ev.clean, !!ev.perfect);
      case 'swell':
        chair.quiet();
        chair.hint(null);
        slowDown(chair.stage);
        return;
      case 'spurt':
        sfx.sfxPop(true);
        buzz(45);
        return;
      case 'ooze':
        sfx.sfxDrip();
        return;
      case 'ouch':
        sfx.sfxOuch();
        buzz([70, 40, 70], 300);
        chair.say(tr(pick(['Autsch!', 'Aua! Nicht so fest!', 'Hey! Vorsichtig!', 'Das tut weh!'])), 1.6);
        return;
      case 'pelts-gone':
        this.putAway('wachs');
        chair.say(tr(pick(['Daraus stricke ich mir einen Pulli!', 'Und DAS war alles auf mir?!'])), 2.6);
        return;
      case 'core-hit':
        sfx.sfxSplat(60);
        sfx.sfxSlime();
        buzz([40, 30, 120]);
        chair.say(tr(pick(['WAS war DAS denn?!', 'DAS war in mir drin?!'])), 2.4);
        return;
      case 'core-gone':
        this.putAway('druecken');
    }
  }

  /** It is gone: on with the next step, unless you already took another tool. */
  private putAway(tool: BackStep): void {
    if (this.tool === tool) return this.next();
    this.look();
    this.chair.changed();
  }

  private popped(p: Pimple, clean: boolean, perfect: boolean): void {
    const { back, chair } = this;
    const { smallLeft, sim } = back;
    chair.popped(p, clean, perfect);
    if (p === back.giant) {
      const { w, h } = chair.stage;
      this.release();
      sfx.sfxCork();
      sfx.sfxPop(true);
      buzz([60, 40, 160]);
      burst(chair.stage);
      back.throwCore(w, h);
      chair.quiet();
      chair.hint(null);
    } else {
      this.queue = this.queue.filter((q) => q !== p);
      sfx.sfxPop(p.kind === 'beule');
      buzz(25);
      if (!this.queue.length) {
        sim.holding = false;
        sfx.sfxSquish(0);
      }
      if (!smallLeft) this.stepDone(0.8);
      else if (smallLeft % CHATTY === 0) chair.say(tr(pick(['Wie Luftpolsterfolie!', 'Weiter! Das tut so gut!', 'Hör bloß nicht auf!'])), 1.8);
    }
    chair.changed();
  }

  private finished(): void {
    const { chair } = this;
    this.last = null;
    this.back.showOff();
    sfx.sfxPling();
    buzz([20, 40, 60]);
    this.homeIn = 3.6;
    chair.hint(null);
    chair.say(tr(MOTIF_INFO[this.motif].thanks), 3.4);
    chair.changed();
  }

  /** What the finger holds, null when it is up. The strip and the pimples you see in the picture. */
  get inHand(): 'tuch' | 'nadel' | null {
    return this.last && (this.tool === 'tuch' || this.tool === 'nadel') ? this.tool : null;
  }
}
