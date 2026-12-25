// Caring for two forgotten feet: turns the finger into what happens down there.

import type { FeetStep } from '../render/foot';
import type { Chair } from './dentist';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { tr, type Text } from '../i18n';

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const FEET_TOOL_NAMES: Record<FeetStep, Text> = { raspel: 'Raspel', korken: 'Korkenzieher', spatel: 'Spatel', lack: 'Nagellack' };

/** Eight little bottles. */
export const POLISH: readonly { name: Text; hex: string }[] = [
  { name: 'Kirsche', hex: '#C2123F' },
  { name: 'Rosa', hex: '#F28CB1' },
  { name: 'Koralle', hex: '#FF7A59' },
  { name: 'Lila', hex: '#8E5BC9' },
  { name: 'Blau', hex: '#2F6FD6' },
  { name: 'Mint', hex: '#5CC9A7' },
  { name: 'Gold', hex: '#D9A62E' },
  { name: 'Schwarz', hex: '#221A22' },
];

export class FootDoctor {
  tool: FeetStep | 'cloth' = 'raspel';
  /** the bottle in your hand */
  color = 0;
  /** what came out, for the tasks and the stickers */
  corns = 0;
  cheese = 0;
  private last: [number, number] | null = null;
  private finger = -1;
  private shown = '';
  /** the feet are in the mirror */
  private near = false;
  /** seconds until the whole foot was seen long enough, until the next step begins, until you see her face again */
  private lookIn = 0;
  private nextIn = 0;
  private homeIn = 0;
  private creaked = 0;
  private saidMore = false;

  constructor(private chair: Chair) {}

  private get feet() {
    return this.chair.stage.feet!;
  }

  get done(): boolean {
    return this.feet.step === null;
  }

  /** The cheese board is held up: hands off. */
  get waiting(): boolean {
    return this.feet.board !== null;
  }

  /** This tool gets the yellow flag. */
  get wanted(): FeetStep | null {
    return this.waiting ? null : this.feet.step;
  }

  /** One short line for the table. */
  get todo(): string {
    const { feet } = this;
    if (this.waiting) return tr('Eine Käseplatte! Wer hat Hunger?');
    if (feet.zonesLeft) return tr('Noch {n} {n|Stelle|Stellen} mit dicker Hornhaut.', { n: feet.zonesLeft });
    if (feet.cornIn) return tr('Da sitzt ein Hühnerauge!');
    if (feet.lumpsLeft) return tr('Noch {n} Stück Zehenkäse.', { n: feet.lumpsLeft });
    return feet.nailsLeft ? tr('Noch {n} {n|Nagel|Nägel} lackieren.', { n: feet.nailsLeft }) : tr('Wunderschöne Füße. Geschafft!');
  }

  get hintNow(): string | null {
    if (this.waiting) return null;
    if (this.idle) return tr('Hier ist schon alles fertig.');
    switch (this.tool) {
      case 'cloth':
        return tr('Wisch über den Spiegel.');
      case 'raspel':
        return tr('Raspel die Hornhaut ab. Hin und her!');
      case 'korken':
        return tr(this.feet.ballSmooth ? 'Dreh den Korkenzieher. Immer im Kreis!' : 'Erst die Hornhaut. Dann das Hühnerauge.');
      case 'spatel':
        return tr('Pack den Käse und zieh ihn raus.');
      case 'lack':
        return tr(this.feet.lumpsLeft ? 'Erst den Käse raus. Dann der Lack.' : 'Such eine Farbe aus. Mal alle Nägel an.');
    }
  }

  /** Nothing left to do for this tool. A nail you may always paint again. */
  private get idle(): boolean {
    return this.tool !== 'cloth' && this.tool !== 'lack' && !this.feet.needs(this.tool);
  }

  begin(): void {
    this.near = true;
    this.feet.openTo(1);
    this.tool = this.feet.step ?? 'raspel';
    // first the whole misery
    this.lookIn = 1.3;
    this.chair.hint(null);
    sfx.sfxBreath();
    this.chair.say(tr(pick(['Nicht erschrecken. Und nicht einatmen!', 'Riechst du das? Das bin ich.'])), 2.8);
  }

  /** Back to the whole face. */
  end(): void {
    this.homeIn = this.nextIn = this.lookIn = 0;
    this.last = null;
    if (!this.near) return;
    this.near = false;
    this.feet.openTo(0);
  }

  choose(tool: FeetStep | 'cloth'): void {
    // the other hand may still hold something
    this.release();
    this.nextIn = 0;
    this.tool = tool;
    if (tool === 'cloth') this.chair.hint(this.hintNow);
    else this.look();
    this.chair.changed();
  }

  /** Another bottle. */
  pickColor(i: number): void {
    this.color = i;
    this.chair.hint(this.hintNow);
    this.chair.changed();
  }

  /** The mirror goes to where this tool works. */
  private look(): void {
    this.lookIn = 0;
    this.shown = '';
    if (this.tool !== 'cloth') this.feet.goTo(this.feet.placeFor(this.tool));
    this.chair.hint(this.hintNow);
  }

  // ------------------------------------------------------------ touches

  down(x: number, y: number, finger: number): void {
    if (this.last) return;
    const { feet } = this;
    if (feet.board) return feet.board.dismiss();
    if (this.lookIn > 0 && feet.view === 1) return this.look();
    if (!this.near || feet.moving || this.nextIn > 0 || this.homeIn > 0) return;
    if (this.idle || (this.tool === 'korken' && !feet.ballSmooth) || (this.tool === 'lack' && feet.lumpsLeft)) return this.chair.hint(this.hintNow);
    this.finger = finger;
    this.last = [x, y];
    if (this.tool === 'korken') feet.aimTwist(x, y);
    this.work(x, y, x, y);
  }

