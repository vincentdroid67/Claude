// Cleaning teeth: turns the finger into what happens in the mouth.

import type { Stage } from '../render/stage';
import type { Step } from '../render/dental';
import type { BitKind } from '../render/leftovers';
import * as sfx from '../audio';
import { buzz } from '../haptics';

/** What the dentist needs from the game around. */
export interface Chair {
  readonly stage: Stage;
  hint(text: string | null): void;
  say(text: string, seconds?: number): void;
  /** no speech bubble in the way */
  quiet(): void;
  /** the next step begins: new table */
  changed(): void;
}

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

export const TOOL_NAMES: Record<Step, string> = { stocher: 'Zahnstocher', kratzer: 'Kratzer', buerste: 'Bürste', wasser: 'Wasser', licht: 'Bleich-Licht' };

const HOW_TO: Record<Step, string> = {
  stocher: 'Pack einen Essensrest und zieh ihn raus.',
  kratzer: 'Kratz die braunen Krusten ab.',
  buerste: 'Putz alle Zähne. Hin und her!',
  wasser: 'Tippe auf den Mund. Sie spült aus.',
  licht: 'Halt das Licht auf die gelben Zähne.',
};

const OUT: Record<BitKind, string> = {
  spinat: 'Spinat! Vom letzten Montag!',
  fleisch: 'Da war noch was vom Mittag!',
  kaugummi: 'Mein Kaugummi! Den hab ich gesucht!',
  mais: 'Popcorn? Ich war lang nicht im Kino!',
  haar: 'Ein HAAR?! Von wem denn?!',
};

export class Dentist {
  tool: Step | 'cloth' = 'stocher';
  /** leftovers pulled out so far, for the stickers */
  bits = 0;
  private last: [number, number] | null = null;
  private finger = -1;
  private shown = '';
  private homeIn = 0;
  /** close up in front of the open mouth */
  private near = false;

  constructor(private chair: Chair) {}

  private get teeth() {
    return this.chair.stage.teeth!;
  }

  get done(): boolean {
    return this.teeth.step === null;
  }

  /** The bowl is held up, or she gargles: hands off. */
  get waiting(): boolean {
    return this.teeth.rinses || this.teeth.bowl !== null;
  }

  /** This tool gets the yellow flag. */
  get wanted(): Step | null {
    return this.waiting || (this.tool === 'cloth' && !this.clearView) ? null : this.teeth.step;
  }

  /** One short line for the table. */
  get todo(): string {
    const { teeth } = this;
    if (this.waiting) return 'Und ausspucken!';
    if (this.tool === 'cloth' && !this.clearView) return 'Iiih! Spucke auf dem Spiegel.';
    switch (teeth.step) {
      case 'stocher':
        return teeth.bitsLeft === 1 ? 'Noch 1 Essensrest.' : `Noch ${teeth.bitsLeft} Essensreste.`;
      case 'kratzer':
        return teeth.crustsLeft === 1 ? 'Noch 1 Kruste Zahnstein.' : `Noch ${teeth.crustsLeft} Krusten Zahnstein.`;
      case 'buerste':
        return 'Jetzt die Zähne putzen.';
      case 'wasser':
        return 'Der Mund ist voller Schaum.';
      case 'licht':
        return 'Sauber! Aber noch ganz gelb.';
      case null:
        return 'Weiße Zähne. Geschafft!';
    }
  }

  /** No spit in front of the mouth. What hides behind the note does not matter. */
  private get clearView(): boolean {
    return this.chair.stage.goo.coverage(0.33, 0.7) < 0.03;
  }

  /** Why she does not want to go on yet. */
  get complaint(): string | null {
    return this.teeth.foamy ? 'Mmpf! Ich muss erst ausspülen!' : null;
  }

  get hintNow(): string | null {
    if (this.waiting) return null;
    return this.tool === 'cloth' ? 'Wisch über den Spiegel.' : HOW_TO[this.tool];
  }

  begin(): void {
    const { stage } = this.chair;
    this.near = true;
    this.teeth.openTo(1);
    // the whole mouth fits in, with a little skin around
    stage.zoomTo(200, stage.geo!.lips.y + 4, (stage.w * stage.cam.z) / 104 / stage.scale(), 0.6);
    sfx.sfxBreath();
    this.tool = this.teeth.step ?? 'stocher';
    this.chair.hint(this.hintNow);
    this.chair.say(pick(['Aaaaaah!', 'Aaaah! Bitte vorsichtig!']), 2.6);
  }

  /** The mouth closes, back to the whole face. */
  end(): void {
    this.homeIn = 0;
    this.last = null;
    if (!this.near) return;
    this.near = false;
    this.teeth.openTo(0);
    this.chair.stage.zoomHome(0.6);
  }

  choose(tool: Step | 'cloth'): void {
    this.tool = tool;
    this.last = null;
    if (!this.near && tool !== 'cloth') this.begin();
    if (tool !== 'cloth') this.tool = tool;
    this.chair.hint(this.hintNow);
    this.chair.changed();
  }

  // ------------------------------------------------------------ touches

