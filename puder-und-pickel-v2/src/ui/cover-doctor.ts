// Taking off what covers a face at another place: turns the finger into what happens on the skin.
// What it is does not matter here. The texts are in data/covers, the pictures in render/covers.

import { COVER_TALK, type CoverId } from '../data/covers';
import type { CoverEvent, CoverTool } from '../render/covers/cover';
import type { Chair } from './dentist';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { tr, type Text } from '../i18n';

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

/** So many seconds she is quiet after a line, when just one more piece comes off. */
const QUIET = 3.5;

type Sounds = Partial<Record<CoverEvent, () => void>>;

const torn = (): void => {
  sfx.sfxRip();
  sfx.sfxOuch();
};
const snap = (): void => {
  sfx.sfxCrumble();
  sfx.sfxOuch();
};
const hatched = (): void => {
  sfx.sfxSquash();
  sfx.sfxSkitter();
  sfx.sfxOuch();
};
const SOUND: Record<CoverId, Sounds> = {
  sonnenbrand: { grab: sfx.sfxPeel, slip: sfx.sfxPeel, rip: torn, out: sfx.sfxRip, pop: () => sfx.sfxSplat(0.5), work: sfx.sfxCream },
  stacheln: { grab: sfx.sfxClick, slip: sfx.sfxSlime, rip: snap, out: () => sfx.sfxPluck(), work: sfx.sfxFizz },
  seepocken: { slip: sfx.sfxScrape, crack: sfx.sfxCrumble, out: () => sfx.sfxPop(false), pop: sfx.sfxSquash, work: sfx.sfxFizz },
  qualle: { grab: sfx.sfxSlime, slip: sfx.sfxSuck, rip: torn, out: sfx.sfxCork, work: sfx.sfxFizz },
  mumie: { grab: sfx.sfxPeel, slip: sfx.sfxPeel, rip: sfx.sfxRip, out: sfx.sfxRip, pop: sfx.sfxSkitter, work: sfx.sfxBrush, sneeze: sfx.sfxSneeze },
  spinnen: { grab: sfx.sfxSkitter, slip: sfx.sfxSlime, rip: hatched, out: sfx.sfxCork, work: sfx.sfxWind },
  warzen: { slip: sfx.sfxKnock, rip: sfx.sfxOuch, out: sfx.sfxShatter, pop: sfx.sfxFrozen, work: sfx.sfxFrost },
  schleim: { grab: sfx.sfxSlime, slip: sfx.sfxSuck, rip: () => sfx.sfxSplat(0.8), out: sfx.sfxCork, work: sfx.sfxSlurp },
};

/** What runs as long as you hold it on her face. */
const HELD: Partial<Record<CoverTool, () => void>> = { essig: sfx.sfxSpray, eis: sfx.sfxSpray, sauger: sfx.sfxVacuum };

const BUZZ: Partial<Record<CoverEvent, () => void>> = {
  grab: () => buzz(12),
  slip: () => buzz(8, 90),
  rip: () => buzz([30, 30, 70]),
  out: () => buzz([20, 20, 50]),
  pop: () => buzz([15, 20, 30]),
  crack: () => buzz(35),
  work: () => buzz(6, 110),
  sneeze: () => buzz([20, 40, 80]),
};

export class CoverDoctor {
  tool: CoverTool | 'cloth';
  private finger = -1;
  /** a finger is down and works */
  private at: [number, number] | null = null;
  private near = false;
  private homeIn = 0;
  private quietFor = 0;
  /** the last progress on the hint */
  private told = '';

  constructor(
    private chair: Chair,
    private id: CoverId,
  ) {
    this.tool = this.cover.step ?? this.cover.steps[0];
  }

  private get cover() {
    return this.chair.stage.cover!;
  }

  private get talk() {
    return COVER_TALK[this.id];
  }

  get done(): boolean {
    return this.cover.step === null;
  }

  /** Everything is held up: hands off. */
  get waiting(): boolean {
    return this.cover.shown !== null;
  }

  /** This tool gets the yellow flag. */
  get wanted(): CoverTool | null {
    return this.waiting ? null : this.cover.step;
  }

  /** Nothing is left to count, but the big thing is still there. */
  private get rest(): Text | undefined {
    const { step, left } = this.cover;
    return step && !left ? this.talk.tools[step]!.rest : undefined;
  }

  /** One short line for the table. */
  get todo(): string {
    const { step, left } = this.cover;
    if (this.waiting) return tr('Das war alles auf ihr drauf!');
    return step ? tr(this.rest ?? this.talk.tools[step]!.todo, { n: left }) : tr('Alles ab! Das Gesicht ist frei.');
  }

  get hintNow(): string | null {
    if (this.waiting || this.done) return null;
    if (this.tool === 'cloth') return tr('Wisch über den Spiegel.');
    return tr((this.tool === this.cover.step && this.rest) || this.talk.tools[this.tool]!.hint);
  }

  /** What she says when you want to go too early. */
  get halt(): Text {
    return this.talk.tools[this.cover.step!]!.halt;
  }