  move(x: number, y: number, finger: number): void {
    if (!this.last || finger !== this.finger) return;
    const [ax, ay] = this.last;
    this.last = [x, y];
    this.work(ax, ay, x, y);
  }

  private work(ax: number, ay: number, x: number, y: number): void {
    const { feet, chair } = this;
    switch (this.tool) {
      case 'raspel': {
        const got = feet.rasp(ax, ay, x, y);
        if (got === null || (ax === x && ay === y)) return;
        sfx.sfxRasp();
        buzz(9, 70);
        if (!got) return;
        if (feet.here) return this.progress(tr('Hornhaut: noch {n} %', { n: Math.ceil(feet.here * 10) * 10 }));
        sfx.sfxPling();
        buzz([20, 40, 60]);
        chair.say(tr(pick(feet.zonesLeft ? ['Das ist ja wie Parmesan!', 'Darunter ist ja Haut!'] : ['So weich! Wie bei einem Baby!', 'Und wer fegt das jetzt weg?'])), 2.2);
        chair.changed();
        this.stepDone(0.9);
        return;
      }
      case 'korken': {
        const got = feet.twist(ax, ay, x, y);
        if (got === 'out') {
          // it hangs on the corkscrew until you let go
          this.corns++;
          sfx.sfxCork();
          buzz([30, 30, 90]);
          chair.hint(null);
          chair.say(tr(pick(['DAS steckte in meinem Fuß?!', 'Das hat ja Wurzeln!'])), 2.4);
          chair.changed();
        } else if (got) {
          const turned = Math.floor(feet.cornOut * 22);
          if (turned === this.creaked) return;
          this.creaked = turned;
          sfx.sfxCreak(feet.cornOut);
          buzz(14);
          this.progress(tr('Noch {n} %', { n: Math.ceil((1 - feet.cornOut) * 10) * 10 }));
          if (this.saidMore || feet.cornOut < 0.45) return;
          this.saidMore = true;
          chair.say(tr('Da kommt noch mehr?!'), 1.6);
        }
        return;
      }
      case 'spatel':
        // the stick takes along whatever it meets
        if (!feet.holds) {
          if (!feet.grab(x, y)) return;
          sfx.sfxSlime();
          buzz(12);
          chair.hint(null); // the hand needs the room
        } else if (feet.pull(x, y)) {
          this.cheese++;
          sfx.sfxPluck();
          sfx.sfxSlime();
          buzz([20, 20, 40]);
          chair.say(tr(pick(['Der ist ja schon reif!', 'Riecht wie Opas Kühlschrank!', 'Iiih! Und da sind Fusseln drin!'])), 1.8);
          chair.changed();
        }
        return;
      case 'lack': {
        const got = feet.polish(ax, ay, x, y, POLISH[this.color].hex);
        if (!got) return;
        if (ax !== x || ay !== y) sfx.sfxPolish();
        buzz(5, 110);
        if (got !== 'nail') return;
        if (this.done) return this.finished();
        sfx.sfxPling();
        buzz([15, 30, 30]);
        chair.changed();
        // somebody painted first: the rest still waits
        if (!feet.nailsLeft) this.stepDone(0.9);
      }
    }
  }

  up(finger: number): void {
    if (this.tool === 'cloth' && this.near && this.chair.stage.goo.coverage() < 0.03) return this.next();
    if (finger !== this.finger || !this.last) return;
    const corn = this.feet.holds && this.tool === 'korken';
    this.release();
    if (corn) this.stepDone(0.9);
    else if (this.tool === 'spatel') this.chair.hint(this.hintNow);
  }

  /** What hangs on the tool falls down. With the last piece of cheese the board is full. */
  private release(): void {
    this.last = null;
    if (!this.feet.holds) return;
    this.feet.letGo();
    if (!this.waiting) return;
    // no speech bubble in the way
    this.chair.quiet();
    this.chair.changed();
    sfx.sfxPeel();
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
    const { step } = this.feet;
    if (!step) return this.finished();
    if (step !== this.tool) {
      sfx.sfxClick();
      buzz([20, 30, 20]);
    }
    this.tool = step;
    this.last = null;
    this.look();
    this.chair.changed();
  }

  // ------------------------------------------------------------ time

  tick(dt: number): void {
    const { feet, chair } = this;
    if (feet.update(dt) === 'board-gone') {
      // unless you already took something else
      if (this.tool === 'spatel') this.next();
      else {
        chair.hint(this.hintNow);
        chair.changed();
      }
      chair.say(tr(pick(['Nein danke. Ich bin satt.', 'Das war zwischen MEINEN Zehen?!'])), 2.6);
    }
    if (this.lookIn > 0 && !feet.moving) {
      this.lookIn -= dt;
      if (this.lookIn <= 0) this.look();
    }
    if (this.nextIn > 0) {
      this.nextIn -= dt;
      if (this.nextIn <= 0) this.next();
    }
    if (this.homeIn > 0) {
      this.homeIn -= dt;
      if (this.homeIn <= 0) {
        this.end();
        chair.say(tr(pick(['Ab heute trage ich nur noch Sandalen!', 'Diese Füße muss die Welt sehen!'])), 4);
      }
    }
  }

  private finished(): void {
    this.last = null;
    this.feet.goTo('both');
    this.feet.sparkle();
    sfx.sfxPling();
    buzz([20, 40, 60]);
    this.homeIn = 3;
    this.chair.quiet();
    this.chair.hint(null);
    this.chair.changed();
  }

  /** The instrument in the hand, null when the finger is up. The corkscrew stands in the foot. */
  get inHand(): FeetStep | null {
    return this.last && this.tool !== 'cloth' && this.tool !== 'korken' && !this.waiting ? this.tool : null;
  }
}
