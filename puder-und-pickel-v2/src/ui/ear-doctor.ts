// Cleaning an ear: turns the finger into what happens in there.

import { CANAL } from '../render/ear-art';
import type { EarStep } from '../render/ear';
import type { Chair } from './dentist';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { tr, type Text } from '../i18n';

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const EAR_TOOL_NAMES: Record<EarStep, Text> = { haken: 'Haken', staebchen: 'Wattestäbchen' };

export class EarDoctor {
  tool: EarStep | 'cloth' = 'haken';
  /** pieces of wax and earwigs that came out, for the stickers */
  wax = 0;
  guests = 0;
  private last: [number, number] | null = null;
  private finger = -1;
  private shown = '';
  private homeIn = 0;
  /** close up in front of the ear */
  private near = false;
  /** an earwig runs over the mirror */
  private hunt = false;
  private saidMore = false;

  constructor(private chair: Chair) {}

  private get ear() {
    return this.chair.stage.ear!;
  }

  get done(): boolean {
    return this.ear.step === null;
  }

  /** The pad is held up: hands off. */
  get waiting(): boolean {
    return this.ear.pad !== null;
  }

  /** This tool gets the yellow flag. */
  get wanted(): EarStep | null {
    return this.waiting ? null : this.ear.step;
  }

  /** One short line for the table. */
  get todo(): string {
    const { ear } = this;
    if (this.waiting) return tr('Das war alles da drin!');
    if (ear.lumpsLeft) return tr('Noch {n} Klumpen Ohrenschmalz.', { n: ear.lumpsLeft });
    if (ear.plugged) return tr('Und jetzt der dicke Pfropfen!');
    return tr(ear.dirt ? 'Jetzt alles sauber reiben.' : 'Sauberes Ohr. Geschafft!');
  }

  get hintNow(): string | null {
    if (this.waiting) return null;
    if (this.hunt) return tr('Der Ohrenkneifer haut ab! Zerquetsch ihn.');
    if (this.tool === 'cloth') return tr('Wisch über den Spiegel.');
    if (this.tool === 'staebchen') return tr('Reib den Dreck weg. Überall!');
    return tr(this.ear.lumpsLeft ? 'Pack einen Klumpen und zieh.' : 'Pack den Pfropfen. Zieh ihn ganz raus.');
  }

  begin(): void {
    const { stage } = this.chair;
    this.near = true;
    // the camera goes to her small ear, there the picture changes
    stage.zoomTo(200 - stage.geo!.hwC - 5, 262, 3.2, 0.6);
    this.ear.openTo(1);
    this.tool = this.ear.step ?? 'haken';
    this.chair.hint(this.hintNow);
    this.chair.say(tr(pick(['Hä? Was hast du gesagt?', 'Sprich lauter! Ich höre nichts!'])), 2.6);
  }

  /** Back to the whole face. */
  end(): void {
    this.homeIn = 0;
    this.last = null;
    if (!this.near) return;
    this.near = false;
    this.ear.openTo(0);
    this.chair.stage.zoomHome(0.6);
  }

  choose(tool: EarStep | 'cloth'): void {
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
    const { ear } = this;
    if (ear.pad) return ear.pad.dismiss();
    if (!this.near || ear.turning) return;
    if (this.tool === 'staebchen' && ear.step === 'haken') return this.chair.hint(tr('Erst mit dem Haken alles rausholen.'));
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
    const { ear } = this;
    if (this.tool === 'haken') {
      // the hook takes along whatever it meets
      if (!ear.holds) {
        if (!ear.grab(x, y)) return;
        sfx.sfxSlime();
        buzz(12);
        this.chair.hint(null); // the hand needs the room
        return;
      }
      const got = ear.pull(x, y);
      if (got === 'slip') {
        sfx.sfxSlime();
        buzz(18);
        if (!this.saidMore && ear.plugOut > 0.4) {
          this.saidMore = true;
          this.chair.say(tr('Da kommt noch mehr?!'), 1.6);
        }
      } else if (got) this.pulledOut(got);
    } else if (this.tool === 'staebchen') {
      const before = ear.dirt;
      if (ear.rub(ax, ay, x, y) === null) return;
      if (ax !== x || ay !== y) {
        sfx.sfxWipe();
        buzz(6, 90);
      }
      if (!before) return;
      this.progress(ear.dirt);
      if (!ear.dirt && !ear.lodger) this.finished();
    }
  }

  up(finger: number): void {
    if (this.tool === 'cloth' && this.near && this.chair.stage.goo.coverage() < 0.03) return this.next();
    if (finger !== this.finger || !this.last) return;
    this.release();
    if (this.tool === 'haken') this.chair.hint(this.hintNow);
  }

  /** What hangs on the hook falls down. With the last piece the pad is full. */
  private release(): void {
    this.last = null;
    if (!this.ear.holds) return;
    this.ear.letGo();
    if (!this.waiting) return;
    // no speech bubble in the way
    this.chair.quiet();
    this.chair.changed();
    sfx.sfxPeel();
  }

  private pulledOut(what: 'lump' | 'plug'): void {
    this.wax++;
    if (what === 'plug') {
      sfx.sfxCork();
      buzz([30, 30, 90]);
      this.chair.say(tr('Wie lang IST das denn?!'), 2.2);
    } else {
      sfx.sfxPluck();
      sfx.sfxSlime();
      buzz([20, 20, 40]);
      this.chair.say(tr(pick(['Iiih, wie Honig!', 'Klebt das an MIR?!', 'Uh, das kitzelt!'])), 1.6);
    }
    this.chair.changed();
  }

  /** This step is done: the next tool jumps into your hand. */
  private next(): void {
    const { step } = this.ear;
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
    if (text === this.shown || this.hunt) return;
    this.shown = text;
    this.chair.hint(text);
  }

  // ------------------------------------------------------------ time

  tick(dt: number): void {
    const { ear, chair } = this;
    const ev = ear.update(dt);
    if (ev === 'pad-gone') {
      chair.say(tr(pick(['DAS alles war in meinem Ohr?!', 'Daraus kann man eine Kerze machen!'])), 2.6);
      this.next();
    } else if (ev === 'peek') {
      chair.say(tr('Moment … da krabbelt was!'), 1.8);
      sfx.sfxSkitter();
      buzz([10, 60, 10, 60, 10]);
    } else if (ev === 'run') {
      this.guests++;
      this.hunt = true;
      chair.stage.goo.fling(...CANAL, 70, 'kneifer');
      chair.say(tr(pick(['WAS IST DAS?!', 'Der hat in mir GEWOHNT?!'])), 2.4);
      chair.hint(this.hintNow);
      buzz([30, 30, 60]);
    }
    if (this.hunt) {
      if (chair.stage.goo.crawling) sfx.sfxSkitter();
      else {
        this.hunt = false;
        if (this.near) chair.hint(this.hintNow);
        if (this.near && this.done) this.finished();
      }
    }
    if (this.homeIn > 0) {
      this.homeIn -= dt;
      if (this.homeIn <= 0) {
        this.end();
        chair.say(tr('Ich höre wieder alles! Sogar die Nachbarn!'), 4);
      }
    }
  }

  private finished(): void {
    this.last = null;
    this.ear.sparkle();
    sfx.sfxPling();
    buzz([20, 40, 60]);
    this.homeIn = 1.3;
    this.chair.hint(null);
    this.chair.changed();
  }

  /** The instrument in the hand, null when the finger is up. */
  get inHand(): EarStep | null {
    return this.last && this.tool !== 'cloth' && !this.waiting ? this.tool : null;
  }
}
