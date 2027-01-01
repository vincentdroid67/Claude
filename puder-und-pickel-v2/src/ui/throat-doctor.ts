// Cleaning a throat: turns the finger into what happens in there.

import type { GagCause, ThroatEvent, ThroatStep } from '../render/throat';
import type { BackChair } from './back-doctor';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { tr, type Text } from '../i18n';

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const THROAT_TOOL_NAMES: Record<ThroatStep, Text> = { staebchen: 'Wattestäbchen', schaber: 'Schaber' };

const GAGS: Record<GagCause, Text> = { uvula: 'WÜRG! Nicht ans Zäpfchen!', 'too-hard': 'WÜRG! Nicht so fest!' };

export class ThroatDoctor {
  tool: ThroatStep | 'cloth' = 'staebchen';
  /** stones that came out, for the stickers */
  stones = 0;
  private last: [number, number] | null = null;
  private finger = -1;
  private shown = '';
  private homeIn = 0;
  /** close up in front of the mouth */
  private near = false;
  /** the meter is on the mirror */
  private measuring = false;

  constructor(private chair: BackChair) {}

  private get throat() {
    return this.chair.stage.throat!;
  }

  get done(): boolean {
    return this.throat.step === null;
  }

  /** The bag is held up: hands off. */
  get waiting(): boolean {
    return this.throat.bag !== null;
  }

  /** This tool gets the yellow flag. */
  get wanted(): ThroatStep | null {
    return this.waiting ? null : this.throat.step;
  }

  /** One short line for the table. */
  get todo(): string {
    const { stonesLeft, coat } = this.throat;
    if (this.waiting) return tr('Das war alles da drin!');
    if (stonesLeft) return tr('Noch {n} Stinke-Brocken im Hals.', { n: stonesLeft });
    return tr(coat ? 'Jetzt die Zunge abschaben.' : 'Sauberer Hals. Geschafft!');
  }

  get hintNow(): string | null {
    if (this.waiting || this.done) return null;
    if (this.tool === 'cloth') return tr('Wisch über den Spiegel.');
    if (this.tool === 'schaber') return tr('Schab den Belag von der Zunge.');
    return tr(this.throat.holds ? 'Lass los! Ab in die Tüte.' : 'Drück neben einen gelben Brocken.');
  }

  begin(): void {
    const { stage } = this.chair;
    this.near = true;
    // the camera goes to her mouth, there the picture changes
    stage.zoomTo(200, stage.geo!.lips.y + 4, 3.2, 0.6);
    this.throat.openTo(1);
    this.tool = this.throat.step ?? 'staebchen';
    this.chair.hint(this.hintNow);
    this.chair.say(tr(pick(['Aaaaaah! Riechst du was?', 'Aaah! Mein Mund schmeckt nach Käse.'])), 2.6);
  }

  /** Back to the whole face. */
  end(): void {
    this.homeIn = 0;
    this.last = null;
    this.relax();
    if (!this.near) return;
    this.near = false;
    this.throat.openTo(0);
    this.chair.stage.zoomHome(0.6);
  }

  choose(tool: ThroatStep | 'cloth'): void {
    // the other hand may still hold something
    this.release();
    if (!this.near && tool !== 'cloth') this.begin();
    this.tool = tool;
    this.chair.hint(this.hintNow);
    this.chair.changed();
  }

  // ------------------------------------------------------------ touches

  down(x: number, y: number, finger: number): void {
    if (this.last) return;
    const { throat } = this;
    if (throat.bag) return throat.bag.dismiss();
    if (!this.near || throat.turning) return;
    if (this.tool === 'schaber' && throat.step === 'staebchen') return this.chair.hint(tr('Erst alle Brocken raus. Dann die Zunge.'));
    this.finger = finger;
    this.last = [x, y];
    this.work(x, y, x, y);
  }

  move(x: number, y: number, finger: number): void {
    if (!this.last || finger !== this.finger) return;
    const [ax, ay] = this.last;
    this.last = [x, y];
    this.work(ax, ay, x, y);
  }

