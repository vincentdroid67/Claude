// Cleaning a belly button: turns the finger into what happens in there.

import { NAVEL_STEPS, type Find, type NavelEvent, type NavelStep } from '../render/navel';
import type { Chair } from './dentist';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { tr, type Text } from '../i18n';

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const NAVEL_TOOL_NAMES: Record<NavelStep, Text> = { zange: 'Pinzette', staebchen: 'Wattestäbchen', haken: 'Haken' };

const HOW_TO: Record<NavelStep, Text> = {
  zange: 'Pack einen Fussel. Zieh ihn raus.',
  staebchen: 'Rubbel den Schmodder aus den Falten.',
  haken: 'Wackel am Stein. Hin und her!',
};
/** Somebody is in too much of a hurry. */
const FIRST: Record<NavelStep, Text | null> = { zange: 'Erst die Fussel raus.', staebchen: 'Erst der Schmodder. Dann der Stein.', haken: null };

const FOUND: Record<Find, Text> = {
  knopf: 'Mein Knopf! Den suche ich seit Ostern!',
  keks: 'Ein Keks! Ist der noch gut?',
  kaugummi: 'Da war er also, mein Kaugummi!',
  fliege: 'Iiih! Eine Fliege! Und sie ist TOT!',
  konfetti: 'Konfetti! Das war an Silvester!',
};

/** So much more of the thread has to be out until you hear it again. */
const CREAK = 0.025;

export class NavelDoctor {
  tool: NavelStep | 'cloth' = 'zange';
  private last: [number, number] | null = null;
  private finger = -1;
  private shown = '';
  private homeIn = 0;
  /** close up in front of the belly */
  private near = false;
  /** so much of the thread was out when you last heard it */
  private heard = 0;
  /** she has already said how tight the stone is */
  private moaned = false;

  constructor(private chair: Chair) {}

  private get navel() {
    return this.chair.stage.navel!;
  }

  get done(): boolean {
    return this.navel.step === null;
  }

  /** The ring box is held up: hands off. */
  get waiting(): boolean {
    return this.navel.box !== null;
  }

  /** This tool gets the yellow flag. */
  get wanted(): NavelStep | null {
    return this.waiting ? null : this.navel.step;
  }

  /** One short line for the table. */
  get todo(): string {
    const { step, isThread, fluffLeft } = this.navel;
    if (this.waiting) return tr('Ein schwarzer Diamant! Fast.');
    if (step === 'zange') return isThread ? tr('Zieh den Faden ganz raus.') : tr('Noch {n} Fussel im Bauchnabel.', { n: fluffLeft });
    if (step === 'staebchen') return tr('Jetzt der Schmodder.');
    return tr(step ? 'Ganz unten steckt ein Stein!' : 'Sauberer Bauchnabel. Geschafft!');
  }

  get hintNow(): string | null {
    const { step, holds, isThread, loose } = this.navel;
    if (this.waiting) return null;
    if (holds) return tr(step ? 'Lass los! Weg damit.' : 'Lass los! Sie will ihn sehen.');
    if (!step) return null;
    if (this.tool === 'cloth') return tr('Wisch über den Spiegel.');
    if (step === 'zange' && isThread) return tr('Zieh! Da kommt noch mehr!');
    return tr(loose === 1 ? 'Locker! Jetzt zieh ihn raus.' : HOW_TO[step]);
  }

  begin(): void {
    const { stage } = this.chair;
    this.near = true;
    // the camera goes down to her belly, and there the picture comes up. With less motion it is there at once
    if (!stage.calm) stage.zoomTo(200, 520, 1.6, 0.6);
    this.navel.openTo(1);
    this.tool = this.navel.step ?? 'zange';
    this.chair.hint(this.hintNow);
    this.chair.say(tr(pick(['Da war noch NIE jemand drin.', 'Ich glaube, da drin lebt was.'])), 2.6);
  }

  /** Back to the whole face. What still hangs on the tool falls down. */
  end(): void {
    this.homeIn = 0;
    this.last = null;
    if (!this.near) return;
    this.near = false;
    this.navel.openTo(0);
    this.chair.stage.zoomHome(0.6);
  }

  choose(tool: NavelStep | 'cloth'): void {
    // the other hand may still hold something
    this.release();
    if (!this.near && tool !== 'cloth') this.begin();
    this.tool = tool;
    if (!this.waiting) this.chair.hint(this.hintNow);
    this.chair.changed();
  }

  // ------------------------------------------------------------ touches

  /** What has to be done before this tool can do anything. */
  private get tooEarly(): Text | null {
    const { step } = this.navel;
    if (!step || this.tool === 'cloth' || NAVEL_STEPS.indexOf(this.tool) <= NAVEL_STEPS.indexOf(step)) return null;
    return FIRST[step];
  }

  down(x: number, y: number, finger: number): void {
    if (this.last) return;
    const { navel, tooEarly } = this;
    if (navel.box) return navel.box.dismiss();
    if (!this.near || navel.turning) return;
    if (tooEarly) return this.chair.hint(tr(tooEarly));
    this.finger = finger;
    this.last = [x, y];
    if (this.tool === 'zange' && navel.grab(x, y)) this.click();
    this.work(x, y, x, y);
  }

