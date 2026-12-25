// Face mask, nose strip and plucking: turns the finger into what happens on the skin.

import type { Stage } from '../render/stage';
import type { Pimple } from '../render/pimples';
import { BRUSH } from '../render/mask';
import { stripAt } from '../render/strip';
import type { ToolId } from '../data/tools';
import * as sfx from '../audio';
import { buzz } from '../haptics';
import { tr, type Text } from '../i18n';

export type SkinTool = 'finger' | 'tissue' | 'cloth' | 'pad' | ToolId;

/** What the treatments need from the game around them. */
export interface Salon {
  readonly stage: Stage;
  hint(text: string | null): void;
  say(text: string, seconds?: number): void;
  /** a blackhead came out with the strip */
  popped(p: Pimple): void;
  /** the next step begins or something is finished: new table, new ticks on the order */
  changed(): void;
}

const pick = <T>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];
const hairs = (n: number) => (n ? tr('Noch {n} Härchen.', { n }) : tr('Fertig gezupft!'));

const HINT = {
  wet: 'Streich die Creme aufs ganze Gesicht.',
  drying: 'Kurz warten. Sie trocknet.',
  dry: 'Fest! Jetzt zieh die Maske ab.',
  on: 'Reib den Streifen fest.',
  stuck: 'Er klebt! Jetzt reiß ihn ab.',
} as const satisfies Record<string, Text>;

export class Treatments {
  masks = 0;
  strips = 0;
  plucked = 0;
  /** what the finger does right now */
  private doing: 'brush' | 'wipe' | 'rub' | 'peel' | 'pluck' | 'nothing' | null = null;
  private finger = -1;
  private view: 'nose' | 'brows' | null = null;
  private homeIn = 0;
  private shown = -1;

  constructor(private salon: Salon) {}

  private get care() {
    return this.salon.stage.care;
  }

  /** The customer keeps her eyes shut under the mask. */
  get eyesShut(): boolean {
    const m = this.care?.mask;
    return !!m && m.phase !== 'wet';
  }

  /** Close up, and you may go back to the whole face. */
  get canLeave(): boolean {
    return this.view !== null && !this.care?.trophy && this.care?.strip?.phase !== 'stuck';
  }

  /** What to do next while something is on the skin. */
  get next(): string | null {
    const { mask, strip } = this.care ?? {};
    if (mask && mask.phase !== 'off') return tr(HINT[mask.phase]);
    if (strip && strip.phase !== 'off') return tr(HINT[strip.phase]);
    if (this.care?.trophy) return tr('Igitt! Schau dir das an.');
    if (this.view === 'brows') return hairs(this.care!.strays.left);
    return null;
  }

  /** Why she does not want to go on to the make-up yet. */
  get complaint(): string | null {
    const care = this.care;
    if (care?.strip) return tr('Und der Streifen auf meiner Nase?');
    if (!care?.mask || care.mask.phase === 'off') return null;
    return tr(care.mask.phase === 'wet' ? 'Und die Maske? Die ist ja noch nass!' : care.mask.phase === 'drying' ? 'Moment! Die Maske trocknet noch.' : 'Mit Maske? Zieh sie erst ab!');
  }

  /** The brush or tissue in your hand, in face units. */
  get inHand(): { r: number; color?: string } | null {
    return this.doing === 'brush' ? { r: BRUSH, color: '#9ACB66' } : this.doing === 'wipe' ? { r: 16 } : null;
  }

  /** Returns true when this touch belongs to a treatment. */
  down(tool: SkinTool, x: number, y: number, finger: number): boolean {
    const care = this.care;
    if (!care || tool === 'cloth' || tool === 'pad') return false;
    if (this.doing) return true;
    this.doing = this.start(tool, x, y);
    this.finger = finger;
    return this.doing !== null;
  }

  private start(tool: SkinTool, x: number, y: number): typeof this.doing {
    const { stage, hint } = this.salon;
    const care = this.care!;
    if (care.trophy) {
      care.trophy.dismiss();
      return 'nothing';
    }
    if (care.mask) {
      if (care.mask.phase === 'wet') {
        if (tool !== 'maske' && tool !== 'tissue') {
          hint(tr('Erst die Maske fertig machen. Oder wisch sie ab.'));
          return 'nothing';
        }
        if (tool === 'maske') care.mask.brush(x, y, true);
        return tool === 'maske' ? 'brush' : 'wipe';
      }
      if (care.mask.phase !== 'dry') return 'nothing';
      care.mask.peel.grab(x, y);
      return 'peel';
    }
    if (care.strip) {
      if (care.strip.phase === 'stuck') {
        care.strip.peel.grab(x, y);
        return 'peel';
      }
      care.strip.rub(x, y, true);
      return 'rub';
    }
    if (tool === 'maske') {
      care.putMask().brush(x, y, true);
      this.shown = 0;
      this.salon.say(tr(pick(['Huch, ist das kalt!', 'Oh, das riecht nach Gurke.'])), 2.4);
      this.salon.changed();
      return 'brush';
    }
    if (tool === 'streifen') {
      const [sx, sy] = stripAt(stage.geo!);
      if (Math.hypot(x - sx, y - sy) > 46) {
        hint(tr('Tippe auf die Nase.'));
        return 'nothing';
      }
      care.putStrip();
      this.view = 'nose';
      stage.zoomTo(sx, sy + 6, 3.3, 0.45);
      sfx.sfxClick();
      this.salon.changed();
      return 'nothing';
    }
    if (tool === 'pinzette' && !stage.pimples?.active) {
      if (this.view === 'brows') {
        if (!care.strays.grab(x, y)) hint(tr('Tippe genau auf ein Härchen.'));
        return 'pluck';
      }
      if (!care.strays.near(x, y)) return null;
      this.view = 'brows';
      const middle = care.strays.hairs.every((s) => Math.abs(s.x - 200) < 40);
      stage.zoomTo(200, 220, middle ? 3.4 : 2.1, 0.45);
      sfx.sfxClick();
      this.salon.changed();
      return 'nothing';
    }
    return null;
  }