  begin(): void {
    const { stage } = this.chair;
    const { x, y, z } = this.cover.focus;
    this.near = true;
    stage.zoomTo(x, y, z, 0.6);
    this.chair.hint(this.hintNow);
    this.say(this.talk.begin, 3);
  }

  /** Back to the whole face. */
  end(): void {
    this.release();
    this.homeIn = 0;
    if (!this.near) return;
    this.near = false;
    this.chair.stage.zoomHome(0.6);
  }

  choose(tool: CoverTool | 'cloth'): void {
    // the other hand may still hold something
    this.release();
    this.tool = tool;
    this.told = '';
    this.chair.hint(this.hintNow);
    this.chair.changed();
  }

  // ------------------------------------------------------------ touches

  down(x: number, y: number, finger: number): void {
    if (this.at || !this.near) return;
    const { cover, tool } = this;
    if (cover.shown) return cover.shown.dismiss();
    if (tool === 'cloth' || this.done) return;
    if (tool !== cover.step) return this.chair.hint(tr(cover.steps.indexOf(tool) ? this.talk.early : this.talk.tools[cover.step!]!.hint));
    this.finger = finger;
    this.at = [x, y];
    this.on(cover.down(tool, x, y));
  }

  move(x: number, y: number, finger: number): void {
    if (!this.at || finger !== this.finger || this.tool === 'cloth') return;
    this.at = [x, y];
    this.on(this.cover.move(this.tool, x, y));
  }

  up(finger: number): void {
    if (this.tool === 'cloth' && this.near && this.chair.stage.goo.coverage() < 0.03) return this.next();
    if (finger === this.finger) this.release();
  }

  private release(): void {
    if (!this.at) return;
    this.at = null;
    this.cover.up();
  }

  // ------------------------------------------------------------ what happens

  private say(lines: readonly Text[] | undefined, seconds: number): void {
    if (!lines?.length) return;
    this.quietFor = QUIET;
    this.chair.say(tr(pick(lines)), seconds);
  }

  private on(event: CoverEvent | null): void {
    if (!event) return;
    const { chair, cover, talk } = this;
    SOUND[this.id][event]?.();
    BUZZ[event]?.();
    switch (event) {
      case 'grab':
        chair.hint(null); // the hand needs the room
        break;
      case 'work':
        this.progress();
        break;
      case 'rip':
        this.release();
        this.say(talk.rip, 2);
        chair.hint(this.hintNow);
        chair.changed();
        break;
      case 'pop':
        if (this.quietFor <= 0) this.say(talk.pop, 1.8);
        chair.changed(); // a frozen wart counts
        break;
      case 'crack':
        if (this.quietFor <= 0) this.say(talk.rip, 1.8);
        break;
      case 'out':
        this.pieceOff();
        break;
      case 'sneeze':
        chair.stage.react({ eyes: 'squeeze', browLift: 0 }, 0.8);
        break;
      case 'next':
        this.next();
        break;
      case 'done':
        this.finished();
        break;
    }
    // everything is held up now
    if (cover.shown && this.at) this.release();
  }

  private pieceOff(): void {
    const { chair, cover, talk } = this;
    if (this.waiting) {
      this.release();
      this.say(talk.shown, 2.8);
      chair.hint(talk.sum && cover.cm ? tr(talk.sum, { n: cover.cm.all }) : null);
    } else {
      if (this.quietFor <= 0) this.say(talk.out, 1.8);
      // by now you know how it works, and the strip hides the chin
      chair.hint(cover.cm ? tr('{n} cm am Stück!', { n: cover.cm.last }) : this.rest ? tr(this.rest) : null);
    }
    chair.changed();
  }

  /** This step is done: the next tool jumps into your hand. */
  private next(): void {
    const { step } = this.cover;
    if (!step) return;
    if (step !== this.tool) {
      sfx.sfxClick();
      buzz([20, 30, 20]);
    }
    this.choose(step);
  }

  private progress(): void {
    const { progress } = this.talk;
    if (!progress) return;
    const text = tr(progress, { n: Math.min(100, Math.floor(this.cover.treated * 10) * 10) });
    if (text === this.told) return;
    this.told = text;
    this.chair.hint(text);
  }

  private finished(): void {
    this.release();
    sfx.sfxPling();
    buzz([20, 40, 60]);
    this.homeIn = 0.9;
    this.chair.stage.react({ eyes: 'happy', browLift: 0.6 }, 1.6);
    this.chair.hint(null);
    this.chair.changed();
  }

  // ------------------------------------------------------------ time

  tick(dt: number): void {
    this.quietFor -= dt;
    const { tool } = this;
    if (this.at && tool !== 'cloth' && HELD[tool]) {
      HELD[tool]();
      this.on(this.cover.move(tool, ...this.at));
    }
    for (const event of this.cover.update(dt)) this.on(event);
    if (this.homeIn <= 0) return;
    this.homeIn -= dt;
    if (this.homeIn > 0) return;
    this.end();
    this.say(this.talk.done, 3.4);
  }

  /** The tool in the hand, null when the finger is up. */
  get inHand(): Exclude<CoverTool, 'finger'> | null {
    return this.at && this.tool !== 'cloth' && this.tool !== 'finger' && !this.waiting ? this.tool : null;
  }
}