  move(x: number, y: number, finger: number): void {
    if (!this.last || finger !== this.finger) return;
    const [ax, ay] = this.last;
    this.last = [x, y];
    this.work(ax, ay, x, y);
  }

  private work(ax: number, ay: number, x: number, y: number): void {
    const { navel } = this;
    if (this.tool === 'haken') navel.pry(x, y);
    if (this.tool === 'zange') this.pull(x, y);
    if (this.tool !== 'staebchen') return;
    const got = navel.rub(ax, ay, x, y);
    if (!got) return;
    sfx.sfxSlime();
    buzz(8, 90);
    if (navel.step !== 'staebchen') return this.next();
    this.progress(navel.gunk);
  }

  private pull(x: number, y: number): void {
    const { navel } = this;
    navel.pull(x, y);
    if (navel.yarn < this.heard + CREAK) return;
    this.heard = navel.yarn;
    sfx.sfxPeel();
    buzz(7, 70);
  }

  up(finger: number): void {
    if (this.tool === 'cloth' && this.near && this.chair.stage.goo.coverage() < 0.03) return this.next();
    if (finger !== this.finger || !this.last) return;
    this.release();
    if (this.waiting) return;
    if (this.wanted !== this.tool) return this.next();
    this.chair.hint(this.hintNow);
  }

  /** What hangs on the tool falls down, or into the ring box. */
  private release(): void {
    this.last = null;
    const { navel, chair } = this;
    const { holds } = navel;
    navel.letGo();
    if (!holds) return;
    sfx.sfxDrip();
    buzz(14);
    chair.changed();
    if (!this.waiting) return;
    sfx.sfxPling();
    buzz([20, 30, 20, 30, 40]);
    // no speech bubble in the way
    chair.quiet();
    chair.hint(null);
  }

  private click(): void {
    sfx.sfxClick();
    buzz(8);
  }

  /** This step is done: the next tool jumps into your hand. */
  private next(): void {
    const { step } = this.navel;
    if (!step) return;
    if (step !== this.tool) {
      sfx.sfxClick();
      buzz([20, 30, 20]);
    }
    this.tool = step;
    this.last = null;
    this.shown = '';
    this.chair.hint(this.hintNow);
    this.chair.changed();
  }

  private progress(left: number): void {
    const text = tr('Sauber: {n} %', { n: Math.min(100, Math.floor((1 - left) * 10) * 10) });
    if (text === this.shown) return;
    this.shown = text;
    this.chair.hint(text);
  }

  // ------------------------------------------------------------ time

  tick(dt: number): void {
    for (const ev of this.navel.update(dt)) this.on(ev);
    if (this.homeIn <= 0) return;
    this.homeIn -= dt;
    if (this.homeIn > 0) return;
    this.end();
    this.chair.say(tr('Endlich wieder bauchfrei!'), 4);
  }

  private on(ev: NavelEvent): void {
    const { chair, navel } = this;
    switch (ev) {
      case 'rip':
        sfx.sfxPluck(true);
        buzz([14, 20, 30]);
        if (navel.find) chair.say(tr(FOUND[navel.find]), 2.2);
        return this.came();
      case 'sweater':
        sfx.sfxStar();
        buzz([20, 30, 20, 30, 60]);
        chair.say(tr('Da kommt ja ein ganzer PULLOVER raus!'), 2.6);
        return this.came();
      case 'tickle':
        sfx.sfxGiggle();
        buzz([10, 40, 10, 40, 10]);
        return chair.say(tr(pick(['Hihihi! Das kitzelt!', 'HAHAHA! Hör auf! Nein, weiter!'])), 1.6);
      case 'crack':
        return this.cracks();
      case 'loose':
        sfx.sfxCrumble();
        buzz([30, 20, 50]);
        return chair.hint(this.hintNow);
      case 'plop':
        sfx.sfxCork();
        sfx.sfxSplat(0.7);
        buzz([30, 20, 80]);
        chair.say(tr('Der ist ja GRÖSSER als das Loch!'), 2.2);
        return this.came();
      case 'box-gone':
        chair.say(tr('Damit mache ich einen ANTRAG!'), 2.4);
        return this.finished();
    }
  }

  /** Something is out, and hangs on the tool. */
  private came(): void {
    this.chair.hint(this.hintNow);
    this.chair.changed();
  }

  private cracks(): void {
    sfx.sfxCrumble();
    buzz(16);
    if (this.moaned) return;
    this.moaned = true;
    this.chair.say(tr('Uff! Der sitzt FEST!'), 1.8);
  }

  private finished(): void {
    this.last = null;
    this.navel.sparkle();
    sfx.sfxPling();
    buzz([20, 40, 60]);
    this.homeIn = 1.3;
    this.chair.hint(null);
    this.chair.changed();
  }

  /** The instrument in the hand, null when the finger is up. */
  get inHand(): NavelStep | null {
    return this.last && this.tool !== 'cloth' && !this.waiting ? this.tool : null;
  }
}