  move(x: number, y: number, finger: number): boolean {
    const care = this.care;
    if (!care || !this.doing) return false;
    if (finger !== this.finger) return true;
    switch (this.doing) {
      case 'brush':
        if (care.mask?.phase !== 'wet') break;
        care.mask.brush(x, y, false);
        sfx.sfxCream();
        buzz(6, 150);
        this.showProgress(care.mask.progress);
        break;
      case 'wipe':
        if (care.mask?.wipe(x, y, 16)) sfx.sfxWipe();
        break;
      case 'rub':
        if (care.strip?.phase !== 'on') break;
        care.strip.rub(x, y, false);
        sfx.sfxWipe();
        buzz(10, 90);
        if (care.strip.progress >= 1) {
          buzz([30, 30, 30]);
          this.salon.changed();
        }
        break;
      case 'peel':
        this.peel(x, y);
        break;
      case 'pluck':
        if (care.strays.pull(x, y)) this.hairOut();
        break;
    }
    return true;
  }

  up(finger: number): void {
    const care = this.care;
    if (!care || !this.doing || finger !== this.finger) return;
    const was = this.doing;
    this.doing = null;
    care.strays.release();
    care.mask?.peel.release();
    care.strip?.peel.release();
    if (was === 'brush' && care.mask?.lift()) {
      this.salon.say(tr(pick(['Ahh. Endlich mal Pause.', 'Weck mich, wenn du fertig bist.'])), 2.6);
      this.salon.changed();
    } else if (was === 'wipe' && care.mask?.empty) {
      care.mask = null;
      this.salon.changed();
    }
  }

  /** Away from the nose or the brows. A strip that does not stick yet comes off. */
  leave(zoomOut = true): void {
    this.homeIn = 0;
    if (!this.view) return;
    this.view = null;
    if (this.care) this.care.strip = null;
    if (zoomOut) this.salon.stage.zoomHome(0.5);
  }

  tick(dt: number): void {
    const care = this.care;
    if (!care) return;
    const ev = care.update(dt);
    if (ev === 'dry') buzz(25);
    if (ev === 'strip-gone') {
      this.leave();
      this.salon.say(tr(pick(['Das war alles in meiner Nase?!', 'Ein Igel! Aus meiner Nase!', 'Kann ich den behalten?'])), 3);
    }
    if (ev) this.salon.changed();
    if (this.homeIn > 0) {
      this.homeIn -= dt;
      if (this.homeIn <= 0) {
        this.leave();
        this.salon.changed();
      }
    }
  }

  private showProgress(p: number): void {
    const pct = Math.min(100, Math.floor(p * 10) * 10);
    if (pct === this.shown) return;
    this.shown = pct;
    this.salon.hint(pct < 100 ? tr('Gesicht eincremen: {n} %', { n: pct }) : tr('Das reicht! Finger weg, dann trocknet sie.'));
  }

  private peel(x: number, y: number): void {
    const { stage, say } = this.salon;
    const care = this.care!;
    const sheet = care.mask ?? care.strip;
    if (!sheet || sheet.phase === 'off') return;
    const { loose, off } = sheet.pull(x, y);
    if (loose > 0.3) {
      sfx.sfxPeel();
      buzz(9, 70);
    }
    if (!off) return;
    sfx.sfxRip();
    if (care.mask) {
      buzz([20, 20, 60]);
      stage.pimples?.soothe();
      care.maskDone = true;
      this.masks++;
      say(tr(pick(['Ihh! Was da alles dranklebt!', 'So weich war meine Haut noch nie!', 'Fühlt sich an wie ein Babypopo.'])), 3);
    } else {
      buzz([90, 40, 40]);
      const out = stage.pimples?.pullOut((p) => Math.abs(p.x - 200) < 34 && Math.abs(p.y - stripAt(stage.geo!)[1]) < 30) ?? [];
      for (const p of out) this.salon.popped(p);
      // warm skin lets more go
      care.showStrip(out.length * 2 + (stage.pimples?.steamed ? 8 : 0));
      this.strips++;
      stage.react({ eyes: 'squeeze', browLift: 0 }, 0.9);
      say(tr(pick(['AUA! Oh. Ihh! Zeig mal!', 'Autsch! Warte, was ist DAS?'])), 2.6);
    }
    this.salon.changed();
  }

  private hairOut(): void {
    const { stage, say } = this.salon;
    const left = this.care!.strays.left;
    this.plucked++;
    sfx.sfxPluck();
    buzz(22);
    stage.react({ eyes: 'squeeze', browLift: 0 }, 0.28);
    if (left === 0) {
      this.homeIn = 1;
      const mono = stage.customer?.look.brow === 'buschig' && this.care!.strays.hairs.every((s) => Math.abs(s.x - 200) < 40);
      say(tr(mono ? 'Zwei Augenbrauen! Endlich!' : pick(['Fertig? Endlich! Danke.', 'Oh, sieht das ordentlich aus!'])), 3);
    } else if (Math.random() < 0.3) say(tr(pick(['Au!', 'Zwick!', 'Aua!', 'Autsch!', 'Puh.'])), 1);
    this.salon.changed();
  }
}