  down(x: number, y: number, finger: number): void {
    if (this.last) return;
    const { teeth } = this;
    if (teeth.bowl) return teeth.bowl.dismiss();
    if (this.waiting || !this.near) return;
    this.finger = finger;
    this.last = [x, y];
    if (this.tool === 'stocher') {
      if (teeth.grab(x, y)) {
        sfx.sfxSlime();
        buzz(12);
      } else this.chair.hint(teeth.bitsLeft ? 'Tippe genau auf einen Essensrest.' : 'Alle Essensreste sind raus.');
    } else if (this.tool === 'wasser') {
      if (!teeth.foamy) this.chair.hint(teeth.plaque ? 'Erst putzen, dann ausspülen.' : 'Der Mund ist schon sauber.');
      else {
        teeth.rinse();
        this.chair.hint(null);
        this.chair.quiet();
        this.chair.changed();
        sfx.sfxPour();
      }
      this.last = null;
    } else if (this.tool === 'licht' && !this.ready) {
      this.chair.hint('Erst alles sauber machen. Dann bleichen.');
      this.last = null;
    } else this.work(x, y, x, y);
  }

  /** The light only works on clean teeth. */
  private get ready(): boolean {
    const { step } = this.teeth;
    return step === 'licht' || step === null;
  }

  move(x: number, y: number, finger: number): void {
    if (!this.last || finger !== this.finger) return;
    const [ax, ay] = this.last;
    this.last = [x, y];
    this.work(ax, ay, x, y);
  }

  private work(ax: number, ay: number, x: number, y: number): void {
    const { teeth } = this;
    if (this.tool === 'stocher') {
      if (teeth.pull(x, y)) this.bitOut();
    } else if (this.tool === 'kratzer') {
      const broken = teeth.scrape(ax, ay, x, y);
      if (broken === null) return;
      sfx.sfxScrape();
      buzz(8, 60);
      if (!broken) return;
      sfx.sfxCrumble();
      buzz(35);
      this.chair.changed();
      if (!teeth.crustsLeft) this.next(pick(['Puh! Fertig?', 'Au! Das blutet ja!']));
      else if (Math.random() < 0.3) this.chair.say(pick(['Ngh!', 'Aah!', 'Das kitzelt!']), 1);
    } else if (this.tool === 'buerste') {
      const before = teeth.plaque;
      if (teeth.brush(ax, ay, x, y) === null) return;
      if (ax !== x || ay !== y) {
        sfx.sfxBrush();
        buzz(6, 90);
      }
      if (before > 0) this.progress('Geputzt', teeth.plaque);
      if (before > 0 && !teeth.plaque) this.next(null);
    }
  }

  up(finger: number): void {
    if (this.tool === 'cloth' && this.near && this.clearView) return this.next(null);
    if (finger !== this.finger || !this.last) return;
    this.last = null;
    this.teeth.letGo();
    if (this.tool === 'stocher' && !this.teeth.bitsLeft && this.teeth.step) this.next(null);
  }

  private bitOut(): void {
    this.bits++;
    sfx.sfxPluck();
    sfx.sfxSlime();
    buzz([20, 20, 40]);
    this.chair.say(OUT[this.teeth.lastBit!], 2);
    this.chair.changed();
  }

  /** This step is done: the next tool jumps into your hand. */
  private next(line: string | null): void {
    const { step } = this.teeth;
    if (line) this.chair.say(line, 1.8);
    if (!step || step === this.tool) return;
    this.tool = step;
    this.last = null;
    this.shown = '';
    this.chair.hint(HOW_TO[step]);
    this.chair.changed();
    sfx.sfxClick();
    buzz([20, 30, 20]);
  }

  private progress(what: string, left: number): void {
    const text = `${what}: ${Math.min(100, Math.floor((1 - left) * 10) * 10)} %`;
    if (text === this.shown) return;
    this.shown = text;
    this.chair.hint(text);
  }

  // ------------------------------------------------------------ time

  tick(dt: number): void {
    const { teeth, chair } = this;
    if (this.tool === 'licht' && this.last && teeth.yellow > 0 && this.ready) {
      if (teeth.shine(...this.last, dt) !== null) {
        chair.stage.invalidate();
        sfx.sfxHum();
        buzz(5, 180);
        this.progress('Weiß', teeth.yellow);
        if (!teeth.yellow) this.finished();
      }
    }
    const ev = teeth.update(dt);
    if (ev === 'gulp') {
      sfx.sfxGargle();
      chair.say('Grrlglglgl!', 1.5);
      buzz([30, 40, 30, 40, 30, 40, 30]);
    } else if (ev === 'spit') {
      sfx.sfxSpit();
      buzz(70);
      chair.say('Pfffft!', 1);
    } else if (ev === 'bowl-gone') {
      chair.say(pick(['DAS war in meinem Mund?!', 'Iiiih! War das alles da drin?']), 2.6);
      if (this.done) this.finished();
      else if (this.clearView) this.next(null);
      else this.choose('cloth');
    }
    if (this.homeIn > 0) {
      this.homeIn -= dt;
      if (this.homeIn <= 0) {
        this.end();
        window.setTimeout(() => {
          if (!this.done) return;
          teeth.sparkle();
          sfx.sfxPling();
          chair.stage.invalidate();
        }, 650);
        chair.say(pick(['Wow! Sind das MEINE Zähne?', 'So weiß! Ich lache nur noch!', 'Endlich kann ich wieder lächeln!']), 4);
      }
    }
  }

  private finished(): void {
    this.last = null;
    this.teeth.sparkle();
    sfx.sfxPling();
    buzz([20, 40, 60]);
    this.homeIn = 1.1;
    this.chair.hint(null);
    this.chair.changed();
  }

  /** The instrument in the hand, null when the finger is up. */
  get inHand(): Step | null {
    return this.last && this.tool !== 'cloth' && !this.waiting ? this.tool : null;
  }
}