  private work(ax: number, ay: number, x: number, y: number): void {
    const { throat } = this;
    if (this.tool === 'staebchen') throat.press(x, y);
    if (this.tool !== 'schaber') return;
    const got = throat.scrape(ax, ay, x, y);
    if (!got) return;
    sfx.sfxScrape();
    buzz(8, 90);
    if (throat.bag) return this.bagged();
    this.progress(throat.coat);
  }

  up(finger: number): void {
    if (this.tool === 'cloth' && this.near && this.chair.stage.goo.coverage() < 0.03) return this.next();
    if (finger !== this.finger || !this.last) return;
    this.release();
    // the last stone is out, or swallowed
    if (this.tool === 'staebchen' && this.throat.step === 'schaber') return this.next();
    this.chair.hint(this.hintNow);
  }

  /** What sticks to the tool falls into the bag. */
  private release(): void {
    this.last = null;
    const { holds } = this.throat;
    this.throat.letGo();
    if (!holds) return;
    sfx.sfxDrip();
    buzz(14);
    this.chair.changed();
  }

  /** Everything is in the bag: look at it. */
  private bagged(): void {
    this.release();
    sfx.sfxCrumble();
    buzz([20, 30, 20, 30, 40]);
    // no speech bubble in the way
    this.chair.quiet();
    this.chair.hint(null);
    this.chair.changed();
  }

  /** This step is done: the next tool jumps into your hand. */
  private next(): void {
    const { step } = this.throat;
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
    const { throat, chair } = this;
    // a finger that holds still goes on pressing
    if (this.last && this.tool === 'staebchen') throat.press(...this.last);
    for (const ev of throat.update(dt)) this.on(ev);
    this.feel();
    if (this.homeIn <= 0) return;
    this.homeIn -= dt;
    if (this.homeIn > 0) return;
    this.end();
    chair.say(tr('Endlich darf ich wieder KÜSSEN!'), 4);
  }

  private on(ev: ThroatEvent): void {
    const { chair } = this;
    switch (ev) {
      case 'plop':
        this.stones++;
        sfx.sfxCork();
        buzz([20, 20, 50]);
        chair.say(tr(pick(['Plopp! Bäh, der STINKT!', 'Der war IN MIR?!', 'Riech mal! Nein, lieber nicht.'])), 1.6);
        chair.hint(this.hintNow);
        return chair.changed();
      case 'uvula':
      case 'too-hard':
        sfx.sfxGag();
        buzz([60, 90, 60, 90, 60], 300);
        return chair.say(tr(GAGS[ev]), 1.8);
      case 'swallow':
        sfx.sfxSlurp();
        chair.say(tr('GLUCK! … Hab ich den VERSCHLUCKT?!'), 2.4);
        return chair.changed();
      case 'bag-gone':
        chair.say(tr(pick(['Popcorn! Wer will?', 'Popcorn mit Käsesoße! Greif zu!'])), 2.2);
        return this.finished();
    }
  }

  /** What you hear and feel without moving the finger. */
  private feel(): void {
    const { pressure, presses } = this.throat;
    if (!pressure) return this.relax();
    this.measuring = true;
    this.chair.gauge(pressure);
    sfx.sfxSquish(pressure);
    if (presses) buzz(Math.round(6 + pressure * 14), 140 - pressure * 60);
  }

  private relax(): void {
    if (!this.measuring) return;
    this.measuring = false;
    this.chair.gauge(null);
    sfx.sfxSquish(0);
  }

  private finished(): void {
    this.last = null;
    this.throat.sparkle();
    sfx.sfxPling();
    buzz([20, 40, 60]);
    this.homeIn = 1.3;
    this.chair.hint(null);
    this.chair.changed();
  }

  /** The instrument in the hand, null when the finger is up. */
  get inHand(): ThroatStep | null {
    return this.last && this.tool !== 'cloth' && !this.waiting ? this.tool : null;
  }
}
